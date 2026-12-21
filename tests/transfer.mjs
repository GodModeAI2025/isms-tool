// Übertragungen ausschließlich über die echten Downloads. Jedes Glied erhält ein neues Profil.
import assert from 'node:assert/strict'
import {
  begin,
  server,
  open,
  file,
  http,
  launch,
  exercise,
  click,
  nav,
  panel,
  submit,
  load,
  setFile,
  sheet,
  close,
  fill,
  heading,
  hash,
  ask
} from './driver.mjs'
import { csv, parseCSV, imports } from '../src/exchange.js'
import { openBackup } from '../src/vault.js'

const pass = 'QA Bereich übergeben FIKTIV 42'
const step = async (p, v) => {
  await fill(p, v)
  await submit(p)
}
const openTitle = (p, name) => sheet(p).locator('h2.record-title').filter({ hasText: name }).waitFor()
const marker = 'Übergabe Süd ☁'
const testFile = Buffer.from(('Fiktives Dokument, Zeile 1.\n' + marker + ' – Datei\n').repeat(21584))
const name = 'Im Prüfbereich 21.txt'
const rows = Array.from({ length: 501 }, (_, i) => [
  'Objekt ' + (i + 1),
  'Information',
  'Zuständigkeit ' + (i + 1),
  'Raum ' + (i + 1),
  '2031-02-28',
  'Normal',
  'Hoch',
  'Normal',
  i === 499 ? marker + ' · Doppelte "Zeichen"\nNächste Zeile; Rest' : 'Ohne Abhängigkeit'
])
const headers = Object.values(imports.asset.fields)
const source = csv([headers, ...rows.slice(0, 500)])
const readBack = async (p, note) => {
  const t = Date.now()
  const b = await load(p, () => click(p, 'backup'))
  assert(!b.text().includes(marker) && !b.text().includes('Objekt 500'))
  const db = await openBackup(b.text(), pass)
  const assets = db.rows.filter((r) => r.type === 'asset')
  assert.equal(assets.length, 500)
  assert.deepEqual(
    assets.map((r) => Object.keys(imports.asset.fields).map((id) => r[id])),
    rows.slice(0, 500)
  )
  const policy = db.rows.find((r) => r.type === 'policy')
  assert.equal(db.files[policy.attachment].hash, hash(testFile))
  assert.equal(db.files[policy.attachment].size, testFile.length)
  note('500 vollständige Assetzeilen und Prüfsumme des Anhangs in geschützter Datei', {
    size: b.data.length,
    ms: Date.now() - t,
    sha: hash(b.data),
    bytes: testFile.length,
    attachment: hash(testFile)
  })
  return { b, db }
}
async function seed(p, ctx, note) {
  await open(p, file)
  await click(p, 'create-area')
  await load(p, () =>
    step(p, {
      title: 'Übertragungsprobe',
      scope: 'Testsystem',
      owner: 'Fiktive Leitung',
      pass,
      repeat: pass
    })
  )
  await nav(p, 'asset')
  await click(p, 'import-csv', 'asset')
  await setFile(p, 'Abbruch.csv', csv([headers, ...rows]))
  await submit(p)
  await sheet(p).locator('.error').filter({ hasText: '500' }).waitFor()
  await close(p)
  assert.equal(await p.locator('.data-row').count(), 0)
  note('501 Einträge abgewiesen, Register leer')
  await click(p, 'import-csv', 'asset')
  await setFile(p, 'Bestand.csv', source)
  await submit(p)
  await heading(p, 'Import prüfen')
  assert.equal(await sheet(p).locator('.checkrow').count(), 500)
  await submit(p)
  await p.locator('.filter-meta').filter({ hasText: '500 von 500' }).waitFor()
  await nav(p, 'policy')
  await click(p, 'new', 'policy')
  await setFile(p, name, testFile, 'attachment')
  await step(p, { title: 'Probeanweisung', note: 'Transferbeleg', edition: '1' })
  await openTitle(p, 'Probeanweisung')
  await close(p)
}
async function restore(p, note, prev, url) {
  await open(p, url)
  await click(p, 'areas')
  await panel(p, 'import-area')
  await setFile(p, prev.b.name, prev.b.data)
  await step(p, { pass })
  await p.locator('#sheet').waitFor({ state: 'hidden', timeout: 20000 })
  await p.reload()
  await p.locator('.locked .line').filter({ hasText: 'Bereich ' }).first().click()
  await step(p, { pass })
  await p.locator('main .metrics').waitFor()
  await nav(p, 'asset')
  await p.locator('.filter-meta').filter({ hasText: '500 von 500' }).waitFor()
  const all = await load(p, () => click(p, 'csv'))
  const parsed = parseCSV(all.text())
  assert.equal(parsed.rows.length, 500)
  assert.equal(parsed.rows.find((r) => r[1] === 'Objekt 500')[9], rows[499][8])
  await p.locator('main input[data-filter=q]').fill('Objekt 500')
  const hit = p.locator('.data-row')
  assert.equal(await hit.count(), 1)
  await hit.click()
  await openTitle(p, 'Objekt 500')
  assert((await sheet(p).innerText()).includes(marker))
  await close(p)
  await nav(p, 'policy')
  await p.locator('.data-row').filter({ hasText: 'Probeanweisung' }).click()
  const f = await load(p, async () => {
    await panel(p, 'get-file')
    await ask(p)
  })
  // WebKit liefert Finder-Namen auch mit kombiniertem Grundzeichen + Trema zurück.
  assert.equal(f.name.normalize('NFC'), name.normalize('NFC'))
  assert.deepEqual(f.data, testFile)
  await close(p)
  note(
    'Ausgangsdatei in frischem Browser geöffnet, erneut entsperrt, Zeile 500 sichtbar, CSV vollständig und Anhang bytegleich',
    { from: hash(prev.b.data), csv: hash(all.data) }
  )
}
const route = [
  ['chromium', 'file'],
  ['webkit', 'http'],
  ['firefox', 'file'],
  ['chromium', 'http'],
  ['webkit', 'file'],
  ['firefox', 'http'],
  ['chromium', 'file']
]
await begin()
try {
  let prev = null
  for (const [index, [engine, origin]] of route.entries()) {
    const browser = await launch(engine)
    try {
      const log = await exercise(
        browser,
        'transfer-' + index + '-' + engine + '-' + origin,
        'Austausch',
        async (p, c, n) => {
          p.setDefaultTimeout(15000)
          if (!prev) await seed(p, c, n)
          else await restore(p, n, prev, origin === 'http' ? http : file)
          const now = await readBack(p, n)
          if (prev) {
            assert.notEqual(now.b.name, prev.b.name)
            assert.deepEqual(now.db.rows, prev.db.rows)
            assert.deepEqual(now.db.files, prev.db.files)
            assert.deepEqual(now.db.log.slice(1), prev.db.log)
            assert.deepEqual(now.db.scope, prev.db.scope)
          }
          prev = now
        }
      )
      if (!log.success) break
    } finally {
      await browser.close()
    }
  }
} finally {
  server.closeAllConnections()
  server.close()
}
