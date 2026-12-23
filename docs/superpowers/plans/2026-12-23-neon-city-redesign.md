# Neon City Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the Flutter-only wave page with a scroll-driven 3D neon city in which one demo order shows everything Puff Puff Dev can build.

**Architecture:** The page is complete, prerendered HTML first: six real sections with working demos over a still picture. A lazily loaded React Three Fiber canvas then fades in behind it, with its camera driven by native scroll. On desktop the in-flow demo panels are pinned to 3D screens with a CSS `matrix3d` homography, so one set of demo components serves every version and reading order never changes.

**Tech Stack:** React 18, TypeScript, Vite 5, three 0.170, @react-three/fiber 8.18, @react-three/drei 9.122, @react-three/postprocessing 2.19, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-23-neon-city-redesign-design.md`

## Global Constraints

- React 18 and Vite 5 stay. Output is a plain static `dist/`.
- Work on branch `redesign/neon-city`. Never push to `main`: that deploys. Stage only the files a task names; the working tree has unrelated `.claude*`, `.swarm` and `.mcp.json` changes.
- Native scrolling only: no wheel interception, no snapping.
- Demos: visible "Demo" label, no payment or personal data fields, no network requests.
- No invented clients, results or statistics. Dark only. No sound. English only.
- 3D code and assets under 1 MB compressed. LCP < 2.5s, CLS < 0.1 on simulated mobile. ~60fps laptop, at least 30fps on a mid-range phone.
- WCAG AA contrast, touch targets at least 44px, canvas `aria-hidden="true"`.
- Formspree ID `xwvqgrdl`. Social links `https://github.com/puffpuffdev`, `https://linkedin.com/company/puffpuffdev`.
- Fonts are self-hosted; asset licences recorded in `THIRD_PARTY.md`.
- Colours: night `#05060f`, panel `#0b0f1e`, text `#eef3ff`, muted `#a9b4cf`, cyan `#28e7ff`, magenta `#ff3d9a`, amber `#ffb347` (order signal and main button only, with `#05060f` text).

## Review Focus

1. Opening a deep link such as `/#control-room` with no order placed: the default order is shown, not an empty dashboard (Task 1).
2. A phone's address bar resizing the viewport mid-scroll: the camera and page do not jump (Task 2).
3. The keyboard opening on the contact form at 320px: fields stay visible and the page does not leave the stop (Task 5).
4. The WebGL context being lost, or the 3D chunk failing to download: the still version takes over with the visitor's order intact (Task 7).
5. Tabbing into a demo that is off screen: the page scrolls to it and the camera follows (Task 9).

## File Structure

```
src/order/order.ts            order data and pure transitions
src/order/OrderProvider.tsx   React context around it
src/film/stops.ts             stop ids, labels, copy, hashes
src/film/filmMath.ts          scroll -> film position; homography
src/film/FilmProvider.tsx     measures stops, tracks scroll, goToStop
src/stops/*.tsx               one section component per stop
src/demos/*.tsx               Storefront, Engine, ControlRoom, Phone
src/scene/CityCanvas.tsx      lazy default export; everything 3D lives below it
src/scene/{cameraPath,quality}.ts, src/scene/set/*.tsx
src/experience/useExperience.ts   'still' | 'lite' | 'full'
src/entry-server.tsx, scripts/prerender.mjs
```

---

### Task 1: The order story

**Files:** Create `src/order/order.ts`, `src/order/OrderProvider.tsx`; Test `src/order/order.test.ts`

**Interfaces — Produces:**
```ts
type DishId = 'tonkotsu' | 'miso' | 'shoyu'
type OrderStatus = 'cooking' | 'ready'
interface Order { number: number; items: DishId[]; status: OrderStatus; isDefault: boolean }
const DISHES: Record<DishId, { name: string; price: number }>
//   Tonkotsu 14, Spicy Miso 13, Veggie Shoyu 12 (US dollars)
const DEFAULT_ORDER: Order          // number 1042, ['tonkotsu'], 'cooking', isDefault true
function placeOrder(prev: Order, items: DishId[]): Order
function markReady(order: Order): Order
function orderTotal(order: Order): number
function useOrder(): { order: Order; place(items: DishId[]): void; markReady(): void }
```

