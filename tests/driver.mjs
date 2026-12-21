import { chromium, webkit, firefox } from 'playwright'
import { createHash } from 'node:crypto'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import assert from 'node:assert/strict'
export const root = fileURLToPath(new URL('../', import.meta.url))
const input = resolve(process.env.QA_INPUT || join(root, 'index.html'))
export const artifact = resolve(process.env.QA_OUT || join(root, 'artifacts'))
export const hash = (b) => createHash('sha256').update(b).digest('hex')
const bytes = await readFile(input)
export const digest = hash(bytes),
  file = pathToFileURL(input).href
export const server = createServer((req, res) => {
  if (req.url !== '/') {
    res.writeHead(404)
    res.end()
    return
  }
  res.writeHead(200, { 'Content-Type': 'text/html;charset=utf-8', 'Cache-Control': 'no-store' })
  res.end(bytes)
})
export let http
export async function begin() {
  await mkdir(artifact, { recursive: true })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  http = 'http://127.0.0.1:' + server.address().port + '/'
  assert.equal(hash(Buffer.from(await (await fetch(http)).arrayBuffer())), digest)
}
export const safe = (t) =>
  String(t)
    .replaceAll(input, 'index.html')
    .replaceAll(root, '/app/')
    .replaceAll(artifact, '/tests/')
    .replaceAll(process.env.HOME || '__home__', '~')
    .replace(/https?:\/\/127\.0\.0\.1:\d+/g, 'http://localhost')
    .slice(0, 1700)
export async function saveJSON(file, data) {
  await writeFile(join(artifact, file + '.json'), JSON.stringify(data, null, 2) + '\n')
}
export function engineOptions(name, extra = {}) {
  return {
    headless: true,
    ...(name === 'chromium'
      ? {
          executablePath: process.env.CHROME || undefined,
          args: [
            '--disable-background-networking',
            '--disable-sync',
            '--no-default-browser-check',
            '--no-first-run'
          ]
        }
      : {}),
    ...extra
  }
}
export const engines = { chromium, webkit, firefox }
export const launch = (name, extra) => engines[name].launch(engineOptions(name, extra))
export const contextOptions = (w = 1420, h = 990, colorScheme = 'light', hasTouch = false) => ({
  viewport: { width: w, height: h },
  colorScheme,
  locale: 'de-DE',
  reducedMotion: 'reduce',
  timezoneId: 'Europe/Berlin',
  hasTouch,
  acceptDownloads: true
})
export const actions = (a, id, x) =>
  '[data-act="' +
  a +
  '"]' +
  (id != null ? '[data-id="' + id + '"]' : '') +
  (x != null ? '[data-x="' + x + '"]' : '') +
  ':visible'
export const click = (p, a, id, x, scope = p) =>
  scope
    .locator(actions(a, id, x))
    .first()
    .click()
export const sheet = (p) => p.locator('#sheet[open]')
export const panel = (p, a, id, x) => click(p, a, id, x, sheet(p))
export const ask = (p, a = 'accept') => p.locator('#ask[open] [data-act=' + a + ']').click()
export const heading = async (p, text) => {
  await p.locator('#sheet[open] #sheet-title').filter({ hasText: text }).waitFor()
}
export const wait = (p, ms = 120) => p.waitForTimeout(ms)
export const fill = async (p, fields) => {
  for (const [name, value] of Object.entries(fields)) {
    const input = p.locator('#sheet[open] [name="' + name + '"]')
    const tag = await input.evaluate((el) => el.tagName + '-' + el.type)
    if (tag.startsWith('SELECT')) await input.selectOption(value)
    else if (tag.endsWith('checkbox')) await input.setChecked(value)
    else await input.fill(String(value))
  }
}
export const submit = (p) => p.locator('#sheet[open] [type=submit]').click()
export const close = async (p) => {
  await panel(p, 'cancel')
  await p.locator('#sheet').waitFor({ state: 'hidden' })
}
export const nav = async (p, k) => {
  await p.locator('#main h1').waitFor()
  if (!(await p.locator('.sidebar ' + actions('nav', k)).count())) {
    await click(p, 'more')
    await panel(p, 'nav', k)
  } else await p.locator('.sidebar ' + actions('nav', k)).click()
  await p.locator('main h1').waitFor()
}
export const setFile = async (p, name, buffer, field = 'file') => {
  const input = p.locator('#sheet input[name="' + field + '"]')
  const [dialog] = await Promise.all([p.waitForEvent('filechooser'), input.click()])
  await dialog.setFiles({
    name,
    buffer: Buffer.from(buffer),
    mimeType: name.endsWith('.csv')
      ? 'text/csv'
      : name.endsWith('.txt')
        ? 'text/plain'
        : 'application/octet-stream'
  })
}
export async function load(p, work) {
  const [dl] = await Promise.all([p.waitForEvent('download'), work()])
  const data = await readFile(await dl.path())
  return { name: dl.suggestedFilename(), data, text: () => data.toString('utf8') }
}
export const screen = async (p, n, opts = {}) =>
  p.screenshot({ path: join(artifact, n + '.png'), animations: 'disabled', ...opts })
