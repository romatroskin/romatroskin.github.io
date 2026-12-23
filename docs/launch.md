# Launching on Cloudflare

The site is static files served by a Cloudflare Worker named `puffpuff-dev` (`wrangler.jsonc`). GitHub Pages stays available as the fallback.

## Before

- [ ] The owner has approved the preview.
- [ ] `npm ci --legacy-peer-deps && npm run lint && npm test -- --run && npm run build && npm run test:dist`
- [ ] Cloudflare > SSL/TLS > Edge Certificates shows an active certificate for `puffpuff.dev` and `*.puffpuff.dev`. Without it visitors get a security warning.

## Switch

1. `npx wrangler@4 deploy`, then check the `workers.dev` address it prints: `SITE=https://... npm run test:live`.
2. Merge the branch into `main`. This no longer publishes to GitHub Pages, so the old site stays there.
3. Cloudflare > Rules > Redirect Rules: `www.puffpuff.dev` to `https://puffpuff.dev`, 301, keeping path and query.
4. Workers > `puffpuff-dev` > Domains & Routes: add the route `puffpuff.dev/*`.
5. DNS > Records: turn the proxy on (orange cloud) for these 9 records, and only these. Their values do not change.

   | Type | Name | Value |
   |---|---|---|
   | A | `puffpuff.dev` | 185.199.108.153, 185.199.109.153, 185.199.110.153, 185.199.111.153 |
   | AAAA | `puffpuff.dev` | 2606:50c0:8000::153, 2606:50c0:8001::153, 2606:50c0:8002::153, 2606:50c0:8003::153 |
   | CNAME | `www` | romatroskin.github.io |

6. `npm run test:live`. It covers the page, headers, 404s, redirects and email records.
7. The owner sends one real message through the contact form.

## Going back

Turn the proxy off for the same 9 records. Visitors return to the old site on GitHub Pages within minutes. Nothing else needs undoing.

Running the "Deploy to GitHub Pages" workflow by hand replaces the old site there with the current `main`.

## After

- [ ] Delete the preview project `puffpuff-dev-preview`.
- [ ] Google Search Console: add `puffpuff.dev` as a domain and submit `https://puffpuff.dev/sitemap.xml`.
- [ ] Try the share card in a LinkedIn post preview.
- [ ] Formspree: allow only `puffpuff.dev` and turn on spam filtering.
- [ ] Cloudflare: turn on uptime alerts. Web Analytics adds a script, so `public/_headers` must allow it first.
- [ ] Workers > Settings > Build: connect the GitHub repository so `main` publishes by itself.