- [ ] **Step 1: Write failing tests**
```ts
it('starts with a usable default order', () => { expect(DEFAULT_ORDER.items).toEqual(['tonkotsu']); expect(DEFAULT_ORDER.isDefault).toBe(true) })
it('replaces the order and resets status', () => {
  const o = placeOrder(markReady(DEFAULT_ORDER), ['miso', 'shoyu'])
  expect(o).toEqual({ number: 1043, items: ['miso', 'shoyu'], status: 'cooking', isDefault: false })
  expect(orderTotal(o)).toBe(25) })
it('ignores an empty basket', () => expect(placeOrder(DEFAULT_ORDER, [])).toBe(DEFAULT_ORDER))
it('marking ready twice changes nothing', () => { const r = markReady(DEFAULT_ORDER); expect(markReady(r)).toBe(r) })
```
- [ ] **Step 2:** `npx vitest run src/order` — expect FAIL (module missing).
- [ ] **Step 3:** Implement the signatures; the provider is `useReducer` over the pure functions, state in memory only.
- [ ] **Step 4:** Run again — expect PASS.
- [ ] **Step 5:** Commit `feat: add demo order story`.

### Task 2: Stops and film maths

**Files:** Create `src/film/stops.ts`, `src/film/filmMath.ts`, `src/film/FilmProvider.tsx`; Test `src/film/filmMath.test.ts`, `src/film/FilmProvider.test.tsx`

**Interfaces — Produces:**
```ts
type StopId = 'city' | 'storefront' | 'engine' | 'control-room' | 'phone' | 'contact'
const STOPS: { id: StopId; title: string; body: string }[]      // copy from the spec table; order as listed
function progressFromScroll(scrollY: number, anchors: number[]): number   // 0..5, linear between anchors, clamped
function filmPosition(u: number): number                                  // eased 0..5
function homography(w: number, h: number, quad: [Pt, Pt, Pt, Pt]): string // CSS matrix3d; quad = TL,TR,BR,BL
function useFilm(): { positionRef: RefObject<number>; activeStop: StopId; goToStop(id: StopId): void; registerStop(id: StopId, el: HTMLElement | null): void }
```

- [ ] **Step 1: Write failing tests**
```ts
it('maps anchors to whole stops', () => { const a=[0,1000,2500,3000,4000,5000]; expect(progressFromScroll(2500,a)).toBe(2); expect(progressFromScroll(1750,a)).toBe(1.5); expect(progressFromScroll(-50,a)).toBe(0); expect(progressFromScroll(9999,a)).toBe(5) })
it('rests at stops and never goes backwards', () => { expect(filmPosition(2)).toBe(2); expect(filmPosition(2.2)-2).toBeLessThan(0.03); let p=-1; for(let u=0;u<=5;u+=0.01){const v=filmPosition(u); expect(v).toBeGreaterThanOrEqual(p); p=v} })
it('is identity for a matching rectangle', () => { /* parse matrix3d; map all 4 corners of 200x100 to themselves within 1e-6 */ })
it('maps panel corners onto the quad', () => { /* quad (10,20)(210,0)(220,130)(0,110); each corner within 1e-6 after perspective divide */ })
it('does not move on a height-only resize under 160px', () => { /* fire resize 800->720 with same width; positionRef unchanged, anchors not re-measured */ })
it('goToStop scrolls to the anchor, updates the hash and focuses the heading', () => {})
```
Fill the three commented bodies exactly as their comments state; for the last, assert `scrollTo` receives the anchor, `location.hash` is `#engine`, and the heading has focus.
- [ ] **Step 2:** `npx vitest run src/film` — expect FAIL.
- [ ] **Step 3:** Implement. `filmPosition` for fraction `f` of a leg: `f<.25 → .02*f/.25`; `f>.75 → 1-.02*(1-f)/.25`; otherwise `.02+.96*smoothstep((f-.25)/.5)`. `positionRef` is written on `scroll` (passive) and never triggers a render; only `activeStop` does. `goToStop`: adjacent stop uses smooth scrolling; farther fades a full-screen night overlay in for 180ms, jumps, fades out. Reduced motion always jumps with no fade. Honour the hash on load.
- [ ] **Step 4:** Run — expect PASS.
- [ ] **Step 5:** Commit `feat: add stops and scroll film maths`.

