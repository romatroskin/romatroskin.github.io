# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm ci --legacy-peer-deps  # Install
npm run dev                # Development server
npm test -- --run          # Unit and accessibility tests
npm run lint               # ESLint
npm run build              # Type check, build and prerender into dist/
npm run test:dist          # Check the built files
npm run test:live          # Check the live site (SITE=https://... for another copy)
```

Publishing and going back are described in `docs/launch.md`. Pushing to `main` publishes to puffpuff.dev once the checks pass.

## Architecture

One page for Puff Puff Dev: websites, web apps and mobile apps for business. React 18, TypeScript, Vite, React Three Fiber v8.

- `src/film`: `FilmProvider` turns native scroll into a film position from 0 to 6, read per frame through `positionRef` so it never re-renders. `PinnedPanel` lays a demo over its 3D screen with a CSS homography; `quads.ts` carries the corners from the scene.
- `src/stops`: the seven sections. English titles are in `src/film/stops.ts`.
- `src/text`: every word on the home page, in English (`en.ts`) and Spanish (`es.ts`). Components read them with `useText()`. `/` and `/es/` are the same app; the page's `lang` picks the words.
- `src/order`: one fictional order shared by every demo in `src/demos`.
- `src/experience`: picks `still`, `lite` or `full`. `Backdrop` lazy-loads the scene, retries after a failure, and falls back to `public/stills`.
- `src/scene`: `cityPlan.ts` places everything, `cameraPath.ts` moves the camera, `set/` draws it, `quality.ts` sets and lowers quality. The ramen shop is modeled and lit in Blender: `render/street.py` builds it, then `render/bake.py`, `render/maps.py` and `render/pack.mjs` write `public/city/kumo` and `kumo.json`. The other shops and the car come from `render/shops.py` the same way, into `public/city/street` and `neighbors.json`. The towers are built in `towerParts.ts` from four kinds of wall; `towerLook.ts` lights them from the wall and room pictures of `render/towers.py`, and `render/roofs.py` makes the roof equipment (both into `public/city/towers`). `render/hall.py` makes the data hall inside the big tower. `render/shapes.mjs` packs every shape file and `shape.ts` opens it. `scripts/screens.mjs` photographs the dashboard and phone demos for their big screens on phones; run it after changing either demo. `relief.ts` adds live glints from the lamps in `lights.ts`.

The other `*.html` files in the root, and their Spanish versions in `es/` (except `es/index.html`, the Spanish home page), are plain pages without scripts, styled by `src/work/work.css`. `src/work/pages.json` pairs each English address with its Spanish one; the build, the checks and the links between languages all read it. `vite.config.ts` fills in shared parts from `src/work/parts`. A new page goes in `pages.json` and in `public/sitemap.xml`. Change both languages together, and write prices in Spanish with "USD". `kumo-ramen.html` is about our own demo app at ramen.puffpuff.dev: measure again before changing its figures. `ovel-watch.html` is about our own product film at watch.puffpuff.dev, which lives in its own repository; `src/demos/WatchFilm.tsx` plays 44 of its pictures (`public/watch`) as the visitor scrolls. The owner approved the prices on those pages, so ask before changing them. Use US English.

The HTML is prerendered (`scripts/prerender.mjs`), so components must render without `window` and match on hydration.

## Rules

- Amber (`--amber`) is only for the order's signal, the main button and the lit window in the logo.
- The logo is `public/logo.svg`. After changing it, run `scripts/brand.mjs` to redraw the icons and share cards.
- Every demo is labelled "Demo", asks for nothing personal and makes no requests. Never invent clients, reviews or figures.
- Text over the scene needs a backing panel that keeps WCAG AA contrast. Touch targets are at least 44px.
- `cameraPath.test.ts` guards against jumps, collisions and badly framed screens. Run it after moving anything.
- Third-party assets go in `THIRD_PARTY.md`.
