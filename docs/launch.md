# Launching on Cloudflare

The site is static files served by a Cloudflare Worker named `puffpuff-dev` (`wrangler.jsonc`). GitHub Pages stays available as the fallback.

Launched on 23 December 2026.

## Publishing

Push to `main`. Cloudflare installs, lints, tests, builds and checks the site, then publishes it. If a step fails, the live site stays as it was. Other branches are not published.

Wait a minute before running `npm run test:live`: new files take that long to reach every Cloudflare server, and some answer 404 until then.

The settings are in Cloudflare > Workers > `puffpuff-dev` > Settings > Builds:

| Setting | Value |
|---|---|
| Build command | `npm ci --legacy-peer-deps && npm run lint && npm test -- --run && npm run build && npm run test:dist` |
| Deploy command | `npx -y wrangler@4 deploy` |
| Variable | `SKIP_DEPENDENCY_INSTALL` = `1`, because the install needs `--legacy-peer-deps` |
| Preview builds | Off |

To publish by hand: `npm run build && npx wrangler@4 deploy`. Always build first, so nothing stray in `dist` is published.

To undo a bad release: Workers > `puffpuff-dev` > Deployments, and roll back to the previous version.

## How the domain is connected

1. SSL/TLS > Edge Certificates: an active certificate for `puffpuff.dev` and `*.puffpuff.dev`, and Always Use HTTPS on.
2. Rules > Redirect Rules: `http*://www.puffpuff.dev/*` to `https://puffpuff.dev/${2}`, 301.
3. Workers Routes: `puffpuff.dev/*` runs `puffpuff-dev`.
4. DNS > Records: the proxy (orange cloud) is on for these 9 records, and only these.

   | Type | Name | Value |
   |---|---|---|
   | A | `puffpuff.dev` | 185.199.108.153, 185.199.109.153, 185.199.110.153, 185.199.111.153 |
   | AAAA | `puffpuff.dev` | 2606:50c0:8000::153, 2606:50c0:8001::153, 2606:50c0:8002::153, 2606:50c0:8003::153 |
   | CNAME | `www` | romatroskin.github.io |

5. Rules > Configuration Rules: "Turn off visitor counter" disables Real User Monitoring for all requests. Without it Cloudflare adds a script that `public/_headers` blocks.

## Going back to the old site

Turn the proxy off for the same 9 records. Visitors return to the old site on GitHub Pages within minutes. Nothing else needs undoing.

Running the "Deploy to GitHub Pages" workflow by hand replaces the old site there with the current `main`.

## Still to do

- [x] Google Search Console: add `puffpuff.dev` as a domain and submit `https://puffpuff.dev/sitemap.xml`.
- [ ] Try the share card in a LinkedIn post preview.
- [ ] Cloudflare: turn on uptime alerts. To use Web Analytics, first remove the rule in step 5 above and allow its script in `public/_headers`.