### Task 3: New page shell, old site removed

**Files:** Create `src/stops/Stop.tsx`, `src/stops/{City,Storefront,Engine,ControlRoom,Phone,Contact}Stop.tsx`, `src/stops/stops.module.css`, `public/fonts/`, `THIRD_PARTY.md`. Rewrite `src/App.tsx`, `src/App.css`, `src/index.css`, `src/styles/{tokens,themes,typography,print}.css`, `src/setupTests.ts`, `src/components/ui/Header/*`. Test `src/App.test.tsx`, `Header.test.tsx`. Delete `src/components/animation/`, `ThemeToggle/`, `PerformanceIndicator/`, `WaveAnimationFallback.tsx`, Hero/Services/About sections, `src/styles/utilities.css`, hooks `useAdaptiveFrameRate`, `useAnimationFrame`, `usePerlinNoise`, `useScrollSpy`, `useTheme` with their tests, and `utils/storage` if unreferenced.

**Interfaces — Consumes:** Tasks 1–2. **Produces:** `<Stop id: StopId children>` — `<section id aria-labelledby>`, heading `tabIndex={-1}`, registered with `useFilm`. Header calls `goToStop`.

- [ ] **Step 1: Write failing tests:** exactly one `h1`, "We build the software your business runs on."; six regions in `STOPS` order; header links "What we build" → storefront, "How it works" → engine, "Contact" → contact; "Start a project" in header and hero → contact; no text matching /Craft Applications Workshop|Dreams Take Shape/; mobile menu opens, traps focus, closes on Escape; axe has no violations.
- [ ] **Step 2:** `npx vitest run src/App.test.tsx src/components/ui` — expect FAIL.
- [ ] **Step 3:** Build it. Stops are `min-height: 200svh` with a sticky 100svh inner on wide screens; taller content on phones flows normally. The text panel gets a translucent backing. Display face Unbounded, text face Inter, both OFL, Latin subset woff2, `font-display: swap`, display face preloaded. Logo from `public/dp_white.svg` (not the remote GitHub URL). Remove packages `react-spring`, `@react-spring/web`, `@react-spring/parallax`, `usehooks-ts`.
- [ ] **Step 4:** `npm test -- --run && npm run lint && npm run build` — expect all pass.
- [ ] **Step 5:** Commit `feat: replace wave site with six-stop shell`.

### Task 4: Working demos

**Files:** Create `src/demos/{Storefront,Engine,ControlRoom,Phone}.tsx`, `demos.module.css`; Test `src/demos/demos.test.tsx`; Modify the matching stops

**Interfaces — Consumes:** `useOrder`. **Produces:** four prop-less components, each a fixed design size on wide screens (Storefront 720×460, ControlRoom 860×500, Phone 320×640) and fluid below 900px.

