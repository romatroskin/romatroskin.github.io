# Kumo Ramen Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A working ramen ordering product: order on a phone, see it on the kitchen screen within a second, follow it live.

**Architecture:** A Cloudflare Worker serves the built React app and an API. Each visitor kitchen is one Durable Object that stores `{openedAt, orders}` as a single value, sends the full state to every open screen after each change, and deletes itself after 24 hours. Pure rules in `shared/` are used by the server and the screens.

**Tech Stack:** React 19, TypeScript 6.0, Vite 8, Vitest 4.1, `@cloudflare/vitest-plugin`, Wrangler 4, `uqr` for the QR code, Playwright with installed Chrome.

**Spec:** `docs/superpowers/specs/2026-12-23-kumo-ramen-design.md`

**Execution:** native, in `~/Developer/kumo-ramen` (its own git repository, branch `build/first-version`). This plan covers steps 1 and 2 of the spec's order of work. Publishing, links on puffpuff.dev and the case study need the owner's yes and come after.

## Global Constraints

- Every screen says exactly: "Demo by Puff Puff Dev. No payment, no food."
- No names, emails, phone numbers or free text. Only choices from the menu.
- 10 bowls an order, 30 orders a kitchen, 10 new kitchens a minute per visitor address, 20 open screens a kitchen.
- Kitchen code: 32 lowercase hex characters (128 random bits). Deleted 24 hours after opening.
- The server owns menu, prices, totals and steps. Prices are whole dollars: Tonkotsu 14, Spicy Miso 13, Veggie Shoyu 12; extras Soft egg 2, Extra noodles 3, Nori 1, Chilli oil 1.
- WCAG AA, keyboard use, 44px targets, reduced motion, strict security headers. `/k/*` is `noindex`.
- Nothing is pushed or published without the owner's yes.

## Review Focus

- The phone sleeps and wakes: it reconnects by itself and shows the current step (Task 3).
- The connection drops while an order is being sent: the order is sent again with the same id and placed once (Tasks 1 and 3).
- The kitchen is deleted while a page is open: a plain message and a way to open a new one, no endless reconnecting (Tasks 2 and 3).
- A socket sends rubbish, binary or huge messages: refused and closed, other screens unaffected (Task 2).
- The phone's clock is wrong: waiting times still use the server's clock (Tasks 3 and 5).

## Files

- `shared/menu.ts`, `shared/kitchen.ts`, `shared/protocol.ts`: menu, rules, messages.
- `worker/index.ts`, `worker/kitchen.ts`: routes and the Durable Object.
- `src/live/`: connection and `useKitchen`. `src/screens/`: Start, Shop, Status, Kitchen. `src/App.tsx`: paths and layout.
- `public/_headers`, `e2e/`, config files, `README.md`, `THIRD_PARTY.md`.

### Task 1: Rules and messages

**Files:** Create project config, `shared/*.ts`; Test `shared/*.test.ts`

**Interfaces — Produces:**
- `DISHES`, `EXTRAS`, types `DishId`, `ExtraId`, `formatPrice(dollars): string`
- `type Step = 'received' | 'cooking' | 'ready' | 'collected'`; `STEPS: readonly Step[]`
- `Line {dish, extras, quantity}`; `Order {id, number, lines, total, step, placedAt, changedAt}`
- `lineTotal(line)`, `orderTotal(lines)`, `bowlCount(lines)`
- `placeOrder(orders, id, lines, now): {ok: true, orders, order} | {ok: false, reason}`; `advanceOrder(orders, number, from, now)` with the same result shape
- `sales(orders): {total, bowls, bestSeller: DishId | null}`
- `Reason = 'too-many-bowls' | 'kitchen-full' | 'out-of-date'`
- `ClientMessage = {type: 'place', id, lines} | {type: 'advance', number, from}`; `parseClientMessage(raw: unknown): ClientMessage | null`
- `ServerMessage = {type: 'state', orders, now, closesAt} | {type: 'refused', reason, id?}`; `CLOSED_CODE = 4404`; `isCode(text): boolean`

- [ ] Failing tests: Tonkotsu with egg ×2 totals 32; 10 bowls allowed, 11 refused; the same id twice returns the first order and adds none, even when the kitchen is full; order 31 refused; steps move one at a time; advancing from an old step is `out-of-date`; a collected order cannot move; sales and best seller count only placed orders; best seller of none is null; parser rejects unknown dishes and extras, repeated extras, quantity 0, 1.5, 11 and "2", empty lines, bad ids, extra fields such as `total`, non-text and text over 4,000 characters.
- [ ] Run, see them fail. Implement. Run, see them pass. Commit.

