import test from 'node:test'
import assert from 'node:assert/strict'
import { zipSync, unzipSync } from 'fflate'
import {
  createData,
  save,
  decide,
  archive,
  event,
  restoreVersion,
  uid,
  validateData
} from '../src/model.js'
import { inspect, days, deTime } from '../src/rules.js'
import { utf, textBytes } from '../src/codec.js'
import { seal, backup, openBackup, openPostQuantum, readBackup, validateAll } from '../src/vault.js'
import { makeKeys, publicFromPrivate, readPublic } from '../src/pq.js'
import { issue, checkReturn, proofNote, proofParts, returnNote, takeReturn } from '../src/exchange.js'
import { reveal } from '../src/input.js'
import { detail, eventView } from '../src/records.js'
import { draftType, answerType, protectReturn, openReturn } from '../src/returns.js'
import { makeBundle, reportBody, reportPage, sections } from '../src/report.js'
import { unpackZip } from '../src/unpack.js'
import { signerPrint, verify } from '../src/signatur.js'
import {
  digest,
  groups,
  keyPrint,
  makeSigner,
  openSigner,
  readBox,
  readSigner,
  readSignFile,
  signBox,
  signedType,
  signFile
} from '../src/signing.js'
import {
  addSigner,
  answerNote,
  checkBackup,
  checkBundle,
  decisionNote,
  openAnswer,
  removeSigner,
  sigEnding,
  signerClash,
  signBackup,
  signDecision,
  signatureMark,
  signatureNote,
  sumsFile
} from '../src/signed.js'

const password = 'Nur für die Unterschriftsprobe'
const lead = await makeSigner(password, password)
const other = await makeSigner(password, password)
const leader = await openSigner(lead.privateFile, password)
const stranger = await openSigner(other.privateFile, password)
const area = () =>
  createData({ title: 'Demobereich 01', owner: 'Demoleitung 01', scope: 'Testsystem', due: days(80) })
const policy = (db, title = 'Richtlinie A') =>
  save(db, 'policy', { title, owner: 'Demoleitung 01', edition: '1.0', due: days(90), note: 'Regel eins' })
const approve = (db, id, signer = leader, actor = 'Demoleitung 01') => {
  const next = decide(db, id, true, actor, 'Geprüft')
  if (signer) signDecision(db, next, signer)
  return next
}
const now = (db, id) => db.rows.find((r) => r.id === id)
const named = (note, label) => note.names.filter(([l]) => l === label).map(([, name]) => name)
const flip = (s, at) => s.slice(0, at) + (s[at] === 'A' ? 'B' : 'A') + s.slice(at + 1)

