// Optional key-file protection. FIPS 203 ML-KEM-768 from @noble/post-quantum,
// platform HKDF and AES-GCM. This module never writes to the DOM or storage.
import { ml_kem768 as kem } from '@noble/post-quantum/ml-kem.js'
import { ensure, isId, plain } from './input.js'
import { utf, binary, base64, random, sha, derive, iterations, checkPassword, secure } from './codec.js'

export const keyLimit = 16384
export const pqAlgorithm = 'ML-KEM-768'
const wrap = 'AES-GCM-256'
const kdf = 'HKDF-SHA256'
const invalid = 'Unbekannte oder beschädigte Schlüsseldatei.'
const badEnvelope = 'Unbekannter oder beschädigter Post-Quanten-Schutz.'
const fail = 'Die Schlüsseldatei oder ihre Passphrase stimmt nicht.'
const wrongKey = 'Diese private Schlüsseldatei gehört zu einem anderen Schlüsselpaar.'
const validId = (id) => typeof id === 'string' && /^[a-f0-9]{64}$/.test(id)
const exact = (obj, keys) =>
  plain(obj) && Object.keys(obj).length === keys.length && keys.every((k) => Object.hasOwn(obj, k))
function bytes(value, length, message = invalid) {
  ensure(typeof value === 'string' && value.length === Math.ceil(length / 3) * 4, message)
  const raw = binary(value)
  ensure(raw.byteLength === length && base64(raw) === value, message)
  return raw
}
function parseFile(text, kind) {
  ensure(typeof text === 'string' && text.length > 0 && text.length <= keyLimit, invalid)
  let file
  try {
    file = JSON.parse(text)
  } catch {
    throw new Error(invalid)
  }
  ensure(
    plain(file) && file.format === kind,
    kind === 'isms-public'
      ? 'Bitte ausschließlich den öffentlichen Schlüssel (.isms-pub) auswählen.'
      : 'Zum Öffnen die private Schlüsseldatei (.isms-key) auswählen.'
  )
  ensure(file.version === 1 && file.kem === pqAlgorithm && validId(file.keyId), invalid)
  return file
}
function wrapping(id, iv) {
  return {
    name: 'AES-GCM',
    iv,
    tagLength: 128,
    additionalData: utf('ISMS Studio/1/key-file/ML-KEM-768/PBKDF2-SHA256/600000/AES-GCM-256/' + id)
  }
}
async function publicInfo(publicKey) {
  const keyId = await sha(publicKey)
  const file = JSON.stringify({
    format: 'isms-public',
    version: 1,
    kem: pqAlgorithm,
    keyId,
    publicKey: base64(publicKey)
  })
  return { keyId, publicFile: file }
}
export async function makeKeys(password, repeat) {
  checkPassword(password, repeat)
  const salt = base64(random(16)),
    iv = random(12)
  const key = await derive(password, salt)
  const { publicKey, secretKey } = kem.keygen()
  try {
    const info = await publicInfo(publicKey)
    const cipher = await crypto.subtle.encrypt(wrapping(info.keyId, iv), key, secretKey)
    const privateFile = JSON.stringify({
      format: 'isms-private',
      version: 1,
      kem: pqAlgorithm,
      keyId: info.keyId,
      kdf: 'PBKDF2-SHA256',
      iterations,
      wrap,
      salt,
      iv: base64(iv),
      cipher: base64(cipher)
    })
    return { ...info, privateFile }
  } finally {
    secretKey.fill(0)
  }
}
export async function readPublic(text) {
  const file = parseFile(text, 'isms-public')
  ensure(exact(file, ['format', 'version', 'kem', 'keyId', 'publicKey']), invalid)
  const publicKey = bytes(file.publicKey, kem.lengths.publicKey)
  ensure(
    (await sha(publicKey)) === file.keyId,
    'Der Fingerabdruck des öffentlichen Schlüssels stimmt nicht.'
  )
  return { publicKey, keyId: file.keyId }
}
async function withSecret(text, password, expected, fn) {
  const file = parseFile(text, 'isms-private')
  ensure(
    exact(file, [
      'format',
      'version',
      'kem',
      'keyId',
      'kdf',
      'iterations',
      'wrap',
      'salt',
      'iv',
      'cipher'
    ]) &&
      file.kdf === 'PBKDF2-SHA256' &&
      file.iterations === iterations &&
      file.wrap === wrap,
    invalid
  )
  if (expected) ensure(file.keyId === expected, wrongKey, 'privateFile')
  bytes(file.salt, 16)
  const iv = bytes(file.iv, 12),
    cipher = bytes(file.cipher, kem.lengths.secretKey + 16)
  const key = await derive(password, file.salt)
  let secretKey
  try {
    try {
      secretKey = new Uint8Array(await crypto.subtle.decrypt(wrapping(file.keyId, iv), key, cipher))
    } catch {
      throw Object.assign(new Error(fail), { field: 'pass' })
    }
    const publicKey = kem.getPublicKey(secretKey)
    ensure((await sha(publicKey)) === file.keyId, invalid)
    return await fn(secretKey, publicKey)
  } finally {
    secretKey?.fill(0)
  }
}
export const publicFromPrivate = (file, password) =>
  withSecret(file, password, null, (_, publicKey) => publicInfo(publicKey))

// Bind the capsule digest and workspace identity here. Revisions and draft
// identifiers are bound separately by codec.pack with a fresh IV on each save.
async function dataKey(sharedSecret, areaId, envelope) {
  try {
    ensure(isId(areaId) && secure(), badEnvelope)
    const material = await crypto.subtle.importKey('raw', sharedSecret, 'HKDF', false, ['deriveKey'])
    const info = utf(
      [
        'ISMS Studio',
        '2',
        pqAlgorithm,
        kdf,
        wrap,
        areaId,
        envelope.keyId,
        await sha(binary(envelope.capsule))
      ].join('/')
    )
    return await crypto.subtle.deriveKey(
      { name: 'HKDF', hash: 'SHA-256', salt: bytes(envelope.salt, 32, badEnvelope), info },
      material,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    )
  } finally {
    sharedSecret.fill(0)
  }
}
export async function newProtection(areaId, publicFile) {
  const { publicKey, keyId } = await readPublic(publicFile)
  const salt = base64(random(32))
  let encapsulated
  try {
    encapsulated = kem.encapsulate(publicKey)
  } catch {
    throw new Error('Der öffentliche Schlüssel konnte nicht verwendet werden. Bitte Originaldatei wählen.')
  }
  const { cipherText, sharedSecret } = encapsulated
  const pq = { version: 1, kem: pqAlgorithm, kdf, keyId, salt, capsule: base64(cipherText) }
  return { pq, key: await dataKey(sharedSecret, areaId, pq) }
}
export async function accessProtection(areaId, pq, privateFile, password) {
  ensure(
    isId(areaId) &&
      exact(pq, ['version', 'kem', 'kdf', 'keyId', 'salt', 'capsule']) &&
      pq.version === 1 &&
      pq.kem === pqAlgorithm &&
      pq.kdf === kdf &&
      validId(pq.keyId),
    badEnvelope
  )
  bytes(pq.salt, 32, badEnvelope)
  const capsule = bytes(pq.capsule, kem.lengths.cipherText, badEnvelope)
  return withSecret(privateFile, password, pq.keyId, async (secretKey, publicKey) => {
    const info = await publicInfo(publicKey)
    const key = await dataKey(kem.decapsulate(capsule, secretKey), areaId, pq)
    return { key, publicFile: info.publicFile }
  })
}
