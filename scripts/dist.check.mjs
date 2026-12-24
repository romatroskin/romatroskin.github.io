// Checks the built site as it is served. Run after `npm run build`.
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'

const html = readFileSync('dist/index.html', 'utf8')
const text = html.replace(/&#x27;/g, "'")
const PROFILES = [
  'https://github.com/puffpuffdev',
  'https://linkedin.com/company/puffpuffdev',
  'https://www.instagram.com/puffpuff.dev',
  'https://www.threads.com/@puffpuff.dev',
]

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
  for (const profile of PROFILES) assert.ok(html.includes(`<a href="${profile}"`), profile)
})

test('metadata describes the new business', () => {
  assert.match(html, /<title>Puff Puff Dev \| Websites, web apps and mobile apps for business<\/title>/)
  assert.doesNotMatch(html, /Turning your ideas into polished software|data-theme/)
  const schema = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1])
  assert.deepEqual(schema.sameAs, PROFILES)
})

test('publishes only what visitors need', () => {
  const files = readdirSync('dist', { recursive: true })
  assert.deepEqual(files.filter((file) => /stats|\.map$|\.br$|\.gz$|(^|\/)\./.test(file)), [])
  assert.ok(!existsSync('dist-ssr'))
})

const PAIRS = JSON.parse(readFileSync('src/work/pages.json', 'utf8'))
const file = (address) => `dist${address.endsWith('/') ? `${address}index` : address}.html`
const ADDRESSES = PAIRS.flat()
const all = Object.fromEntries(ADDRESSES.map((address) => [address, existsSync(file(address)) ? readFileSync(file(address), 'utf8') : '']))
const plain = Object.entries(all).filter(([address]) => !address.endsWith('/'))