- [ ] **Step 1: Write failing tests** (render all four in one `OrderProvider`): adding Spicy Miso and placing the order shows "Spicy Miso" and "#1043" in Engine, ControlRoom and Phone; with no action all show "#1042" and Tonkotsu; "Place order" is disabled while the basket is empty; "Mark ready" changes Phone to "Your order is ready" and raises the dashboard's completed count by 1; tapping the phone notification opens order details; each demo shows "Demo"; no `input` of type email, tel or password exists; status changes are in an `aria-live="polite"` region; axe has no violations.
- [ ] **Step 2:** `npx vitest run src/demos` — expect FAIL.
- [ ] **Step 3:** Build them. Shop name "Kumo Ramen". Engine nodes in order: Website, API, Payment, Database, Kitchen; the signal animates by CSS and is static under reduced motion. Dashboard has an order list, three figures and one SVG bar chart by hour, derived from fixed sample data plus the live order.
- [ ] **Step 4:** Run — expect PASS. **Step 5:** Commit `feat: add connected product demos`.

### Task 5: Contact stop

**Files:** Move `ContactSection.tsx` and its test to `src/stops/ContactStop.tsx` / `.test.tsx`; restyle

- [ ] **Step 1:** Keep all existing form tests; add: the three steps "Tell us the problem.", "See a working first version.", "Launch and keep improving." precede the form; a failed submission shows an `role="alert"` message, keeps the typed values and offers retry; focusing a field never calls `goToStop` or changes the hash.
- [ ] **Step 2:** `npx vitest run src/stops` — new tests FAIL. **Step 3:** Implement; inputs are at least 16px so iOS does not zoom. Replace `react-social-icons` with two inline SVG links and remove the package.
- [ ] **Step 4:** Run — PASS. **Step 5:** Commit `feat: rebuild contact stop`.

### Task 6: Prerendered HTML and metadata

**Files:** Create `src/entry-server.tsx` (`render(): string`), `scripts/prerender.mjs`, `scripts/prerender.test.mjs`; Modify `src/main.tsx` (hydrate when `#root` has children), `index.html`, `package.json`, `public/manifest.webmanifest`, `StructuredData.tsx`, `src/performance/vitals.ts`

- [ ] **Step 1: Write failing test** reading `dist/index.html`: contains the h1, all six headings and both social URLs without JavaScript; title is "Puff Puff Dev | Websites, web apps and mobile apps for business"; no theme script; structured data `sameAs` lists the two brand URLs.
- [ ] **Step 2:** Run after `npm run build` — FAIL. **Step 3:** Build script becomes `tsc -b && vite build && vite build --ssr src/entry-server.tsx --outDir dist-ssr && node scripts/prerender.mjs`; prerender then refreshes `index.html.br` and `.gz` and removes `dist-ssr`. Exclude this test from the default run; add `npm run test:dist`. Production vitals no longer post to `/analytics`, which does not exist.
- [ ] **Step 4:** `npm run build && npm run test:dist` — PASS, and `npm run preview` shows no hydration warnings. **Step 5:** Commit `feat: prerender page and update metadata`.

### Task 7: Choosing and protecting the experience

**Files:** Create `src/experience/useExperience.ts`, `src/experience/Backdrop.tsx`, `src/scene/CityCanvas.tsx` (night fog only for now); Test `src/experience/experience.test.tsx`

**Interfaces — Produces:** `type Experience = 'still' | 'lite' | 'full'`; `chooseExperience(env: { reducedMotion: boolean; webgl2: boolean; coarsePointer: boolean; width: number; saveData: boolean }): Experience`; `<Backdrop>` renders the still for the active stop and, above it, the lazy canvas.

- [ ] **Step 1: Write failing tests:** reduced motion, no WebGL2 or save-data → `still`; coarse pointer or width < 900 → `lite`; otherwise `full`; server render is `still`; a rejected chunk import and a `webglcontextlost` event each leave the still visible and a previously placed order intact; the canvas wrapper is `aria-hidden`.
- [ ] **Step 2:** Run — FAIL. **Step 3:** `npm i three@0.170.0 @react-three/fiber@8.18.0 @react-three/drei@9.122.0 @react-three/postprocessing@2.19.1 && npm i -D @types/three@0.170.0`. Import the canvas after first paint via `requestIdleCallback` (`setTimeout` fallback); fade in over 800ms after its first frame. `frameloop` is `never` while the tab is hidden.
- [ ] **Step 4:** Run — PASS; the build shows three.js only in a separate chunk. **Step 5:** Commit `feat: load 3D layer safely`.

