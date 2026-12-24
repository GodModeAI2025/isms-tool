// Doppelte Signatur aus ML-DSA-65 (FIPS 204) und Ed25519. Gültig nur, wenn beide stimmen.
import { ml_dsa65 } from '@noble/post-quantum/ml-dsa.js'
import { ed25519 } from '@noble/curves/ed25519.js'

const join = (...parts) => new Uint8Array(parts.flatMap((x) => [...x]))
const text = (kind, bytes) =>
  kind + btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
function bytes(kind, value, length) {
  if (typeof value !== 'string' || !value.startsWith(kind)) throw new Error('Unbekanntes Format der Signatur oder des Schlüssels.')
  const broken = 'Signatur oder Schlüssel ist beschädigt.', part = value.slice(kind.length)
  if (part.length !== Math.ceil((length * 4) / 3) || /[^\w-]/.test(part)) throw new Error(broken)
  const raw = Uint8Array.from(atob(part.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))
  if (text(kind, raw) !== value) throw new Error(broken)
  return raw
}
// Der Zweck verhindert, dass eine Unterschrift in anderem Zusammenhang wiederverwendet wird.
const message = (purpose, data) => {
  if (purpose.includes('\n')) throw new Error('Der Zweck darf keinen Zeilenumbruch enthalten.')
  const head = new TextEncoder().encode('signatur/1/' + purpose + '\n'),
    all = new Uint8Array(head.length + data.length)
  all.set(head)
  all.set(data, head.length)
  return all
}
export function signingKey(seed = crypto.getRandomValues(new Uint8Array(64))) {
  const pq = ml_dsa65.keygen(seed.slice(0, 32))
  return {
    secret: text('geheim1.', seed),
    public: text('pruef1.', join(pq.publicKey, ed25519.getPublicKey(seed.slice(32)))),
  }
}
export const publicOf = (secret) => signingKey(bytes('geheim1.', secret, 64)).public
export function sign(secret, purpose, data) {
  const seed = bytes('geheim1.', secret, 64),
    m = message(purpose, data)
  return text('sig1.', join(ml_dsa65.sign(m, ml_dsa65.keygen(seed.slice(0, 32)).secretKey), ed25519.sign(m, seed.slice(32))))
}
// false bei falscher Unterschrift, Fehler bei unlesbarem Schlüssel oder unlesbarer Signatur.
export function verify(publicText, purpose, data, signature) {
  const key = bytes('pruef1.', publicText, 1984),
    sig = bytes('sig1.', signature, 3373),
    m = message(purpose, data)
  return (
    ml_dsa65.verify(sig.subarray(0, 3309), m, key.subarray(0, 1952)) &&
    ed25519.verify(sig.subarray(3309), m, key.subarray(1952), { zip215: false })
  )
}
export async function signerPrint(publicText) {
  if (!crypto.subtle) throw new Error('Schlüssel brauchen eine sichere Adresse. Öffne die Seite über https, localhost oder als Datei.')
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes('pruef1.', publicText, 1984)))
  return [...hash.subarray(0, 16)].map((b, i) => (i && i % 2 === 0 ? ' ' : '') + b.toString(16).padStart(2, '0')).join('')
}
