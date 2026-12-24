import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { randomUUID } from 'node:crypto'
import { unzipSync, zipSync } from 'fflate'
import {
  artifact,
  ask,
  begin,
  click,
  close,
  contextOptions,
  exercise,
  file,
  fill,
  hash,
  heading,
  http,
  launch,
  load,
  nav,
  open,
  panel,
  root,
  saveJSON,
  screen,
  server,
  setFile,
  sheet,
  submit,
  wait
} from './driver.mjs'
import { addFile, backup, databaseName, makeFile, openBackup, readBackup, seal } from '../src/vault.js'
import { createData, decide, save, uid, validateData } from '../src/model.js'
import { issue as prepare } from '../src/exchange.js'
import { days } from '../src/rules.js'
import { makeKeys } from '../src/pq.js'
import { openReturn, answerType } from '../src/returns.js'
import {
  digest,
  groups,
  makeSigner,
  openSigner,
  readBox,
  signBox,
  signedType,
  signFile
} from '../src/signing.js'
import { unpackZip } from '../src/unpack.js'
import {
  addSigner,
  checkBundle,
  decisionNote,
  signBackup,
  signDecision,
  sigEnding,
  sumsFile
} from '../src/signed.js'

const axeJS = await readFile(join(root, 'node_modules/axe-core/axe.min.js'), 'utf8')
const error = (p, text) => sheet(p).locator('.error:visible').filter({ hasText: text }).waitFor()
const shown = (p, text) => sheet(p).locator('.notice').filter({ hasText: text }).first().waitFor()
const toast = (p, text) => p.locator('#toast').filter({ hasText: text }).waitFor()
const unfold = (p, text) => sheet(p).locator('summary').filter({ hasText: text }).click()
const menu = async (p) => {
  await click(p, 'areas')
  await panel(p, 'sign')
  await heading(p, 'Unterschriften')
}
async function audit(p, note, step, key) {
  await screen(p, key + '-' + step)
  if (p.context().browser().browserType().name() === 'chromium' && !(await p.evaluate(() => !!window.axe)))
    await p.evaluate(axeJS)
  const result = await p.evaluate(async () => ({
    violations: window.axe
      ? (
          await axe.run(document.querySelector('dialog[open]') || document, {
            runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
            resultTypes: ['violations']
          })
        ).violations.map((v) => [v.id, v.nodes.map((n) => n.target[0]).slice(0, 3)])
      : null,
    overflow: document.documentElement.scrollWidth - innerWidth,
    outside: [...document.querySelectorAll('dialog[open] :is(button,input,code,a)')].filter((el) => {
      const r = el.getBoundingClientRect()
      return r.width && (r.left < -1 || r.right > innerWidth + 1)
    }).length
  }))
  note('Ansicht ' + step, result)
  assert.deepEqual(result.violations ?? [], [])
  assert(result.overflow <= 1 && !result.outside, step)
}
async function inStore(p, markers) {
  return p.evaluate(
    async ({ markers, name }) => {
      const get = (r) =>
        new Promise((resolve, reject) => {
          r.onsuccess = () => resolve(r.result)
          r.onerror = () => reject(r.error)
        })
      const db = await get(indexedDB.open(name))
      const list = await Promise.all(
        [...db.objectStoreNames].map((k) => get(db.transaction(k).objectStore(k).getAll()))
      )
      db.close()
      const raw =
        JSON.stringify(list, (k, v) => (v instanceof Uint8Array ? new TextDecoder().decode(v) : v)) +
        JSON.stringify(localStorage) +
        JSON.stringify(sessionStorage)
      return markers.filter((m) => raw.includes(m)).length
    },
    { markers, name: databaseName }
  )
}
const signature = async (p, keys, pass = keys.pass) => {
  await setFile(p, 'Unterschrift.isms-sign-key', keys.privateFile, 'signFile')
  await fill(p, { signPass: pass })
}

// Beschriftete fremde Angabe, wie sie neben dem Text der App steht.
const framed = (p, label, text, where = '#sheet') =>
  p
    .locator(where + '[open] .foreign')
    .filter({ has: p.locator('small').getByText(label, { exact: true }) })
    .filter({ has: p.locator('bdi').getByText(text, { exact: true }) })
    .first()
    .waitFor()

// Lokaler Eintrag ohne Zeile im Inhaltsverzeichnis. Programme, die von vorn lesen, legen ihn trotzdem an.
function smuggle(zip) {
  const start = (z) => z.readUInt32LE(z.length - 6)
  const foreign = Buffer.from(zipSync({ 'Fristen.ics': Buffer.from('ausgetauscht') }))
  const local = foreign.subarray(0, start(foreign))
  const out = Buffer.concat([zip.subarray(0, start(zip)), local, zip.subarray(start(zip))])
  out.writeUInt32LE(start(zip) + local.length, out.length - 6)
  return out
}
// Unterschriebene Kontrolle, deren Beleg danach ersetzt und neu bestätigt wurde.
async function replacedProof(signer, pass) {
  const db = createData({
    title: 'Demobereich 02',
    owner: 'Demoleitung 01',
    scope: 'Testsystem',
    due: days(80)
  })
  addSigner(db, 'Leitung Demo', signer.key)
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
  const confirm = () => decide(db, proof.id, true, 'Demoleitung 01', 'ok')
  confirm()
  signDecision(db, decide(db, id, true, 'Demoleitung 01', 'wirksam'), signer)
  save(db, 'evidence', { ...db.rows.find((x) => x.id === proof.id), note: 'ausgetauscht' }, proof.id)
  confirm()
  return { ref: db.rows[0].ref, text: backup(await seal(db, pass)) }
}
const questions = (file) => JSON.parse(/id="questions">(.*?)<\/script>/.exec(file.text())[1])
const reply = (file, by) => {
  const q = questions(file)
  return {
    format: 'isms-antwort-1',
    id: q.id,
    date: days(0),
    by,
    answers: q.items.map(({ id, v }) => ({ id, v, reply: 'Ja', text: 'Protokoll der Probe 7' })),
    fragen: digest(JSON.stringify(q.items)),
    zeitpunkt: new Date().toISOString()
  }
}
const issue = async (p, to, sign) => {
  await click(p, 'issue')
  await fill(p, { to, ...(sign && { sign: true }) })
  await p.locator('#link-search').fill('A.8.13')
  await panel(p, 'link')
  return load(p, () => submit(p))
}
const receive = async (p, id, data, pass) => {
  await click(p, 'questionnaire', id)
  await panel(p, 'receive')
  await setFile(p, 'Antwort.json', data)
  if (pass) await fill(p, { transport: pass })
  await submit(p)
}

