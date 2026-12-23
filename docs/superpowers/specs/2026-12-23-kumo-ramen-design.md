# Kumo Ramen: a working product to show

Status: approved by the owner on 23 December 2026. "(call)" marks a choice made by Claude, not the owner.

## Why

The site shows what we can build. A business owner also wants to see something that really works. There are no client projects to show yet, so we build our own product and say so. The owner chose the ramen shop.

**Success:** a business owner orders on their phone, sees the order land on the kitchen screen in front of them within a second, and understands without help that we could build this for them.

**It fails if** it looks like a real restaurant or a client's project, asks for personal details, or slows down or breaks puffpuff.dev.

## What a visitor does

1. On puffpuff.dev, the shop and dashboard stops get a link: "Try the full version".
2. `ramen.puffpuff.dev` opens. On a computer the kitchen screen is beside a QR code: "Scan to order from your phone". Ordering in the same window also works.
3. On the phone: choose bowls, extras and quantity, then place the order. Nothing is charged.
4. The kitchen screen shows the new order at once. Start cooking, mark ready, hand over.
5. The phone follows every step by itself: received, cooking, ready, collected.

On a phone alone, two tabs, Shop and Kitchen, let one person play both sides.

## Screens

- **Start:** one sentence, the QR code, "Order here instead".
- **Shop:** menu, bowl with extras, basket, order placed.
- **Order status:** the four steps, the items and the total.
- **Kitchen:** three columns (new, cooking, ready), waiting time per order, today's sales and best seller, counted only from orders really placed.

It looks like a warm, printed ramen menu, not like the neon city **(call)**. It shows we design for the client's brand, not ours. The bowls, cream and red from the current demo carry over.

## Rules

- Every screen says: "Demo by Puff Puff Dev. No payment, no food."
- No names, emails, phone numbers or free text anywhere. Only choices from the menu.
- Every visit gets its own private kitchen with a long random code. Visitors never see each other's orders.
- A kitchen and its orders are deleted 24 hours after it was opened.
- The server owns the menu, prices, totals and order steps. A browser cannot invent a price or skip a step.
- Limits: 10 bowls an order, 30 orders a kitchen, and a limit on new kitchens per visitor.
- A lost connection says so, reconnects, and shows the correct state again. Tapping twice places one order.
- Same bar as the main site: WCAG AA, keyboard use, 44px touch targets, reduced motion, strict security headers.
- Kitchens are kept out of search engines. The start page may be indexed.

## Approaches

1. **One small live server per visitor kitchen on Cloudflare (chosen).** A Worker with Durable Objects: each keeps one kitchen's orders and its live connections. Real live updates, private by design, same provider as the site. The code for the live part is specific to Cloudflare.
2. **Supabase.** Ordinary database with live updates, and familiar to many clients. Adds a second provider, access rules to get right, and an idle free project may be paused, which is bad for a showcase.
3. **Only in the browser.** No server, but the phone and the kitchen could not talk to each other. That is what the current demos already do.

## How it is built **(call)**

- Its own repository and its own Worker, `kumo-ramen`, so a mistake here cannot take down puffpuff.dev.
- React, TypeScript and Vite, as on the main site. No 3D: it must open instantly on an ordinary phone.
- One shared set of order rules in TypeScript, used by server and screens and tested on its own.
- Cloudflare's free plan. If its daily limits are passed, the demo shows a plain "too busy" message. Free limits stop with errors, not charges.

## Order of work

1. Order rules, server and live updates, tested.
2. Shop, order status and kitchen screens.
3. Publish at `ramen.puffpuff.dev`, check on real phones, then add the links on puffpuff.dev.
4. A case study page on puffpuff.dev: the idea, how it works, what we measured. Only real measurements, called "our own product".

## Not included

Payments, accounts, a menu editor, printing, push notifications, other languages, and the Flutter app. The app is the natural next project, using the same server.
