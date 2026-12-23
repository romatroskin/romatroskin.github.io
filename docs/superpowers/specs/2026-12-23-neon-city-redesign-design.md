# Neon City: puffpuff.dev redesign

Status: approved by owner 2026-12-23

Items marked **(call)** were decided by Claude, not by the owner, and are open to correction.

## Intent

Puff Puff Dev used to build Flutter mobile apps. It now builds full-stack apps and websites for businesses. The current page is out of date in both message and look.

What the owner asked for:

- A modern page, animated "like a movie scene with camera moving", in a cyberpunk sci-fi style.
- "The business owner has to want to work with us from first seconds."
- "When they scroll it should definitely show all the best we can do."

## Goals

1. Within the first few seconds a business owner understands the offer and wants to talk.
2. Scrolling demonstrates each capability by doing it, not by describing it.
3. A way to start a project is always one click away.
4. The link preview card matches the page.

## Non-goals

- Blog, CMS, multiple pages, booking widget, a backend of our own.
- Real case studies in this version. None have been supplied. Leave a clean place to add them.
- React 19 / Vite major upgrades.
- Sound **(call)**: autoplay is blocked and startles people at work.

## Anti-goals

It has failed, even if it works, if:

- a visitor waits on a loading screen before reading the headline;
- it impresses but leaves an owner unsure what is being sold;
- scrolling feels hijacked, stuck or sickening;
- it stutters or overheats a normal phone;
- it invents clients, testimonials, results or statistics, or a demo could be mistaken for a real client.

## Approaches considered

1. **Real-time 3D city (picked).** Three.js inside the existing React site; camera follows scroll; screens are usable. Strongest proof of skill. Costs the most tuning and needs a lighter phone version.
2. **Pre-rendered film scrubbed by scroll.** Most film-like, but heavy, not interactive, needs footage, and must be re-rendered for each change.
3. **Layered 2D parallax.** Lightest, but the camera cannot fly through anything, so it misses the request.

The owner said to pick the best way; 1 was the recommendation.

## The film

One fictional order travels through the whole film, so the visitor sees a complete business system working. The order's glowing signal is the visual thread the camera follows.

The fictional shop is **"Kumo Ramen" (call)**, a ramen bar taking online orders: it suits a neon street and any owner understands it instantly. Every interactive demo carries a visible "Demo" label.

| # | Stop | Picture | Copy (draft, **call**) | Interaction |
|---|---|---|---|---|
| 1 | City | Night, light rain, neon, wet reflections. Camera already gliding forward between towers with lit product screens. | H1: "We build the software your business runs on." Sub: "Websites, web apps and mobile apps, designed, built and launched by one team." Buttons: "Start a project", "See what we build" | Slight camera response to pointer |
| 2 | Storefront | Camera drops to the shop's screen on the street | "Websites and shops that sell." | Add a dish, place the order |
| 3 | Inside the tower | Through the glass into a server hall; the order runs through labelled nodes: API, payment, database, kitchen | "The engine behind it." Backend, data, payments, integrations | None required; order animates |
| 4 | Control room | Holographic dashboard; the order arrives | "Tools that run the day for you." Dashboards, internal tools, automation | Mark the order ready; numbers and chart update |
| 5 | Street level | A phone in the rain; it lights up with the order status | "In your customers' pockets." iOS and Android apps, Flutter | Tap the notification to open the order |
| 6 | Rooftop | Camera rises above the clouds; first sunrise light | "Let's build yours." One line on what happens next, then the form | Contact form, GitHub and LinkedIn links |

Demo rules:

- No demo is required to continue. If the visitor scrolls past without ordering, a default order is placed automatically and the story still works.
- What the visitor chose at stop 2 appears at stops 3, 4 and 5.
- Everything is local to the page. No payment fields, no personal data, nothing sent.
- Demo screens are real HTML, usable by keyboard and screen reader, not text painted into the 3D canvas.
- On desktop the screens are fixed in perspective onto the shop, hologram and phone, and move with the camera **(call)**. On phones, and in the still version, the same demo components appear as flat, full-width panels. This is proven on stop 2 before stops 4 and 5 are built.
- Scrolling back and re-ordering replaces the order everywhere. Arriving by link past stop 2 uses the default order. Skipping "mark ready" still lets the phone show a finished order. **(call)**

"How we work together" was mentioned in conversation as part of the journey. It becomes a short three-step strip at stop 6 above the form **(call)**: "Tell us the problem. See a working first version. Launch and keep improving." No timescales or prices are promised.