### Task 8: Stop 1, the flying city

**Files:** Create `src/scene/cameraPath.ts`, `src/scene/quality.ts`, `src/scene/set/{Towers,Street,Rain,Signal,Effects}.tsx`; Test `src/scene/cameraPath.test.ts`

**Interfaces — Produces:** `cameraAt(position: number, aspect: number): { eye: Vector3; target: Vector3; fov: number }`; `QUALITY: Record<'lite' | 'full', { towers: number; rain: number; dpr: number; reflections: boolean; bloom: boolean }>` — lite `{180, 400, 1.25, false, false}`, full `{600, 2500, 1.75, true, true}`.

- [ ] **Step 1: Write failing tests:** over 0..5 in steps of 0.005 the camera never moves more than 1.5% of path length per step, stays above y=1, and is outside every tower's bounding box; roll is always 0; portrait aspect gets a wider fov than landscape.
- [ ] **Step 2:** Run — FAIL. **Step 3:** Build with instanced boxes, a seeded generator (same city every visit), window and product-screen textures drawn at runtime, additive neon strips, instanced rain, fog, street steam, and the amber signal leading the camera. Damp towards `cameraAt(positionRef.current)`, with a slow idle drift at stop 1 and pointer parallax up to 0.3 units on fine pointers only.
- [ ] **Step 4:** Tests PASS. Look at it in the browser at 1440×900 and 390×844: headline readable, no pop-in, no flicker. **Step 5:** Commit `feat: add neon city and camera`.

### Task 9: Stop 2, a usable screen in the world

**Files:** Create `src/scene/ScreenAnchor.tsx`, `src/scene/set/Shop.tsx`, `src/film/PinnedPanel.tsx`; Test `src/film/PinnedPanel.test.tsx`

**Interfaces — Consumes:** `homography`. **Produces:** `<ScreenAnchor stop: StopId width height position rotation>` projects its four corners each frame into a shared `quads: Map<StopId, Quad>`; `<PinnedPanel stop: StopId>` wraps a demo and applies the transform in `full` only.

- [ ] **Step 1: Write failing tests:** with a quad in `full`, the panel has a `matrix3d` transform; in `lite` and `still` it has none; when its stop is more than 0.5 away it is invisible and ignores the pointer but remains focusable; focusing a control inside it brings its stop into view.
- [ ] **Step 2:** Run — FAIL. **Step 3:** Implement. The resting view faces the screen within 6 degrees, so text stays sharp and hit areas stay at least 44px.
- [ ] **Step 4:** Tests PASS. In a browser, place an order by mouse and by keyboard. **Step 5:** Commit `feat: pin live demos to 3D screens`.

### GATE: owner's phone

- [ ] Run `npm run build && npx vite preview --host` and give the owner the local network address. Ask them to scroll stops 1 and 2 on their phone. Record device and average fps from a `?fps` overlay. Below 30fps, or if it feels wrong: reduce `QUALITY.lite` and repeat. **Do not start Task 10 until the owner says yes.**

### Task 10: Stops 3 and 4

**Files:** Create `src/scene/set/{ServerHall,ControlRoom}.tsx`; Modify `cameraPath.ts`

- [ ] **Step 1:** Extend the camera tests to cover passing through the tower glass opening (the only permitted crossing) and both anchors facing within 6 degrees. Run — FAIL.
- [ ] **Step 2:** Build the hall: five labelled racks lit in turn by the signal; and the control room: hologram frame on `ScreenAnchor stop="control-room"`. Engine's HTML panel is flat in every version; the 3D racks are scenery. Only the current and neighbouring sets are mounted.
- [ ] **Step 3:** Tests PASS; check both sizes in a browser. **Step 4:** Commit `feat: add server hall and control room`.

