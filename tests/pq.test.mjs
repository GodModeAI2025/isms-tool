import test from 'node:test'
import assert from 'node:assert/strict'
import { createData, save, uid } from '../src/model.js'
import { day, days } from '../src/rules.js'
import { utf, sha, binary, base64 } from '../src/codec.js'
import {
  backup,
  seal,
  openPostQuantum,
  openBackup,
  decryptSlot,
  commit,
  writeSlot,
  getSlot,
  saveDraft,
  drafts,
  makeFile,
  addFile,
  fileBytes
} from '../src/vault.js'
import { makeKeys, publicFromPrivate, readPublic, pqAlgorithm } from '../src/pq.js'

const password = 'Nur für die lokale Funktionsprobe'
const workspace = () =>
  createData({ title: 'Nichtöffentliche Daten', owner: 'Leitung', scope: 'Testsystem', due: days(80) })

test('Schlüsseldatei, Fingerabdruck und öffentlicher Empfänger bleiben zugeordnet', async () => {
  const { keyId, publicFile, privateFile } = await makeKeys(password, password)
  assert.equal(JSON.parse(privateFile).kem, 'ML-KEM-768')
  assert.equal(JSON.parse(privateFile).iterations, 600000)
  assert(!privateFile.includes(password))
  assert(!publicFile.includes(password))
  assert.match(keyId, /^[0-9a-f]{64}$/)
  assert.deepEqual(await publicFromPrivate(privateFile, password), { keyId, publicFile })
  assert.equal((await readPublic(publicFile)).publicKey.length, 1184)
  await assert.rejects(publicFromPrivate(privateFile, 'anderes Wort'), /Passphrase/)
  await assert.rejects(publicFromPrivate(publicFile, password), /private/)
  await assert.rejects(readPublic(privateFile), /öffentlichen/)
  await assert.rejects(readPublic('ungültig'))
  await assert.rejects(readPublic(JSON.stringify({ ...JSON.parse(publicFile), keyId: '0'.repeat(64) })))
  await assert.rejects(makeKeys(password, 'andere Wiederholung'))
  await assert.rejects(makeKeys('zu kurz', 'zu kurz'))
})
test('Arbeitsbereich mit Anhang, Sicherung und Wiederöffnung mit neuem Datenschlüssel', async () => {
  const { publicFile, privateFile, keyId } = await makeKeys(password, password)
  const db = workspace()
  const file = await makeFile(new File(['BELEG 117 – ÄÖÜ'], 'beleg.txt'))
  const fileId = addFile(db, file)
  save(
    db,
    'evidence',
    { title: 'Protokoll', owner: 'Team', observed: day(), due: days(90), origin: 'Ablage' },
    '',
    { attachment: fileId }
  )
  const s = await seal(db, null, publicFile)
  assert.equal(s.meta.pq.keyId, keyId)
  assert.equal(s.key.extractable, false)
  const raw = backup(s)
  assert.equal(JSON.parse(raw).version, 2)
  assert.equal(binary(JSON.parse(raw).pq.capsule).length, 1088)
  assert(!raw.includes('BELEG') && !raw.includes('Protokoll') && !raw.includes('Nichtöffentliche'))
  assert(!raw.includes(JSON.parse(privateFile).cipher))
  assert.deepEqual((await decryptSlot(s, password, privateFile)).db, db)
  const result = await openPostQuantum(raw, password, privateFile)
  assert.deepEqual(result.db, db)
  assert.equal(result.publicFile, publicFile)
  assert.equal(new TextDecoder().decode(await fileBytes(result.db.files[fileId])), 'BELEG 117 – ÄÖÜ')
  const copy = await seal(result.db, null, result.publicFile)
  assert.notEqual(copy.meta.id, s.meta.id)
  assert.notEqual(copy.meta.pq.capsule, s.meta.pq.capsule)
  assert.notEqual(copy.meta.pq.salt, s.meta.pq.salt)
  assert.deepEqual((await openPostQuantum(backup(copy), password, privateFile)).db, db)
})
test('Ein anderes Schlüsselpaar und ungeeignete Formate werden abgewiesen. Klassische Dateien bleiben lesbar', async () => {
  const first = await makeKeys(password, password)
  const other = await makeKeys(password, password)
  const db = workspace()
  const s = await seal(db, null, first.publicFile)
  const v2 = backup(s)
  const v1 = backup(await seal(db, password))
  await assert.rejects(decryptSlot(s, password, other.privateFile), /anderen Schlüsselpaar/)
  await assert.rejects(openPostQuantum(v2, password, other.privateFile))
  await assert.rejects(openPostQuantum(v2, 'falsch', first.privateFile))
  await assert.rejects(openBackup(v2, password), /Post-Quanten/)
  await assert.rejects(openPostQuantum(v1, password, first.privateFile))
  await assert.rejects(seal(db, password, first.publicFile))
  await assert.rejects(seal(db, null, first.privateFile))
  const env = JSON.parse(v2)
  for (const patch of [
    { id: uid() },
    { rev: uid() },
    { pq: { ...env.pq, kem: 'unbekannt' } },
    { pq: null },
    { cipher: '' }
  ]) {
    await assert.rejects(openPostQuantum(JSON.stringify({ ...env, ...patch }), password, first.privateFile))
  }
  assert.deepEqual(await openBackup(v1, password), db)
})
test('Revision und Entwurf mit Schlüsseldatei nach erneutem Laden wiederherstellen', async () => {
  const { privateFile, publicFile } = await makeKeys(password, password)
  const before = await seal(workspace(), null, publicFile)
  await writeSlot(before)
  const token = await saveDraft(before, uid(), { feld: 'Eingabe' })
  const slot = await getSlot(before.meta.id)
  assert.equal(slot.body.clear, undefined)
  assert.deepEqual(Object.keys(slot).sort(), ['body', 'meta'])
  const loaded = await decryptSlot(slot, password, privateFile)
  assert.equal((await drafts(loaded))[0].data.feld, 'Eingabe')
  const { next } = await commit(
    loaded,
    (db) => save(db, 'asset', { title: 'Gespeicherte Änderung', owner: 'Team', due: days(14) }),
    token
  )
  assert.equal((await drafts(next)).length, 0)
  const final = await decryptSlot(await getSlot(before.meta.id), password, privateFile)
  assert.equal(final.db.rows.at(-1).title, 'Gespeicherte Änderung')
  assert.notEqual(final.body.iv, slot.body.iv)
  assert.equal(final.meta.pq.keyId, loaded.meta.pq.keyId)
})
// Independent receiver using the native Node.js Web Crypto implementation.
// The Node 22 build target predates ML-KEM in its native API.
test(
  'Sicherung für einen nativen Web-Crypto-Empfänger öffnen',
  { skip: !crypto.subtle.decapsulateBits },
  async () => {
    const wc = crypto.subtle
    const pair = await wc.generateKey(pqAlgorithm, true, ['encapsulateBits', 'decapsulateBits'])
    const publicKey = await wc.exportKey('raw-public', pair.publicKey)
    const keyId = await sha(publicKey)
    const publicFile = JSON.stringify({
      format: 'isms-public',
      version: 1,
      kem: pqAlgorithm,
      keyId,
      publicKey: base64(publicKey)
    })
    const db = workspace()
    const msg = JSON.parse(backup(await seal(db, null, publicFile)))
    const secret = await wc.decapsulateBits(pqAlgorithm, pair.privateKey, binary(msg.pq.capsule))
    const material = await wc.importKey('raw', secret, 'HKDF', false, ['deriveKey'])
    new Uint8Array(secret).fill(0)
    const info = utf(
      [
        'ISMS Studio',
        '2',
        'ML-KEM-768',
        'HKDF-SHA256',
        'AES-GCM-256',
        msg.id,
        keyId,
        await sha(binary(msg.pq.capsule))
      ].join('/')
    )
    const key = await wc.deriveKey(
      { name: 'HKDF', hash: 'SHA-256', salt: binary(msg.pq.salt), info },
      material,
      { name: 'AES-GCM', length: 256 },
      false,
      ['decrypt']
    )
    const clear = await wc.decrypt(
      {
        name: 'AES-GCM',
        iv: binary(msg.iv),
        additionalData: utf('ISMS Studio/1/workspace/' + msg.id + '/' + msg.rev),
        tagLength: 128
      },
      key,
      binary(msg.cipher)
    )
    assert.deepEqual(JSON.parse(new TextDecoder().decode(clear)), db)
  }
)
