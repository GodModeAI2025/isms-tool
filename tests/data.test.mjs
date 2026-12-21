import test from 'node:test'
import assert from 'node:assert/strict'
import { unzipSync, zipSync } from 'fflate'
import { catalogue, cross } from '../src/catalog.js'
import {
  createData,
  requireCurrent,
  save,
  saveScope,
  decide,
  archive,
  restore,
  restoreVersion,
  current,
  examine,
  uid,
  validateData,
  collectFiles
} from '../src/model.js'
import { types } from '../src/schema.js'
import { inspect, score, band, day, days, months, goalMet, isoDate } from '../src/rules.js'
import { demoData } from '../src/demo.js'
import {
  applyCsv,
  parseCSV,
  prepareCsv,
  csvTemplate,
  csv,
  proofFromCsv,
  issue,
  checkReturn,
  takeReturn,
  calendar
} from '../src/exchange.js'
import {
  seal,
  backup,
  openBackup,
  decryptSlot,
  commit,
  writeSlot,
  saveDraft,
  DraftConflict,
  removeDraft,
  drafts,
  removeArea,
  sha,
  makeFile,
  addFile,
  fileBytes,
  validateAll,
  checkPassword,
  changed,
  Conflict,
  utf,
  textBytes
} from '../src/vault.js'
import { makeBundle } from '../src/report.js'

const fresh = () =>
  createData({ title: 'Testgebiet', owner: 'Leitung', scope: 'Testsystem', due: days(80) })