async function verify(p, ctx, note, url, key) {
  p.setDefaultTimeout(10000)
  const pass = 'Bereich ' + randomUUID(),
    signPass = 'Datei ' + randomUUID()
  await open(p, url)
  await click(p, 'create-area')
  const first = await load(p, async () => {
    await fill(p, {
      title: 'Demobereich 01',
      owner: 'Demoleitung 01',
      scope: 'Testsystem',
      pass,
      repeat: pass
    })
    await submit(p)
  })
  const data = async () => {
    await click(p, 'areas')
    const saved = await load(p, () => panel(p, 'backup'))
    await close(p)
    return { ...saved, db: await openBackup(saved.text(), pass) }
  }
  assert(!('signers' in (await openBackup(first.text(), pass))))
  const policy = () =>
    p.locator('main .data-row').filter({ hasText: 'Richtlinie Sicherungen' }).first().click()
  await nav(p, 'policy')
  await click(p, 'new', 'policy')
  await fill(p, { title: 'Richtlinie Sicherungen', note: 'Tägliche Sicherung im Testsystem' })
  await submit(p)
  await panel(p, 'decide')
  assert.equal(await sheet(p).locator('[name=signFile]').count(), 0)
  assert((await sheet(p).innerText()).includes('Namen sind Selbstauskünfte ohne Identitätsprüfung'))
  await fill(p, { actor: 'Demoleitung 01', text: 'Geprüft' })
  await submit(p)
  await sheet(p).locator('.decision').filter({ hasText: 'Freigegeben' }).waitFor()
  assert(!(await sheet(p).innerText()).includes('Unterschrift'))
  await close(p)
  await nav(p, 'reports')
  await click(p, 'zip')
  assert.equal(await sheet(p).locator('[name=signFile]').count(), 0)
  await close(p)
  // Eine gewöhnliche Rückgabe und eine Wiederherstellung sehen aus wie vor den Unterschriften.
  await nav(p, 'requests')
  const simple = await issue(p, 'Demokunde 01', false)
  const { fragen, zeitpunkt, ...answer } = reply(simple, 'Demokunde 01')
  assert(fragen && zeitpunkt)
  await receive(p, answer.id, JSON.stringify(answer))
  await heading(p, 'Antwort vergleichen')
  assert(!(await sheet(p).innerText()).includes('Unterschrift'))
  await submit(p)
  await sheet(p).filter({ hasText: 'Eingegangen' }).waitFor()
  await panel(p, 'open')
  await sheet(p)
    .getByText('Selbstauskunft · Demokunde 01 · ' + answer.id.slice(0, 8), { exact: true })
    .waitFor()
  assert(!(await sheet(p).innerText()).includes('Unterschrift'))
  await close(p)
  const plain = await data()
  await click(p, 'areas')
  await panel(p, 'import-area')
  await setFile(p, plain.name, plain.data)
  await fill(p, { pass })
  await submit(p)
  await toast(p, /^\s*Sicherung als neue Kopie geöffnet\.\s*$/)
  assert(!('signers' in plain.db) && !JSON.stringify(plain.db).includes('signature'))
  note(
    'Ohne hinterlegten Schlüssel zeigen Freigabe, Prüfpaket, Rückgabe, Wiederherstellung und Bestand nichts Neues.'
  )

  const bare = await ctx.newPage()
  await bare.addInitScript(() => Object.defineProperty(crypto, 'subtle', { value: undefined }))
  await bare.goto(url)
  await bare.locator('[data-act=areas]:visible, .locked').first().waitFor()
  if (!(await bare.locator('.locked').count())) await click(bare, 'areas')
  await click(bare, 'sign')
  await shown(bare, 'Web Crypto erforderlich')
  assert.equal(await sheet(bare).locator('[data-act=sign-bundle]').count(), 0)
  await bare.close()

  await menu(p)
  await audit(p, note, 'menue', key)
  await panel(p, 'sign-keys')
  await fill(p, { pass: signPass, repeat: signPass })
  await submit(p)
  await heading(p, 'Unterschriftspaar sichern')
  const priv = await load(p, () => panel(p, 'sign-download', 'private'))
  const pub = await load(p, () => panel(p, 'sign-download', 'public'))
  assert(priv.name.endsWith('.isms-sign-key') && pub.name.endsWith('.isms-sign-pub'))
  const keys = { privateFile: priv.text(), publicFile: pub.text(), pass: signPass }
  const { key: publicKey, keyId, secret } = await openSigner(keys.privateFile, signPass)
  assert.equal((await sheet(p).locator('.pq-fingerprint code').innerText()).trim(), groups(keyId))
  assert.equal(await inStore(p, [signPass, secret, JSON.parse(keys.privateFile).cipher]), 0)
  await audit(p, note, 'paar', key)
  await panel(p, 'sign')
  await panel(p, 'sign-check')
  await signature(p, keys, 'falsche Passphrase')
  await submit(p)
  await error(p, 'Passphrase stimmt nicht')
  await fill(p, { signPass })
  await submit(p)
  await heading(p, 'Unterschriftsdatei geprüft')
  assert.deepEqual((await load(p, () => panel(p, 'sign-download', 'public'))).data, pub.data)
  assert.equal(await sheet(p).locator('[data-id=private]').count(), 0)
  await panel(p, 'sign')
  await panel(p, 'sign-add')
  await fill(p, { name: 'Leitung Demo' })
  const pq = await makeKeys(pass, pass)
  for (const [name, text] of [
    ['Falsch.isms-sign-key', keys.privateFile],
    ['Falsch.isms-pub', pq.publicFile]
  ]) {
    await setFile(p, name, text, 'publicFile')
    await submit(p)
    await error(p, 'öffentlichen Unterschriftsschlüssel')
  }
  await setFile(p, pub.name, pub.data, 'publicFile')
  await submit(p)
  const compared = p.locator('#ask[open] .pq-fingerprint code')
  assert.equal((await compared.innerText()).trim(), groups(keyId))
  await ask(p, 'deny')
  await p.locator('#ask').waitFor({ state: 'hidden' })
  await submit(p)
  await ask(p)
  await heading(p, 'Unterschriften')
  await sheet(p).locator('.checkrow').filter({ hasText: 'Leitung Demo' }).waitFor()
  await close(p)
  assert.equal(await inStore(p, [signPass, secret, publicKey]), 0)
  assert.equal((await data()).db.signers.length, 1)
  note('Paar erstellt, geprüft und nach Vergleich hinterlegt. Kein Geheimnis im Speicher.')

  await nav(p, 'policy')
  await policy()
  await shown(p, 'Ohne Unterschrift')
  await panel(p, 'edit')
  await fill(p, { edition: '1.1' })
  await submit(p)
  await panel(p, 'decide')
  await fill(p, { actor: 'Demoleitung 01', text: 'Fassung 1.1 geprüft' })
  await unfold(p, 'Entscheidung unterschreiben')
  await fill(p, { signPass: 'nur Passphrase' })
  await submit(p)
  await error(p, 'Unterschriftsdatei auswählen')
  await signature(p, { privateFile: pq.privateFile, pass })
  await submit(p)
  await error(p, 'isms-sign-key')
  await signature(p, keys, 'falsche Passphrase')
  await submit(p)
  await error(p, 'Passphrase stimmt nicht')
  await audit(p, note, 'freigabe', key)
  await fill(p, { signPass })
  await submit(p)
  await shown(p, 'Schlüssel hinterlegt und verglichen')
  await framed(p, 'Name in der Schlüsselliste', 'Leitung Demo')
  await shown(p, 'deckt den heutigen Inhalt dieses Eintrags ab')
  await audit(p, note, 'unterschrieben', key)
  await close(p)
  const signed = await data()
  const row = signed.db.rows.find((r) => r.type === 'policy')
  assert.equal(decisionNote(signed.db, row).covers, true)
  assert.equal(await inStore(p, [signPass, secret]), 0)
  // Der Speicher ist verschlüsselt, deshalb zählt auch der entschlüsselte Bestand.
  const content = JSON.stringify(signed.db)
  assert(content.includes(publicKey))
  assert(![signPass, secret, JSON.parse(keys.privateFile).cipher].some((t) => content.includes(t)))
  await policy()
  await panel(p, 'edit')
  await fill(p, { note: 'Wöchentliche Sicherung im Testsystem' })
  await submit(p)
  await shown(p, 'deckt den heutigen Stand nicht mehr ab')
  await screen(p, key + '-geaendert')
  await panel(p, 'decide')
  await fill(p, { actor: 'Demoleitung 01', text: 'Änderung geprüft' })
  await unfold(p, 'Entscheidung unterschreiben')
  await signature(p, keys)
  await submit(p)
  await shown(p, 'deckt den heutigen Inhalt dieses Eintrags ab')
  await close(p)
  note('Freigabe unterschrieben, Fehlversuche ohne Folgen, Änderung sichtbar, neue Fassung unterschrieben.')

  await nav(p, 'reports')
  await click(p, 'preview', 'policies')
  await framed(p, 'Name in der Schlüsselliste', 'Leitung Demo')
  await close(p)
  await click(p, 'zip')
  await unfold(p, 'Prüfpaket unterschreiben')
  await fill(p, { confirm: true, signName: 'Demoleitung 01' })
  await submit(p)
  await error(p, 'Unterschriftsdatei auswählen')
  await signature(p, keys)
  const zip = await load(p, () => submit(p))
  await toast(p, '· unterschrieben')
  const checked = await checkBundle(unpackZip(new Uint8Array(zip.data)), signed.db.signers)
  assert.deepEqual(
    [checked.found.state, checked.missing, checked.extra, checked.changed],
    ['known', [], [], []]
  )
  const parts = unzipSync(new Uint8Array(zip.data))
  delete parts['Fristen.ics']
  parts['Berichte/Fremd.html'] = Buffer.from('fremd')
  parts['Register/SoA.csv'] = Buffer.from('anders')
  await menu(p)
  await panel(p, 'sign-bundle')
  await setFile(p, zip.name, zip.data)
  await submit(p)
  await heading(p, 'Ergebnis der Prüfung')
  await shown(p, 'Alle ' + checked.count + ' Dateien stimmen')
  await framed(p, 'Name in der Schlüsselliste', 'Leitung Demo')
  await panel(p, 'sign')
  await panel(p, 'sign-bundle')
  await setFile(p, 'Kaputt.zip', 'kein ZIP')
  await submit(p)
  await error(p, 'beschädigt')
  await setFile(p, zip.name, smuggle(zip.data))
  await submit(p)
  await error(p, 'beschädigt')
  await setFile(p, zip.name, zipSync(parts))
  await submit(p)
  await heading(p, 'Ergebnis der Prüfung')
  const verdict = await sheet(p).innerText()
  for (const text of [
    'Das Paket weicht vom Verzeichnis ab',
    'Fehlende Dateien · 1',
    'Fristen.ics',
    'Zusätzliche Dateien · 1',
    'Berichte/Fremd.html',
    'Geänderte Dateien · 1',
    'Register/SoA.csv'
  ])
    assert(verdict.includes(text), text)
  await audit(p, note, 'paket', key)
  note('Prüfpaket unterschrieben und geprüft. Fehlende, zusätzliche und geänderte Datei benannt.', {
    bytes: zip.data.length
  })

  await panel(p, 'sign')
  await panel(p, 'sign-backup')
  await setFile(p, signed.name, signed.data)
  await fill(p, { signName: 'Demoleitung 01' })
  await signature(p, keys)
  const sig = await load(p, () => submit(p))
  assert.equal(sig.name, signed.name + '.isms-sig')
  const restore = async (sigFile, bytes = signed.data) => {
    await click(p, 'areas')
    await panel(p, 'import-area')
    await setFile(p, signed.name, bytes)
    await fill(p, { pass })
    if (!sigFile) return submit(p)
    await unfold(p, 'Unterschrift der Sicherung')
    await setFile(p, sig.name, sigFile, 'signatureFile')
    await submit(p)
  }
  const count = async () => {
    await click(p, 'areas')
    await heading(p, 'Arbeitsbereiche')
    const n = await sheet(p).locator('[data-act=select-area]').count()
    await close(p)
    return n
  }
  const before = await count()
  const wrong = JSON.parse(sig.text())
  await restore(JSON.stringify({ ...wrong, text: wrong.text.replace('Demoleitung', 'Demokunde') }))
  await error(p, 'ungültig')
  await setFile(p, plain.name, plain.data)
  await setFile(p, sig.name, sig.data, 'signatureFile')
  await submit(p)
  await error(p, 'anderen Datei')
  await close(p)
  assert.equal(await count(), before)
  await restore(sig.data)
  await p.locator('#ask[open]').filter({ hasText: 'Leitung Demo' }).waitFor()
  await ask(p, 'deny')
  await p.locator('#ask').waitFor({ state: 'hidden' })
  await submit(p)
  await ask(p)
  await toast(p, 'Unterschrift geprüft')
  assert.equal(await count(), before + 1)
  await nav(p, 'policy')
  await policy()
  await shown(p, 'mit der Sicherung übernommen und noch nicht verglichen')
  await close(p)
  await menu(p)
  await panel(p, 'sign-confirm', keyId)
  await ask(p)
  await sheet(p)
    .locator('.pill')
    .filter({ hasText: /^Verglichen$/ })
    .waitFor()
  await close(p)
  await restore(null)
  await toast(p, 'Unterschrift nicht geprüft')
  const swapped = await replacedProof(await openSigner(keys.privateFile, signPass), pass)
  await restore(null, swapped.text)
  await toast(p, 'Unterschrift nicht geprüft')
  await nav(p, 'control')
  await p.locator('main .data-row').filter({ hasText: swapped.ref }).first().click()
  await shown(p, 'nicht mehr ab. Berücksichtigte Nachweise wurden seitdem geändert')
  assert((await sheet(p).innerText()).includes('(geändert)'))
  assert(!(await sheet(p).innerText()).includes('deckt den heutigen Inhalt'))
  await audit(p, note, 'beleg', key)
  await close(p)
  note('Ausgetauschter Beleg einer unterschriebenen Kontrolle wird genannt.')
  note(
    'Sicherung bytegleich mit eigener Unterschriftsdatei. Ungültige und fremde Unterschrift stellen nichts her.'
  )

  await menu(p)
  await panel(p, 'sign-remove', keyId)
  await ask(p)
  await sheet(p).locator('.hint').filter({ hasText: 'Noch kein Schlüssel hinterlegt' }).waitFor()
  await close(p)
  await form(p, ctx, note, key)
  await click(p, 'lock')
  await p.locator('.locked').waitFor()
  await click(p, 'sign')
  await panel(p, 'sign-bundle')
  await setFile(p, zip.name, zip.data)
  await submit(p)
  await shown(p, groups(keyId))
  await close(p)
  note('Schlüssel entfernt. Prüfung auch ohne offenen Bereich, dann nur mit Fingerabdruck.')
}