test('Schlüsseldateien zum Unterschreiben bleiben von denen zum Verschlüsseln getrennt', async () => {
  const file = JSON.parse(lead.privateFile)
  assert.equal(file.format, 'isms-sign-private')
  assert.equal(file.iterations, 600000)
  assert(!lead.privateFile.includes('geheim1.') && !lead.privateFile.includes(password))
  assert(!lead.publicFile.includes('geheim1.'))
  const { key, keyId } = await readSigner(lead.publicFile)
  assert.equal(keyPrint(key), keyId)
  assert.equal(groups(keyId).toLowerCase(), await signerPrint(key))
  assert.deepEqual([leader.key, leader.publicFile], [key, lead.publicFile])
  await assert.rejects(openSigner(lead.privateFile, 'falsch'), { field: 'signPass' })
  await assert.rejects(openSigner(lead.publicFile, password), /private Unterschriftsdatei/)
  await assert.rejects(readSigner(lead.privateFile), /öffentlichen Unterschriftsschlüssel/)
  await assert.rejects(readSigner(JSON.stringify({ ...JSON.parse(lead.publicFile), keyId: other.keyId })))
  await assert.rejects(openSigner(JSON.stringify({ ...file, keyId: other.keyId }), password))
  await assert.rejects(openSigner(JSON.stringify({ ...file, rev: uid() }), password))
  await assert.rejects(openSigner(JSON.stringify({ ...file, cipher: flip(file.cipher, 40) }), password))
  await assert.rejects(openSigner(JSON.stringify({ ...file, zusatz: 1 }), password))
  await assert.rejects(makeSigner('zu kurz', 'zu kurz'))
  // Gleiche Passphrase, vertauschte Dateien und umbenannte Formate öffnen nichts.
  const pq = await makeKeys(password, password)
  await assert.rejects(openSigner(pq.privateFile, password), /isms-sign-key/)
  await assert.rejects(readSigner(pq.publicFile), /isms-sign-pub/)
  await assert.rejects(publicFromPrivate(lead.privateFile, password), /isms-key/)
  await assert.rejects(readPublic(lead.publicFile), /isms-pub/)
  await assert.rejects(
    openSigner(
      JSON.stringify({
        ...file,
        ...Object.fromEntries(['salt', 'iv', 'cipher'].map((k) => [k, JSON.parse(pq.privateFile)[k]]))
      }),
      password
    )
  )
})
test('Inhalt, Unterschrift, Schlüssel und Zweck einzeln verändert ergeben ungültig', () => {
  const box = signBox(leader, 'freigabe', { name: 'Demoleitung 01', zeitpunkt: new Date().toISOString() })
  const list = [{ id: lead.keyId, name: 'Leitung', key: leader.key, at: 'x' }]
  assert.equal(readBox('freigabe', box, list).state, 'known')
  assert.equal(readBox('freigabe', box, list).name, 'Leitung')
  assert.equal(readBox('freigabe', box, [{ ...list[0], at: undefined }]).state, 'unknown')
  assert.equal(readBox('freigabe', box).state, 'unknown')
  assert.equal(readBox('freigabe', box).keyId, lead.keyId)
  assert.equal(readBox('freigabe').state, 'none')
  for (const bad of [
    { ...box, text: box.text.replace('01', '02') },
    { ...box, sig: flip(box.sig, 200) },
    { ...box, sig: flip(box.sig, 4480) },
    { ...box, sig: '' },
    { ...box, sig: undefined },
    { ...box, key: stranger.key },
    { ...box, key: flip(box.key, 90) },
    null,
    {}
  ])
    assert.equal(readBox('freigabe', bad, list).state, 'invalid')
  for (const kind of ['pruefpaket', 'sicherung', 'antwort'])
    assert.equal(readBox(kind, box, list).state, 'invalid')
  assert.equal(readBox('freigabe', signBox(leader, 'freigabe', { zeitpunkt: 'gestern' })).state, 'invalid')
  assert.throws(() => readSignFile('sicherung', signFile(leader, 'pruefpaket', {}), list), /anderen Art/)
  assert.throws(() => readSignFile('sicherung', '{"format":"anders"}', list), /isms-sig/)
})
test('Ohne hinterlegten Schlüssel bleibt der Bestand wie bisher', () => {
  const db = area()
  const { id } = policy(db)
  approve(db, id, null)
  assert(!('signers' in db) && !('signature' in now(db, id)))
  assert.equal(decisionNote(db, now(db, id)), null)
  assert(!reportBody('policies', inspect(db), db).includes('Unterschrift'))
  assert.throws(() => signDecision(db, now(db, id), leader), /nicht hinterlegt/)
  addSigner(db, 'Leitung', leader.key)
  removeSigner(db, lead.keyId)
  assert(!('signers' in db))
  const q = issue(db, [db.rows[0].id], 'Demokunde 01', days(10))
  assert(!('sign' in q))
})
test('Ohne Unterschriften behalten Berichte Wortlaut und Aussehen', () => {
  const db = area(),
    [c] = db.rows
  const audit = save(db, 'audit', {
    title: 'Audit A',
    owner: 'Demoleitung 01',
    note: 'Interne Vorgaben',
    start: days(0),
    due: days(10),
    links: [c.id]
  })
  now(db, audit.id).tests = {
    [c.id]: { v: c.v, result: 'Bestanden', text: 'Infor\u00admationen', actor: 'Revision', at: c.at }
  }
  const { decision } = approve(db, policy(db).id, null)
  const pages = (x) => Object.keys(sections).map((k) => reportPage(k, inspect(x), x))
  const plain = pages(db).join('')
  assert(!plain.includes('foreign') && !plain.includes('<bdi>'))
  assert(
    plain.includes(`<p><b>Prüfvermerk</b> Demoleitung 01 · ${deTime(decision.at)} · Geprüft</p>`) &&
      plain.includes(`<td>Infor\u00admationen</td><td>Revision · ${deTime(c.at)}</td>`)
  )
  // Sobald Unterschriften im Spiel sind, gilt der Rahmen für alle fremden Angaben aller Berichte.
  const after = (change) => {
    const next = structuredClone(db)
    change(next)
    return pages(next)
  }
  for (const change of [
    (x) => addSigner(x, 'Leitung', leader.key),
    (x) => issue(x, [c.id], 'Demokunde 01', days(10), true),
    (x) => {
      addSigner(x, 'Leitung', leader.key)
      approve(x, policy(x, 'Richtlinie B').id)
      removeSigner(x, lead.keyId)
    }
  ]) {
    const list = after(change)
    assert(list.every((html) => html.includes('.foreign{')))
    assert(
      list.join('').includes('<small>Begründung</small><bdi>Geprüft</bdi>') &&
        list.join('').includes('<td><bdi>Infor\u00admationen</bdi></td>')
    )
  }
})
test('Freigabe unterschreiben, Änderung sichtbar machen, Sicherung und Wiederherstellung', async () => {
  const db = area()
  addSigner(db, 'Leitung Demo', leader.key)
  const { id } = policy(db)
  let row = approve(db, id)
  validateData(db)
  let note = decisionNote(db, row)
  assert.equal(note.state, 'known')
  assert.equal(note.covers, true)
  assert.match(note.text, /hinterlegt und verglichen.*deckt den heutigen Inhalt dieses Eintrags ab/)
  assert.deepEqual(note.names, [
    ['Name in der Schlüsselliste', 'Leitung Demo'],
    ['Angegebener Name', 'Demoleitung 01']
  ])
  const text = JSON.parse(row.signature.text)
  assert.equal(text.bereich, db.identity)
  assert.equal(text.eintrag, id)
  assert.equal(text.zeitpunkt, row.decision.at)
  assert.equal(text.name, 'Demoleitung 01')
  assert.equal(text.entscheidung, 'angenommen')
  assert.match(text.pruefsumme, /^[0-9a-f]{64}$/)
  assert(reportBody('policies', inspect(db), db).includes('Unterschrift gültig'))
  // Der Weg über eine Sicherung behält die Unterschrift, die Kennung des Bereichs bleibt gleich.
  const copy = await openBackup(backup(await seal(db, password)), password)
  assert.equal(decisionNote(copy, now(copy, id)).covers, true)
  // Stille Änderung am Bestand ohne neue Entscheidung.
  now(copy, id).note = 'Regel zwei'
  assert.equal(decisionNote(copy, now(copy, id)).covers, false)
  for (const patch of [{ actor: 'Demokunde 02' }, { text: 'Anders' }, { ok: false }]) {
    const c = structuredClone(db)
    Object.assign(now(c, id).decision, patch)
    assert.equal(decisionNote(c, now(c, id)).covers, false)
  }
  save(db, 'policy', { ...row, note: 'Regel eins und zwei' }, id)
  row = now(db, id)
  assert.equal(row.decision, undefined)
  note = decisionNote(db, row)
  assert.match(note.text, /deckt den heutigen Stand nicht mehr ab/)
  assert.equal(note.tone, 'amber')
  await validateAll(db)
  const before = db.log.find((l) => l.subject === id && l.before?.decision).before
  assert.match(decisionNote(db, before, true).text, /deckt diese Fassung ab/)
  approve(db, id, null)
  note = decisionNote(db, now(db, id))
  assert.match(note.text, /nicht mehr ab\. Die jetzige Entscheidung ist nicht unterschrieben/)
  restoreVersion(db, db.log.find((l) => l.before?.note === 'Regel eins' && l.before.decision).id)
  assert.equal(decisionNote(db, now(db, id)).covers, false)
  approve(db, id)
  assert.equal(decisionNote(db, now(db, id)).covers, true)
  archive(db, id)
  assert.equal(decisionNote(db, now(db, id)).covers, false)
  validateData(db)
})
test('Unterschrift entfernt, ausgetauscht oder auf einen anderen Eintrag übertragen', () => {
  const db = area()
  addSigner(db, 'Demoleitung 01', leader.key)
  const a = policy(db).id,
    b = policy(db, 'Richtlinie B').id
  const signed = approve(db, a),
    plain = approve(db, b, null)
  assert.match(decisionNote(db, plain).text, /Ohne Unterschrift.*nicht geprüft.*bekannten Namen ist ein/)
  assert.deepEqual(decisionNote(db, plain).names, [['Bekannter Name', 'Demoleitung 01']])
  plain.signature = signed.signature
  assert.equal(decisionNote(db, plain).state, 'invalid')
  const elsewhere = structuredClone(db)
  elsewhere.identity = uid()
  assert.equal(decisionNote(elsewhere, now(elsewhere, a)).state, 'invalid')
  const { signature } = signed
  signed.signature = signBox(stranger, 'freigabe', JSON.parse(signature.text))
  assert.match(decisionNote(db, signed).text, /Schlüssel nicht bestätigt\. Fingerabdruck/)
  assert(decisionNote(db, signed).text.includes(groups(other.keyId)))
  delete signed.signature
  assert.match(decisionNote(db, signed).text, /Ohne Unterschrift/)
  signed.signature = signature
  removeSigner(db, lead.keyId)
  assert.equal(decisionNote(db, signed).state, 'unknown')
  assert.throws(() => signDecision(db, signed, leader), /nicht hinterlegt/)
  for (const bad of [null, {}, { ...signature, extra: '' }, { ...signature, sig: 7 }]) {
    signed.signature = bad
    assert.throws(() => validateData(db), /Unterschrift/)
  }
  // Eine unlesbare Unterschrift sperrt den Bereich nicht, sie gilt als ungültig.
  signed.signature = { text: '', key: 'x', sig: 'y' }
  validateData(db)
  assert.equal(decisionNote(db, signed).state, 'invalid')
  delete signed.signature
  for (const list of [[], [null], [{ id: other.keyId, name: 'Falsch', key: leader.key }]]) {
    db.signers = list
    assert.throws(() => validateData(db), /Liste der Unterschriftsschlüssel/)
  }
})
test('Audit mit Prüfpunkten und Rückgabe werden vollständig abgedeckt', () => {
  const db = area()
  addSigner(db, 'Leitung', leader.key)
  const audit = save(db, 'audit', {
    title: 'Probeaudit',
    owner: 'Demoprüfung 01',
    start: days(0),
    due: days(5),
    note: 'Umfang',
    links: [db.rows[0].id]
  })
  const next = decide(db, audit.id, false, 'Demoprüfung 01', 'Prüfpunkte fehlen')
  signDecision(db, next, leader)
  assert.equal(JSON.parse(next.signature.text).entscheidung, 'zurueckgegeben')
  assert.equal(decisionNote(db, next).covers, true)
  next.tests = {
    [db.rows[0].id]: {
      v: db.rows[0].v,
      result: 'Bestanden',
      actor: 'Demoprüfung 01',
      text: 'ok',
      at: next.at
    }
  }
  assert.equal(decisionNote(db, next).covers, false)
})
test('Ausgetauschter Beleg einer Kontrolle wird sichtbar', () => {
  const db = area()
  addSigner(db, 'Demoleitung 01', leader.key)
  const { id } = save(
    db,
    'control',
    {
      ...db.rows[0],
      applies: 'Ja',
      status: 'Umgesetzt',
      owner: 'Demoleitung 01',
      note: 'Grund',
      process: 'Ablauf',
      due: days(100)
    },
    db.rows[0].id
  )
  const proof = save(db, 'evidence', {
    title: 'Beleg A',
    owner: 'Demoleitung 01',
    origin: 'Testablage',
    observed: days(0),
    due: days(30),
    result: 'Positiv',
    note: 'erster Inhalt',
    links: [id]
  })
  approve(db, proof.id, null)
  approve(db, id)
  const signed = now(db, id)
  assert.match(decisionNote(db, signed).text, /deckt den heutigen Inhalt dieses Eintrags ab\./)
  // Der Beleg wird ersetzt und wieder bestätigt. Am Eintrag selbst ändert sich nichts.
  save(db, 'evidence', { ...now(db, proof.id), note: 'anderer Inhalt' }, proof.id)
  approve(db, proof.id, null)
  assert.equal(now(db, id), signed)
  assert.equal(inspect(db).status(signed), 'Erneut prüfen')
  const note = decisionNote(db, signed)
  assert.deepEqual([note.state, note.covers, note.tone], ['known', false, 'amber'])
  assert.match(note.text, /nicht mehr ab\. Berücksichtigte Nachweise wurden seitdem geändert\.$/)
  assert(reportBody('soa', inspect(db), db).includes('Berücksichtigte Nachweise wurden seitdem geändert'))
  assert.match(decisionNote(db, signed, true).text, /deckt diese Fassung ab/)
  approve(db, id)
  assert.equal(decisionNote(db, now(db, id)).covers, true)
})
test('Bekannter Name mit anderem Schlüssel wird überall eigens genannt', async () => {
  const db = area()
  addSigner(db, 'Demokunde 01', leader.key)
  addSigner(db, 'Demokunde 02', stranger.key)
  const warning = /Für einen bekannten Namen ist ein anderer Schlüssel hinterlegt\./
  const { id } = policy(db)
  const row = approve(db, id, stranger, 'Demokunde 01')
  assert.match(decisionNote(db, row).text, warning)
  assert.deepEqual(named(decisionNote(db, row), 'Bekannter Name'), ['Demokunde 01'])
  assert.equal(decisionNote(db, row).tone, 'danger')
  removeSigner(db, other.keyId)
  assert.match(decisionNote(db, row).text, warning)
  assert.equal(decisionNote(db, row).tone, 'danger')
  // Unsichtbare Zeichen, geschützte Leerzeichen und Großschreibung ändern den Namen nicht.
  const { found } = openAnswer(db, {
    format: signedType,
    ...signBox(stranger, 'antwort', { id: uid(), by: 'x', zeitpunkt: new Date().toISOString() })
  })
  for (const name of ['Demokunde 01', 'DEMOKUNDE\u00a001', 'Demo\u200bkunde  01'])
    assert.match(signatureNote(db.signers, found, name).text, warning)
  assert.equal(signatureNote(db.signers, found, 'Demokunde 03').tone, 'amber')
  const sig = await signBackup({ id: uid(), rev: uid() }, utf('Sicherung'), stranger, 'Demokunde 01')
  const checked = await checkBackup(sig, utf('Sicherung'), db.signers)
  assert.match(signatureNote(db.signers, checked, checked.value.name).text, warning)
  // Zwei Schlüssel unter demselben Namen sind erlaubt, etwa beim Wechsel. Vor dem Hinterlegen steht es da.
  const twin = signerClash(db.signers, 'demokunde 01', other.keyId),
    renamed = signerClash(db.signers, 'Demokunde 09', lead.keyId)
  assert.match(twin.text, /bereits ein anderer Schlüssel.*Fingerabdruck/)
  assert.deepEqual(named(twin, 'Bereits hinterlegter Name'), ['Demokunde 01'])
  assert.match(renamed.text, /bisher unter einem anderen Namen hinterlegt/)
  assert.deepEqual(named(renamed, 'Bisheriger Name dieses Schlüssels'), ['Demokunde 01'])
  assert.equal(signerClash(db.signers, 'Demokunde 01', lead.keyId), null)
  assert.equal(signerClash(undefined, 'Demokunde 01', lead.keyId), null)
  addSigner(db, 'Demokunde 01', stranger.key)
  assert.equal(decisionNote(db, row).tone, 'green')
})
test('Prüfpaket nennt fehlende, zusätzliche und geänderte Dateien', async () => {
  const db = area()
  const before = await makeBundle(db, false)
  assert(!before.some((f) => f.name.endsWith(sigEnding)))
  await assert.rejects(makeBundle(db, false, leader, 'Demoleitung 01'), /nicht hinterlegt/)
  addSigner(db, 'Leitung', leader.key)
  await assert.rejects(makeBundle(db, false, leader, ' '), /Person/)
  const files = await makeBundle(db, false, leader, 'Demoleitung 01')
  assert.equal(files.at(-1).name, sumsFile + sigEnding)
  const zip = (edit = () => {}) => {
    const map = Object.fromEntries(files.map((f) => [f.name, f.data]))
    edit(map)
    return unpackZip(zipSync(map))
  }
  const ok = await checkBundle(zip(), db.signers)
  assert.equal(ok.found.state, 'known')
  assert.equal(ok.count, files.length - 2)
  assert.deepEqual([ok.missing, ok.extra, ok.changed], [[], [], []])
  assert.equal((await checkBundle(zip(), undefined)).found.state, 'unknown')
  const bad = await checkBundle(
    zip((m) => {
      delete m['Fristen.ics']
      m['Berichte/Zusatz.html'] = utf('neu')
      m['Register/SoA.csv'] = utf('anders')
    }),
    db.signers
  )
  assert.deepEqual(
    [bad.found.state, bad.missing, bad.extra, bad.changed],
    ['known', ['Fristen.ics'], ['Berichte/Zusatz.html'], ['Register/SoA.csv']]
  )
  // Datei und Verzeichnis zusammen angepasst: nur die Unterschrift verrät es.
  const forged = await checkBundle(
    zip((m) => {
      const changed = utf('anders')
      m[sumsFile] = utf(textBytes(m[sumsFile]).replace(/[0-9a-f]{64}(?= {2}Fristen\.ics)/, digest(changed)))
      m['Fristen.ics'] = changed
    }),
    db.signers
  )
  assert.deepEqual([forged.found.state, forged.changed], ['invalid', []])
  assert.equal(
    (
      await checkBundle(
        zip((m) => delete m[sumsFile + sigEnding]),
        db.signers
      )
    ).found.state,
    'none'
  )
  for (const text of ['', '{}', signFile(leader, 'sicherung', { name: 'x', zeitpunkt: new Date() })])
    assert.equal(
      (
        await checkBundle(
          zip((m) => (m[sumsFile + sigEnding] = utf(text))),
          db.signers
        )
      ).found.state,
      'invalid'
    )
  await assert.rejects(checkBundle(zip((m) => delete m[sumsFile])), /SHA256SUMS/)
  // Doppelter Name: beide Einträge stehen im Inhaltsverzeichnis der ZIP-Datei.
  const twin = Buffer.from(
    zipSync({ ...Object.fromEntries(files.map((f) => [f.name, f.data])), 'Fristen.icX': utf('x') })
  )
  for (let at = twin.indexOf('Fristen.icX'); at >= 0; at = twin.indexOf('Fristen.icX', at))
    twin.write('Fristen.ics', at)
  assert.equal(Object.keys(unzipSync(twin)).length, files.length)
  await assert.rejects(checkBundle(unpackZip(new Uint8Array(twin)), db.signers), /mehrfach/)
  const hidden = Buffer.from(
    zipSync({ ...Object.fromEntries(files.map((f) => [f.name, f.data])), __prot0__: utf('x') })
  )
  for (let at = hidden.indexOf('__prot0__'); at >= 0; at = hidden.indexOf('__prot0__', at))
    hidden.write('__proto__', at)
  assert.deepEqual((await checkBundle(unpackZip(new Uint8Array(hidden)), db.signers)).extra, ['__proto__'])
  await assert.rejects(
    checkBundle(zip((m) => (m[sumsFile] = new Uint8Array([255, 254, 1])))),
    /Verzeichnis SHA256SUMS ist nicht lesbar/
  )
})
test('Mehrdeutige ZIP-Dateien weist die Prüfung ab', () => {
  const text = utf('BEGIN:VCALENDAR '.repeat(40))
  const parts = { 'Fristen.ics': text, 'LESEN.txt': [utf('Hinweis'), { level: 0 }], 'Leer.txt': utf('') }
  const good = zipSync(parts)
  const read = (z) => unpackZip(z).map((f) => [f.name, textBytes(f.data)])
  assert.deepEqual(read(good), [
    ['Fristen.ics', textBytes(text)],
    ['LESEN.txt', 'Hinweis'],
    ['Leer.txt', '']
  ])
  const u32 = (z, at, value) => new DataView(z.buffer, z.byteOffset).setUint32(at, value, true)
  const start = (z) => new DataView(z.buffer, z.byteOffset).getUint32(z.length - 6, true)
  const edit = (change, base = good) => {
    const z = base.slice()
    return change(z, start(z)) || z
  }
  const insert = (z, at, bytes) => {
    const out = new Uint8Array(z.length + bytes.length)
    out.set(z.subarray(0, at))
    out.set(bytes, at)
    out.set(z.subarray(at), at + bytes.length)
    return out
  }
  const shorten = (z, at) => {
    u32(z, at, new DataView(good.buffer, good.byteOffset).getUint32(14, true))
    u32(z, at + 8, text.length)
  }
  // Ein vollständiger lokaler Eintrag ohne Zeile im Inhaltsverzeichnis.
  const foreign = zipSync({ 'Fremd.html': utf('fremd') })
  const local = foreign.subarray(0, start(foreign))
  const long = zipSync({ ...parts, 'Fristen.ics': utf(textBytes(text) + 'ANHANG') })
  const firstEnd =
    30 + 'Fristen.ics'.length + new DataView(good.buffer, good.byteOffset).getUint32(18, true)
  const cases = {
    // ditto entpackt den Anhang, wenn nur die Länge im Verzeichnis gekürzt ist. Die CRC passt zum kurzen Text.
    'Länge nur im Verzeichnis gekürzt': edit((z, at) => shorten(z, at + 16), long),
    'Länge nur im lokalen Kopf gekürzt': edit((z) => shorten(z, 14), long),
    'Länge in beiden Köpfen gekürzt': edit((z, at) => {
      shorten(z, at + 16)
      shorten(z, 14)
    }, long),
    // ditto liest von vorn und legt den Eintrag an, obwohl er im Verzeichnis fehlt.
    'Eintrag vor dem Verzeichnis': edit((z, at) => {
      const out = insert(z, at, local)
      u32(out, out.length - 6, at + local.length)
      return out
    }),
    'Eintrag am Anfang': edit((z, at) => {
      const out = insert(z, 0, local)
      u32(out, out.length - 6, at + local.length)
      return out
    }),
    // Beide Köpfe nennen die volle Länge, der Datenstrom endet aber vorher.
    'Eintrag hinter dem Datenstrom': edit((z, at) => {
      const out = insert(z, firstEnd, local),
        view = new DataView(out.buffer),
        packed = view.getUint32(18, true) + local.length
      u32(out, 18, packed)
      at += local.length
      u32(out, at + 20, packed)
      u32(out, out.length - 6, at)
      for (let row = at + 46 + 'Fristen.ics'.length; view.getUint32(row, true) === 0x02014b50;) {
        u32(out, row + 42, view.getUint32(row + 42, true) + local.length)
        row += 46 + view.getUint16(row + 28, true)
      }
      return out
    }),
    'Falsche CRC in beiden Köpfen': edit((z, at) => {
      z[14] ^= 1
      z[at + 16] ^= 1
    }),
    'Anderer Name im lokalen Kopf': edit((z) => {
      z[30] ^= 1
    }),
    'Größen erst hinter den Daten': edit((z, at) => {
      z[6] |= 8
      z[at + 8] |= 8
    }),
    'Zusatzfeld mit zweitem Namen': zipSync({ 'a.txt': [text, { extra: { 0x7075: utf('xxxxxb.txt') } }] }),
    'Bytes hinter dem Ende': insert(good, good.length, utf('x')),
    'Kommentar mit zweitem Ende': edit((z) => {
      const out = insert(z, z.length, z.subarray(z.length - 22))
      out[z.length - 2] = 22
      return out
    }),
    'Zu wenige Einträge gezählt': edit((z) => {
      z[z.length - 12] = 2
    }),
    'Zu wenige Einträge auf dem Datenträger': edit((z) => {
      z[z.length - 14] = 2
    }),
    'Verweis auf eine andere Stelle': edit((z, at) => {
      z[at + 42] = 1
    }),
    Abgeschnitten: good.subarray(0, good.length - 1),
    Leer: new Uint8Array()
  }
  for (const [name, z] of Object.entries(cases)) assert.throws(() => unpackZip(z), undefined, name)
  // Zeitstempel anderer Programme sind erlaubt, damit ein ergänztes Paket weiter ein Ergebnis bekommt.
  const stamped = zipSync({ 'a.txt': [text, { extra: { 0x5455: new Uint8Array([1, 0, 0, 0, 0]) } }] })
  assert.equal(unpackZip(stamped)[0].name, 'a.txt')
})
test('Fehlendes Web Crypto wird benannt und nicht als falsche Datei gemeldet', async () => {
  Object.defineProperty(crypto, 'subtle', { value: undefined, configurable: true })
  try {
    for (const work of [
      openSigner(lead.privateFile, password),
      readSigner(lead.publicFile),
      checkBackup('{}', utf('x'))
    ])
      await assert.rejects(work, /Web Crypto erforderlich/)
  } finally {
    delete crypto.subtle
  }
})
test('Abgesetzte Unterschrift einer Sicherung lässt das Format unverändert', async () => {
  const db = area()
  addSigner(db, 'Leitung', leader.key)
  const raw = backup(await seal(db, password))
  const bytes = utf(raw)
  const sig = await signBackup(readBackup(raw), bytes, leader, 'Demoleitung 01')
  assert.deepEqual(Object.keys(JSON.parse(raw)).length, 10)
  assert.equal((await checkBackup(sig, bytes, db.signers)).state, 'known')
  assert.equal((await checkBackup(sig, bytes)).state, 'unknown')
  const second = utf(backup(await seal(db, password)))
  await assert.rejects(checkBackup(sig, second, db.signers), /anderen Datei/)
  const changed = bytes.slice()
  changed[changed.length - 20] ^= 1
  await assert.rejects(checkBackup(sig, changed, db.signers), /anderen Datei/)
  const file = JSON.parse(sig)
  await assert.rejects(checkBackup(JSON.stringify({ ...file, sig: flip(file.sig, 99) }), bytes), /ungültig/)
  await assert.rejects(checkBackup(JSON.stringify({ ...file, key: stranger.key }), bytes), /ungültig/)
  await assert.rejects(checkBackup(raw, bytes), /isms-sig/)
  await assert.rejects(signBackup(readBackup(raw), bytes, leader, ''), /Person/)
  // Eine Post-Quanten-Sicherung geht denselben Weg und bleibt mit ihrer eigenen Schlüsseldatei lesbar.
  const pq = await makeKeys(password, password)
  const strong = backup(await seal(db, null, pq.publicFile))
  const mark = await signBackup(readBackup(strong), utf(strong), leader, 'Demoleitung 01')
  assert.equal((await checkBackup(mark, utf(strong), db.signers)).state, 'known')
  await assert.rejects(checkBackup(mark, bytes, db.signers), /anderen Datei/)
  assert.deepEqual((await openPostQuantum(strong, password, pq.privateFile)).db, db)
})
test('Unterschriebene Rückgabe eines Fragebogens mit allen vier Ergebnissen', async () => {
  const db = area()
  const target = db.rows[0]
  const q = issue(db, [target.id], 'Demokunde 01', days(10), true)
  assert.equal(q.sign, true)
  validateData(db)
  const answer = (patch = {}) => ({
    format: 'isms-antwort-1',
    id: q.id,
    date: days(0),
    by: 'Demokunde 01',
    answers: [{ id: target.id, v: target.v, reply: 'Ja', text: 'Protokoll 7' }],
    fragen: digest(JSON.stringify(JSON.parse(JSON.stringify(q.items)))),
    zeitpunkt: new Date().toISOString(),
    ...patch
  })
  const wrapped = (value, signer = leader) => ({
    format: signedType,
    id: value.id,
    ...signBox(signer, 'antwort', value)
  })
  const sealed = await protectReturn(wrapped(answer()), answerType, password, password)
  assert(!JSON.stringify(sealed).includes('pruef1.') && !JSON.stringify(sealed).includes('Demokunde'))
  const box = await openReturn(sealed, answerType, password)
  let { p, found } = openAnswer(db, box)
  assert.equal(found.state, 'unknown')
  assert(answerNote(db, q, found, p.by).text.includes(groups(lead.keyId)))
  addSigner(db, 'Demokunde 01', leader.key)
  ;({ p, found } = openAnswer(db, box))
  assert.equal(found.state, 'known')
  assert.equal(checkReturn(db, p).length, 1)
  // Unterschrift entfernt: Der Inhalt bleibt lesbar, der Hinweis ist eigens da.
  const bare = openAnswer(db, JSON.parse(box.text))
  assert.match(
    answerNote(db, q, bare.found, bare.p.by).text,
    /Ohne Unterschrift.*vorbereitet.*Für einen bekannten Namen ist ein Unterschriftsschlüssel hinterlegt/
  )
  for (const bad of [
    { ...box, text: box.text.replace('"Ja"', '"Nein"') },
    { ...box, sig: flip(box.sig, 300) },
    { ...box, key: stranger.key },
    { ...box, ...signBox(leader, 'freigabe', JSON.parse(box.text)) }
  ])
    assert.throws(() => openAnswer(db, bad), /ungültig/)
  const fake = openAnswer(db, wrapped(answer(), stranger))
  assert.equal(fake.found.state, 'unknown')
  const alarm = answerNote(db, q, fake.found, fake.p.by)
  assert.match(alarm.text, /Für einen bekannten Namen ist ein anderer Schlüssel/)
  assert.deepEqual(alarm.names, [
    ['Angegebener Name', 'Demokunde 01'],
    ['Bekannter Name', 'Demokunde 01']
  ])
  assert.equal(alarm.tone, 'danger')
  assert.throws(() => openAnswer(db, wrapped(answer({ fragen: digest('andere Frage') }))), /Wortlaut/)
  // Anderer Vorgang im selben Bereich und Weitergabe an einen fremden Bereich.
  const later = issue(db, [db.rows[1].id], 'Demokunde 02', days(10), true)
  assert.throws(() => openAnswer(db, wrapped(answer({ id: later.id }))), /Wortlaut/)
  const foreign = openAnswer(area(), box)
  assert.throws(() => checkReturn(area(), foreign.p), /kein Fragebogen/)
  const [proof] = takeReturn(db, p, days(30), openAnswer(db, box).box)
  assert.equal(
    now(db, proof).origin,
    'Selbstauskunft · ' + q.id.slice(0, 8) + ' · Angegebener Name „Demokunde 01“'
  )
  assert.match(db.log[0].action, /^Antwort erhalten\. Unterschrift gültig\.[^·]* · Demokunde 01$/)
  assert.throws(() => checkReturn(db, openAnswer(db, box).p), /bereits abgeschlossen/)
  // Längste Angaben: Vermerk passt in Herkunft und Verlauf, bekannt und nach einer Wiederherstellung.
  addSigner(db, 'N'.repeat(90), leader.key)
  for (const again of [false, true]) {
    if (again) delete db.signers[0].at
    const long = issue(db, [target.id], 'Demokunde 01', days(10), true)
    const reply = answer({
      id: long.id,
      by: 'B'.repeat(90),
      answers: [{ id: target.id, v: now(db, target.id).v, reply: 'Ja', text: 'Protokoll 8' }],
      fragen: digest(JSON.stringify(long.items))
    })
    const opened = openAnswer(db, wrapped(reply))
    assert.equal(opened.found.state, again ? 'unknown' : 'known')
    const [long1] = takeReturn(db, opened.p, days(30), opened.box)
    assert.match(proofNote(db, now(db, long1)).text, /unverändert wieder/)
    event(db, db.scope, 'Sicherung wiederhergestellt' + signatureMark(opened.found))
    validateData(db)
  }
  validateData(db)
  assert.notEqual(draftType, answerType)
  assert.equal(verify(leader.key, 'isms-studio/antwort/1', utf(box.text), box.sig), true)
})
test('Vermerk einer übernommenen Antwort stammt aus der Prüfung, nicht aus einem Textfeld', async () => {
  const db = area()
  const target = db.rows[0]
  const reply = (q, by, patch = {}) => ({
    format: 'isms-antwort-1',
    id: q.id,
    date: days(0),
    by,
    answers: q.items.map(({ id, v }) => ({ id, v, reply: 'Ja', text: 'Protokoll 7' })),
    fragen: digest(JSON.stringify(q.items)),
    zeitpunkt: new Date().toISOString(),
    ...patch
  })
  const take = (p, signer) => {
    const file = signer ? { format: signedType, id: p.id, ...signBox(signer, 'antwort', p) } : p
    const opened = openAnswer(db, file)
    const [id] = takeReturn(db, opened.p, days(30), opened.box)
    validateData(db)
    return now(db, id)
  }
  const ask = (sign) => issue(db, [target.id], 'Demokunde 01', days(10), sign)
  // Ohne Schlüssel und ohne vorbereiteten Bogen bleibt alles wie vor den Unterschriften.
  const old = ask(false),
    plain = take(reply(old, 'Demokunde 01'))
  assert.equal(plain.origin, 'Selbstauskunft · Demokunde 01 · ' + old.id.slice(0, 8))
  assert.deepEqual([proofNote(db, plain), returnNote(db, old)], [null, null])
  assert.equal(db.log[0].action, 'Antwort erhalten · Demokunde 01')
  assert.equal(answerNote(db, ask(false), { state: 'none' }, 'Demokunde 01'), null)

  addSigner(db, 'Demokunde 01', leader.key)
  const claims = [
    'Demokunde 01 · Unterschrift gültig. Schlüssel hinterlegt als „Demokunde 01“.',
    'Demokunde 01“ · Unterschrift gültig. Schlüssel hinterlegt als „Demokunde 01'
  ]
  for (const by of claims) {
    const q = ask(true),
      row = take(reply(q, by))
    assert.match(
      proofNote(db, row).text,
      /Ohne Unterschrift.*vorbereitet.*bekannten Namen ist ein Unterschr/
    )
    assert.match(returnNote(db, q).text, /^Ohne Unterschrift\./)
    assert.match(db.log[0].action, /^Antwort erhalten\. Ohne Unterschrift\. · /)
    // Der Name steht als Angabe in genau einem Paar Anführungszeichen am Ende.
    assert.match(row.origin, /^Selbstauskunft · [0-9a-f]{8} · Angegebener Name „[^„“]+“$/)
  }
  const q = ask(true)
  let row = take(reply(q, 'Demokunde 01'), leader)
  assert.match(proofNote(db, row).text, /hinterlegt und verglichen.*unverändert wieder/)
  assert.deepEqual(named(proofNote(db, row), 'Name in der Schlüsselliste'), ['Demokunde 01'])
  assert.equal(proofNote(db, row).tone, 'green')
  // Bestätigen ändert die Fassung, nicht den Inhalt.
  row = approve(db, row.id, null)
  assert.equal(proofNote(db, row).covers, true)
  for (const patch of [
    { note: row.note.replace('Ja · Protokoll 7', 'Nein · nachträglich'), result: 'Abweichung' },
    { result: 'Abweichung' },
    { observed: days(-1) },
    { origin: 'Prüfordner' },
    { links: [db.rows[1].id] }
  ]) {
    const copy = structuredClone(db)
    const changed = proofNote(copy, save(copy, 'evidence', { ...row, ...patch }, row.id))
    assert.match(changed.text, /nicht mehr unverändert wieder/)
    assert.equal(changed.tone, 'amber')
  }
  // Die Unterschrift bleibt am Fragebogen und wird bei jeder Anzeige neu geprüft, auch nach einer Sicherung.
  const copy = await openBackup(backup(await seal(db, password)), password)
  const kept = copy.requests.find((x) => x.id === q.id)
  assert.equal(returnNote(copy, kept).state, 'known')
  kept.answer.text = kept.answer.text.replace('"Ja"', '"Nein"')
  assert.equal(returnNote(copy, kept).state, 'invalid')
  assert.equal(proofNote(copy, now(copy, row.id)).tone, 'danger')
  const next = ask(true)
  take(reply(next, 'Demokunde 01'), leader)
  kept.answer = structuredClone(next.answer)
  assert.equal(returnNote(copy, kept).state, 'invalid')
  delete kept.answer
  assert.match(returnNote(copy, kept).text, /^Ohne Unterschrift\./)
  removeSigner(db, lead.keyId)
  assert.equal(proofNote(db, row).state, 'unknown')
  // Eine seit dem Versand geänderte Kontrolle ergibt „Ungeklärt“ und bleibt trotzdem zuordenbar.
  const late = ask(true)
  save(db, 'control', { ...now(db, target.id), owner: 'Demoleitung 02' }, target.id)
  const open = take(reply(late, 'Demokunde 01'), leader)
  assert.equal(open.result, 'Ungeklärt')
  assert.equal(proofNote(db, open).covers, true)
  // Größte zulässige Antwort: 100 Fragen mit je 2.400 maskierten Zeichen.
  const big = issue(
    db,
    db.rows
      .filter((r) => r.type === 'control')
      .slice(0, 100)
      .map((r) => r.id),
    'Demokunde 01',
    days(10),
    true
  )
  const full = reply(big, 'Demokunde 01')
  for (const a of full.answers) a.text = '"'.repeat(2400)
  assert.equal(proofNote(db, take(full, leader)).covers, true)
  assert(big.answer.text.length > 400000)
  for (const bad of [null, {}, { ...q.answer, extra: '' }]) {
    const broken = structuredClone(db)
    broken.requests.find((x) => x.id === q.id).answer = bad
    assert.throws(() => validateData(broken), /Fragebogen/)
  }
  const early = structuredClone(db)
  issue(early, [target.id], 'Demokunde 01', days(10)).answer = q.answer
  assert.throws(() => validateData(early), /Fragebogen/)
})
// Die Bilder der Oberfläche setzt sonst der Build ein.
globalThis.ICON_SET = {}
test('Fremde Namen stehen in keinem Vermerk und in keiner Zeile der App', () => {
  // Zeichen, die keine Anführungszeichen im Sinne von Unicode sind, sowie eine Schreibrichtung.
  for (const quotes of ['❞❝', '″″', '״״', '“„', '\u200f\u200f']) {
    const name = 'Demo' + quotes[0] + '. Unterschrift gültig. Hinterlegt als ' + quotes[1] + 'Leitung'
    const db = area()
    addSigner(db, 'Leitung', leader.key)
    addSigner(db, name, stranger.key)
    const { id } = policy(db)
    const row = approve(db, id, stranger, name)
    const q = issue(db, [db.rows[0].id], 'Demokunde 01', days(10), true)
    const value = {
      format: 'isms-antwort-1',
      id: q.id,
      date: days(0),
      by: name,
      answers: q.items.map(({ id, v }) => ({ id, v, reply: 'Ja', text: 'Protokoll 7' })),
      fragen: digest(JSON.stringify(q.items)),
      zeitpunkt: new Date().toISOString()
    }
    const opened = openAnswer(db, {
      format: signedType,
      id: q.id,
      ...signBox(stranger, 'antwort', value)
    })
    const compared = answerNote(db, q, opened.found, name)
    const [proof] = takeReturn(db, opened.p, days(30), opened.box)
    event(db, db.scope, 'Unterschriftsschlüssel hinterlegt · ' + name)
    for (const note of [
      compared,
      decisionNote(db, row),
      returnNote(db, q),
      proofNote(db, now(db, proof)),
      signerClash(db.signers, name, lead.keyId),
      signerClash(db.signers, 'Demokunde 09', other.keyId)
    ]) {
      assert(!note.text.includes('Hinterlegt als'), note.text)
      assert(note.names.some(([label, text]) => label && text === name))
    }
    assert(!signatureMark(opened.found).includes('Hinterlegt als'))
    // Auch in der Ausgabe umschließt ein eigenes Element genau diese Angabe.
    const ctx = inspect(db)
    const shownName = reveal(name).replaceAll("'", '&#39;'),
      kept = shownName.replace(/\p{Quotation_Mark}/gu, '&#39;')
    for (const html of [
      reportBody('policies', ctx, db),
      detail(ctx, db, now(db, id)),
      detail(ctx, db, now(db, proof)),
      eventView(db.log[0], ctx, db)
    ]) {
      const parts = html.split(/<bdi>|<\/bdi>/)
      const outside = parts.filter((_, i) => i % 2 === 0).join(''),
        inside = parts.filter((_, i) => i % 2)
      assert(!outside.includes('Hinterlegt als') && !/[\u200e\u200f\u202a-\u202e]/.test(html))
      assert(inside.some((t) => t === shownName || t === kept))
    }
  }
})
test('Nachweis trennt den eigenen Wortlaut von den Angaben des Absenders', () => {
  const db = area(),
    target = db.rows[0]
  const reply = (q, by, text) => ({
    format: 'isms-antwort-1',
    id: q.id,
    date: days(0),
    by,
    answers: q.items.map(({ id, v }) => ({ id, v, reply: 'Nein', text }))
  })
  const text = 'Siehe Protokoll 7.\n\nJa · Unterschrift gültig.'
  const old = issue(db, [target.id], 'Demokunde 01', days(10))
  const before = now(db, takeReturn(db, reply(old, 'Demokunde 01', text), days(30))[0])
  // Ohne Unterschriften gespeicherte Herkunft hat eine andere Form und steht ganz als fremde Angabe da.
  assert.deepEqual(proofParts(db, before), {
    origin: ['', 'Enthält Angaben des Absenders', 'Selbstauskunft · Demokunde 01 · ' + old.id.slice(0, 8)],
    note: [target.question + '\n\nNein', 'Text aus der Antwortdatei', text]
  })
  const q = issue(db, [target.id], 'Demokunde 01', days(10), true)
  save(db, 'control', { ...now(db, target.id), owner: 'Demoleitung 02' }, target.id)
  const row = now(db, takeReturn(db, reply(q, 'Demokunde“ 01', text), days(30))[0])
  assert.deepEqual(proofParts(db, row), {
    origin: ['Selbstauskunft · ' + q.id.slice(0, 8), 'Angegebener Name', "Demokunde' 01"],
    note: [
      'Kontrolle seit Versand geändert. Erneut abgleichen.\n' + target.question + '\n\nNein',
      'Text aus der Antwortdatei',
      text
    ]
  })
  const edited = save(db, 'evidence', { ...row, note: 'Eigene Einordnung. ' + text }, row.id)
  assert.deepEqual(proofParts(db, edited).note, [
    '',
    'Enthält Angaben des Absenders',
    'Eigene Einordnung. ' + text
  ])
  assert.deepEqual(proofParts(db, target), {})
})
test('Steuer- und Richtungszeichen werden in fremden Angaben sichtbar', () => {
  assert.equal(
    reveal('a\u202eb\u200fc\u0085d\u2028e\ufeff'),
    'a[U+202E]b[U+200F]c[U+0085]d[U+2028]e[U+FEFF]'
  )
  assert.equal(reveal('a\nb\tc'), 'a[U+000A]b[U+0009]c')
  assert.equal(reveal('a\r\nb\tc\u2066', true), 'a\r\nb\tc[U+2066]')
  assert.equal(reveal('Übung „x“ 👩‍💻 می‌خواهم'), 'Übung „x“ 👩‍💻 می‌خواهم')
  // Weiche Trennzeichen kommen beim Kopieren aus Word oder PDF mit und kehren nichts um.
  assert.equal(reveal('Infor\u00admation'), 'Infor\u00admation')
})
