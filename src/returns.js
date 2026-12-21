// Der ausgegebene HTML-Fragebogen benötigt weder den Katalog noch den lokalen Datenspeicher.
import { uid, isId, plain, ensure } from './input.js'
import { base64, binary, random, derive, pack, unpack, iterations, checkPassword } from './codec.js'

export const draftType = 'isms-fragen-entwurf-1'
export const answerType = 'isms-antwort-geschuetzt-1'
export const fileSize = 2_000_000

export async function protectReturn(value, type, pass, confirm) {
  checkPassword(pass, confirm)
  ensure([draftType, answerType].includes(type) && isId(value.id), 'Fragebogen ungültig.')
  const salt = base64(random(16))
  const rev = uid()
  const key = await derive(pass, salt)
  const { iv, cipher } = await pack(key, value.id, rev, value, type)
  return {
    format: type,
    id: value.id,
    rev,
    kdf: 'PBKDF2-SHA256',
    iterations,
    alg: 'AES-GCM-256',
    salt,
    iv,
    cipher: base64(cipher)
  }
}

export async function openReturn(file, type, pass) {
  ensure(
    plain(file) &&
      [draftType, answerType].includes(type) &&
      file.format === type &&
      file.alg === 'AES-GCM-256' &&
      file.kdf === 'PBKDF2-SHA256' &&
      file.iterations === iterations &&
      isId(file.id) &&
      isId(file.rev) &&
      typeof file.cipher === 'string' &&
      file.cipher.length < fileSize &&
      file.salt?.length === 24 &&
      file.iv?.length === 16,
    'Format der Datei stimmt nicht.'
  )
  ensure(pass, 'Die zu dieser Datei gehörende Passphrase eingeben.', 'transport')
  const key = await derive(pass, file.salt)
  const value = await unpack(key, file.id, file.rev, { iv: file.iv, cipher: binary(file.cipher) }, type)
  ensure(plain(value) && value.id === file.id, 'Der Fragebogen passt nicht zur Datei.')
  return value
}