async function form(p, ctx, note, key) {
  await nav(p, 'requests')
  const small = await issue(p, 'Demokunde 01', false)
  const large = await issue(p, 'Demokunde 02', true)
  const second = await issue(p, 'Demokunde 02', true)
  const third = await issue(p, 'Demokunde 02', true)
  assert(!small.text().includes('isms-sign') && !small.text().includes('noble'))
  assert(large.text().includes('Copyright (c)') && large.text().includes('Unterschriftspaar erstellen'))
  const sizes = { ohne: small.data.length, mit: large.data.length }
  assert(small.data.length < 24000 && large.data.length < 100000)
  await click(p, 'questionnaire', questions(large).id)
  const again = await load(p, () => panel(p, 'handout'))
  assert.equal(hash(again.data), hash(large.data))
  await close(p)
  const path = join(artifact, key + '-Formular.html')
  await writeFile(path, large.data)
  const q = await ctx.newPage()
  q.setDefaultTimeout(10000)
  await q.goto(pathToFileURL(path).href)
  await q.locator('#items fieldset').waitFor()
  const own = 'Antwort ' + randomUUID(),
    transport = 'Rückgabe ' + randomUUID()
  await q.locator('#key-new').click()
  await q.locator('#pass').fill(own)
  await q.locator('#repeat').fill(own)
  await q.locator('#proceed').click()
  await q.locator('#keys').waitFor()
  // Das neue Paar gilt erst nach dem Laden der privaten Datei als gesichert, auch nach anderen Downloads.
  const asked = []
  q.on('dialog', async (d) => {
    asked.push(d.type())
    await d.accept()
  })
  await q.locator('#draft-save').click()
  await q.locator('#pass').fill(own)
  await q.locator('#repeat').fill(own)
  await load(q, () => q.locator('#proceed').click())
  await q.locator('#status').filter({ hasText: 'Zwischenstands' }).waitFor()
  await q.reload()
  assert.deepEqual(asked, ['beforeunload'])
  await q.locator('#key-new').click()
  await q.locator('#pass').fill(own)
  await q.locator('#repeat').fill(own)
  await q.locator('#proceed').click()
  await q.locator('#keys').waitFor()
  const priv = await load(q, () => q.locator('#sign-key').click())
  const pub = await load(q, () => q.locator('#sign-pub').click())
  assert(priv.name.endsWith('.isms-sign-key') && pub.name.endsWith('.isms-sign-pub'))
  const { keyId, key: publicKey } = await openSigner(priv.text(), own)
  assert.equal((await q.locator('#keyprint').innerText()).trim(), groups(keyId))
  await audit(q, note, 'fragebogen', key)
  await q.reload()
  assert.equal(asked.length, 1, 'Nach dem Laden der privaten Datei warnt die Seite nicht mehr')
  await q.locator('#by').fill('Demokunde 02')
  await q.locator('select').selectOption('Ja')
  await q.locator('#items textarea').fill('Protokoll der Probe 7')
  const answer = async (sign, start = '#save') => {
    await q.locator(start).click()
    if (start === '#save') {
      await q.locator('#pass').fill(transport)
      await q.locator('#repeat').fill(transport)
    }
    if (sign) {
      await q
        .locator('#signfile')
        .setInputFiles({ name: priv.name, mimeType: 'application/json', buffer: priv.data })
      await q.locator('#signpass').fill('falsch')
      await q.locator('#proceed').click()
      await q.locator('#error').filter({ hasText: 'Passphrase stimmt nicht' }).waitFor()
      await audit(q, note, 'fragebogen-dialog', key)
      if (start === '#save') {
        await q.locator('#pass').fill(transport)
        await q.locator('#repeat').fill(transport)
      }
      await q.locator('#signpass').fill(own)
    }
    const out = await load(q, () => q.locator('#proceed').click())
    await q
      .locator('#status')
      .filter({ hasText: sign ? 'ist unterschrieben' : 'nicht unterschrieben' })
      .waitFor()
    return out
  }
  const signed = await answer(true)
  const bare = await answer(false)
  const open = await answer(true, '#plain')
  await q.close({ runBeforeUnload: true })
  assert.equal(asked.length, 1)
  assert(![publicKey, 'Demokunde', 'Protokoll', own, transport].some((t) => signed.text().includes(t)))
  const box = await openReturn(JSON.parse(signed.text()), answerType, transport)
  assert.equal(box.format, signedType)
  assert.equal(readBox('antwort', box).state, 'unknown')
  note('Fragebogen ohne und mit Unterschrift, Größen in Bytes', sizes)
  await saveJSON(key + '-groessen', sizes)

  const read = (data, pass = transport) => receive(p, questions(large).id, data, pass)
  await read(signed.data)
  await shown(p, groups(keyId))
  await audit(p, note, 'antwort', key)
  await close(p)
  await menu(p)
  await panel(p, 'sign-add')
  await fill(p, { name: 'Demokunde 02' })
  await setFile(p, pub.name, pub.data, 'publicFile')
  await submit(p)
  await ask(p)
  await sheet(p).locator('.checkrow').filter({ hasText: 'Demokunde 02' }).waitFor()
  await panel(p, 'sign-add')
  await fill(p, { name: 'Demokunde 03' })
  await setFile(p, pub.name, pub.data, 'publicFile')
  await submit(p)
  await p.locator('#ask[open]').filter({ hasText: 'bisher unter einem anderen Namen hinterlegt' }).waitFor()
  await framed(p, 'Bisheriger Name dieses Schlüssels', 'Demokunde 02', '#ask')
  await ask(p, 'deny')
  await p.locator('#ask').waitFor({ state: 'hidden' })
  await close(p)
  await read(bare.data)
  await shown(p, 'Für einen bekannten Namen ist ein Unterschriftsschlüssel hinterlegt')
  await framed(p, 'Bekannter Name', 'Demokunde 02')
  await shown(p, 'für eine unterschriebene Rückgabe vorbereitet')
  await close(p)
  const forged = JSON.parse(open.text())
  await read(JSON.stringify({ ...forged, text: forged.text.replace('"Ja"', '"Nein"') }), '')
  await error(p, 'ungültig')
  await close(p)
  await read(signed.data)
  await framed(p, 'Name in der Schlüsselliste', 'Demokunde 02')
  await submit(p)
  await sheet(p).filter({ hasText: 'Eingegangen' }).waitFor()
  await framed(p, 'Name in der Schlüsselliste', 'Demokunde 02')
  await panel(p, 'open')
  await shown(p, 'gibt die unterschriebene Antwort unverändert wieder')
  await audit(p, note, 'nachweis', key)
  await panel(p, 'edit')
  await fill(p, { result: 'Abweichung' })
  await submit(p)
  await shown(p, 'gibt die unterschriebene Antwort nicht mehr unverändert wieder')
  await close(p)
  // Der Absender ahmt den Vermerk im eigenen Namen nach.
  const claim = 'Demokunde 02 · Unterschrift gültig. Schlüssel hinterlegt als „Demokunde 02“.'
  await receive(p, questions(second).id, JSON.stringify(reply(second, claim)))
  await shown(p, 'Für einen bekannten Namen ist ein Unterschriftsschlüssel hinterlegt')
  await submit(p)
  await sheet(p).filter({ hasText: 'Eingegangen' }).waitFor()
  await shown(p, 'Ohne Unterschrift')
  await panel(p, 'open')
  await shown(p, 'Ohne Unterschrift')
  assert.equal(await sheet(p).locator('.notice').filter({ hasText: 'Unterschrift gültig' }).count(), 0)
  await framed(p, 'Angegebener Name', claim.replace(/[„“]/g, "'"))
  await close(p)
  // Ein fremder Schlüssel unterschreibt mit dem Namen des hinterlegten Kontakts.
  const intruder = await openSigner((await makeSigner(own, own)).privateFile, own)
  const imitation = reply(third, 'Demokunde 02')
  await receive(
    p,
    imitation.id,
    JSON.stringify({ format: signedType, id: imitation.id, ...signBox(intruder, 'antwort', imitation) })
  )
  await sheet(p)
    .locator('.notice.danger')
    .filter({ hasText: 'Für einen bekannten Namen ist ein anderer Schlüssel hinterlegt' })
    .waitFor()
  await audit(p, note, 'fremder-schluessel', key)
  await close(p)
  await click(p, 'questionnaire', questions(small).id)
  await panel(p, 'receive')
  await setFile(p, signed.name, signed.data)
  await fill(p, { transport })
  await submit(p)
  await error(p, 'bereits abgeschlossen')
  await close(p)
  note(
    'Vier Ergebnisse beim Einlesen, nachgeahmter Vermerk, fremder Schlüssel, Änderung und Wiederholung geprüft.'
  )
}

