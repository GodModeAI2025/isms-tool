import assert from 'node:assert/strict'
import {
  begin,
  server,
  file,
  http,
  exercise,
  open,
  launch,
  click,
  panel,
  ask,
  submit,
  close,
  sheet,
  heading,
  nav,
  fill,
  load,
  setFile,
  hash,
  actions
} from './driver.mjs'
import { openBackup } from '../src/vault.js'
import { templates } from '../src/catalog.js'
import { days } from '../src/rules.js'

const pass = 'TEST-Muster-1204-Lokal'
const again = 'TEST-Probekopie-1512'
const has = (p, t) => sheet(p).getByText(t, { exact: false }).first().waitFor()
const title = (p, t) => sheet(p).locator('h2.record-title').filter({ hasText: t }).waitFor()
const row = (p, t) => p.locator('main .data-row').filter({ hasText: t }).first()
const enter = async (p, v) => {
  await fill(p, v)
  await submit(p)
}
const err = (p, t) => sheet(p).locator('.error').filter({ hasText: t }).waitFor()
const done = (p) => p.locator('#sheet').waitFor({ state: 'hidden' })
const home = (p) => p.locator('main .metrics').waitFor()
const areaLabel = (d) => 'Bereich ' + JSON.parse(d.text()).id.slice(0, 6).toUpperCase()
const demoExport = async (p) => {
  await click(p, 'backup')
  await heading(p, 'Demo sichern')
  return openBackup((await load(p, () => enter(p, { pass, repeat: pass }))).text(), pass)
}
const saved = async (p, key = pass) => openBackup((await load(p, () => click(p, 'backup'))).text(), key)
const firstButton = (p, a) => sheet(p).locator(actions(a)).first()
async function branches(p, c, note, url) {
  await open(p, url)
  await click(p, 'sidebar')
  await p.locator('.app.thin').waitFor()
  await click(p, 'sidebar')
  await p.locator('.app:not(.thin)').waitFor()
  await click(p, 'meaning')
  await heading(p, 'Anwendbarkeit und Wirksamkeit')
  await close(p)
  await click(p, 'choose-new')
  await panel(p, 'new', 'asset')
  await has(p, 'Unverschlüsselte Demo')
  await fill(p, { title: 'Entwurf Test 678' })
  await sheet(p).locator('#draft-state').filter({ hasText: 'gespeichert' }).waitFor()
  await panel(p, 'cancel')
  await ask(p)
  await done(p)
  await click(p, 'drafts')
  await has(p, 'Entwurf Test 678')
  await panel(p, 'discard')
  await ask(p, 'deny')
  await has(p, 'Entwurf Test 678')
  await panel(p, 'discard')
  await ask(p)
  await has(p, 'Keine Entwürfe')
  await close(p)
  assert.equal(await p.locator('[data-act=drafts]').count(), 0)
  note(
    'Seitenleiste, Erläuterung, Schnellerfassung, Demo-Warnung, Abbruch und Verwerfen eines gespeicherten Entwurfs'
  )
  await nav(p, 'risk')
  await click(p, 'risk-guide')
  await heading(p, 'Risikobewertung')
  await has(p, '10')
  await close(p)
  await nav(p, 'control')
  for (const [filter, length] of [
    ['out', 3],
    ['unseen', 43],
    ['applies', 47],
    ['working', 29]
  ]) {
    await click(p, 'toggle-filter', filter)
    assert((await p.locator('.filter-meta').innerText()).includes(length + ' von 93'))
    assert.equal(await p.locator('.data-row').count(), Math.min(24, length))
    await click(p, 'toggle-filter', filter)
    assert((await p.locator('.filter-meta').innerText()).includes('93 von 93'))
  }
  note('Risikohilfe und alle vier SoA-Filter mit Zählern und sichtbaren Ergebnissen')
  await click(p, 'switch', 'bsig')
  await row(p, 'Risiko und Leitlinien').click()
  const reuse = firstButton(p, 'reuse')
  const target = await reuse.getAttribute('data-x'),
    proof = await reuse.getAttribute('data-id')
  await reuse.click()
  await ask(p, 'deny')
  assert.equal(await reuse.getAttribute('data-id'), proof)
  await reuse.click()
  await ask(p)
  await sheet(p).locator(actions('reuse', proof)).waitFor({ state: 'hidden' })
  await title(p, 'Risiko und Leitlinien')
  await close(p)
  await nav(p, 'task')
  await row(p, 'Schulung aktualisieren').click()
  await panel(p, 'prepare')
  assert.equal(await sheet(p).locator('[name=status]').inputValue(), 'Zur Prüfung')
  await enter(p, { result: 'Probe für die Wirksamkeitskontrolle 18' })
  await has(p, 'Probe für die Wirksamkeitskontrolle 18')
  await close(p)
  const db = await demoExport(p)
  const x = db.rows.find((r) => r.id === target),
    e = db.rows.find((r) => r.id === proof)
  assert(x.links.includes(e.id))
  assert.equal(x.decision, undefined)
  assert.equal(x.applies, 'Offen')
  assert.equal(e.decision.ok, true)
  const task = db.rows.find((r) => r.code === 'M-006')
  assert.equal(task.status, 'Zur Prüfung')
  assert.equal(task.decision, undefined)
  assert.equal(task.result, 'Probe für die Wirksamkeitskontrolle 18')
  note(
    'Beleg zusätzlich verknüpft, bestehender Prüfvermerk erhalten, neue Kontrolle und Maßnahme bleiben ungeprüft',
    { kontrolle: x.ref, nachweis: e.code, aufgabe: task.code }
  )
  await nav(p, 'requests')
  await click(p, 'issue')
  await fill(p, { to: 'Rücklauf 9' })
  await p.locator('#link-search').fill('A.8.13')
  await panel(p, 'pick-visible')
  assert.equal(await sheet(p).locator(actions('unlink')).count(), 1)
  await panel(p, 'unlink')
  assert.equal(await sheet(p).locator(actions('unlink')).count(), 0)
  await panel(p, 'pick-visible')
  const q = await load(p, () => submit(p))
  await done(p)
  assert(q.text().includes('A.8.13') && !q.text().includes('Rücklauf 9'))
  await p.locator('main [data-act="questionnaire"]').filter({ hasText: 'Rücklauf 9' }).click()
  const second = await load(p, () => panel(p, 'handout'))
  assert.deepEqual(second.data, q.data)
  await panel(p, 'withdraw')
  await ask(p, 'deny')
  await panel(p, 'withdraw')
  await ask(p)
  await done(p)
  await p.reload()
  await home(p)
  await nav(p, 'requests')
  await p.locator('main [data-act="questionnaire"]').filter({ hasText: 'Rücklauf 9' }).click()
  await has(p, 'Zurückgezogen')
  assert.equal(await firstButton(p, 'handout').count(), 0)
  assert.equal(await firstButton(p, 'receive').count(), 0)
  await close(p)
  note('Auswahl, Abwahl, bytegleiche erneute Ausgabe des Fragebogens, Widerruf nach Reload', {
    sha256: hash(q.data)
  })
  await nav(p, 'policy')
  await click(p, 'new', 'policy')
  for (const [key, text] of Object.entries(templates)) {
    await panel(p, 'template')
    await p.locator('#ask [name=template]').selectOption(key)
    await ask(p)
    await p.waitForFunction((t) => document.querySelector('#sheet [name=note]').value === t, text)
  }
  await panel(p, 'cancel')
  await ask(p, 'extra')
  await done(p)
  assert.equal(await p.locator('[data-act=drafts]').count(), 0)
  note(
    'Inhalte aller vier Richtlinienvorlagen stimmen mit der Auswahl überein, Änderungen verworfen',
    Object.keys(templates)
  )
  await click(p, 'areas')
  await panel(p, 'remove-area')
  await ask(p, 'deny')
  await panel(p, 'remove-area')
  await ask(p)
  await done(p)
  await home(p)
  const clean = await demoExport(p)
  assert.equal(clean.rows.find((r) => r.code === 'M-006').status, 'Offen')
  assert(!clean.requests.some((q) => q.to === 'Rücklauf 9'))
  note('Zurücksetzen der Beispieldaten erst nach Bestätigung, erneute Sicherung geprüft')
}