for (const [address, page] of plain) {
  const spanish = address.startsWith('/es/')
  test(`${address} is complete, plain HTML`, () => {
    assert.ok(page.includes(`<html lang="${spanish ? 'es' : 'en'}">`))
    assert.ok(page.includes(`<meta property="og:url" content="https://puffpuff.dev${address}" />`))
    assert.ok(page.includes(spanish ? 'href="/es/#contact"' : 'href="/#contact"'))
    // Nothing to download but the page, its styles, fonts and pictures.
    assert.doesNotMatch(page, /<script|modulepreload|<style|\sstyle="|\son\w+="|%\w+%/)
    for (const [, path] of page.matchAll(/(?:src|href|content)="(?:https:\/\/puffpuff\.dev)?(\/[^"#]+\.\w+)"/g)) assert.ok(existsSync(`dist${path}`), path)
    for (const [image] of page.matchAll(/<img[^>]*>/g)) assert.match(image, /alt="[^"]*".*width="\d+" height="\d+"/s)
    // A reader stays in their language, apart from the link that changes it.
    const links = [...page.matchAll(/<a (?![^>]*hreflang)[^>]*href="(\/[^"#]*)/g)].map(([, to]) => to)
    for (const to of links) assert.ok(ADDRESSES.includes(to) && to.startsWith('/es/') === spanish, to)
    for (const pair of PAIRS.slice(1)) assert.ok(links.includes(pair[spanish ? 1 : 0]), `no link to ${pair[spanish ? 1 : 0]}`)
  })
}

test('each page names itself and its version in the other language', () => {
  for (const [english, spanish] of PAIRS) {
    for (const address of [english, spanish]) {
      assert.ok(all[address].includes(`<link rel="canonical" href="https://puffpuff.dev${address}" />`), address)
      const found = [...all[address].matchAll(/<link rel="alternate" hreflang="(.*?)" href="https:\/\/puffpuff\.dev(.*?)" \/>/g)].map(([, language, to]) => [language, to])
      assert.deepEqual(found, [['en', english], ['es', spanish], ['x-default', english]], address)
    }
    assert.match(all[english], new RegExp(`<a [^>]*href="${spanish}"[^>]*>Español</a>`))
  }
})

test('titles and descriptions fit in search results', () => {
  for (const [address, page] of Object.entries(all)) {
    const title = page.match(/<title>(.*?)<\/title>/)[1].length
    const description = page.match(/name="description" content="(.*?)"/)[1].length
    assert.ok(title <= 63, `${address} title has ${title} characters`)
    assert.ok(description >= 70 && description <= 160, `${address} description has ${description} characters`)
    assert.equal(page.match(/<h1/g).length, 1)
  }
})

test('the Spanish home page is the same film', () => {
  assert.ok(all['/es/'].startsWith('<!doctype html>\n<html lang="es">'))
  assert.ok(all['/es/'].includes('Hacemos el software que mueve tu negocio.'))
  assert.ok(!all['/es/'].includes('Start a project'))
  const parts = (page) => [...page.matchAll(/<(?:section|script|link rel="(?:stylesheet|preload|modulepreload)")[^>]*?(?: id| src| href)="([^"]+)"/g)].map(([, part]) => part)
  assert.ok(parts(html).length > 8)
  assert.deepEqual(parts(all['/es/']), parts(html))
  for (const [, address] of PAIRS.slice(1, 6)) assert.ok(all['/es/'].includes(`href="${address}"`), address)
})

test('the Spanish form reaches the same inbox', () => {
  assert.match(all['/es/'], /<form[^>]+action="https:\/\/formspree\.io\/f\/xwvqgrdl" method="POST"/)
  for (const name of ['name', 'email', 'message', '_gotcha']) assert.ok(all['/es/'].includes(`name="${name}"`), name)
})

test('every page has its own title and description', () => {
  for (const part of [/<title>(.*?)<\/title>/, /name="description" content="(.*?)"/, /<h1[^>]*>(.*?)<\/h1>/]) {
    assert.equal(new Set(Object.values(all).map((page) => page.match(part)?.[1])).size, ADDRESSES.length)
  }
})

test('the pages say only what is true', () => {
  assert.match(all['/kumo-ramen'], /our own product, not a client/)
  assert.match(all['/es/kumo-ramen'], /un producto nuestro, no de un cliente/)
  assert.match(all['/ovel-watch'], /our own demo, not a client's product/)
  assert.match(all['/es/reloj-ovel'], /una demo nuestra, no el producto de un cliente/)
  const prices = {
    '/websites-and-online-shops': ['$1,500', '$3,000'],
    '/custom-web-apps': ['$500', '$5,000'],
    '/mobile-apps': ['$500', '$8,000'],
    '/custom-ordering-apps': ['$500', '$5,000'],
  }
  for (const [english, spanish] of PAIRS) {
    if (!prices[english]) continue
    for (const address of [english, spanish]) assert.deepEqual([...new Set(all[address].match(/\$[\d,]*\d/g))].sort(), [...prices[english]].sort(), address)
    if (prices[english].includes('$500')) {
      assert.match(all[english], /we take the \$500 off the full price/, english)
      assert.match(all[spanish], /descontamos esos \$500 USD del precio total/, spanish)
    }
    // A price in Mexico is read as pesos unless it says otherwise.
    assert.doesNotMatch(all[spanish], /\$[\d,]*\d(?![\d,]| USD)/, spanish)
  }
})

test('the home page leads to the others', () => {
  for (const [address] of PAIRS.slice(1, 6)) assert.ok(html.includes(`href="${address}"`), address)
})

test('search engines are given every page and nothing else', () => {
  const urls = [...readFileSync('dist/sitemap.xml', 'utf8').matchAll(/<loc>(.*?)<\/loc>/g)].map(([, url]) => url)
  assert.deepEqual(urls, [...PAIRS.map(([english]) => english), ...PAIRS.map(([, spanish]) => spanish)].map((address) => `https://puffpuff.dev${address}`))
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
