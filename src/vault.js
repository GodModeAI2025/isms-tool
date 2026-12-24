import { uid, plain, ensure, safeString, collectFiles, validateData } from './model.js'
import { now } from './rules.js'
import { newProtection, accessProtection } from './pq.js'
import {
  MB,
  fileLimit,
  totalLimit,
  backupLimit,
  base64,
  binary,
  iterations,
  pack,
  unpack,
  checkPassword,
  random,
  derive,
  sha
} from './codec.js'
export {
  utf,
  textBytes,
  hex,
  sha,
  fileLimit,
  totalLimit,
  dbLimit,
  backupLimit,
  base64,
  binary,
  secure,
  iterations,
  checkPassword
} from './codec.js'
export const bytes = (n) =>
  n < 1024
    ? n + ' B'
    : new Intl.NumberFormat('de-DE', { maximumFractionDigits: 1 }).format(n < MB ? n / 1024 : n / MB) +
      (n < MB ? ' KB' : ' MB')
const allowed = /\.(txt|md|pdf|png|jpe?g|csv|json|webp|docx|xlsx|odt|ods)$/i
export const fileAccept = '.txt,.md,.pdf,.png,.jpg,.jpeg,.csv,.json,.webp,.docx,.xlsx,.odt,.ods'
export function goodFileName(name) {
  return (
    safeString(name, 144) && !/[\\/:?*"<>|\r\n]/.test(name) && !name.startsWith('.') && allowed.test(name)
  )
}
export const total = (db) => Object.values(db.files).reduce((s, f) => s + f.size, 0)
export async function makeFile(file) {
  ensure(file?.size && file.size <= fileLimit, 'Die Datei muss zwischen 1 Byte und 8 MB groß sein.')
  ensure(
    goodFileName(file.name),
    'Bitte den Dateinamen oder das Format prüfen. Unterstützt werden ' +
      fileAccept.replaceAll(',', ', ') +
      '.'
  )
  const b = new Uint8Array(await file.arrayBuffer())
  return { name: file.name, size: b.length, hash: await sha(b), data: base64(b) }
}
export function addFile(db, file) {
  let id = Object.keys(db.files).find(
    (id) => db.files[id].name === file.name && db.files[id].hash === file.hash
  )
  if (!id) {
    ensure(
      total(db) + file.size <= totalLimit,
      'Pro Bereich passen 24 MB Anhänge einschließlich früherer Fassungen. Die Quelle kann stattdessen als Text erfasst werden.'
    )
    id = uid()
    db.files[id] = file
  }
  return id
}
export async function fileBytes(f) {
  ensure(
    plain(f) &&
      Object.keys(f).every((k) => ['hash', 'name', 'size', 'data'].includes(k)) &&
      goodFileName(f.name) &&
      Number.isSafeInteger(f.size) &&
      f.size > 0 &&
      f.size <= fileLimit,
    'Ungültige Datei.'
  )
  const b = binary(f.data)
  ensure(b.length === f.size && (await sha(b)) === f.hash, 'Prüfsumme oder Größe des Anhangs stimmt nicht.')
  return b
}
export async function validateAll(db) {
  validateData(db)
  ensure(total(db) <= totalLimit, 'Zu viele Anhänge.')
  for (const f of Object.values(db.files)) await fileBytes(f)
  return db
}
export async function seal(db, p, publicFile = null) {
  validateData(db)
  const meta = {
    id: uid(),
    created: now(),
    rev: uid(),
    demo: db.demo,
    salt: db.demo || publicFile !== null ? '' : base64(random(16))
  }
  let key = null
  if (publicFile !== null) {
    ensure(!db.demo && p === null, 'Für die Schlüsseldatei einen eigenen Arbeitsbereich anlegen.')
    const protection = await newProtection(meta.id, publicFile)
    meta.pq = protection.pq
    key = protection.key
  } else if (!db.demo) {
    checkPassword(p, p)
    key = await derive(p, meta.salt)
  }
  const body = await pack(key, meta.id, meta.rev, db)
  return { meta, key, db, body }
}
export function backup(session) {
  const { meta, body } = session
  ensure(!meta.demo && body.cipher, 'Demo zuerst als geschützte Kopie anlegen.')
  if (meta.pq)
    return JSON.stringify({
      format: 'isms-studio',
      version: 2,
      alg: 'AES-GCM-256',
      id: meta.id,
      rev: meta.rev,
      pq: meta.pq,
      iv: body.iv,
      cipher: base64(body.cipher)
    })
  return JSON.stringify({
    format: 'isms-studio',
    version: 1,
    kdf: 'PBKDF2-SHA256',
    iterations,
    alg: 'AES-GCM-256',
    id: meta.id,
    rev: meta.rev,
    salt: meta.salt,
    iv: body.iv,
    cipher: base64(body.cipher)
  })
}
export function readBackup(s) {
  ensure(typeof s === 'string' && s.length <= backupLimit, 'Die Sicherung überschreitet das Größenlimit.')
  let env
  try {
    env = JSON.parse(s)
  } catch {
    throw new Error('Die Datei ist keine lesbare ISMS-Sicherung.')
  }
  ensure(plain(env) && env.format === 'isms-studio', 'Unbekanntes Sicherungsformat.')
  return env
}
export async function openPostQuantum(s, password, privateFile) {
  const env = readBackup(s)
  ensure(
    env.version === 2 && env.alg === 'AES-GCM-256' && plain(env.pq) && Object.keys(env).length === 8,
    'Diese Datei ist keine Post-Quanten-Sicherung (.isms-pq).'
  )
  const { key, publicFile } = await accessProtection(env.id, env.pq, privateFile, password)
  const db = await unpack(key, env.id, env.rev, { iv: env.iv, cipher: binary(env.cipher) })
  ensure(db?.demo === false, 'Eine Beispieldatei ist keine geschützte Sicherung.')
  await validateAll(db)
  return { db, publicFile }
}
export async function openBackup(s, p) {
  const env = readBackup(s)
  ensure(
    env.version !== 2,
    'Für diese Post-Quanten-Sicherung die Schlüsseldatei und deren Passphrase wählen.'
  )
  ensure(
    env.version === 1 &&
      env.iterations === iterations &&
      env.kdf === 'PBKDF2-SHA256' &&
      env.alg === 'AES-GCM-256',
    'Unbekanntes Sicherungsformat.'
  )
  const key = await derive(p, env.salt)
  const data = await unpack(key, env.id, env.rev, { iv: env.iv, cipher: binary(env.cipher) })
  ensure(data?.demo === false, 'Eine Beispieldatei ist keine geschützte Sicherung.')
  return validateAll(data)
}
export async function decryptSlot(slot, p, privateFile = null) {
  const { meta, body } = slot
  ensure(!(meta.demo && meta.pq), 'Abweichender Schutzstatus.')
  const key = meta.demo
    ? null
    : meta.pq
      ? (await accessProtection(meta.id, meta.pq, privateFile, p)).key
      : await derive(p, meta.salt)
  const db = await unpack(key, meta.id, meta.rev, body)
  ensure(db.demo === meta.demo, 'Abweichender Schutzstatus.')
  await validateAll(db)
  return { meta, key, db, body }
}
const memory = { slots: new Map(), drafts: new Map() }
let connection
export const persistent = () => !!connection
export const databaseName = 'de.godmodeai2025.isms-studio.1'
export async function startStore() {
  try {
    connection = await new Promise((resolve, reject) => {
      const req = indexedDB.open(databaseName, 1)
      req.onupgradeneeded = () => {
        req.result.createObjectStore('slots', { keyPath: 'meta.id' })
        req.result.createObjectStore('signals', { keyPath: 'id' })
        const dr = req.result.createObjectStore('drafts', { keyPath: 'token' })
        dr.createIndex('byArea', 'area')
      }
      req.onerror = () => reject(req.error)
      req.onblocked = () => reject(new Error('Speicher blockiert.'))
      req.onsuccess = () => resolve(req.result)
    })
    connection.onversionchange = () => connection.close()
    await metas()
  } catch {
    connection = null
  }
  return persistent()
}
function txn(stores, mode, run) {
  return new Promise((resolve, reject) => {
    const tx =
      mode === 'readwrite'
        ? connection.transaction(stores, mode, { durability: 'strict' })
        : connection.transaction(stores, mode)
    let answer, problem
    const fail = (e) => {
      problem = e
      tx.abort()
    }
    const done = (v) => (answer = v)
    tx.oncomplete = () => resolve(answer)
    tx.onabort = () => reject(problem || tx.error || new Error('Speichervorgang abgebrochen.'))
    run(tx, done, fail)
  })
}
function read(table, id) {
  if (!connection) return Promise.resolve(memory[table].get(id))
  return txn([table], 'readonly', (tx, set) => {
    tx.objectStore(table).get(id).onsuccess = (e) => set(e.target.result)
  })
}
export const getSlot = (id) => read('slots', id)
export async function metas() {
  if (!connection) return [...memory.slots.values()].map((s) => s.meta)
  return txn(['signals'], 'readonly', (tx, set) => {
    tx.objectStore('signals').getAll().onsuccess = (e) => set(e.target.result)
  })
}
export async function changed(s) {
  const m = !connection ? memory.slots.get(s.meta.id)?.meta : await read('signals', s.meta.id)
  return !m ? 'gone' : s.meta.rev === m.rev ? 'same' : 'changed'
}
export class Conflict extends Error {
  constructor() {
    super('Der Arbeitsbereich hat sich in einem anderen Fenster geändert. Bitte erneut prüfen.')
  }
}
export class DraftConflict extends Error {
  constructor() {
    super(
      'Der Entwurf wurde inzwischen geändert oder entfernt. Bitte die Liste neu öffnen und die Fassungen vergleichen.'
    )
  }
}
// Ein Entwurf ist unabhängig von der Fassung des gesamten Bereichs. Prüfen und Schreiben
// müssen innerhalb derselben Transaktion stattfinden, auch beim Löschen durch Speichern.
const sameDraft = (row, area, ref) => (ref.rev ? row?.area === area && row.rev === ref.rev : !row)
function changeDraft(store, area, ref, fail, next) {
  store.get(ref.token).onsuccess = (e) => {
    if (!sameDraft(e.target.result, area, ref)) return fail(new DraftConflict())
    if (next) store.put(next)
    else store.delete(ref.token)
  }
}
function changeMemory(area, ref, next) {
  if (!sameDraft(memory.drafts.get(ref.token), area, ref)) throw new DraftConflict()
  if (next) memory.drafts.set(ref.token, next)
  else memory.drafts.delete(ref.token)
}
export async function writeSlot(s, oldRev = null, draft = null) {
  const slot = { meta: s.meta, body: s.body }
  if (!connection) {
    if ((memory.slots.get(s.meta.id)?.meta.rev ?? null) !== oldRev) throw new Conflict()
    if (draft) changeMemory(s.meta.id, draft)
    memory.slots.set(s.meta.id, slot)
    return
  }
  return txn(['slots', 'drafts', 'signals'], 'readwrite', (tx, set, fail) => {
    const store = tx.objectStore('slots')
    store.get(s.meta.id).onsuccess = (e) => {
      if ((e.target.result?.meta?.rev ?? null) !== oldRev) return fail(new Conflict())
      if (draft) changeDraft(tx.objectStore('drafts'), s.meta.id, draft, fail)
      store.put(slot)
      tx.objectStore('signals').put(s.meta)
    }
  })
}
export async function removeArea(meta) {
  if (!connection) {
    memory.slots.delete(meta.id)
    for (const [id, d] of memory.drafts) if (d.area === meta.id) memory.drafts.delete(id)
    return
  }
  return txn(['slots', 'drafts', 'signals'], 'readwrite', (tx, set, fail) => {
    const slots = tx.objectStore('slots')
    slots.get(meta.id).onsuccess = (e) => {
      if (e.target.result?.meta.rev !== meta.rev) return fail(new Conflict())
      slots.delete(meta.id)
      tx.objectStore('signals').delete(meta.id)
      const d = tx.objectStore('drafts')
      d.index('byArea').getAllKeys(meta.id).onsuccess = (e) => {
        for (const id of e.target.result) d.delete(id)
      }
    }
  })
}
export async function fresh(s) {
  if ((await changed(s)) === 'same') return s
  const slot = await getSlot(s.meta.id)
  ensure(slot, 'Dieser Bereich wurde in einem anderen Fenster entfernt.')
  if (slot.meta.rev === s.meta.rev) return s
  ensure(
    slot.meta.id === s.meta.id &&
      slot.meta.demo === s.meta.demo &&
      slot.meta.salt === s.meta.salt &&
      JSON.stringify(slot.meta.pq) === JSON.stringify(s.meta.pq),
    'Der Schutz des Arbeitsbereichs hat sich geändert. Bitte neu öffnen.'
  )
  const db = await unpack(s.key, slot.meta.id, slot.meta.rev, slot.body)
  ensure(db?.demo === slot.meta.demo, 'Abweichender Schutzstatus.')
  await validateAll(db)
  return { ...slot, key: s.key, db }
}
export async function commit(s, edit, draft = null, active = () => true) {
  const cur = await fresh(s)
  const db = structuredClone(cur.db)
  const value = edit(db)
  ensure(!(value instanceof Promise), 'Die Änderung muss lokal abgeschlossen sein.')
  collectFiles(db)
  // Nur Stände ablegen, die auch beim nächsten Öffnen die vollständige Strukturprüfung bestehen.
  validateData(db)
  const meta = { ...cur.meta, rev: uid() }
  const body = await pack(cur.key, meta.id, meta.rev, db)
  ensure(active(), 'Der Bereich ist jetzt gesperrt.')
  const next = { db, meta, body, key: cur.key }
  await writeSlot(next, cur.meta.rev, draft)
  return { next, value }
}
export async function saveDraft(s, token, data, oldRev = '') {
  const area = s.meta.id,
    rev = uid()
  const body = await pack(s.key, area, rev, data, 'draft/' + token)
  const row = { area, token, rev, body },
    prior = { token, rev: oldRev }
  if (!connection) {
    if (!memory.slots.has(area)) throw new Conflict()
    changeMemory(area, prior, row)
  } else {
    await txn(['slots', 'drafts'], 'readwrite', (tx, set, fail) => {
      tx.objectStore('slots').getKey(area).onsuccess = (e) => {
        if (!e.target.result) return fail(new Conflict())
        changeDraft(tx.objectStore('drafts'), area, prior, fail, row)
      }
    })
  }
  return { token, rev }
}
export async function drafts(s) {
  const rows = !connection
    ? [...memory.drafts.values()].filter((d) => d.area === s.meta.id)
    : await txn(['drafts'], 'readonly', (tx, set) => {
        tx.objectStore('drafts').index('byArea').getAll(s.meta.id).onsuccess = (e) => set(e.target.result)
      })
  return Promise.all(
    rows.map(async ({ token, area, rev, body }) => {
      try {
        return { token, rev, data: await unpack(s.key, area, rev, body, 'draft/' + token) }
      } catch {
        return { token, rev, data: null }
      }
    })
  )
}
export async function removeDraft(s, ref) {
  if (!connection) return changeMemory(s.meta.id, ref)
  return txn(['drafts'], 'readwrite', (tx, set, fail) =>
    changeDraft(tx.objectStore('drafts'), s.meta.id, ref, fail)
  )
}
