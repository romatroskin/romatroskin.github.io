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

const PAGES = ['kumo-ramen', 'websites-and-online-shops', 'custom-web-apps', 'mobile-apps', 'custom-ordering-apps']
const pages = Object.fromEntries(PAGES.map((name) => [name, existsSync(`dist/${name}.html`) ? readFileSync(`dist/${name}.html`, 'utf8') : '']))

for (const [name, page] of Object.entries(pages)) {
  test(`/${name} is complete, plain HTML`, () => {
    assert.ok(page.includes(`<link rel="canonical" href="https://puffpuff.dev/${name}" />`))
    assert.ok(page.includes(`<meta property="og:url" content="https://puffpuff.dev/${name}" />`))
    assert.ok(page.match(/<title>(.*?)<\/title>/)[1].length <= 62, 'the title is cut off in search results')
    const description = page.match(/name="description" content="(.*?)"/)[1].length
    assert.ok(description >= 70 && description <= 160, `description has ${description} characters`)
    assert.equal(page.match(/<h1/g).length, 1)
    assert.ok(page.includes('href="/#contact"'))
    // Nothing to download but the page, its styles, fonts and pictures.
    assert.doesNotMatch(page, /<script|modulepreload|<style|\sstyle="|\son\w+="|%\w+%/)
    for (const [, file] of page.matchAll(/(?:src|href|content)="(?:https:\/\/puffpuff\.dev)?(\/[^"#]+\.\w+)"/g)) assert.ok(existsSync(`dist${file}`), file)
    for (const [, to] of page.matchAll(/href="\/([a-z-]+)"/g)) assert.ok(PAGES.includes(to), `/${to} does not exist`)
    for (const [image] of page.matchAll(/<img[^>]*>/g)) assert.match(image, /alt="[^"]*".*width="\d+" height="\d+"/s)
    for (const other of PAGES) assert.ok(page.includes(`href="/${other}"`), `no link to /${other}`)
  })
}

test('every page has its own title and description', () => {
  for (const part of [/<title>(.*?)<\/title>/, /name="description" content="(.*?)"/, /<h1[^>]*>(.*?)<\/h1>/]) {
    const all = [html, ...Object.values(pages)].map((page) => page.match(part)?.[1])
    assert.equal(new Set(all).size, PAGES.length + 1)
  }
})

test('the pages say only what is true', () => {
  assert.match(pages['kumo-ramen'], /our own product, not a client/)
  assert.ok(pages['kumo-ramen'].includes('href="https://ramen.puffpuff.dev/"'))
  const prices = {
    'websites-and-online-shops': ['$1,500', '$3,000'],
    'custom-web-apps': ['$500', '$5,000'],
    'mobile-apps': ['$500', '$8,000'],
    'custom-ordering-apps': ['$500', '$5,000'],
  }
  for (const [name, expected] of Object.entries(prices)) {
    assert.deepEqual([...new Set(pages[name].match(/\$[\d,]*\d/g))].sort(), expected.sort(), name)
    if (expected.includes('$500')) assert.match(pages[name], /we take the \$500 off the full price/, name)
  }
})

test('the home page leads to the others', () => {
  for (const name of PAGES.slice(0, 4)) assert.ok(html.includes(`href="/${name}"`), name)
})

test('search engines are given every page and nothing else', () => {
  const urls = [...readFileSync('dist/sitemap.xml', 'utf8').matchAll(/<loc>(.*?)<\/loc>/g)].map(([, url]) => url)
  assert.deepEqual(urls, ['https://puffpuff.dev/', ...PAGES.map((name) => `https://puffpuff.dev/${name}`)])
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