const row = (db, k, p = {}) => save(db, k, { title: 'Beispiel ' + k, owner: 'Team', due: days(14), ...p })
const sign = (db, r) => decide(db, r.id, true, 'Revision', 'Prüfung abgeschlossen.')
const pass = 'nur lokale Testeingabe 527'
function change(db, r, fields) {
  return save(db, r.type, { ...r, ...fields }, r.id)
}
function build() {
  const db = fresh(),
    a = row(db, 'asset')
  const r = row(db, 'risk', { links: [a.id], note: 'Ursache', plan: 'Aktion', reason: 'Weniger häufig' })
  const c = change(db, inspect(db).refs.get('A.8.13'), {
    owner: 'Team',
    applies: 'Ja',
    note: 'Betrieb',
    due: days(12),
    status: 'Umgesetzt',
    process: 'Routine'
  })
  const proof = row(db, 'evidence', {
    observed: day(),
    origin: 'Ablage',
    note: 'Stichprobe',
    due: days(4),
    links: [c.id]
  })
  return { db, a, r, c, proof }
}
test('Alle Katalogbereiche haben eindeutige Kennungen und gültige Querverweise', () => {
  const db = fresh(),
    v = inspect(db)
  assert.equal(catalogue.length, 110)
  assert.equal(v.refs.size, 110)
  for (const [chapter, n] of [
    [5, 37],
    [6, 8],
    [7, 14],
    [8, 34]
  ])
    for (let j = 1; j <= n; j++) assert(v.refs.get('A.' + chapter + '.' + j).question.length > 18)
  for (const [key, related] of Object.entries(cross)) {
    const c = v.refs.get(key)
    assert.equal(v.topics(c).length, related.length)
    for (const a of related) assert(v.topics(v.refs.get(a)).includes(c))
  }
  assert.deepEqual(v.stats(), { all: 93, yes: 0, na: 0, unseen: 93, done: 0, working: 0 })
  validateData(db)
})
test('Demodaten haben echte Verknüpfungen und alle Register', async () => {
  const db = demoData(),
    v = inspect(db)
  for (const k of types) assert(v.sets[k].length, k)
  assert.equal(v.metrics().late, 2)
  assert.equal(v.metrics().risks, 8)
  assert.equal(v.metrics().high, 3)
  assert.equal(v.metrics().outdated, 1)
  assert.equal(v.metrics().findings, 1)
  assert(v.metrics().working > 20)
  assert(!v.effective(v.refs.get('A.8.13')))
  await validateAll(db)
})
test('Behandlung benötigt ein Asset und vollständige Skalen', () => {
  const { db, a, r } = build()
  assert.throws(() => change(db, r, { links: [] }), /Asset/)
  assert.throws(() => change(db, r, { impact: '9' }), /Auswahl/)
  assert.throws(() => change(db, r, { links: [a.id, r.id] }), /Verknüpfung/)
  assert.throws(() => archive(db, a.id), /Verknüpfungen/)
  assert.equal(score(r, false), 9)
  assert.equal(score(r), 6)
  for (let i = 1; i <= 5; i++)
    for (let j = 1; j <= 5; j++)
      assert.equal(score({ ...r, remainingL: String(i), remainingI: String(j) }), i * j)
  assert.deepEqual([4, 5, 9, 10, 14, 15, 25].map(band), [0, 1, 1, 2, 2, 3, 3])
})
test('Erhöhte Prüfung reagiert auch auf eine geänderte Schwelle', () => {
  const { db, r } = build()
  sign(db, r)
  assert.equal(inspect(db).status(current(db, r.id)), 'Akzeptiert')
  saveScope(db, { ...db.scope, threshold: '6' })
  assert.equal(inspect(db).status(current(db, r.id)), 'Erneut prüfen')
  assert.throws(() => sign(db, r), /Leitung/)
  assert.throws(() => decide(db, r.id, true, ' TEAM ', 'Angenommen', 'Leitung ist einverstanden'), /zweite/)
  const next = decide(db, r.id, true, 'Freigabe', 'Angenommen', 'Leitung ist einverstanden')
  assert.equal(inspect(db).status(next), 'Akzeptiert')
  assert(!change(db, next, { reason: 'anders' }).decision)
  validateData(db)
})
test('Wirksamkeit erfordert die freigegebene und noch gültige Nachweisfassung', () => {
  const { db, c, proof } = build()
  assert.throws(() => sign(db, c), /Nachweis/)
  const e = sign(db, proof),
    checked = sign(db, c)
  assert(inspect(db).effective(checked))
  assert(inspect(db, days(4)).effective(checked))
  assert(!inspect(db, days(5)).effective(checked))
  const e2 = change(db, e, { note: 'Neue Stichprobe' })
  sign(db, e2)
  assert(!inspect(db).effective(checked))
  const renewed = sign(db, c)
  assert(inspect(db).effective(renewed))
  assert.equal(inspect(db).stats().working, 1)
  const gap = row(db, 'evidence', {
    links: [c.id],
    origin: 'Nachmeldung',
    observed: day(),
    note: 'Fehlende Quittung',
    result: 'Abweichung'
  })
  assert(!inspect(db).effective(renewed))
  assert.throws(() => sign(db, c), /Abweichung/)
  decide(db, gap.id, false, 'Revision', 'Falscher Dienst zugeordnet')
  assert(inspect(db).effective(renewed))
  archive(db, e.id)
  assert(!inspect(db).effective(renewed))
  restore(db, e.id)
  assert(!inspect(db).effective(renewed))
  validateData(db)
})
test('SoA und BSIG bleiben bei gemeinsamer Evidenz unabhängig', () => {
  const { db, c, proof } = build()
  const other = inspect(db).refs.get('§ 30 Nr. 3')
  const another = change(db, other, {
    applies: 'Ja',
    status: 'Umgesetzt',
    note: 'Dienst',
    owner: 'Team',
    due: days(30),
    process: 'Testnachweis',
    links: [proof.id]
  })
  sign(db, proof)
  sign(db, c)
  const ctx = inspect(db)
  assert.equal(ctx.proofs(another).length, 1)
  assert(!ctx.effective(another))
  sign(db, another)
  assert.equal(inspect(db).stats().working, 1)
  assert.equal(inspect(db).stats(inspect(db).sets.control).working, 2)
  assert.throws(() => archive(db, c.id), /Katalog/)
  assert.throws(() => change(db, another, { ref: 'eigene Nummer' }), /Prüffrage/)
  validateData(db)
})
test('Eigene Kontrollen und Ausschlussgründe', () => {
  const db = fresh()
  const c = row(db, 'control', {
    ref: 'U1',
    question: 'Test?',
    group: 'Süd',
    applies: 'Nein',
    note: 'Andere Einheit'
  })
  assert.equal(inspect(db).soa.length, 94)
  assert.throws(() => change(db, c, { note: '  ' }), /begründen/)
  assert.throws(() => row(db, 'control', { ref: 'u1', group: 'Süd', question: 'Wer?' }), /bereits/)
  archive(db, c.id)
  assert.equal(inspect(db).soa.length, 93)
  assert.equal(restore(db, c.id).applies, 'Nein')
})
test('Entscheidung, Rückgabe und Folgetermin entstehen je Turnus nur einmal', () => {
  const db = fresh()
  let task = row(db, 'task', { interval: '1' })
  assert.throws(() => sign(db, task), /Ergebnis/)
  task = change(db, task, { result: 'Erfolg', status: 'Zur Prüfung' })
  decide(db, task.id, false, 'Leitung', 'Details ergänzen')
  assert.equal(inspect(db).status(current(db, task.id)), 'Zurückgegeben')
  const closed = sign(db, task)
  const follow = db.rows.filter((r) => r.previous === task.id)
  assert.equal(follow.length, 1)
  assert.equal(follow[0].due, months(task.due, 1))
  assert.throws(() => sign(db, closed), /abgeschlossen/)
  sign(db, change(db, closed, { result: 'Korrigiert' }))
  assert.equal(inspect(db).sets.task.length, 2)
  assert.equal(months('2028-01-31', 1), '2028-02-29')
  assert.equal(months('2029-01-31', 1), '2029-02-28')
  validateData(db)
})
test('Audit mit Befunden, erneute Prüfung nach veränderter Kontrolle und Nachprüfung', () => {
  const { db, c } = build()
  const a = row(db, 'audit', {
    start: day(),
    links: [c.id],
    note: 'Umfang',
    result: 'Prüfung dokumentiert'
  })
  assert.throws(() => sign(db, a), /Kontrolle/)
  const before = examine(db, a.id, c.id, 'Nicht geprüft', 'Revision', 'Termin ausstehend')
  assert.equal(inspect(db).tested(before, c), false)
  assert.equal(inspect(db).testState(before, c), 'Offen')
  assert.throws(() => sign(db, before), /Kontrolle/)
  for (let n = 0; n < 2; n++) examine(db, a.id, c.id, 'Abweichung', 'Revision', 'Befund ' + n)
  const [f] = inspect(db).sets.finding
  assert.equal(inspect(db).sets.finding.length, 1)
  assert.throws(() => sign(db, f), /Korrektur/)
  assert.throws(() => row(db, 'finding', { note: 'Ohne' }), /Audit/)
  sign(db, change(db, f, { result: 'Maßnahme wurde geprüft.', reason: 'Unklarer Auftrag' }))
  const moved = change(db, c, { process: 'Geändert' })
  assert.throws(() => sign(db, a), /Kontrolle/)
  examine(db, a.id, moved.id, 'Bestanden', 'Leitung', 'Erledigt')
  sign(db, a)
  assert.throws(() => examine(db, a.id, c.id, 'Bestanden', 'Leitung', 'Erledigt'), /offenes Audit/)
  validateData(db)
})
test('Vorfall bleibt bis zur dokumentierten Meldeentscheidung offen', () => {
  const db = fresh(),
    r = row(db, 'incident', { observed: days(-1) + 'T09:10', note: 'Zeitweise Verzögerung' })
  assert(
    inspect(db)
      .alerts()
      .some((a) => a.number === 3)
  )
  assert.throws(() => sign(db, r), /Meldungen/)
  sign(db, change(db, r, { notify: 'Keine Meldung nötig', reason: 'Test', result: 'Beendet' }))
  assert.equal(inspect(db).metrics().incidents, 0)
})
test('Zielfortschritt und gespeicherte Kennzahlen sind voneinander unabhängig', () => {
  const db = fresh()
  const a = row(db, 'objective', {
    measure: 'Dauer',
    unit: 'h',
    target: '1,5',
    actual: '1.2',
    op: 'Höchstens',
    note: 'Protokoll'
  })
  assert(goalMet(a))
  const r = row(db, 'review', { observed: day(), note: 'Zwischenstand', result: 'Beschluss' })
  change(db, a, { actual: '2.5' })
  assert.equal(inspect(db).metrics().goals, 0)
  assert.equal(r.snapshot.values.goals, 1)
  validateData(db)
})
test('Frühere Inhalte lassen sich ohne alte Freigabe zurückholen', () => {
  const db = fresh()
  const a = sign(db, row(db, 'policy', { edition: '2.1', note: 'Erste Fassung' }))
  const b = change(db, a, { note: 'Zweite Fassung' })
  assert(!b.decision)
  const c = restoreVersion(db, db.log[0].id)
  assert.equal(c.note, 'Erste Fassung')
  assert(!c.decision)
  assert.throws(() => requireCurrent(db, c.id, b.v), /geändert/)
  validateData(db)
})
test('Verlauf ist begrenzt und bleibt lesbar', () => {
  const db = fresh()
  let a = row(db, 'asset')
  for (let j = 0; j < 2515; j++) a = change(db, a, { title: 'Kopie ' + j })
  assert.equal(db.log.length, 2500)
  assert.equal(db.log.filter((e) => e.before).length, 400)
  validateData(db)
})
test('Vollständige Datenvalidierung weist fehlerhafte Felder und Katalogänderungen zurück', () => {
  const db = demoData()
  for (const edit of [
    (v) => v.rows.pop() && v.rows.shift(),
    (v) => v.rows[0].links.push(uid()),
    (v) => (v.scope.title = ' '),
    (v) => (v.rows[0].question = 'Ersatz'),
    (v) => (v.rows[0].other = true),
    (v) => (v.rows[1].id = v.rows[0].id),
    (v) => (v.schema = 3),
    (v) => (v.rows[1].decision = { ok: true }),
    (v) => (v.rows[1].type = 'constructor'),
    (v) => (v.rows[2].status = 'Fremd')
  ]) {
    const bad = structuredClone(db)
    edit(bad)
    assert.throws(() => validateData(bad))
  }
  assert(!isoDate('2027-02-29'))
  assert(isoDate('2028-02-29'))
})
test('CSV übernimmt mehrzeilige Felder, schützt Tabellen und stoppt bei fehlerhafter Breite', () => {
  const sample = [
    ['Spalte 1', 'Spalte 2'],
    ['Äpfel; Birnen', 'Er fragte "Wie?"\nZweite Zeile']
  ]
  const flat = csv(sample)
  assert.deepEqual(parseCSV(flat).rows, [sample[1]])
  assert(
    csv([['=123', ' +123', '-3', '@A', '\t+1']])
      .replace(/^\uFEFF/, '')
      .split(';')
      .every((s) => s[0] === '"' && s[1] === "'")
  )
  assert.throws(() => parseCSV('A;B\n1;2\n3;4;5'), /Datensatz 2/)
  assert.throws(() => parseCSV('A;B\n"x;y'), /geschlossen/)
  const db = fresh()
  for (const k of ['asset', 'control']) {
    const sample = csvTemplate(k)
    assert.equal(applyCsv(db, k, sample).length, 1)
    assert.throws(() => applyCsv(db, k, sample), /doppelte/)
  }
  validateData(db)
})
test('Prüflisten aggregieren aktive Zeilen ohne Personen in das Ergebnis zu übernehmen', () => {
  const db = fresh(),
    t = 'Konto;Aktiv;MFA\nA1-MARKER;Ja;Nein\nA2;Nein;Nein\nA3;Ja;Ja'
  const stats = prepareCsv(db, 'mfa', t)
  assert.deepEqual([stats.count, stats.skip, stats.pass, stats.fail], [3, 1, 1, 1])
  const r = proofFromCsv(db, stats, 'a'.repeat(64))
  assert(!JSON.stringify(r).includes('A1-MARKER'))
  assert.equal(r.result, 'Abweichung')
  assert.throws(() => prepareCsv(db, 'training', 'Kennung;Teilgenommen\nP1;Vielleicht'), /Nein/)
  assert.throws(() => prepareCsv(db, 'restore', 'Dienst;Wiederhergestellt\nS;Ja\nS;Nein'), /doppelte/)
})
test('Fragebögen binden Antworten an die Fassung, ohne Entscheidungen zu übernehmen', () => {
  const { db, c } = build()
  const q = issue(db, [c.id], 'Team', days(12))
  const p = {
    format: 'isms-antwort-1',
    id: q.id,
    date: day(),
    by: 'Team',
    answers: [{ id: c.id, v: c.v, reply: 'Ja', text: 'Antwort' }]
  }
  assert.throws(() => checkReturn(db, { ...p, id: uid() }), /kein Fragebogen/)
  assert.throws(() => checkReturn(db, { ...p, answers: [] }), /Unvollständig/)
  change(db, c, { process: 'Korrigiert' })
  assert(checkReturn(db, p)[0].changed)
  const [id] = takeReturn(db, p, days(7))
  assert.equal(current(db, id).result, 'Ungeklärt')
  assert(!current(db, id).decision)
  assert.throws(() => takeReturn(db, p, days(7)), /abgeschlossen/)
  validateData(db)
})
test('ICS verwendet stabile Kennungen, maskiert Trennzeichen und faltet nach UTF-8-Bytes', () => {
  const db = fresh(),
    a = row(db, 'task', { title: 'Übergabe, Test; ' + 'ä'.repeat(90) })
  const raw = calendar(inspect(db), db)
  assert(raw.includes('UID:' + a.id + '@isms-studio.invalid'))
  for (const line of raw.split('\r\n')) assert(utf(line).length <= 75)
  assert(raw.replaceAll('\r\n ', '').includes('Übergabe\\, Test\\; '))
})
test('AES-GCM-Sicherung mit Anhängen, neue Zufallswerte und strenge Wiederherstellung', async () => {
  const db = fresh()
  const file = await makeFile(new File(['DATEI-MARKER'], 'beleg.txt'))
  const fileId = addFile(db, file)
  const doc = save(
    db,
    'evidence',
    { title: 'Schutz', owner: 'Team', observed: day(), due: days(90), origin: 'Ablage' },
    '',
    { attachment: fileId }
  )
  assert.equal(addFile(db, file), fileId)
  const sealed = await seal(db, pass),
    raw = backup(sealed)
  assert(!raw.includes('DATEI-MARKER') && !raw.includes('Testgebiet'))
  assert.equal(sealed.key.extractable, false)
  assert.deepEqual(await openBackup(raw, pass), db)
  assert.equal((await decryptSlot(sealed, pass)).db.rows.at(-1).title, 'Schutz')
  await assert.rejects(openBackup(raw, 'falsche Passphrase'))
  const envelope = JSON.parse(raw)
  for (const v of [
    { rev: uid() },
    { iterations: 20 },
    { cipher: (envelope.cipher[0] === 'a' ? 'b' : 'a') + envelope.cipher.slice(1) }
  ])
    await assert.rejects(openBackup(JSON.stringify({ ...envelope, ...v }), pass))
  await assert.rejects(fileBytes({ ...file, hash: '0'.repeat(64) }))
  assert.throws(() => checkPassword('kurz', 'kurz'))
  assert.throws(() => checkPassword(pass, pass + 'mehr'))
  await assert.rejects(makeFile(new File(['x'], 'fremd.html')))
  change(db, doc, { note: 'Version 2' })
  save(db, 'evidence', { ...current(db, doc.id), note: 'Text' }, doc.id, { attachment: null })
  collectFiles(db)
  assert(db.files[fileId])
})
test('Zwei Stände, Entwurf, Versionskonflikt und Wiederaufnahme', async () => {
  const s = await seal(fresh(), pass)
  await writeSlot(s)
  const token = await saveDraft(s, uid(), { feld: 'ENTWURF' })
  assert.equal((await drafts(s))[0].data.feld, 'ENTWURF')
  const { next } = await commit(s, (db) => row(db, 'asset'), token)
  assert.equal((await drafts(s)).length, 0)
  assert.equal(await changed(s), 'changed')
  assert.notEqual(s.body.iv, next.body.iv)
  await assert.rejects(writeSlot(s, s.meta.rev), Conflict)
  const next2 = await commit(s, (db) => row(db, 'vendor', { service: 'Archiv' }))
  assert.equal(inspect(next2.next.db).sets.asset.length, 1)
  assert.equal(inspect(next2.next.db).sets.vendor.length, 1)
  await removeArea(next2.next.meta)
  assert.equal(await changed(next), 'gone')
})
test('Prüfpaket mit Prüfsummen, allen Registern und ausdrücklicher Anhangswahl', async () => {
  const db = demoData()
  const id = addFile(db, await makeFile(new File(['test'], 'Anhang.txt')))
  save(
    db,
    'policy',
    {
      title: '<script>window.bad=true</script>',
      owner: 'Team',
      edition: '1',
      due: day(),
      note: 'Meine Vorgabe'
    },
    '',
    { attachment: id }
  )
  for (const include of [true, false]) {
    const list = await makeBundle(db, include)
    const content = unzipSync(zipSync(Object.fromEntries(list.map((f) => [f.name, f.data]))))
    assert.equal(Object.keys(content).filter((k) => k.startsWith('Anhaenge/')).length, include ? 1 : 0)
    for (const entry of textBytes(content.SHA256SUMS).trim().split('\n')) {
      const [hash, name] = entry.split('  ')
      assert.equal(await sha(content[name]), hash)
    }
    const html = textBytes(content['Berichte/Richtlinienmappe.html'])
    assert(!html.includes('<script>'))
    assert(html.includes('&lt;script&gt;'))
    assert.equal(parseCSV(textBytes(content['Register/SoA.csv'])).rows.length, 93)
    assert.equal(Object.keys(content).filter((k) => k.endsWith('.html')).length, 6)
  }
})

