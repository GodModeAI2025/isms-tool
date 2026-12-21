import assert from 'node:assert/strict'

import { unzipSync } from 'fflate'
import {
  begin,
  server,
  open,
  file,
  http,
  exercise,
  screen,
  launch,
  hash,
  ask,
  click,
  sheet,
  panel,
  submit,
  close,
  nav,
  heading,
  fill,
  setFile,
  load
} from './driver.mjs'
import { days } from '../src/rules.js'
import { parseCSV } from '../src/exchange.js'
import { openBackup, databaseName } from '../src/vault.js'

const pass = 'QA_NUR_FIKTIV_5432'
const title = async (p, t) => p.locator('#sheet[open] h2.record-title').filter({ hasText: t }).waitFor()
const grid = (p) => p.locator('main .data-row')
const row = (p, t) => grid(p).filter({ hasText: t }).first()
const visible = async (p, sel, t) => p.locator(sel).filter({ hasText: t }).first().waitFor()
const enter = async (p, fields) => {
  await fill(p, fields)
  await submit(p)
}
const create = async (p, k, fields) => {
  await click(p, 'new', k)
  await enter(p, fields)
  await title(p, fields.title)
}
const csvData = async (p) => parseCSV((await load(p, () => click(p, 'csv'))).text())
async function decision(p, label = 'Bestätigt') {
  await panel(p, 'decide')
  await enter(p, { actor: 'Prüfstelle 9', text: 'Fiktives Ergebnis' })
  await visible(p, '.decision .pill', label)
}
const progress = async (p, t) => visible(p, '#draft-state', t)
async function initial(p, url) {
  await open(p, url)
  await visible(p, '.top-right', 'Beispiel')
}
async function newArea(p) {
  await click(p, 'create-area')
  const backup = await load(p, () =>
    enter(p, {
      title: 'INTERN-Pruefgebiet',
      owner: 'Fiktive Leitung',
      scope: 'MARKER-NUR-TEST-567',
      pass,
      repeat: pass
    })
  )
  assert(backup.name.endsWith('.isms'))
  const d = await openBackup(backup.text(), pass)
  assert.equal(d.scope.title, 'INTERN-Pruefgebiet')
  assert.equal(d.demo, false)
  assert.equal(d.rows.length, 110)
  await visible(p, '.top', 'Lokal gespeichert')
  return backup
}
async function unlock(p) {
  await p.locator('.locked .line').filter({ hasText: 'Bereich ' }).first().click()
  await enter(p, { pass })
  await p.locator('main .metrics').waitFor()
}
async function dashboard(p, ctx, note, url) {
  await initial(p, url)
  assert.equal(await p.locator('main .metric').count(), 4)
  assert.equal(await p.locator('.donut strong').innerText(), '62 %')
  assert.equal(await p.locator('.repo').getAttribute('href'), 'https://github.com/GodModeAI2025/isms-tool')
  assert(
    await p
      .locator('.repo')
      .getAttribute('rel')
      .then((t) => t.includes('noopener'))
  )
  await screen(
    p,
    'dashboard-' + p.context().browser().browserType().name() + '-' + (url === http ? 'http' : 'file'),
    { fullPage: true }
  )
  await click(p, 'switch', 'before')
  const count = async () =>
    p.locator('button.cell').evaluateAll((a) => a.reduce((s, n) => s + Number(n.innerText), 0))
  assert.equal(await count(), 8)
  await click(p, 'switch', 'after')
  assert.equal(await count(), 8)
  await click(p, 'show-list', 'risk', 'grid:1:4:4')
  assert.equal(await grid(p).count(), 1)
  assert.match(await grid(p).innerText(), /Anmeldestufe/)
  const r = await csvData(p)
  assert.equal(r.rows.length, 1)
  assert.equal(r.rows[0][r.heads.indexOf('restwert')], '16')
  note('Matrix, Restwert und gefilterter Download', { rows: r.rows.length, residual: 16 })
  await nav(p, 'home')
  await click(p, 'show-list', 'control', 'verify')
  assert.equal(await grid(p).count(), 2)
  await click(p, 'reset')
  assert.equal(await grid(p).count(), 24)
  await click(p, 'page', '1')
  assert((await grid(p).first().innerText()).includes('A.5.25'))
  await click(p, 'switch', 'bsig')
  assert.equal(await grid(p).count(), 10)
  await row(p, '§ 30 Nr. 3').click()
  await visible(p, '#sheet', 'Thematische Bezüge')
  await panel(p, 'open')
  await panel(p, 'return-detail')
  await visible(p, '#sheet', '§ 30 Nr. 3')
  await p.keyboard.press('Escape')
  await sheet(p).waitFor({ state: 'hidden' })
  note('SoA und BSIG mit Navigation und Escape')
  await click(p, 'search')
  await p.locator('input[data-filter=global]').fill('Supporteingang')
  await p.locator('#search-results .line').first().click()
  await title(p, 'Supporteingang')
  await close(p)
  await p.keyboard.press('Control+k')
  await heading(p, 'Durchsuchen')
  await close(p)
  await click(p, 'browser')
  await heading(p, 'Browser testen')
  const caps = await sheet(p).locator('.checkrow').allTextContents()
  assert(!caps.slice(0, 4).some((t) => t.includes('Fehlt')))
  await close(p)
  await click(p, 'help')
  await sheet(p).locator('summary').filter({ hasText: 'Quellen und Lizenzen' }).click()
  await sheet(p).locator('summary').filter({ hasText: 'Lucide' }).click()
  await visible(p, 'details[open] pre', 'Copyright')
  await close(p)
  note(
    'Suche, Tastenkürzel, Browserfunktionen und Lizenz',
    caps.map((t) => t.slice(0, 48))
  )
  await nav(p, 'reports')
  const report = await load(p, () => click(p, 'report-file', 'soa'))
  assert.equal(parseCSV(report.text()).rows.length, 93)
  const ics = await load(p, () => click(p, 'report-file', 'ics'))
  assert.match(ics.text(), /BEGIN:VEVENT/)
  assert(!ics.text().includes('Rollenabgleich durchführen'))
  const audit = await load(p, () => click(p, 'report-file', 'audit'))
  assert.equal(parseCSV(audit.text()).rows.length, 4)
  const history = await load(p, () => click(p, 'report-file', 'history'))
  assert.equal(parseCSV(history.text()).rows.length, 1)
  await click(p, 'preview', 'summary')
  const sum = await load(p, () => panel(p, 'save-report'))
  assert.match(sum.text(), /Restrisiken ab 10/)
  assert(!sum.text().includes('<script>'))
  await close(p)
  await click(p, 'zip')
  await submit(p)
  await visible(p, '#fields .error', 'bestätigen')
  await fill(p, { confirm: true })
  const bundle = await load(p, () => submit(p))
  const zip = unzipSync(bundle.data)
  for (const line of Buffer.from(zip.SHA256SUMS).toString().trim().split('\n')) {
    const [expected, name] = line.split('  ')
    assert.equal(hash(zip[name]), expected)
  }
  note('Kalender, SoA, Audit, Verlauf, Lagebericht und ZIP', {
    zipFiles: Object.keys(zip).length,
    checksum: hash(bundle.data)
  })
}
async function secureFlow(p, ctx, note, url) {
  await initial(p, url)
  await click(p, 'create-area')
  await enter(p, { title: 'Fiktiv', owner: 'Rolle', scope: 'Beispiel', pass: 'kurz', repeat: 'kurz' })
  await visible(p, '#sheet .error', '12 Zeichen')
  await panel(p, 'cancel')
  await ask(p)
  const first = await newArea(p)
  note('Passphrasengrenze und Erstsicherung', first.data.length)
  await nav(p, 'asset')
  await create(p, 'asset', { title: 'Fiktives Testportal', group: 'Anwendung', privacy: 'Sehr hoch' })
  await panel(p, 'new', 'risk')
  await enter(p, {
    title: 'MARKER-Risiko',
    note: 'Eine fiktive Auswirkung',
    plan: 'Übung durchführen',
    remainingI: '5',
    remainingL: '4',
    reason: 'Abdeckung unvollständig'
  })
  await title(p, 'MARKER-Risiko')
  await panel(p, 'decide')
  await enter(p, { actor: 'Fiktive Leitung', text: 'Noch nicht ausreichend', escalation: 'Entscheidung' })
  await visible(p, '.error', 'zweite Person')
  await enter(p, { actor: 'Zweite Person' })
  await visible(p, '.decision', 'Akzeptiert')
  await panel(p, 'new', 'task')
  await enter(p, {
    title: 'Testlauf',
    status: 'Zur Prüfung',
    result: 'Anforderungen geprüft',
    interval: '3'
  })
  await title(p, 'Testlauf')
  await decision(p, 'Erledigt')
  await visible(p, '#sheet', 'Wiederholung')
  await close(p)
  await nav(p, 'task')
  assert.equal(await grid(p).count(), 2)
  note('Asset, erhöhtes Restrisiko mit zweiter Person, Abschluss und genau ein Folgetermin')
  await nav(p, 'control')
  await p.locator('main input[data-filter=q]').fill('A.8.13')
  await row(p, 'A.8.13').click()
  await panel(p, 'edit')
  await enter(p, {
    applies: 'Ja',
    owner: 'Fiktive IT',
    note: 'Prüffall',
    status: 'Umgesetzt',
    process: 'Wöchentliche Prüfung',
    due: days(7)
  })
  await title(p, 'Sichern')
  await visible(p, '#sheet', 'Nachweis fehlt')
  await panel(p, 'new', 'evidence')
  await setFile(p, 'Beleg.txt', 'MARKER-ANHANG-987', 'attachment')
  await enter(p, { title: 'Prüfprotokoll', origin: 'Testablage', note: 'Testbeleg' })
  await title(p, 'Prüfprotokoll')
  const savedFile = await load(p, async () => {
    await panel(p, 'get-file')
    await ask(p)
  })
  assert.equal(savedFile.text(), 'MARKER-ANHANG-987')
  await decision(p)
  await sheet(p).locator('.line').filter({ hasText: 'Sichern und zurückspielen' }).click()
  await decision(p, 'Wirksam')
  await close(p)
  await nav(p, 'home')
  assert.equal(await p.locator('.donut strong').textContent(), '100 %')
  note('Bestätigter Anhang, wirksame Kontrolle und identische Ausgabebytes', hash(savedFile.data))
  await nav(p, 'evidence')
  await row(p, 'Prüfprotokoll').click()
  await panel(p, 'edit')
  await enter(p, { note: 'Neuer Inhalt' })
  await title(p, 'Prüfprotokoll')
  await close(p)
  await nav(p, 'home')
  assert.equal(await p.locator('.donut strong').textContent(), '0 %')
  await nav(p, 'reports')
  await click(p, 'zip')
  await fill(p, { include: true, confirm: true })
  const bundle = unzipSync((await load(p, () => submit(p))).data)
  assert.equal(Buffer.from(bundle['Anhaenge/N-001-Beleg.txt']).toString(), 'MARKER-ANHANG-987')
  note('Korrektur setzt Wirksamkeit aus, Anhang im Paket bei ausdrücklicher Auswahl')
  await nav(p, 'scope')
  const saved = await load(p, () => click(p, 'backup'))
  assert(!saved.text().includes('MARKER-'))
  assert.equal((await openBackup(saved.text(), pass)).rows.length, 115)
  await click(p, 'lock')
  await visible(p, '.locked', 'Arbeitsbereiche')
  assert(!(await p.content()).includes('MARKER-ANHANG'))
  await p.locator('.locked .line').filter({ hasText: 'Bereich ' }).first().click()
  await enter(p, { pass: 'FALSCH' })
  await visible(p, '.error', 'Passphrase passt')
  await enter(p, { pass })
  await nav(p, 'asset')
  await row(p, 'Fiktives Testportal').click()
  await panel(p, 'edit')
  await fill(p, { note: 'MARKER-ENTWURF' })
  await progress(p, 'Entwurf gespeichert')
  const persisted = await p.evaluate(async (name) => {
    const request = (r) =>
      new Promise((resolve, reject) => {
        r.onsuccess = () => resolve(r.result)
        r.onerror = () => reject(r.error)
      })
    const db = await request(indexedDB.open(name))
    const list = await Promise.all(
      [...db.objectStoreNames].map(async (k) => request(db.transaction(k).objectStore(k).getAll()))
    )
    db.close()
    const raw = JSON.stringify(list, (k, v) => (v instanceof Uint8Array ? new TextDecoder().decode(v) : v))
    return {
      plain: raw.includes('MARKER-') || raw.includes('INTERN-') || raw.includes('QA_NUR_'),
      drafts: list[0].length,
      stores: list.length
    }
  }, databaseName)
  assert.equal(persisted.plain, false)
  await p.reload()
  await unlock(p)
  await heading(p, 'Entwürfe')
  await panel(p, 'resume')
  assert.equal(await sheet(p).locator('[name=note]').inputValue(), 'MARKER-ENTWURF')
  await submit(p)
  await visible(p, '#sheet', 'MARKER-ENTWURF')
  await close(p)
  note('Falsche Passphrase abgewiesen, kein Klartextmarker in IndexedDB, Entwurf nach Reload', persisted)
  await click(p, 'areas')
  await panel(p, 'import-area')
  await setFile(p, 'Probe.isms', saved.data)
  await enter(p, { pass: 'Falsche Eingabe' })
  await visible(p, '.error', 'passt nicht')
  await enter(p, { pass })
  await p.locator('.metric').first().waitFor()
  await click(p, 'areas')
  await heading(p, 'Arbeitsbereiche')
  assert.equal(await sheet(p).locator('.line').count(), 3)
  await close(p)
  await nav(p, 'evidence')
  await row(p, 'Prüfprotokoll').click()
  const file = await load(p, async () => {
    await panel(p, 'get-file')
    await ask(p)
  })
  assert.equal(file.text(), savedFile.text())
  note('Wiederherstellung in getrennter Kopie, vorherige und neue Kopie vorhanden, Anhang identisch')
  // Der Zwischenspeicher für den Zurück-Button ist in manchen Testbrowsern deaktiviert.
  // Deshalb beide Wege prüfen und die simulierte Ereignisfolge eigens kennzeichnen.
  const hidden = await p.evaluate(() => {
    window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }))
    return [
      document.querySelector('#root').textContent.trim(),
      document.querySelectorAll('dialog[open]').length,
      document.body.innerText.includes('Prüfprotokoll')
    ]
  })
  assert.deepEqual(hidden, ['', 0, false])
  await p.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })))
  await visible(p, '.locked', 'Beim Verlassen gesperrt')
  await unlock(p)
  await p.locator('.metric').first().waitFor()
  await nav(p, 'asset')
  await row(p, 'Fiktives Testportal').click()
  await visible(p, '#sheet', 'Fiktives Testportal')
  await p.goto('about:blank')
  await p.goBack()
  await visible(p, '.locked', 'Arbeitsbereiche')
  assert.equal(await sheet(p).count(), 0)
  assert(!(await p.content()).includes('Fiktives Testportal'))
  await unlock(p)
  await p.locator('.metric').first().waitFor()
  await nav(p, 'asset')
  await row(p, 'Fiktives Testportal').click()
  await visible(p, '#sheet', 'Fiktives Testportal')
  note(
    'Simulierter pagehide mit Cache leert die Ansicht. Reales Verlassen und Zurück sperrt ebenfalls. Inhalt nach Entsperren erneut vorhanden.'
  )
}

import { together, suppliers, interruption, processFlow } from './more.mjs'
const flows = { dashboard, secureFlow, together, suppliers, processFlow, interruption }
await begin()
const selected = (key, fallback) => (process.env[key] || fallback).split(',')
try {
  for (const name of selected('QA_BROWSERS', 'chromium,webkit,firefox')) {
    const browser = await launch(name)
    try {
      for (const orig of selected('QA_ORIGINS', 'file,http'))
        for (const k of selected('QA_FLOWS', Object.keys(flows).join(','))) {
          if (k === 'interruption' && name !== 'chromium') continue
          await exercise(browser, [name, orig, k].join('-'), k, (p, c, n) =>
            flows[k](p, c, n, orig === 'file' ? file : http)
          )
        }
    } finally {
      await browser.close()
    }
  }
} finally {
  server.closeAllConnections()
  server.close()
}
