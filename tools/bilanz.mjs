// Erwartet getrennte Prüfläufe derselben App. Die Reihenfolge der Ordner ist egal.
import { readFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex')
const digest = sha(await readFile(process.env.QA_INPUT || join(root, 'index.html')))
const source = await readFile(join(root, 'src/app.js'), 'utf8')
const expected = [...new Set([...source.matchAll(/act === '([^']+)'/g)].map((m) => m[1]))].sort()
const dirs = process.argv.slice(2)
const results = new Map()
const runs = {},
  browsers = {},
  actions = {},
  palette = [],
  extra = [],
  incomplete = {}
let views = 0,
  axe = 0,
  forms = 0,
  blocked = 0,
  hasReportFocus = 0,
  scrolls = 0
for (const dir of dirs.length ? dirs : [join(root, 'artifacts')]) {
  for (const f of (await readdir(dir)).sort()) {
    if (!f.endsWith('.json')) continue
    const d = JSON.parse(await readFile(join(dir, f), 'utf8'))
    if (!d.digest) continue
    assert.equal(d.digest, digest, f)
    assert.equal(d.success, true, f)
    assert.deepEqual(d.errors, [], f)
    assert.deepEqual(d.unexpected, [], f)
    assert.equal(d.name + '.json', f)
    assert(!results.has(d.name), 'Mehrfacher Lauf ' + d.name)
    results.set(d.name, d)
    const b = d.engine
    if (browsers[b]) assert.equal(browsers[b].version, d.version)
    else browsers[b] = { version: d.version, profiles: 0 }
    browsers[b].profiles++
    const type = d.name.endsWith('-pq')
      ? 'Schlüssel'
      : d.name.endsWith('-sign')
        ? 'Unterschrift'
        : d.name.startsWith('weitergabe-')
          ? 'Weitergabe'
          : d.name.startsWith('transfer-')
            ? 'Transfer'
            : d.task === 'Layout'
              ? 'Layout'
              : d.name.endsWith('-forms')
                ? 'Fragebogen'
                : /-(branches|recovery|unavailable|storage|forks)$/.test(d.name)
                  ? 'Speicher'
                  : /-(dashboard|secureFlow|together|suppliers|processFlow|interruption)$/.test(d.name)
                    ? 'Kern'
                    : 'Extras'
    const s = (runs[type] ??= { profiles: 0, actions: 0, steps: 0 })
    s.profiles++
    s.actions += d.actions.length
    s.steps += d.steps.length
    for (const a of d.actions) actions[a.op] = (actions[a.op] || 0) + 1
    if (type === 'Weitergabe') {
      const partners = d.steps.at(-1).data
      assert.equal(partners.length, 2)
      const route = [d.engine, ...partners.map((a) => a.engine)]
      assert.equal('weitergabe-' + route.join('-'), d.name)
      assert.equal(new Set(route).size, 3)
      for (const t of partners) {
        assert.deepEqual(t.errors, [])
        assert.deepEqual(t.unexpected, [])
        if (browsers[t.engine]) assert.equal(browsers[t.engine].version, t.version)
        else browsers[t.engine] = { version: t.version, profiles: 0 }
        browsers[t.engine].profiles++
        s.profiles++
        s.actions += t.actions.length
        for (const a of t.actions) actions[a.op] = (actions[a.op] || 0) + 1
      }
    }
    if (type === 'Layout') {
      assert.equal(d.steps.length, 50)
      const aux = async (k) => JSON.parse(await readFile(join(dir, d.name + '-' + k + '.json'), 'utf8'))
      const paint = await aux('colors'),
        overlay = await aux('modal')
      assert.equal(paint.length, 41)
      assert.equal(overlay.count, overlay.blocked)
      blocked += overlay.blocked
      palette.push(...paint.map((x) => x.contrast))
      for (const x of d.steps) {
        views++
        assert(x.data.view)
        const a = x.data.axe
        if (!a) continue
        axe++
        assert.deepEqual(a.violations, [])
        for (const [k, n] of a.incomplete) incomplete[k] = (incomplete[k] || 0) + n
        for (const x of a.review) {
          assert(['OK', 'Durch modalen Dialog gesperrt'].includes(x.hit))
          extra.push(x.min)
        }
      }
    }
    if (type === 'Fragebogen' || type === 'Weitergabe')
      for (const x of d.steps) {
        if (x.data?.violations) {
          assert.deepEqual(x.data.violations, [])
          forms++
        }
      }
    if (d.task === 'Blättern') {
      assert.equal(d.steps.length, 6)
      hasReportFocus += d.steps.length
      scrolls += d.steps.filter((x) => x.data.dim.h > x.data.dim.ch).length
    }
    if (d.name === 'chromium-pdf')
      for (const [i, t] of ['summary', 'soa', 'treatment', 'audits', 'policies', 'reviews'].entries()) {
        assert.equal(sha(await readFile(join(dir, t + '.pdf'))), d.steps[i].data.pdf)
      }
  }
}
const missing = expected.filter((x) => !actions[x])
assert.deepEqual(missing, [], 'Nicht ausgelöste Aktionen')
const required = {
  Schlüssel: 6,
  // Ablauf mit drei Browsern und zwei Startarten, dazu zwölf Einzelfälle je Browser.
  Unterschrift: 42,
  Kern: 32,
  Speicher: 30,
  Fragebogen: 6,
  Transfer: 7,
  Layout: 16,
  Extras: 19,
  Weitergabe: 18
}
for (const [k, n] of Object.entries(required)) assert.equal(runs[k]?.profiles, n, k)
assert.equal(results.size, 164)
assert.equal(views, 800)
assert.equal(axe, 100)
assert.equal(forms, 12)
assert.equal(hasReportFocus, 36)
assert.equal(extra.length, incomplete['color-contrast'] || 0)
assert(Math.min(...palette, ...extra) >= 4.5)
const sum = (k) => Object.values(runs).reduce((a, s) => a + s[k], 0)
const chain = [...results.values()]
  .filter((r) => r.name.startsWith('transfer-'))
  .sort((a, b) => a.name.localeCompare(b.name))
for (let i = 1; i < chain.length; i++) {
  const before = chain[i - 1].steps.at(-1).data
  assert.equal(chain[i].steps[0].data.from, before.sha)
  assert.equal(chain[i].steps.at(-1).data.attachment, before.attachment)
}
console.log(
  JSON.stringify(
    {
      digest,
      scenarios: results.size,
      profiles: sum('profiles'),
      actions: sum('actions'),
      steps: sum('steps'),
      runs,
      browsers,
      eventTypes: expected.length,
      missing,
      views,
      axe,
      forms,
      blocked,
      hasReportFocus,
      scrolls,
      incomplete,
      minColor: Math.min(...palette),
      minReview: Math.min(...extra),
      transferBytes: chain[0].steps.at(-1).data.bytes,
      actionDetails: Object.fromEntries(Object.entries(actions).sort())
    },
    null,
    2
  )
)