test('Eigene Kennung neu vergeben und historische Fassung getrennt erhalten', async () => {
  const db = fresh()
  const make = (ref) => row(db, 'control', { ref, question: 'Prüfpunkt', group: 'Team' })
  const a = make('X.7')
  change(db, a, { ref: 'X.8' })
  const old = db.log[0].id
  const b = make('X.7')
  const again = await openBackup(backup(await seal(db, pass)), pass)
  assert.equal(current(again, a.id).ref, 'X.8')
  assert.equal(current(again, b.id).ref, 'X.7')
  assert.throws(() => restoreVersion(again, old), /Kennung/)
  assert.equal(current(again, a.id).ref, 'X.8')
  change(again, current(again, b.id), { ref: 'X.9' })
  restoreVersion(again, old)
  assert.equal(current(again, a.id).ref, 'X.7')
  validateData(again)
  archive(again, b.id)
  assert.throws(() => change(again, current(again, a.id), { ref: 'x.9' }), /Kennung/)
  assert.deepEqual(inspect(db).topics(make('constructor')), [])
})

test('Unvollständige Fassung darf keinen wiederherstellbaren Speicherstand ersetzen', async () => {
  const s = await seal(fresh(), pass)
  await writeSlot(s)
  const token = await saveDraft(s, uid(), { feld: 'Text erhalten' })
  await assert.rejects(
    commit(
      s,
      (db) => {
        db.scope.due = '2026-02-31'
      },
      token
    ),
    /Datum/
  )
  assert.equal(await changed(s), 'same')
  assert.equal((await drafts(s))[0].data.feld, 'Text erhalten')
  const { next } = await commit(s, (db) => row(db, 'asset'), token)
  assert.equal((await openBackup(backup(next), pass)).rows.at(-1).title, 'Beispiel asset')
  assert.equal((await drafts(next)).length, 0)
  await removeArea(next.meta)
})

