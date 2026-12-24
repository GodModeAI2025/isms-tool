// Eigene Schlüsseldateien zum Unterschreiben, getrennt von denen aus pq.js. Das Verfahren steht in
// signatur.js. Dieses Modul schreibt weder in die Oberfläche noch in den Speicher.
import { sha256 } from '@noble/hashes/sha2.js'
import { signingKey, publicOf, sign, verify, signerPrint } from './signatur.js'
import { uid, isId, plain, ensure, safeString } from './input.js'
import {
  utf,
  textBytes,
  hex,
  binary,
  base64,
  random,
  derive,
  pack,
  unpack,
  iterations,
  checkPassword,
  secure
} from './codec.js'

export const signAlgorithm = 'ML-DSA-65+Ed25519'
export const signedType = 'isms-antwort-unterschrieben-1'
export const signLimit = 16384
export const signNote =
  'Eine Unterschrift belegt den verwendeten Schlüssel, nicht die Person. Sie ist keine qualifizierte elektronische Signatur nach eIDAS. Wem ein Schlüssel gehört, regelt die Organisation.'
// Der Zweck gehört fest zu Dokumentart und Formatfassung. Andere Felder in der Aussage brauchen eine neue Fassung.
const purposes = {
  freigabe: 'isms-studio/freigabe/1',
  pruefpaket: 'isms-studio/pruefpaket/1',
  sicherung: 'isms-studio/sicherung/1',
  antwort: 'isms-studio/antwort/1'
}
const wrap = 'AES-GCM-256'
const kdf = 'PBKDF2-SHA256'
const context = 'sign-key-file/ML-DSA-65+Ed25519/PBKDF2-SHA256/600000/AES-GCM-256'
const invalid = 'Unbekannte oder beschädigte Unterschriftsdatei.'
// Vor jedem Lesen, sonst sähe fehlendes Web Crypto wie eine falsche Datei oder Passphrase aus.
export const needCrypto = () =>
  ensure(
    secure(),
    'Für Unterschriften ist Web Crypto erforderlich. Die Datei in einem aktuellen Browser oder über HTTPS öffnen.'
  )

export const digest = (data) => hex(sha256(typeof data === 'string' ? utf(data) : data))
// Derselbe Wert wie signerPrint, hier ohne Promise für Listen und Berichte.
export const keyPrint = (key) =>
  digest(binary(key.slice(7).replaceAll('-', '+').replaceAll('_', '/').padEnd(2648, '='))).slice(0, 32)
export const groups = (keyId) => keyId.toUpperCase().match(/.{4}/g).join(' ')

function parse(text, format, fields, message) {
  let file
  try {
    file = JSON.parse(text)
  } catch {
    throw new Error(invalid)
  }
  ensure(plain(file) && file.format === format, message)
  const keys = ['format', 'version', 'alg', ...fields]
  ensure(
    file.version === 1 &&
      file.alg === signAlgorithm &&
      Object.keys(file).length === keys.length &&
      keys.every((k) => Object.hasOwn(file, k)),
    invalid
  )
  return file
}
function publicInfo(key) {
  const keyId = keyPrint(key)
  const publicFile = JSON.stringify({
    format: 'isms-sign-public',
    version: 1,
    alg: signAlgorithm,
    keyId,
    publicKey: key
  })
  return { keyId, publicFile }
}
export async function makeSigner(password, repeat) {
  checkPassword(password, repeat)
  const pair = signingKey()
  const info = publicInfo(pair.public)
  const salt = base64(random(16)),
    rev = uid()
  const { iv, cipher } = await pack(
    await derive(password, salt),
    info.keyId,
    rev,
    { secret: pair.secret },
    context
  )
  const privateFile = JSON.stringify({
    format: 'isms-sign-private',
    version: 1,
    alg: signAlgorithm,
    keyId: info.keyId,
    rev,
    kdf,
    iterations,
    wrap,
    salt,
    iv,
    cipher: base64(cipher)
  })
  return { ...info, privateFile }
}
export async function readSigner(text) {
  needCrypto()
  const file = parse(
    text,
    'isms-sign-public',
    ['keyId', 'publicKey'],
    'Bitte ausschließlich den öffentlichen Unterschriftsschlüssel (.isms-sign-pub) auswählen.'
  )
  let print
  try {
    print = await signerPrint(file.publicKey)
  } catch {
    throw new Error(invalid)
  }
  ensure(
    print.replaceAll(' ', '') === file.keyId,
    'Der Fingerabdruck des Unterschriftsschlüssels stimmt nicht.'
  )
  return { key: file.publicKey, keyId: file.keyId }
}
// Das Ergebnis enthält den geheimen Schlüssel. Nur für die eine Unterschrift im Arbeitsspeicher halten.
export async function openSigner(text, password) {
  needCrypto()
  const file = parse(
    text,
    'isms-sign-private',
    ['keyId', 'rev', 'kdf', 'iterations', 'wrap', 'salt', 'iv', 'cipher'],
    'Zum Unterschreiben die private Unterschriftsdatei (.isms-sign-key) auswählen.'
  )
  ensure(
    isId(file.keyId) &&
      isId(file.rev) &&
      file.kdf === kdf &&
      file.iterations === iterations &&
      file.wrap === wrap,
    invalid
  )
  ensure(password, 'Die Passphrase der Unterschriftsdatei eingeben.', 'signPass')
  let value
  try {
    const key = await derive(password, file.salt)
    value = await unpack(key, file.keyId, file.rev, { iv: file.iv, cipher: binary(file.cipher) }, context)
  } catch {
    throw Object.assign(new Error('Die Unterschriftsdatei oder ihre Passphrase stimmt nicht.'), {
      field: 'signPass'
    })
  }
  const key = publicOf(value.secret)
  const info = publicInfo(key)
  ensure(info.keyId === file.keyId, invalid)
  return { ...info, key, secret: value.secret }
}

// Unterschrieben und aufbewahrt wird genau dieser Text.
export function signBox(signer, kind, value) {
  const text = JSON.stringify(value)
  return { text, key: signer.key, sig: sign(signer.secret, purposes[kind], utf(text)) }
}
// Erst die Bytes prüfen, dann lesen. Namen kommen nur aus der eigenen Liste und nur nach bestätigtem Vergleich.
export function readBox(kind, box, signers = []) {
  if (box === undefined) return { state: 'none' }
  try {
    const bytes = utf(box.text)
    ensure(verify(box.key, purposes[kind], bytes, box.sig))
    const value = JSON.parse(textBytes(bytes))
    ensure(
      plain(value) && Number.isFinite(Date.parse(value.zeitpunkt)) && safeString(value.name ?? value.by, 90)
    )
    const listed = signers.find((s) => s.key === box.key)
    return {
      state: listed?.at ? 'known' : 'unknown',
      name: listed?.name || '',
      keyId: keyPrint(box.key),
      value
    }
  } catch {
    return { state: 'invalid' }
  }
}
export const signFile = (signer, kind, value) =>
  JSON.stringify({
    format: 'isms-signature',
    version: 1,
    alg: signAlgorithm,
    kind,
    ...signBox(signer, kind, value)
  })
export function readSignFile(kind, text, signers) {
  const file = parse(
    text,
    'isms-signature',
    ['kind', 'text', 'key', 'sig'],
    'Bitte die Unterschriftsdatei (.isms-sig) auswählen.'
  )
  ensure(file.kind === kind, 'Diese Unterschrift gehört zu einer anderen Art von Datei.')
  return readBox(kind, file, signers)
}