async function recovery(p, c, note, url) {
  await open(p, url)
  await click(p, 'create-area')
  const first = await load(p, () =>
    enter(p, {
      title: 'Nur internes Muster',
      scope: 'Schutzbereich D',
      owner: 'Fiktives Team',
      pass,
      repeat: pass
    })
  )
  const area = areaLabel(first)
  await nav(p, 'risk')
  await click(p, 'new', 'risk')
  await heading(p, 'Zuerst ein Asset anlegen')
  await panel(p, 'new', 'asset')
  await enter(p, { title: 'Archiv', owner: 'Alleinige Stelle' })
  await title(p, 'Archiv')
  await close(p)
  await nav(p, 'asset')
  if (await p.locator(actions('more-filters')).count()) await click(p, 'more-filters')
  const person = p.locator('main select[data-filter=owner]')
  await person.selectOption('Alleinige Stelle')
  await row(p, 'Archiv').click()
  await panel(p, 'edit')
  await enter(p, { owner: 'Neue Stelle' })
  await title(p, 'Archiv')
  await close(p)
  assert.equal(await person.inputValue(), 'Alleinige Stelle')
  assert((await person.locator('option:checked').innerText()).includes('0 Treffer'))
  assert.equal(await p.locator('.data-row').count(), 0)
  await click(p, 'reset')
  assert((await row(p, 'Archiv').innerText()).includes('Neue Stelle'))
  note(
    'Leerer Bereich führt zur benötigten Anlage, Filter bleibt auch nach Änderung des einzigen Treffers sichtbar'
  )
  await nav(p, 'control')
  const newControl = async (ref, label) => {
    await click(p, 'new', 'control')
    await enter(p, { title: label, ref, question: 'Wie wird die Zuordnung geprüft?' })
    await title(p, label)
  }
  await newControl('X.04', 'Erste Zuordnung')
  await panel(p, 'edit')
  await enter(p, { ref: 'X.05' })
  await title(p, 'Erste Zuordnung')
  await close(p)
  await newControl('X.04', 'Andere Zuordnung')
  await close(p)
  await nav(p, 'policy')
  await click(p, 'new', 'policy')
  const text = 'Synthetischer Anhang nur im Verlauf'
  await fill(p, {
    title: 'Probeanweisung',
    owner: 'Team D',
    edition: '1.0',
    note: 'Nur im Prüffall',
    due: days(25)
  })
  await setFile(p, 'Pruefung.txt', Buffer.from(text), 'attachment')
  await submit(p)
  await title(p, 'Probeanweisung')
  await panel(p, 'edit')
  await enter(p, { noFile: true, edition: '2.0' })
  await title(p, 'Probeanweisung')
  assert.equal(await firstButton(p, 'get-file').count(), 0)
  await sheet(p).locator('summary').filter({ hasText: 'Verlauf' }).click()
  await sheet(p).locator('details .line').filter({ hasText: 'Bearbeitet' }).first().click()
  const old = await load(p, async () => {
    await panel(p, 'old-file')
    await ask(p)
  })
  assert.equal(old.text(), text)
  assert.equal(old.name, 'Pruefung.txt')
  await panel(p, 'cancel')
  await title(p, 'Probeanweisung')
  await close(p)
  const out = await load(p, () => click(p, 'backup'))
  const checkDb = async (d, key = pass) => {
    const db = await openBackup(d.text(), key)
    assert.equal(db.rows.find((r) => r.ref === 'X.04').title, 'Andere Zuordnung')
    assert.equal(db.rows.find((r) => r.ref === 'X.05').title, 'Erste Zuordnung')
    assert.equal(db.rows.find((r) => r.type === 'policy').attachment, undefined)
    assert.equal(db.files[db.log.find((v) => v.before?.attachment).before.attachment].hash, hash(old.data))
    return db
  }
  const original = await checkDb(out)
  note(
    'Kontrollkennung neu vergeben, Anhang entfernt, früheren Anhang aus Verlauf geladen und in echter Sicherung geprüft',
    { hash: hash(old.data) }
  )
  await click(p, 'areas')
  await panel(p, 'import-area')
  const corrupt = JSON.parse(out.text())
  corrupt.cipher = (corrupt.cipher[0] === 'z' ? 'a' : 'z') + corrupt.cipher.slice(1)
  await setFile(p, 'Defekt.isms', Buffer.from(JSON.stringify(corrupt)))
  await enter(p, { pass })
  await err(p, 'beschädigt')
  await close(p)
  assert.deepEqual(await saved(p), original)
  await click(p, 'areas')
  await heading(p, 'Arbeitsbereiche')
  assert.equal(await sheet(p).locator('.line').count(), 2)
  await panel(p, 'import-area')
  await setFile(p, 'Regulaer.isms', out.data)
  await enter(p, { pass })
  await done(p)
  await home(p)
  const fromRestored = await load(p, () => click(p, 'backup'))
  const restored = await checkDb(fromRestored)
  assert.notEqual(areaLabel(fromRestored), area)
  assert.deepEqual(restored.rows, original.rows)
  assert.deepEqual(restored.files, original.files)
  assert.deepEqual(restored.log.slice(1), original.log)
  note(
    'Beschädigte Datei abgewiesen, bisheriger Inhalt identisch, gültige Datei getrennt mit allen Anhängen und der gesamten Historie wiederhergestellt'
  )
  await click(p, 'areas')
  await panel(p, 'copy-area')
  const copy = await load(p, () => enter(p, { pass: again, repeat: again }))
  const copyLabel = areaLabel(copy)
  assert.notEqual(copyLabel, area)
  assert.notEqual(copyLabel, areaLabel(fromRestored))
  assert.deepEqual((await checkDb(copy, again)).rows, original.rows)
  await assert.rejects(openBackup(copy.text(), pass))
  await click(p, 'areas')
  await panel(p, 'remove-area')
  await enter(p, { name: area, pass: again })
  await err(p, 'Kennung')
  await enter(p, { name: copyLabel, pass })
  await err(p, 'passt nicht')
  await close(p)
  assert.equal((await saved(p, again)).scope.title, 'Nur internes Muster')
  await click(p, 'areas')
  await panel(p, 'remove-area')
  await enter(p, { name: copyLabel, pass: again })
  await done(p)
  await p.locator('.locked').waitFor()
  assert.equal(await p.locator('.locked .line').count(), 3)
  assert(!(await p.locator('body').innerText()).includes(copyLabel))
  assert(!(await p.locator('body').innerText()).includes('Nur internes Muster'))
  note(
    'Kopie mit eigener Passphrase. Löschen bei falscher Kennung oder Passphrase verhindert, ausschließlich die angegebene Kopie entfernt'
  )
  await p.locator('.locked .line').filter({ hasText: 'Beispielbereich' }).click()
  await home(p)
  await click(p, 'areas')
  await panel(p, 'remove-area')
  await ask(p, 'extra')
  await p.locator('.locked').waitFor()
  assert.equal(await p.locator('.locked .line').count(), 2)
  await click(p, 'demo')
  await home(p)
  assert.equal(await p.locator('.donut strong').innerText(), '62 %')
  await p.reload()
  await p.locator('.locked .line').filter({ hasText: area }).click()
  await enter(p, { pass })
  await home(p)
  assert.deepEqual(await saved(p), original)
  note(
    'Beispielbereich entfernt und erneut angelegt. Nach Neuladen und Entsperren ist der ursprüngliche Bereich vollständig gleich.'
  )
}
async function unavailable(p, c, note, url) {
  // Der Fehler ist simuliert. Die Zustandsanzeige und die Blockade sind echte Browseraktionen.
  await p.addInitScript(() =>
    Object.defineProperty(window, 'indexedDB', {
      configurable: true,
      get() {
        throw new DOMException('Blockiert', 'SecurityError')
      }
    })
  )
  await open(p, url)
  await p.getByText('Nur im Arbeitsspeicher', { exact: true }).first().waitFor()
  await click(p, 'create-area')
  await heading(p, 'Eigener Bereich nicht verfügbar')
  assert.equal(await sheet(p).locator('input[type=password]').count(), 0)
  await panel(p, 'browser')
  await heading(p, 'Browser testen')
  assert(
    (
      await sheet(p).locator('section').filter({ hasText: 'Lokaler Speicher' }).first().innerText()
    ).includes('Fehlt')
  )
  assert.equal(await firstButton(p, 'persist').count(), 0)
  await close(p)
  const demo = await demoExport(p)
  assert.equal(demo.rows.filter((e) => e.type === 'risk').length, 8)
  note(
    'Simuliert blockierte IndexedDB zeigt Warnung, verhindert Eingabe eigener Daten und erlaubt verschlüsselte Demo-Sicherung'
  )
}
async function storage(p, c, note, url) {
  await open(p, url)
  await click(p, 'browser')
  await heading(p, 'Browser testen')
  if (!(await firstButton(p, 'persist').count())) {
    assert.equal(await p.evaluate(() => typeof navigator.storage?.persist), 'undefined')
    note('Im Browser ist diese optionale Schnittstelle nicht vorhanden. Keine inaktive Schaltfläche.')
    return
  }
  await panel(p, 'persist')
  const result = p.locator('#persist-result:visible')
  await result.waitFor()
  await p.waitForTimeout(500)
  const text = await result.innerText()
  assert.match(text, /dauerhaften Speicher|Speicheranfrage/)
  const pending = text.includes('Anfrage für')
  assert.equal(await firstButton(p, 'persist').isDisabled(), pending)
  await close(p)
  const copy = await demoExport(p)
  assert.equal(copy.rows.filter((r) => r.type === 'risk').length, 8)
  note(
    pending
      ? 'Offene Browserentscheidung klar ausgewiesen, Schließen und Sichern möglich'
      : 'Entscheidung im isolierten Profil sichtbar und Sichern möglich',
    text.slice(0, 164)
  )
}
const flows = { branches, recovery, unavailable, storage, forks }
await begin()
const selected = (key, fallback) => (process.env[key] || fallback).split(',')
try {
  for (const name of selected('QA_BROWSERS', 'chromium,webkit,firefox')) {
    const browser = await launch(name)
    try {
      for (const orig of selected('QA_ORIGINS', 'file,http'))
        for (const k of selected('QA_SAFETY', Object.keys(flows).join(','))) {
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

async function forks(p, c, note, url) {
  await open(p, url)
  await click(p, 'create-area')
  await load(p, () =>
    enter(p, { title: 'Probeentwürfe', owner: 'Fiktives Team', scope: 'Testsystem', pass, repeat: pass })
  )
  await nav(p, 'asset')
  await click(p, 'new', 'asset')
  await fill(p, { title: 'Offener Entwurf', note: 'Gemeinsamer Anfang' })
  const savedHint = (q) => warningDraft(q, 'gespeichert')
  const warningDraft = (q, t) => q.locator('#draft-state').filter({ hasText: t }).waitFor()
  await savedHint(p)
  await panel(p, 'cancel')
  await ask(p)
  await done(p)
  const other = await c.newPage()
  const fresh = async (q) => {
    await q.goto(url)
    await q.locator('.locked .line').filter({ hasText: 'Bereich ' }).first().click()
    await enter(q, { pass })
    await heading(q, 'Entwürfe')
  }
  await fresh(other)
  await click(p, 'drafts')
  await panel(p, 'resume')
  await panel(other, 'resume')
  await warningDraft(p, 'geöffnet')
  await warningDraft(other, 'geöffnet')
  await fill(p, { title: 'Bearbeitung A', note: 'Nur im ersten Fenster' })
  await savedHint(p)
  await fill(other, { title: 'Bearbeitung B', note: 'Nur im zweiten Fenster' })
  await savedHint(other)
  const check = await c.newPage()
  await fresh(check)
  const names = await sheet(check).locator('[data-act=resume] strong').allInnerTexts()
  note('Zwei offene Bearbeitungen mit gemeinsamem Anfang, in neuem Fenster sichtbare Texte', names)
  assert.deepEqual(names.sort(), ['Bearbeitung A', 'Bearbeitung B'])
  await panel(
    check,
    'discard',
    await sheet(check)
      .locator('[data-act=resume]')
      .filter({ hasText: 'Bearbeitung A' })
      .getAttribute('data-id')
  )
  await fill(p, { title: 'Bearbeitung A2' })
  await savedHint(p)
  await ask(check)
  await err(check, 'geändert')
  await close(check)
  await submit(other)
  await title(other, 'Bearbeitung B')
  await close(other)
  await submit(p)
  await title(p, 'Bearbeitung A2')
  await close(p)
  await check.reload()
  await check.locator('.locked .line').filter({ hasText: 'Bereich ' }).first().click()
  await enter(check, { pass })
  await home(check)
  assert.equal(await sheet(check).count(), 0)
  assert.equal(await check.locator('[data-act=drafts]').count(), 0)
  const copy = await saved(check)
  const entries = copy.rows.filter((r) => r.type === 'asset')
  assert.equal(entries.length, 2)
  assert.equal(entries.find((r) => r.title === 'Bearbeitung A2').note, 'Nur im ersten Fenster')
  assert.equal(entries.find((r) => r.title === 'Bearbeitung B').note, 'Nur im zweiten Fenster')
  note(
    'Löschversuch mit veraltetem Stand verweigert, beide Fassungen bewusst gespeichert, in tatsächlichem Download vorhanden'
  )
}
