import { isId, ensure } from './input.js'
const encoder = new TextEncoder()
export const utf = (s) => encoder.encode(s)
export const textBytes = (b) => new TextDecoder('utf-8', { fatal: true }).decode(b)
export const hex = (b) => Array.from(new Uint8Array(b), (v) => v.toString(16).padStart(2, '0')).join('')
export const sha = async (data) => hex(await crypto.subtle.digest('SHA-256', data))
export const MB = 1048576
export const fileLimit = 8 * MB,
  totalLimit = 24 * MB,
  dbLimit = 48 * MB,
  backupLimit = 68 * MB
export function base64(a) {
  const b = new Uint8Array(a)
  if (b.toBase64) return b.toBase64()
  let s = ''
  for (let i = 0; i < b.length; i += 24576) s += btoa(String.fromCharCode(...b.subarray(i, i + 24576)))
  return s
}
export function binary(s) {
  ensure(
    typeof s === 'string' && s.length % 4 === 0 && s.length <= backupLimit && !/[^a-zA-Z0-9+/=]/.test(s),
    'Ungültige Dateidaten.'
  )
  try {
    if (Uint8Array.fromBase64) return Uint8Array.fromBase64(s, { lastChunkHandling: 'strict' })
    const t = atob(s),
      a = new Uint8Array(t.length)
    for (let i = 0; i < t.length; i++) a[i] = t.charCodeAt(i)
    return a
  } catch {
    throw new Error('Unlesbare Dateidaten.')
  }
}
export const secure = () => !!globalThis.crypto?.subtle
export const iterations = 600000
export const random = (n) => crypto.getRandomValues(new Uint8Array(n))
export function checkPassword(p, confirm) {
  ensure(secure(), 'Web Crypto steht in diesem Browserkontext nicht zur Verfügung.')
  ensure(
    typeof p === 'string' && p.trim().length >= 12 && p.length <= 256,
    'Mindestens 12 Zeichen für die Passphrase verwenden.',
    'pass'
  )
  ensure(p === confirm, 'Die beiden Passphrasen stimmen nicht überein.', 'repeat')
}
export async function derive(p, salt) {
  ensure(
    secure(),
    'In diesem Kontext fehlt Web Crypto. Die Datei in einem aktuellen Browser oder über HTTPS öffnen.'
  )
  const s = binary(salt)
  ensure(
    s.length === 16 && typeof p === 'string' && p.length > 0 && p.length <= 256,
    'Passphrase oder Schlüsselparameter ungültig.'
  )
  const raw = utf(p)
  try {
    const material = await crypto.subtle.importKey('raw', raw, 'PBKDF2', false, ['deriveKey'])
    return await crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt: s, iterations, hash: 'SHA-256' },
      material,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    )
  } finally {
    raw.fill(0)
  }
}
function settings(id, rev, iv, purpose) {
  ensure(isId(id) && isId(rev) && iv.length === 12, 'Ungültige Kennung der Sicherung.')
  return {
    name: 'AES-GCM',
    iv,
    additionalData: utf('ISMS Studio/1/' + purpose + '/' + id + '/' + rev),
    tagLength: 128
  }
}
export async function pack(key, id, rev, payload, purpose = 'workspace') {
  const bytes = utf(JSON.stringify(payload))
  ensure(
    bytes.length <= dbLimit,
    'Der Arbeitsbereich ist zu groß. Bitte einen eigenen Teilbereich anlegen.'
  )
  if (!key) return { clear: payload }
  const iv = random(12)
  try {
    return {
      iv: base64(iv),
      cipher: new Uint8Array(await crypto.subtle.encrypt(settings(id, rev, iv, purpose), key, bytes))
    }
  } finally {
    bytes.fill(0)
  }
}
export async function unpack(key, id, rev, body, purpose = 'workspace') {
  if (!key) {
    ensure(body?.clear, 'Lokale Beispielkopie fehlt.')
    return body.clear
  }
  try {
    const { iv, cipher } = body
    ensure(cipher instanceof Uint8Array && cipher.length <= dbLimit + 16, 'Unlesbare Daten.')
    const bytes = new Uint8Array(
      await crypto.subtle.decrypt(settings(id, rev, binary(iv), purpose), key, cipher)
    )
    try {
      return JSON.parse(textBytes(bytes))
    } finally {
      bytes.fill(0)
    }
  } catch {
    throw new Error('Die Passphrase passt nicht oder die Daten sind beschädigt.')
  }
}