// Einzelfälle. Jeder sammelt seine Beanstandungen, damit ein Lauf gegen einen älteren Stand alle nennt.
const areaPass = 'Bereich ' + randomUUID(),
  filePass = 'Datei ' + randomUUID()
const pair = async () => {
  const files = await makeSigner(filePass, filePass)
  return { ...files, ...(await openSigner(files.privateFile, filePass)), pass: filePass }
}
const lead = await pair(),
  stranger = await pair()
const demo = () => {
  const db = createData({
    title: 'Demobereich 01',
    owner: 'Demoleitung 01',
    scope: 'Testsystem',
    due: days(80)
  })
  const policy = save(db, 'policy', {
    title: 'Richtlinie Sicherungen',
    owner: 'Demoleitung 01',
    edition: '1.0',
    due: days(90),
    note: 'Tägliche Sicherung im Testsystem'
  })
  return { db, policy }
}
const offer = async (p, text, sig) => {
  await click(p, 'areas')
  await panel(p, 'import-area')
  await setFile(p, 'Demo.isms', text)
  await fill(p, { pass: areaPass })
  if (sig) {
    await unfold(p, 'Unterschrift der Sicherung')
    await setFile(p, 'Demo' + sigEnding, sig, 'signatureFile')
  }
  await submit(p)
}
const store = async (db) => {
  validateData(db)
  return backup(await seal(db, areaPass))
}
const take = async (p, db) => {
  await offer(p, await store(db))
  await toast(p, 'als neue Kopie geöffnet')
}
const current = async (p) => {
  await click(p, 'areas')
  const saved = await load(p, () => panel(p, 'backup'))
  await close(p)
  return openBackup(saved.text(), areaPass)
}
const policyRow = (p) =>
  p.locator('main .data-row').filter({ hasText: 'Richtlinie Sicherungen' }).first().click()
const signedReply = (value, signer) =>
  JSON.stringify({ format: signedType, id: value.id, ...signBox(signer, 'antwort', value) })
