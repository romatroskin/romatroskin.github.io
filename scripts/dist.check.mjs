// Checks the built site as it is served. Run after `npm run build`.
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'

const html = readFileSync('dist/index.html', 'utf8')
const text = html.replace(/&#x27;/g, "'")

test('all copy is readable without JavaScript', () => {
  for (const heading of [
    'We build the software your business runs on.',
    'Websites and shops that sell.',
    'The engine behind it.',
    'Tools that run the day for you.',
    "In your customers' pockets.",
    "Let's build yours.",
  ]) assert.ok(text.includes(heading), `missing: ${heading}`)
})

test('contact works without JavaScript', () => {
  assert.match(html, /<form[^>]+action="https:\/\/formspree\.io\/f\/xwvqgrdl"/)
  assert.ok(html.includes('https://github.com/puffpuffdev'))
  assert.ok(html.includes('https://linkedin.com/company/puffpuffdev'))
})

test('metadata describes the new business', () => {
  assert.match(html, /<title>Puff Puff Dev \| Websites, web apps and mobile apps for business<\/title>/)
  assert.doesNotMatch(html, /Turning your ideas into polished software|data-theme/)
  const schema = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1])
  assert.deepEqual(schema.sameAs, ['https://github.com/puffpuffdev', 'https://linkedin.com/company/puffpuffdev'])
})

test('publishes only what visitors need', () => {
  const files = readdirSync('dist', { recursive: true })
  assert.deepEqual(files.filter((file) => /stats|\.map$|\.br$|\.gz$|(^|\/)\./.test(file)), [])
  assert.ok(!existsSync('dist-ssr'))
})

test('the Kumo Ramen page stands on its own and says what it is', () => {
  const page = readFileSync('dist/kumo-ramen.html', 'utf8')
  assert.match(page, /<title>Kumo Ramen, a working ordering app \| Puff Puff Dev<\/title>/)
  assert.match(page, /<link rel="canonical" href="https:\/\/puffpuff\.dev\/kumo-ramen" \/>/)
  assert.match(page, /our own product, not a client/)
  assert.ok(page.includes('href="https://ramen.puffpuff.dev/"') && page.includes('href="/#contact"'))
  // Plain HTML: nothing to download but the page, its styles, fonts and pictures.
  assert.doesNotMatch(page, /<script|modulepreload|<style|\sstyle="|\son\w+="/)
  for (const [, file] of page.matchAll(/(?:src|href|content)="(?:https:\/\/puffpuff\.dev)?(\/[^"#]+\.\w+)"/g)) assert.ok(existsSync(`dist${file}`), file)
  for (const [image] of page.matchAll(/<img[^>]*>/g)) assert.match(image, /alt="[^"]*".*width="\d+" height="\d+"/s)
  assert.ok(html.includes('href="/kumo-ramen"'))
})

test('search engines are given both pages and nothing else', () => {
  const urls = [...readFileSync('dist/sitemap.xml', 'utf8').matchAll(/<loc>(.*?)<\/loc>/g)].map(([, url]) => url)
  assert.deepEqual(urls, ['https://puffpuff.dev/', 'https://puffpuff.dev/kumo-ramen'])
  assert.match(readFileSync('dist/robots.txt', 'utf8'), /Sitemap: https:\/\/puffpuff\.dev\/sitemap\.xml/)
})

test('security headers allow only what the page uses', () => {
  const headers = readFileSync('dist/_headers', 'utf8')
  assert.match(headers, /script-src 'self';/)
  assert.match(headers, /img-src 'self';/)
  assert.match(headers, /form-action https:\/\/formspree\.io;/)
  assert.match(headers, /frame-ancestors 'none'/)
  // Anything inline would be blocked by that policy.
  assert.doesNotMatch(html, /<script(?![^>]*(src=|ld\+json))|<style|\sstyle="|\son\w+="/)
})

// Cloudflare applies these rules to 404s too, so a script missing for a moment during a release
// would stay missing for as long as the rule says. Its default is to check for a new copy each time.
test('nothing missing can be cached', () => {
  assert.doesNotMatch(readFileSync('dist/_headers', 'utf8'), /cache-control/i)
})

// Without this page the host answers a missing script with the home page, and browsers cache that as the script.
test('missing files get a real not-found page', () => {
  assert.match(readFileSync('dist/404.html', 'utf8'), /Page not found/)
})