### Task 11: Stops 5 and 6

**Files:** Create `src/scene/set/{RainPhone,Sunrise}.tsx`; Modify `cameraPath.ts`, `Effects.tsx`

- [ ] **Step 1:** Extend camera tests to the full path. Run — FAIL.
- [ ] **Step 2:** Build the phone on `ScreenAnchor stop="phone"`, glowing amber when the order becomes ready; then the climb through cloud to a sunrise that blends sky, fog and light between positions 4.4 and 5. Rain ends below the clouds.
- [ ] **Step 3:** Tests PASS; form text meets AA against the brightest sunrise frame. **Step 4:** Commit `feat: add phone and sunrise finale`.

### Task 12: Performance and quality steps

**Files:** Modify `src/scene/quality.ts`, `CityCanvas.tsx`; Test `src/scene/quality.test.ts`

**Interfaces — Produces:** `nextQuality(current: number, avgFps: number): number` — levels 0 (best) to 3.

- [ ] **Step 1: Write failing tests:** under 45fps on `full` or 30 on `lite` steps down one level; never steps up in a session; never passes 3. Run — FAIL.
- [ ] **Step 2:** Implement over 2-second windows, ignoring the first 3 seconds and any time hidden. Levels drop, in order: bloom and reflections, pixel ratio to 1, half the rain and far towers.
- [ ] **Step 3:** Run Lighthouse mobile three times on the preview build and take the median; total the compressed 3D chunks. Fix misses against Global Constraints; report any that remain. **Step 4:** Commit `perf: adapt scene quality`.

### Task 13: Stills, share card and docs

**Files:** Create `public/stills/{stopId}-{wide,tall}.webp` (12 files, at most 120 KB each), replace `public/og-image.png`; Modify `Backdrop.tsx`, `README.md`, `CLAUDE.md`, `.planning/PROJECT.md`

- [ ] **Step 1:** Capture each resting view from the finished scene at 1920×1080 and 1080×1920 without HTML. Preload only the first still for the matching screen shape. Make the 1200×630 card from stop 1 with the logo and headline.
- [ ] **Step 2:** Update docs to the new service, architecture and commands.
- [ ] **Step 3:** Check end to end at 1440×900, 768×1024, 390×844 and 320×568, and again with reduced motion and with WebGL disabled: scroll, header links, keyboard only, and one order through every stop.
- [ ] **Step 4:** `npm test -- --run && npm run lint && npm run build && npm run test:dist` — all pass. **Step 5:** Commit `docs: finish neon city redesign`. Ask the owner to approve the running preview.

### Task 14: Cloudflare launch

**Files:** Create `wrangler.jsonc`, `public/_headers`; Modify `.github/workflows/deploy.yml`, `README.md`

Requires: nameservers active on Cloudflare and the owner's approval of the preview.

- [ ] **Step 1:** Configure a static-assets-only Worker named `puffpuff-dev` serving `./dist`; `_headers` gives `/assets/*` and `/fonts/*` one-year immutable caching.
- [ ] **Step 2:** With the owner, connect the GitHub repo in Workers Builds: production branch `main`, build `npm ci --legacy-peer-deps && npm test -- --run && npm run build`, previews for other branches. Check the preview URL.
- [ ] **Step 3:** With explicit owner go-ahead: turn the GitHub Pages workflow into manual-only, merge, then attach `puffpuff.dev` and `www` (redirecting to the apex) to the Worker, replacing only the 8 GitHub A/AAAA records and the `www` CNAME.
- [ ] **Step 4:** Verify HTTPS on both names, a real form submission sent by the owner, the share card, and that MX, SPF, DKIM, DMARC, `send` and `resend._domainkey` still match the DNS recorded before the move. Rollback: restore those 9 records and run the Pages workflow by hand.