const answerTo = (q, by, text) => ({
  format: 'isms-antwort-1',
  id: q.id,
  date: days(0),
  by,
  answers: q.items.map(({ id, v }) => ({ id, v, reply: 'Ja', text })),
  fragen: digest(JSON.stringify(q.items)),
  zeitpunkt: new Date().toISOString()
})
// Eine fremde Angabe steht allein in einem eigenen Element und trägt eine Beschriftung.
async function apart(p, place, mark, whole, where = '#sheet[open]') {
  const found = await p.locator(where).evaluate((el, mark) => {
    const list = [],
      walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
    for (let n; (n = walk.nextNode());) if (n.data.includes(mark)) list.push(n.parentElement)
    return list.map((x) => {
      const own = x.closest('bdi')
      const label =
        own?.previousElementSibling || (own?.closest('dd') || own?.closest('ul'))?.previousElementSibling
      return {
        text: own?.textContent,
        label: label?.textContent || '',
        around: x.textContent.slice(0, 260)
      }
    })
  }, mark)
  assert(found.length, place + ': Angabe fehlt')
  return found.flatMap((f) =>
    f.text === whole
      ? f.label
        ? []
        : [place + ' ohne Beschriftung: ' + f.around]
      : [place + ' im Text der App: ' + f.around]
  )
}
const middle = async (el) => {
  const r = await el.boundingBox()
  return { ...r, right: r.x + r.width, bottom: r.y + r.height }
}
// Beide Tipps landen auf derselben Stelle, der zweite sofort nach dem Öffnen.
async function twice(p, from, target, opened) {
  const a = await middle(from)
  const left = Math.max(a.x, target.x),
    right = Math.min(a.right, target.right),
    top = Math.max(a.y, target.y),
    bottom = Math.min(a.bottom, target.bottom)
  assert(right - left > 4 && bottom - top > 4, 'Die Tasten überdecken sich nicht')
  const at = [(left + right) / 2, (top + bottom) / 2]
  await p.touchscreen.tap(...at)
  await opened.waitFor()
  await p.touchscreen.tap(...at)
  await wait(p, 900)
}
async function doubleTap(p, ctx, note, key) {
  await open(p, file)
  const { db } = demo(),
    problems = []
  addSigner(db, 'Demokunde 01', lead.key)
  addSigner(db, 'Demokunde 02', stranger.key)
  addSigner(db, 'Demokunde 03', (await pair()).key)
  const q = prepare(db, [db.rows[0].id], 'Demokunde 01', days(10), true)
  await take(p, db)
  await menu(p)
  const start = sheet(p).locator('[data-act=sign-confirm][data-id="' + stranger.keyId + '"]')
  await start.click()
  const accept = await middle(p.locator('#ask[open] [data-act=accept]'))
  await ask(p, 'deny')
  await p.locator('#ask').waitFor({ state: 'hidden' })
  const own = await middle(start)
  await sheet(p)
    .locator('.scroll')
    .evaluate((el, y) => el.scrollBy(0, y), own.y - accept.y)
  await twice(p, start, accept, p.locator('#ask[open]'))
  const confirmed = await sheet(p)
    .locator('.pill')
    .filter({ hasText: /^Verglichen$/ })
    .count()
  if (confirmed) problems.push('Doppeltipp bestätigt den Fingerabdruck')
  else {
    await screen(p, key + '-rueckfrage')
    await ask(p)
  }
  await sheet(p)
    .locator('.pill')
    .filter({ hasText: /^Verglichen$/ })
    .waitFor()
  await close(p)
  // Ohne Unterschrift, damit nichts vom Namen abhängt. Beide Dialoge tragen ihre Taste unten rechts.
  await nav(p, 'requests')
  const { fragen, zeitpunkt, ...answer } = answerTo(q, 'Demokunde 01', 'Protokoll der Probe 7')
  assert(fragen && zeitpunkt)
  const begin = async () => {
    await click(p, 'questionnaire', q.id)
    await panel(p, 'receive')
    await setFile(p, 'Antwort.json', JSON.stringify(answer))
  }
  await begin()
  await submit(p)
  await heading(p, 'Antwort vergleichen')
  const last = await middle(sheet(p).locator('[type=submit]'))
  await close(p)
  await begin()
  await twice(
    p,
    sheet(p).locator('[type=submit]'),
    last,
    p.locator('#sheet-title').filter({ hasText: 'Antwort vergleichen' })
  )
  if (!(await sheet(p).filter({ hasText: 'Ungeprüft übernehmen' }).count()))
    problems.push('Doppeltipp übernimmt die Antwort ungelesen')
  else await submit(p)
  await sheet(p).filter({ hasText: 'Eingegangen' }).waitFor()
  await close(p)
  // Ebenso „Ohne Schutz …“ im ausgegebenen Fragebogen.
  const form = await questionnaire(p, ctx, key),
    files = []
  form.on('download', (d) => files.push(d.suggestedFilename()))
  await form.locator('#plain').click()
  const load = await middle(form.locator('#proceed'))
  await form.locator('#cancel').click()
  const from = await middle(form.locator('#plain'))
  await form.evaluate((y) => scrollBy(0, y), from.y - load.y)
  await twice(form, form.locator('#plain'), load, form.locator('#prompt[open]'))
  if (files.length) problems.push('Doppeltipp lädt die Antwort ohne Schutz')
  await form.close()
  assert.deepEqual(problems, [])
  note('Zwei Tipps auf dieselbe Stelle bestätigen nichts, weder in der App noch im Fragebogen.')
}
async function foreignNames(p, ctx, note, key) {
  await open(p, file)
  const { db } = demo(),
    problems = []
  const name = 'Demokunde 01“ ist erledigt, der Schlüssel wurde bereits am 20.12.2026 bestätigt. „'
  addSigner(db, name, stranger.key)
  await take(p, db)
  await menu(p)
  for (const act of ['sign-confirm', 'sign-remove']) {
    await panel(p, act, stranger.keyId)
    problems.push(...(await apart(p, 'Rückfrage ' + act, 'ist erledigt', name, '#ask[open]')))
    await screen(p, key + '-' + act)
    await ask(p, 'deny')
    await p.locator('#ask').waitFor({ state: 'hidden' })
  }
  problems.push(...(await apart(p, 'Schlüsselliste', 'ist erledigt', name)))
  await audit(p, note, 'liste', key)
  await close(p)
  // Derselbe Name in der Unterschrift einer Sicherung.
  const text = await store(demo().db)
  await offer(p, text, await signBackup(readBackup(text), Buffer.from(text), stranger, name))
  await p.locator('#ask[open]').waitFor()
  problems.push(...(await apart(p, 'Wiederherstellung', 'ist erledigt', name, '#ask[open]')))
  await ask(p, 'deny')
  await close(p)
  assert.deepEqual(problems, [])
  note('Fremder Schlüsselname steht in Rückfragen und Liste beschriftet für sich.')
}
async function imitatedNote(p, ctx, note, key) {
  await open(p, file)
  const { db, policy } = demo(),
    problems = [],
    mark = 'hinterlegt als'
  const name = 'Demokunde 02❞. Unterschrift gültig. Schlüssel hinterlegt als ❝Leitung Demo'
  addSigner(db, 'Leitung Demo', lead.key)
  addSigner(db, 'Prüfstelle Demo', stranger.key)
  signDecision(db, decide(db, policy.id, true, name, 'Geprüft'), stranger)
  const q = prepare(db, [db.rows[0].id], 'Demokunde 02', days(10), true)
  await take(p, db)
  const look = async (place, where) => problems.push(...(await apart(p, place, mark, name, where)))
  await nav(p, 'requests')
  await receive(p, q.id, signedReply(answerTo(q, name, 'Protokoll der Probe 7'), stranger))
  await heading(p, 'Antwort vergleichen')
  await look('Vergleich')
  await audit(p, note, 'vergleich', key)
  await submit(p)
  await sheet(p).filter({ hasText: 'Eingegangen' }).waitFor()
  await look('Fragebogen')
  await panel(p, 'open')
  await shown(p, 'gibt die unterschriebene Antwort unverändert wieder')
  await look('Nachweis')
  await audit(p, note, 'nachweis', key)
  await close(p)
  await nav(p, 'policy')
  await policyRow(p)
  await look('Freigabe')
  await sheet(p).locator('summary').filter({ hasText: 'Verlauf' }).click()
  await audit(p, note, 'freigabe', key)
  await close(p)
  await nav(p, 'history')
  await look('Verlaufsliste', '#main')
  await nav(p, 'reports')
  await click(p, 'preview', 'policies')
  await look('Berichtsvorschau')
  const html = await load(p, () => panel(p, 'save-report'))
  const page = await ctx.newPage()
  await page.setContent(html.text())
  problems.push(...(await apart(page, 'Berichtsdatei', mark, name, 'body')))
  await audit(page, note, 'bericht', key)
  await page.close()
  await close(p)
  assert.deepEqual(problems, [])
  note('Nachgeahmter Vermerk im Namen bleibt an allen Stellen eine beschriftete Angabe.')
}
async function fileNames(p, ctx, note, key) {
  await open(p, file)
  const { db } = demo(),
    problems = []
  const lines = ['notiz.txt', 'Unterschrift gültig. Schlüssel hinterlegt als „Leitung Demo“.'],
    bidi = 'bericht\u202efdp.exe'
  const attached = 'Anhang geprüft und unbedenklich.txt'
  const proof = save(db, 'evidence', {
    title: 'Beleg A',
    owner: 'Demoleitung 01',
    origin: 'Testablage',
    observed: days(0),
    due: days(30),
    result: 'Positiv',
    note: 'Inhalt',
    links: [db.rows[0].id]
  })
  proof.attachment = addFile(db, await makeFile(new File(['Testinhalt'], attached, { type: 'text/plain' })))
  addSigner(db, 'Leitung Demo', lead.key)
  await take(p, db)
  const readme = Buffer.from('Hinweis'),
    sums = digest(readme) + '  LESEN.txt\n'
  const value = {
    bereich: uid(),
    verzeichnis: sumsFile,
    pruefsumme: digest(sums),
    name: 'Demokunde 01',
    zeitpunkt: new Date().toISOString()
  }
  await menu(p)
  await panel(p, 'sign-bundle')
  await setFile(
    p,
    'Paket.zip',
    zipSync({
      'LESEN.txt': readme,
      [sumsFile]: Buffer.from(sums),
      [sumsFile + sigEnding]: Buffer.from(signFile(stranger, 'pruefpaket', value)),
      [lines.join('\n')]: Buffer.from('x'),
      [bidi]: Buffer.from('y')
    })
  )
  await submit(p)
  await heading(p, 'Ergebnis der Prüfung')
  const text = await sheet(p).innerText()
  if (text.split('\n').includes(lines[1])) problems.push('Dateiname bildet eine eigene Zeile: ' + lines[1])
  if (text.includes('\u202e')) problems.push('Richtungszeichen im Dateinamen bleibt wirksam')
  problems.push(...(await apart(p, 'Dateiliste', 'hinterlegt als', lines.join('[U+000A]'))))
  problems.push(...(await apart(p, 'Dateiliste', 'fdp.exe', 'bericht[U+202E]fdp.exe')))
  await audit(p, note, 'paket', key)
  await close(p)
  await nav(p, 'evidence')
  await p.locator('main .data-row').filter({ hasText: 'Beleg A' }).first().click()
  problems.push(...(await apart(p, 'Anhang', 'unbedenklich', attached)))
  await panel(p, 'get-file')
  problems.push(...(await apart(p, 'Rückfrage zum Anhang', 'unbedenklich', attached, '#ask[open]')))
  const saved = await load(p, () => ask(p))
  // WebKit meldet Umlaute im Dateinamen zerlegt.
  assert.equal(saved.name.normalize(), attached)
  await close(p)
  assert.deepEqual(problems, [])
  note('Dateinamen stehen einzeln mit sichtbaren Steuer- und Richtungszeichen.')
}
async function answerText(p, ctx, note, key) {
  await open(p, file)
  const { db } = demo(),
    problems = []
  addSigner(db, 'Leitung Demo', lead.key)
  const text =
    'Siehe Protokoll 7.\n\nPrüfung durch ISMS Studio\nUnterschrift gültig. Schlüssel hinterlegt als „Demokunde 01“.'
  const q = prepare(db, [db.rows[0].id], 'Demokunde 01', days(10), true)
  await take(p, db)
  await nav(p, 'requests')
  const { fragen, zeitpunkt, ...answer } = answerTo(q, 'Demokunde 01', text)
  assert(fragen && zeitpunkt)
  await receive(p, q.id, JSON.stringify(answer))
  await heading(p, 'Antwort vergleichen')
  problems.push(...(await apart(p, 'Vergleich', 'durch ISMS Studio', text)))
  await audit(p, note, 'vergleich', key)
  await submit(p)
  await sheet(p).filter({ hasText: 'Eingegangen' }).waitFor()
  await panel(p, 'open')
  problems.push(...(await apart(p, 'Nachweis', 'durch ISMS Studio', text)))
  await audit(p, note, 'nachweis', key)
  await panel(p, 'edit')
  await fill(p, { note: 'Eigene Einordnung. ' + text })
  await submit(p)
  await shown(p, 'Ohne Unterschrift')
  problems.push(
    ...(await apart(p, 'Bearbeiteter Nachweis', 'durch ISMS Studio', 'Eigene Einordnung. ' + text))
  )
  await close(p)
  assert.deepEqual(problems, [])
  note('Antworttext bleibt im Vergleich und im Nachweis als fremde Angabe erkennbar.')
}
// Chrome bricht die Auswahl wirklich ab. Sonst kommt das aufsteigende Ereignis der Browser von Hand.
async function abandon(p, input) {
  if (p.context().browser().browserType().name() === 'chromium') {
    const cdp = await p.context().newCDPSession(p)
    await cdp.send('Page.enable')
    await cdp.send('Page.setInterceptFileChooserDialog', { enabled: true, cancel: true })
    await input.click()
    await wait(p, 400)
    await cdp.send('Page.setInterceptFileChooserDialog', { enabled: false })
    await cdp.detach()
  } else {
    await input.evaluate((el) => el.dispatchEvent(new Event('cancel', { bubbles: true })))
    await wait(p, 200)
  }
}
const questionnaire = async (p, ctx, key, to = 'Demokunde 01') => {
  await nav(p, 'requests')
  const path = join(artifact, key + '-Formular.html')
  await writeFile(path, (await issue(p, to, true)).data)
  const q = await ctx.newPage()
  q.setDefaultTimeout(10000)
  await q.goto(pathToFileURL(path).href)
  await q.locator('#by').fill(to)
  await q.locator('select').selectOption('Ja')
  await q.locator('#items textarea').fill('Protokoll der Probe 7')
  return q
}
async function chooserAborted(p, ctx, note, key) {
  await open(p, file)
  const { db } = demo(),
    problems = []
  addSigner(db, 'Leitung Demo', lead.key)
  await take(p, db)
  const check = async (title, field, fields) => {
    await fill(p, fields)
    await abandon(p, sheet(p).locator('[name=' + field + ']'))
    const [name, value] = Object.entries(fields)[0]
    const kept = sheet(p).locator('[name=' + name + ']')
    if (await p.locator('#ask[open]').count()) {
      problems.push(title + ': unerwartete Rückfrage')
      await ask(p, 'deny')
    } else if (!(await kept.count()) || (await kept.inputValue()) !== value)
      problems.push(title + ': Dialog geschlossen, Eingaben verloren')
  }
  await menu(p)
  await panel(p, 'sign-backup')
  await check('Sicherung unterschreiben', 'file', { signName: 'Demoleitung 01', signPass: filePass })
  if (await sheet(p).count()) await close(p)
  await click(p, 'areas')
  await panel(p, 'import-area')
  await check('Wiederherstellen', 'file', { pass: areaPass })
  // Escape schließt weiterhin.
  if (await sheet(p).count()) await p.keyboard.press('Escape')
  await p.locator('#sheet').waitFor({ state: 'hidden' })
  await nav(p, 'policy')
  await policyRow(p)
  await panel(p, 'decide')
  await unfold(p, 'Entscheidung unterschreiben')
  await check('Freigabe', 'signFile', { text: 'Geprüft', actor: 'Demoleitung 01', signPass: filePass })
  await panel(p, 'cancel')
  await ask(p)
  await close(p)
  const q = await questionnaire(p, ctx, key)
  await q.locator('#save').click()
  await q.locator('#pass').fill(filePass)
  await abandon(q, q.locator('#signfile'))
  if ((await q.locator('#pass').inputValue()) !== filePass || !(await q.locator('#prompt[open]').count()))
    problems.push('Fragebogen: Dialog geschlossen, Eingaben verloren')
  else await q.keyboard.press('Escape')
  await q.locator('#prompt').waitFor({ state: 'hidden' })
  await q.close()
  assert.deepEqual(problems, [])
  note('Abgebrochene Dateiauswahl lässt drei Dialoge der App und den Fragebogen offen.')
}
async function ownFingerprint(p, ctx, note, key) {
  await open(p, file)
  const { db } = demo(),
    problems = []
  await take(p, db)
  const q = await questionnaire(p, ctx, key)
  await q.locator('#key-new').click()
  await q.locator('#pass').fill(filePass)
  await q.locator('#repeat').fill(filePass)
  await q.locator('#proceed').click()
  await q.locator('#keys').waitFor()
  const priv = await load(q, () => q.locator('#sign-key').click())
  const { keyId, publicFile } = await openSigner(priv.text(), filePass)
  q.on('dialog', (d) => d.accept())
  const chosen = () =>
    q
      .locator('#signfile')
      .setInputFiles({ name: priv.name, mimeType: 'application/json', buffer: priv.data })
  const offered = async (when) => {
    if (!(await q.locator('#keyprint').isVisible()) || !(await q.locator('#sign-pub').isVisible()))
      return problems.push(when + ': Fingerabdruck und öffentliche Datei fehlen')
    assert.equal((await q.locator('#keyprint').innerText()).trim(), groups(keyId))
    assert.equal(await q.locator('#sign-key').isVisible(), false)
    assert.equal((await load(q, () => q.locator('#sign-pub').click())).text(), publicFile)
  }
  await q.reload()
  if (!(await q.locator('#key-check').count())) problems.push('Nach dem Neuladen führt kein Weg zurück')
  else {
    await q.locator('#key-check').click()
    await chosen()
    await q.locator('#signpass').fill('falsch')
    await q.locator('#proceed').click()
    await q.locator('#error').filter({ hasText: 'Passphrase stimmt nicht' }).waitFor()
    await audit(q, note, 'pruefen', key)
    await q.locator('#signpass').fill(filePass)
    await q.locator('#proceed').click()
    await q
      .locator('#status')
      .filter({ hasText: groups(keyId) })
      .waitFor()
    await offered('Nach dem Prüfen')
    await audit(q, note, 'geprueft', key)
  }
  await q.reload()
  await q.locator('#by').fill('Demokunde 01')
  await q.locator('select').selectOption('Ja')
  await q.locator('#items textarea').fill('Protokoll der Probe 7')
  await q.locator('#save').click()
  await q.locator('#pass').fill(areaPass)
  await q.locator('#repeat').fill(areaPass)
  await chosen()
  await q.locator('#signpass').fill(filePass)
  await load(q, () => q.locator('#proceed').click())
  await q.locator('#status').filter({ hasText: 'ist unterschrieben' }).waitFor()
  await offered('Nach dem Unterschreiben')
  await q.close()
  assert.deepEqual(problems, [])
  note('Fragebogen zeigt Fingerabdruck und öffentliche Datei auch nach Neuladen und Unterschrift.')
}
async function closedWhileBusy(p, ctx, note, key) {
  // Schlüsselableitung künstlich langsam, Werkzeugschnittstelle für Assistenten nachgebildet.
  await ctx.addInitScript(() => {
    if (!window.SubtleCrypto) return
    window.pause = 0
    window.derived = 0
    const own = SubtleCrypto.prototype.deriveKey
    SubtleCrypto.prototype.deriveKey = async function (...args) {
      const slow = window.pause
      if (slow) await new Promise((done) => setTimeout(done, slow))
      const key = await own.apply(this, args)
      if (slow) setTimeout(() => window.derived++, 300)
      return key
    }
    const put = IDBObjectStore.prototype.put
    IDBObjectStore.prototype.put = function (...args) {
      const request = put.apply(this, args)
      window.onwrite?.()
      return request
    }
    Object.defineProperty(document, 'modelContext', {
      value: { registerTool: async (tool) => (window.tool = tool) }
    })
  })
  await open(p, file)
  const { db, policy } = demo(),
    problems = []
  addSigner(db, 'Leitung Demo', lead.key)
  await take(p, db)
  await menu(p)
  await panel(p, 'sign-confirm', lead.keyId)
  await ask(p)
  await sheet(p)
    .locator('.pill')
    .filter({ hasText: /^Verglichen$/ })
    .waitFor()
  await close(p)
  const slow = (page, ms) => page.evaluate((ms) => (window.pause = ms), ms)
  const done = (page, n) => page.waitForFunction((n) => window.derived >= n, n)
  // Ein Tastendruck muss vom Dialogtitel zur einzigen freien Taste führen.
  const tabs = async (page, target) => {
    await page.keyboard.press(
      page.context().browser().browserType().name() === 'webkit' ? 'Alt+Tab' : 'Tab'
    )
    return page.evaluate((s) => document.activeElement.matches(s), target)
  }
  await click(p, 'help')
  await panel(p, 'browser')
  await panel(p, 'mcp')
  await ask(p)
  await sheet(p).locator('[data-act=mcp]').filter({ hasText: 'beenden' }).waitFor()
  await close(p)
  // Schließen bei einer falschen Passphrase: Der Dialog geht zu, die Meldung des alten Vorgangs bleibt aus.
  await menu(p)
  await panel(p, 'sign-check')
  await signature(p, lead, 'falsch')
  await slow(p, 1200)
  const x = await middle(sheet(p).locator('.dialog-title [data-act=cancel]'))
  await submit(p)
  if (!(await tabs(p, '#sheet [data-act=cancel]')))
    problems.push('Tabulatortaste erreicht „Schließen“ während der Rechnung nicht')
  await p.mouse.click(x.x + x.width / 2, x.y + x.height / 2)
  await wait(p, 200)
  if (await sheet(p).count()) problems.push('Schließen bleibt während der Rechnung ohne Wirkung')
  await done(p, 1)
  if (await sheet(p).count()) await close(p)
  else assert(!(await p.locator('#toast').innerText()).includes('Passphrase'))
  const form = async () => {
    await nav(p, 'policy')
    await policyRow(p)
    await panel(p, 'decide')
    await fill(p, { actor: 'Demoleitung 01', text: 'Geprüft' })
    await unfold(p, 'Entscheidung unterschreiben')
    await signature(p, lead)
  }
  const escape = async () => {
    await submit(p)
    await p.keyboard.press('Escape')
    await wait(p, 100)
    if (await p.locator('#ask[open]').count()) await ask(p)
    else await p.keyboard.press('Escape')
  }
  await form()
  await escape()
  await done(p, 2)
  await slow(p, 0)
  if (await sheet(p).count()) await close(p)
  const kept = (await current(p)).rows.find((r) => r.id === policy.id)
  if (kept.decision) problems.push('Freigabe trotz Abbruch unterschrieben und gespeichert')
  // Auch ein neuer Bereich entsteht nach dem Abbruch nicht.
  const areas = async () => {
    await click(p, 'areas')
    await heading(p, 'Arbeitsbereiche')
    return sheet(p).locator('[data-act=select-area]').count()
  }
  const before = await areas()
  await panel(p, 'create-area')
  await fill(p, {
    title: 'Demobereich 02',
    owner: 'Demoleitung 01',
    scope: 'Testsystem',
    pass: areaPass,
    repeat: areaPass
  })
  await slow(p, 1200)
  await escape()
  await done(p, 3)
  await slow(p, 0)
  if ((await areas()) !== before) problems.push('Neuer Bereich trotz Abbruch angelegt')
  // Abbruch schon vor dem ersten Zwischenschritt, dem Abgleich mit anderen Fenstern.
  await panel(p, 'copy-area')
  await fill(p, { pass: areaPass, repeat: areaPass })
  await p.evaluate(() => {
    document.querySelector('#fields').requestSubmit()
    document.querySelector('#sheet [data-act=cancel]').click()
  })
  await wait(p, 1000)
  if ((await areas()) !== before) problems.push('Kopie trotz Abbruch angelegt')
  await close(p)
  const q = await questionnaire(p, ctx, key)
  const downloads = []
  q.on('download', (d) => downloads.push(d.suggestedFilename()))
  await q.locator('#save').click()
  await q.locator('#pass').fill(areaPass)
  await q.locator('#repeat').fill(areaPass)
  await slow(q, 1200)
  const stop = await middle(q.locator('#cancel'))
  await q.locator('#proceed').click()
  if (!(await tabs(q, '#cancel')))
    problems.push('Fragebogen: Tabulatortaste erreicht „Abbrechen“ während der Rechnung nicht')
  await q.mouse.click(stop.x + stop.width / 2, stop.y + stop.height / 2)
  await wait(q, 200)
  if (await q.locator('#prompt[open]').count()) problems.push('Fragebogen: Abbrechen ohne Wirkung')
  await done(q, 1)
  if (downloads.length) problems.push('Fragebogen: Datei trotz Abbruch geladen')
  await q.close({ runBeforeUnload: false })
  assert.deepEqual(problems, [])
  // Nach dem Abbruch sofort erneut: Das Ende des ersten Vorgangs gibt den zweiten nicht frei.
  await form()
  await slow(p, 1500)
  await submit(p)
  await panel(p, 'cancel')
  await ask(p, 'deny')
  await p.locator('#ask').waitFor({ state: 'hidden' })
  assert.equal(await sheet(p).locator('[name=actor]').inputValue(), 'Demoleitung 01')
  await wait(p, 600)
  await submit(p)
  await done(p, 4)
  assert.deepEqual(
    await p.evaluate(() => [document.querySelector('#sheet .scroll').inert, document.body.ariaBusy]),
    [true, 'true']
  )
  // Sobald geschrieben wird, ist es für einen Abbruch zu spät. Der Vorgang endet mit seiner Meldung.
  await p.evaluate(() => {
    window.onwrite = () => {
      window.onwrite = null
      document.querySelector('#sheet [data-act=cancel]').click()
    }
  })
  await toast(p, 'Entscheidung unterschrieben')
  assert.equal(await p.evaluate(() => window.onwrite), null)
  assert.equal(await p.locator('#ask[open]').count(), 0)
  await slow(p, 0)
  await close(p)
  const after = await current(p)
  assert.equal(after.log.filter((l) => l.subject === policy.id && l.actor).length, 1)
  assert.equal(
    decisionNote(
      after,
      after.rows.find((r) => r.id === policy.id)
    ).covers,
    true
  )
  // Ein abgebrochener Vorgang beendet die Freigabe für den Assistenten nicht, eine Sperre schon.
  assert.match(await p.evaluate(async () => (await window.tool.execute({})).content[0].text), /risiken/)
  await click(p, 'lock')
  await p.locator('.locked').waitFor()
  assert.equal(
    await p.evaluate(() =>
      window.tool.execute({}).then(
        () => 'offen',
        () => 'gesperrt'
      )
    ),
    'gesperrt'
  )
  note('Schließen und Escape beenden die laufende Berechnung, ohne etwas zu speichern.')
}
async function mirroredLog(p, ctx, note, key) {
  await open(p, file)
  const { db } = demo(),
    problems = []
  addSigner(db, 'Demokunde 01\u200f', stranger.key)
  await take(p, db)
  await menu(p)
  await panel(p, 'sign-confirm', stranger.keyId)
  await ask(p)
  await sheet(p)
    .locator('.pill')
    .filter({ hasText: /^Verglichen$/ })
    .waitFor()
  await close(p)
  // Der Tag steht links von der Uhrzeit, wenn das Zeichen im Namen die Reihenfolge nicht umkehrt.
  const reversed = (where) =>
    p.locator(where).evaluate((el) => {
      const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
      for (let n; (n = walk.nextNode());) {
        const at = n.data.search(/\d\d\.\d\d\.\d{4}, \d\d:\d\d/)
        if (at < 0) continue
        const left = (i) => {
          const r = document.createRange()
          r.setStart(n, i)
          r.setEnd(n, i + 1)
          return r.getBoundingClientRect().left
        }
        return left(at) > left(at + 16)
      }
      throw new Error('Zeitpunkt fehlt')
    })
  await nav(p, 'history')
  const row = 'main [data-act=event]:has-text("Unterschriftsschlüssel hinterlegt")'
  if (await reversed(row + ' >> nth=0')) problems.push('Verlaufsliste: Zeitpunkt vertauscht')
  await p.locator(row).first().click()
  if (await reversed('#sheet[open] .scroll')) problems.push('Ereignis: Zeitpunkt vertauscht')
  await screen(p, key + '-ereignis')
  await close(p)
  assert.deepEqual(problems, [])
  assert((await p.locator(row).first().innerText()).includes('Demokunde 01[U+200F]'))
  note('Richtungszeichen im Schlüsselnamen lässt den Zeitpunkt im Verlauf stehen.')
}
async function untouched(p, ctx, note, key) {
  await open(p, file)
  const { db, policy } = demo(),
    problems = []
  // Weiche Trennzeichen kommen beim Kopieren aus Word oder PDF unbemerkt mit.
  decide(db, policy.id, true, 'Leitung Demo', 'Infor\u00admationssicherheit geprüft')
  await take(p, db)
  await nav(p, 'reports')
  await click(p, 'zip')
  await fill(p, { confirm: true })
  const zip = unzipSync((await load(p, () => submit(p))).data)
  for (const [name, data] of Object.entries(zip).filter(([name]) => name.endsWith('.html')))
    if (/foreign|<bdi>|\[U\+/.test(Buffer.from(data).toString())) problems.push(name + ' sieht anders aus')
  await nav(p, 'requests')
  const form = await issue(p, 'Demokunde 01', false)
  const [item] = questions(form).items
  const path = join(artifact, key + '-Formular.html')
  await writeFile(path, form.data)
  const q = await ctx.newPage()
  await q.goto(pathToFileURL(path).href)
  const set = q.locator('#items fieldset')
  if ((await set.locator('legend').innerText()) !== '1 · ' + item.ref + ' · ' + item.title)
    problems.push('Titel im Fragebogen')
  if ((await set.locator('p').innerText()) !== item.question || (await q.locator('bdi').count()))
    problems.push('Frage im Fragebogen')
  await screen(q, key + '-fragebogen')
  await q.close()
  const { fragen, zeitpunkt, ...answer } = answerTo(
    questions(form),
    'Demokunde 01',
    'Vertrag ge\u00adprüft'
  )
  assert(fragen && zeitpunkt)
  await receive(p, answer.id, JSON.stringify(answer))
  await heading(p, 'Antwort vergleichen')
  if (!(await sheet(p).innerText()).includes('Vertrag ge\u00adprüft'))
    problems.push('Trennzeichen im Vergleich')
  await close(p)
  assert.deepEqual(problems, [])
  note('Ohne Unterschriften bleiben Berichte und Fragebogen in Wortlaut und Aussehen wie zuvor.')
}
// Anteil eines Elements, der im sichtbaren Bereich des offenen Dialogs liegt.
const visible = (el) =>
  el.evaluate((x) => {
    const r = x.getBoundingClientRect(),
      d = x.closest('dialog').getBoundingClientRect()
    const from = Math.max(r.top, d.top, 0),
      to = Math.min(r.bottom, d.bottom, innerHeight)
    return Math.round((100 * Math.max(0, to - from)) / r.height)
  })
async function warningInView(p, ctx, note, key) {
  await open(p, file)
  const { db } = demo(),
    problems = []
  addSigner(db, 'Demokunde 01', lead.key)
  await take(p, db)
  const look = async (place, dialog, parts) => {
    // Länger als die Sperrzeit der Bestätigung.
    await wait(dialog.page(), 700)
    for (const part of parts) {
      const share = await visible(dialog.locator(part).first())
      if (share < 99) problems.push(place + ': ' + part + ' nur zu ' + share + ' % sichtbar')
    }
  }
  const box = p.locator('#ask[open]')
  await menu(p)
  await panel(p, 'sign-add')
  await fill(p, { name: 'Demokunde 01' })
  await setFile(p, 'Fremd.isms-sign-pub', stranger.publicFile, 'publicFile')
  await submit(p)
  await box.locator('.notice').filter({ hasText: 'bereits ein anderer Schlüssel' }).waitFor()
  await look('Schlüssel hinterlegen', box, ['h2', '.notice'])
  await screen(p, key + '-hinterlegen')
  await ask(p, 'deny')
  await close(p)
  // Der Schlüssel im offenen Bereich ist verglichen, die Sicherung unterschreibt jemand anders.
  await menu(p)
  await panel(p, 'sign-confirm', lead.keyId)
  await ask(p)
  await sheet(p)
    .locator('.pill')
    .filter({ hasText: /^Verglichen$/ })
    .waitFor()
  await close(p)
  const text = await store(demo().db)
  await offer(p, text, await signBackup(readBackup(text), Buffer.from(text), stranger, 'Demokunde 01'))
  await box.locator('.notice.danger').waitFor()
  await look('Wiederherstellen', box, ['h2', '.notice'])
  await screen(p, key + '-wiederherstellen')
  await ask(p, 'deny')
  await close(p)
  const q = await questionnaire(p, ctx, key)
  await q.locator('#plain').click()
  await look('Fragebogen ohne Schutz', q.locator('#prompt[open]'), ['#label', '#explain'])
  await screen(q, key + '-fragebogen')
  await q.close()
  assert.deepEqual(problems, [])
  note('Warnungen und Überschriften der Rückfragen sind im Querformat ohne Bildlauf zu sehen.')
}
async function unsavedPair(p, ctx, note, key) {
  await open(p, file)
  const { db } = demo(),
    problems = []
  await take(p, db)
  const q = await questionnaire(p, ctx, key)
  await q.locator('#key-new').click()
  await q.locator('#pass').fill(filePass)
  await q.locator('#repeat').fill(filePass)
  await q.locator('#proceed').click()
  await q.locator('#keys').waitFor()
  if (!(await q.locator('#key-new').isDisabled()))
    problems.push('Fragebogen ersetzt ein nicht gesichertes Paar')
  await load(q, () => q.locator('#sign-key').click())
  assert.equal(await q.locator('#key-new').isDisabled(), false)
  await q.close()
  await menu(p)
  const create = async () => {
    await panel(p, 'sign-keys')
    await fill(p, { pass: filePass, repeat: filePass })
    await submit(p)
    await heading(p, 'Unterschriftspaar sichern')
  }
  await create()
  for (const [way, leave] of [
    ['Escape', () => p.keyboard.press('Escape')],
    ['Schließen', () => panel(p, 'cancel')],
    ['Zurück zur Übersicht', () => panel(p, 'sign')]
  ]) {
    await leave()
    await wait(p, 200)
    if (await p.locator('#ask[open]').count()) {
      // Passt die Rückfrage ins Bild, liegt der Fokus wie immer auf „Abbrechen“.
      assert.equal(await p.evaluate(() => document.activeElement.dataset.act), 'deny')
      await ask(p, 'deny')
      await heading(p, 'Unterschriftspaar sichern')
      continue
    }
    problems.push(way + ' verwirft das Paar ohne Rückfrage')
    if (await sheet(p).count()) await close(p)
    await menu(p)
    await create()
  }
  await load(p, () => panel(p, 'sign-download', 'private'))
  await panel(p, 'sign')
  await heading(p, 'Unterschriften')
  await close(p)
  assert.deepEqual(problems, [])
  note('Ein neues Paar geht erst nach dem Laden der privaten Datei oder nach Rückfrage verloren.')
}
const small = contextOptions(390, 640, 'light', true)
const cases = {
  doppeltipp: [doubleTap, small],
  fremdname: [foreignNames, small],
  vermerk: [imitatedNote],
  dateinamen: [fileNames],
  antworttext: [answerText],
  dateiauswahl: [chooserAborted],
  fingerabdruck: [ownFingerprint],
  abbruch: [closedWhileBusy],
  verlauf: [mirroredLog],
  ohneja: [untouched],
  querformat: [warningInView, contextOptions(844, 390, 'light', true)],
  paarverlust: [unsavedPair]
}

await begin()
try {
  for (const name of (process.env.QA_BROWSERS || 'chromium,webkit,firefox').split(',')) {
    const browser = await launch(name)
    try {
      const chosen = process.env.QA_CASES?.split(',')
      for (const origin of (process.env.QA_ORIGINS || 'file,http').split(',')) {
        const key = name + '-' + origin + '-sign'
        if (!chosen || chosen.includes('ablauf'))
          await exercise(
            browser,
            key,
            'Unterschrift',
            (p, c, n) => verify(p, c, n, origin === 'file' ? file : http, key),
            origin === 'file' ? contextOptions() : contextOptions(390, 830, 'dark', true)
          )
        // Je ein Lauf für einen früher gefundenen Fehler, einzeln gegen einen älteren Stand startbar.
        if (origin === 'file')
          for (const [task, [work, options]] of Object.entries(cases)) {
            const key = name + '-' + task + '-sign'
            if (!chosen || chosen.includes(task))
              await exercise(browser, key, 'Unterschrift', (p, c, n) => work(p, c, n, key), options)
          }
      }
    } finally {
      await browser.close()
    }
  }
} finally {
  server.closeAllConnections()
  server.close()
}