export async function observe(context, log) {
  context.on('request', (req) => {
    if (![http, file].includes(req.url()) && !/^(data:|blob:|file:)/.test(req.url()))
      log.unexpected.push(safe(req.url()).split('?')[0])
  })
  context.on('page', (p) => {
    p.setDefaultTimeout(7500)
    p.on('pageerror', (e) => log.errors.push(safe(e.message)))
    p.on('console', (m) => {
      if (m.type() === 'error') log.errors.push('Aktion ' + log.actions.length + ' · ' + safe(m.text()))
    })
  })
  await context.exposeBinding('_recordClick', (_, t) => {
    log.actions.push(t)
  })
  await context.addInitScript(() => {
    document.addEventListener(
      'click',
      (ev) => {
        const el = ev.target.closest('button,a,summary')
        if (!el || !ev.isTrusted) return
        const id = el.dataset.id || ''
        window._recordClick({
          op: el.dataset.act || el.type || el.tagName,
          id: /^[0-9a-f]{32}$/.test(id) ? 'Eintrag' : id,
          label: (el.getAttribute('aria-label') || el.textContent).trim().replace(/\s+/g, ' ').slice(0, 78)
        })
      },
      true
    )
  })
}
export async function exercise(browser, name, task, work, options = contextOptions()) {
  const log = {
    name,
    engine: browser.browserType().name(),
    version: browser.version(),
    digest,
    task,
    options,
    actions: [],
    steps: [],
    errors: [],
    unexpected: []
  }
  const ctx = await browser.newContext(options)
  await observe(ctx, log)
  const p = await ctx.newPage()
  const note = (message, data) => log.steps.push({ message, data })
  try {
    await work(p, ctx, note)
    assert.deepEqual(log.unexpected, [])
    assert.deepEqual(log.errors, [])
    log.success = true
  } catch (err) {
    log.failure = safe(err.stack || err)
    for (const [n, page] of ctx.pages().entries())
      try {
        await screen(page, name + '-' + n + '-Fehler')
        log.visible = log.visible || []
        log.visible.push(safe((await page.locator('body').innerText({ timeout: 800 })).slice(-1550)))
      } catch {}
  } finally {
    await ctx.close()
    // pagehide und die letzten Downloads können noch beim Schließen Meldungen auslösen.
    if (log.success && (log.errors.length || log.unexpected.length)) {
      log.success = false
      log.failure = safe('Meldung beim Schließen · ' + (log.errors[0] || log.unexpected[0]))
    }
    await saveJSON(name, log)
  }
  console.log(
    name,
    log.success ? 'ok' : 'FEHLER',
    log.actions.length,
    'Aktionen',
    log.steps.length,
    'Etappen',
    log.failure?.slice(0, 265) || ''
  )
  if (!log.success) process.exitCode = 1
  return log
}
export async function open(p, url) {
  await p.goto(url)
  await p.locator('.metric').first().waitFor()
}
export async function buildSelection(p, match) {
  await p.locator('#link-search').fill(match)
  await p.locator('#link-list .picks button').filter({ hasText: match }).first().click()
  await p.locator('#link-list .chip').filter({ hasText: match }).first().waitFor()
}