## Look

- Near-black blue night, with two neon signal colours: cyan and magenta. Warm amber is reserved for the order's signal and the main button, so the eye always finds them. Sunrise at stop 6 is the only time warmth fills the screen. **(call)**
- Film language: letterbox-like framing on section changes, depth haze, bloom, light grain. Restraint on glitch effects: text must always be easy to read.
- Type: a wide, characterful display face for headlines with a clean readable text face; self-hosted. No all-over monospace "hacker" styling.
- Keep the existing Puff Puff logo mark. A soft smoke or steam motif (street vents, ramen steam) nods to the name.
- Dark only. The theme toggle is removed, because the film is set at night. **(call)**

## Camera and scrolling

- Native page scrolling. Scroll position sets the camera's place on one continuous path, smoothed so it feels weighty. No wheel interception, no forced snapping.
- The camera eases almost to rest at each stop so content can be read and used, and moves fast between stops.
- Little or no camera roll, and no sudden acceleration.
- Header links and "Start a project" travel to their stop; jumps longer than one stop cut through a brief fade rather than rushing the whole path.
- Header: logo, "What we build" (stop 2), "How it works" (stop 3), "Contact" (stop 6), and a persistent "Start a project" button that goes to the form. Each stop has a URL hash that can be linked to.

## Constraints

- React 18, TypeScript, Vite, static hosting at `puffpuff.dev`. Currently GitHub Pages; a move to Cloudflare is being decided separately. The build stays a plain static `dist/` folder that works on either.
- React Three Fiber v8 with drei v9 (these match React 18). Other libraries are the builder's choice.
- City geometry is generated in code from instanced shapes; no large downloaded models. Any third-party asset must have a licence allowing commercial use, recorded in the repo.
- Keep the working Formspree form (ID `xwvqgrdl`), its validation, and the GitHub/LinkedIn links.

Performance targets:

- Headline and main button are in the delivered HTML, visible before the 3D code loads. The 3D code loads separately and fades in behind them.
- Largest Contentful Paint under 2.5s and layout shift under 0.1 on simulated mobile.
- About 60fps on a recent laptop, at least 30fps on a mid-range phone.
- 3D code and assets under 1 MB compressed in total.
- Rendering pauses when the tab is hidden.
- Phone smoothness blocks launch **(call)**. Stops 1 and 2 are built first and tried on the owner's own phone; if they stutter, effects are cut before the other stops are built.

## Versions of the experience

| Visitor | Gets |
|---|---|
| Capable desktop | Full city, reflections, bloom, rain |
| Phone / weaker device | Same path and stops; fewer buildings, no real reflections, reduced effects, lower resolution. Quality steps down automatically if frames drop |
| Reduced motion, no WebGL, or 3D failure | A still picture for each stop, same copy, same working demos, same form. No camera travel |
| JavaScript off | Headline, services copy and link to GitHub/LinkedIn |

Accessibility: every stop is a real section with a heading, in reading order; WCAG AA contrast over the moving scene (use backing panels where needed); visible focus; touch targets at least 44px; the canvas is hidden from assistive technology.

## Words and metadata

- All Flutter-only positioning is replaced on the page, in page metadata, structured data, manifest, README and CLAUDE.md. Flutter remains as the mobile capability.
- Title: "Puff Puff Dev | Websites, web apps and mobile apps for business". Description follows the hero copy.
- `og-image.png` is remade at 1200×630 from the finished opening shot with the hero headline.
- GitHub links are standardised on `github.com/puffpuffdev`, including structured data, which currently points at a personal profile. **(call)**
- English only.

## Replacing the old site

Waves, Perlin noise, the parallax layout, theme toggle, performance badge and their tests and unused dependencies are removed. Error boundary, skip link, form logic, reduced-motion handling and web-vitals monitoring are kept where useful.

Work happens on a branch. The live site changes only when the owner approves a local preview, because any push to `main` deploys.

## Done when

- All six stops work by scroll, header links, keyboard and touch on desktop and phone sizes.
- The order chosen at stop 2 is seen at 3, 4 and 5, and the default order works when skipped.
- The reduced-motion and no-WebGL versions are complete and usable.
- Automated tests cover the order story, scroll-to-stop mapping, fallback choice, form and accessibility; build and lint pass.
- Performance targets are measured and reported, including any that are missed.
- The owner has seen it running and approved it.

## Left to the builder

Exact path, building shapes, shaders, effects, fonts, menu items and demo screen layouts, smoothing, quality thresholds, file structure, state handling and test design.