### Task 2: Live server

**Files:** Create `wrangler.jsonc`, `worker/index.ts`, `worker/kitchen.ts`; Test `worker/kitchen.test.ts`

**Interfaces — Consumes:** Task 1. **Produces:**
- `POST /api/kitchens` → 201 `{code}`; 429 over the limit; 403 for another origin
- `GET /api/kitchens/:code` → 200 `{closesAt}` or 404
- `GET /api/kitchens/:code/live` → WebSocket; 404 unknown, 426 without upgrade, 403 for another origin, 429 over 20 screens
- text `ping` is answered `pong` without waking the object

- [ ] Failing tests: codes are 32 hex and differ; unknown code is 404 and stores nothing; state arrives on connect; an order from one socket reaches two; the price comes from the server; the same id twice gives one order; every step reaches the other socket; two kitchens never see each other's orders; state survives eviction; the alarm is set for 24 hours, deletes everything and closes sockets with 4404; rubbish closes only that socket with 1008; another origin is refused; responses carry `Cache-Control: no-store`.
- [ ] Run, fail, implement, pass, commit.

### Task 3: Connection in the browser

**Files:** Create `src/live/connection.ts`, `src/live/useKitchen.ts`; Test beside them

**Interfaces — Produces:**
- `openConnection(code, onChange, deps?): {place(id, lines), advance(number, from), close()}`
- `Snapshot {status: 'connecting' | 'live' | 'lost' | 'closed' | 'busy', orders, clockOffset, closesAt, refusal}`
- `useKitchen(code): Snapshot & {place, advance}`

- [ ] Failing tests with a fake socket and timers: reconnects after 0.5, 1, 2, 4, then at most 8 seconds and at once on `online` or when the page becomes visible; an unconfirmed order is sent again after reconnecting and dropped once the state holds its id; 4404 or a 404 check gives `closed` and stops; 429 or 5xx gives `busy` and keeps trying slowly; no `pong` in 10 seconds counts as lost; `clockOffset` is server time minus local time.
- [ ] Run, fail, implement, pass, commit.

### Task 4: Shop and order status

**Files:** Create `src/screens/Shop.tsx`, `src/screens/Status.tsx`, `src/ui/Bowl.tsx`, styles; Test beside them

**Interfaces — Produces:** `Shop({orders, live, refusal, onPlace})`, `Status({order, onAgain})`

- [ ] Failing tests: choosing a bowl, extra and quantity changes the total; the basket never passes 10 bowls and says why; placing twice quickly calls `onPlace` with one id; the button waits while the connection is lost; a refusal is shown in words; Status names the current step in a live region and lists items and total; no inputs that take text exist.
- [ ] Run, fail, implement, pass, commit.

### Task 5: Kitchen, start page and layout

**Files:** Create `src/screens/Kitchen.tsx`, `src/screens/Start.tsx`, `src/ui/QrCode.tsx`, `src/App.tsx`, `src/main.tsx`; Test beside them

**Interfaces — Consumes:** Tasks 1, 3, 4. **Produces:** paths `/`, `/k/:code/order`, `/k/:code/kitchen`

- [ ] Failing tests: three columns with the right orders; each order has one button (Start cooking, Mark ready, Hand over); collected orders leave the board but count in sales; waiting time uses `clockOffset`; the QR code holds the full `/k/:code/order` address; `/` opens one kitchen and reuses it on reload; busy and closed messages have a way forward; a wide window shows two panels, a narrow one shows Shop and Kitchen tabs; the demo sentence is on every path.
- [ ] Run, fail, implement, pass, commit.

### Task 6: The built product, end to end

**Files:** Create `public/_headers`, `e2e/order.spec.ts`, `README.md`, `THIRD_PARTY.md`

- [ ] Playwright against the built app in `wrangler dev`: a computer window and a phone window; order on the phone, kitchen shows it within a second, all steps reach the phone; go offline and back; axe finds nothing on any screen; no sideways scroll at 320px; targets at least 44px; no console errors or CSP reports; headers and `noindex` present; the start page's first load stays under 150 KB compressed.
- [ ] Look at real screenshots of every screen on both sizes and fix what looks wrong.
- [ ] Full suite, lint, types and build green. Commit. Fresh whole-branch review, one fix pass, then ask the owner before publishing.
