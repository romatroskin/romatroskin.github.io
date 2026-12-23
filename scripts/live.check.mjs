// Checks a running copy of the site: SITE=https://address npm run test:live. Without SITE it checks puffpuff.dev and its email.
import assert from 'node:assert/strict'
import { resolveMx } from 'node:dns/promises'
import test from 'node:test'
import { readFileSync } from 'node:fs'

const site = (process.env.SITE ?? 'https://puffpuff.dev').replace(/\/$/, '')
const production = site === 'https://puffpuff.dev'
const get = (path, options) => fetch(site + path, { signal: AbortSignal.timeout(15_000), ...options })
const home = await get('/')
const html = await home.text()
const pages = JSON.parse(readFileSync('src/work/pages.json', 'utf8')).flat()

test('serves the new page', () => {
  assert.equal(home.status, 200)
  assert.match(html, /We build the software/)
})

test('sends the security headers', () => {
  assert.match(home.headers.get('content-security-policy') ?? '', /default-src 'none'/)
  assert.equal(home.headers.get('x-frame-options'), 'DENY')
  assert.equal(home.headers.get('x-content-type-options'), 'nosniff')
})

test('serves every file the page asks for', async () => {
  const files = [...html.matchAll(/(?:src|href)="(\/[^"#]+)"/g)].map(([, path]) => path)
  assert.ok(files.some((path) => path.endsWith('.js')))
  for (const path of new Set([...files, '/og-image.png', '/og-image-es.png', '/robots.txt', ...pages])) {
    const reply = await get(path)
    assert.equal(reply.status, 200, path)
    if (path.endsWith('.js')) assert.match(reply.headers.get('content-type'), /javascript/, path)
  }
})

test('answers missing files with a 404 that is not kept', async () => {
  for (const path of ['/no-such-page', '/assets/no-such-script.js']) {
    const reply = await get(path)
    assert.equal(reply.status, 404, path)
    assert.doesNotMatch(reply.headers.get('cache-control') ?? '', /immutable|max-age=[1-9]/, path)
  }
})

test('can be found by search engines', { skip: !production }, async () => {
  assert.doesNotMatch(home.headers.get('x-robots-tag') ?? '', /noindex/)
  assert.doesNotMatch(await (await get('/robots.txt')).text(), /^Disallow: \/\s*$/m)
  assert.match(await (await get('/sitemap.xml')).text(), /<loc>https:\/\/puffpuff\.dev\/<\/loc>/)
})

test('www and http lead to the main address', { skip: !production }, async () => {
  for (const from of ['https://www.puffpuff.dev/', 'http://puffpuff.dev/']) {
    const reply = await fetch(from, { redirect: 'manual' })
    assert.ok([301, 308].includes(reply.status), `${from} answered ${reply.status}`)
    assert.equal(reply.headers.get('location'), `${site}/`)
  }
})

test('email still goes to Google', { skip: !production }, async () => {
  const servers = await resolveMx('puffpuff.dev')
  assert.ok(servers.length && servers.every(({ exchange }) => /google(mail)?\.com$/i.test(exchange)), JSON.stringify(servers))
})