import { protectReturn, openReturn, draftType, answerType } from '../src/returns.js'
test('Zwischenstand und Rückgabe haben getrennte Dateiformate und bleiben vom Bereich getrennt', async () => {
  const d = {
    id: uid(),
    format: 'isms-antwort-1',
    answers: [{ text: 'Muster 197, vertrauliche Antwort', reply: 'Ja' }]
  }
  const out = await protectReturn(d, answerType, pass, pass)
  const draft = await protectReturn(d, draftType, pass, pass)
  assert(!JSON.stringify(out).includes('Muster 197'))
  assert(!JSON.stringify(draft).includes('Muster 197'))
  assert.deepEqual(await openReturn(out, answerType, pass), d)
  assert.deepEqual(await openReturn(draft, draftType, pass), d)
  await assert.rejects(openReturn(draft, answerType, pass))
  await assert.rejects(openReturn({ ...draft, format: answerType }, answerType, pass))
  await assert.rejects(openReturn(out, answerType, 'Falsche Testeingabe'))
  await assert.rejects(openReturn({ ...out, id: uid() }, answerType, pass))
  await assert.rejects(openBackup(JSON.stringify(out), pass))
  await assert.rejects(protectReturn(d, answerType, pass, 'Abweichend'))
})

test('Konkurrierende Entwürfe nur mit der angezeigten Versionskennung löschen oder verbuchen', async () => {
  const s = await seal(fresh(), pass)
  await writeSlot(s)
  const base = await saveDraft(s, uid(), { wert: 'Start' })
  const result = await saveDraft(s, base.token, { wert: 'Neu' }, base.rev)
  await assert.rejects(saveDraft(s, base.token, { wert: 'Alt' }, base.rev), DraftConflict)
  await assert.rejects(removeDraft(s, base), DraftConflict)
  await assert.rejects(
    commit(s, (db) => row(db, 'asset'), base),
    DraftConflict
  )
  assert.equal(await changed(s), 'same')
  assert.deepEqual(
    (await drafts(s)).map((r) => r.data),
    [{ wert: 'Neu' }]
  )
  await removeDraft(s, result)
  assert.equal((await drafts(s)).length, 0)
  await removeArea(s.meta)
})
