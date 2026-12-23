// Checks the built site as it is served. Run after `npm run build`.
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { brotliDecompressSync, gunzipSync } from 'node:zlib'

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

test('compressed copies match the page', () => {
  assert.equal(brotliDecompressSync(readFileSync('dist/index.html.br')).toString(), html)
  assert.equal(gunzipSync(readFileSync('dist/index.html.gz')).toString(), html)
  assert.ok(!existsSync('dist-ssr'))
})

// Without this page the host answers a missing script with the home page, and browsers cache that as the script.
test('missing files get a real not-found page', () => {
  assert.match(readFileSync('dist/404.html', 'utf8'), /Page not found/)
})
