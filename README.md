# Puff Puff Dev

![Build Status](https://github.com/romatroskin/romatroskin.github.io/actions/workflows/check.yml/badge.svg)

The website of Puff Puff Dev: websites, web apps and mobile apps for business.

**[puffpuff.dev](https://puffpuff.dev)**

Scrolling flies a camera through a neon city. The visitor orders ramen from a shop on the street, and the same order runs through the backend, reaches the kitchen dashboard and lands on a phone. The demos are real, usable interfaces. They are local to the page and send nothing.

## Run it

```bash
npm ci --legacy-peer-deps
npm run dev
```

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm test -- --run` | Unit and accessibility tests |
| `npm run lint` | ESLint |
| `npm run build` | Type check, build, then write the rendered page into `dist/index.html` |
| `npm run test:dist` | Checks the built files (run after a build) |
| `npm run test:live` | Checks the live site and its email records; `SITE=https://...` checks another copy |
| `npm run preview` | Serves the build |

Add `?fps` to the address to see the frame rate, the version running and any 3D failures.

## How it works

| Folder | Holds |
|---|---|
| `src/stops` | The six sections of the page, in reading order |
| `src/film` | Turns scroll into a camera position; pins demos onto 3D screens |
| `src/demos` | The shop, order journey, dashboard and phone |
| `src/order` | The one order that all the demos share |
| `src/experience` | Chooses what a visitor gets, and falls back if 3D fails |
| `src/scene` | The 3D city, loaded separately after the page has painted |

Visitors get one of three versions:

- **full**: 3D with demos fixed onto the city's screens, on larger windows with a mouse
- **lite**: the same flight with fewer effects, on phones and small windows
- **still**: a picture for each stop, when reduced motion or data saving is on, or 3D is unavailable

If frames drop, quality steps down by itself (`src/scene/quality.ts`).

The words on the page live in `src/film/stops.ts`. After changing the look of the city, remake `public/stills` and `public/og-image.png`.

## Publishing

Pushing to `main` publishes to [puffpuff.dev](https://puffpuff.dev) once the checks pass. Setup and going back: [docs/launch.md](docs/launch.md).

## Licence

MIT, see [LICENSE](LICENSE). Fonts are listed in [THIRD_PARTY.md](THIRD_PARTY.md).
