// Was unterschrieben wird und was eine Unterschrift heute noch abdeckt.
import { schema, nameOf } from './schema.js'
import { ensure, equal, plain, safeString } from './input.js'
import { now, deTime, lower } from './rules.js'
import { textBytes, sha } from './codec.js'
import {
  digest,
  groups,
  keyPrint,
  needCrypto,
  readBox,
  readSignFile,
  signBox,
  signedType,
  signFile
} from './signing.js'

export const sumsFile = 'SHA256SUMS'
export const sigEnding = '.isms-sig'
const maxSigners = 100
export const nameInList = 'Name in der Schlüsselliste'
export const nameFromBackup = 'Name aus der Sicherung'
// Nur für die gespeicherte Herkunft eines Nachweises. Angezeigt werden Namen immer getrennt vom Text der App.
export const quote = (name) => '„' + String(name).replace(/\p{Quotation_Mark}/gu, "'") + '“'
// Unsichtbare Zeichen und besondere Leerzeichen zählen nicht. Ähnliche Buchstaben anderer Schriften schon.
const nameKey = (name) =>
  lower(
    String(name)
      .normalize('NFKC')
      .replace(/\p{Default_Ignorable_Code_Point}/gu, '')
      .replace(/\s+/g, ' ')
  )
const namedLike = (signers = [], name) => signers.filter((s) => nameKey(s.name) === nameKey(name))

export function addSigner(db, name, key) {
  ensure(safeString(name, 90) && name.trim(), 'Einen Namen für den Schlüssel angeben.', 'name')
  const id = keyPrint(key)
  const others = (db.signers || []).filter((s) => s.id !== id)
  ensure(others.length < maxSigners, 'Höchstens 100 Unterschriftsschlüssel je Bereich.')
  db.signers = [...others, { id, name: name.trim(), key, at: now() }]
}
// Hinweis vor dem Hinterlegen, wenn Name oder Schlüssel schon in der Liste stehen.
export function signerClash(signers = [], name, id) {
  const twin = namedLike(signers, name).find((s) => s.id !== id),
    old = signers.find((s) => s.id === id)
  const list = [
    twin && [
      'Für diesen Namen ist bereits ein anderer Schlüssel hinterlegt. Fingerabdruck ' +
        groups(twin.id) +
        '.',
      'Bereits hinterlegter Name',
      twin.name
    ],
    old &&
      old.name !== name && [
        'Dieser Schlüssel ist bisher unter einem anderen Namen hinterlegt. Auch frühere Unterschriften erscheinen danach unter dem neuen Namen.',
        'Bisheriger Name dieses Schlüssels',
        old.name
      ]
  ].filter(Boolean)
  return list.length
    ? { text: list.map(([text]) => text).join(' '), tone: 'amber', names: list.map((a) => a.slice(1)) }
    : null
}
export function removeSigner(db, id) {
  db.signers = db.signers.filter((s) => s.id !== id)
  if (!db.signers.length) delete db.signers
}
export function validSigners(list, stamp) {
  return (
    Array.isArray(list) &&
    list.length > 0 &&
    list.length <= maxSigners &&
    new Set(list.map((s) => s?.id)).size === list.length &&
    list.every(
      (s) =>
        plain(s) &&
        Object.keys(s).every((k) => ['id', 'name', 'key', 'at'].includes(k)) &&
        safeString(s.name, 90) &&
        s.name.trim() &&
        /^pruef1\.[\w-]{2646}$/.test(s.key) &&
        s.id === keyPrint(s.key) &&
        (!('at' in s) || stamp(s.at))
    )
  )
}
export const validBox = (box, max = 200000) =>
  plain(box) &&
  Object.keys(box).join() === 'text,key,sig' &&
  Object.values(box).every((v) => typeof v === 'string' && v.length <= max)
export const listed = (db, signer) =>
  ensure(
    db.signers?.some((s) => s.key === signer.key && s.at),
    'Dieser Unterschriftsschlüssel ist im Bereich nicht hinterlegt oder sein Fingerabdruck noch nicht bestätigt.',
    'signFile'
  )

// Feste Reihenfolge aus dem Schema. Ein geänderter Aufbau braucht eine neue Fassung des Zwecks „freigabe“.
export const contentSum = (db, r) => {
  const file = db.files[r.attachment]
  return digest(
    JSON.stringify([
      r.type,
      r.code,
      schema[r.type].map((f) => [f.id, r[f.id]]),
      r.links.toSorted(),
      file ? [file.name, file.hash] : null,
      Object.entries(r.tests || {})
        .toSorted(([a], [b]) => (a < b ? -1 : 1))
        .map(([id, t]) => [id, t.v, t.result, t.actor, t.text, t.at, t.finding || '']),
      r.snapshot ? [r.snapshot.at, Object.entries(r.snapshot.values).toSorted()] : null
    ])
  )
}
const statement = (db, r) => ({
  bereich: db.identity,
  eintrag: r.id,
  nummer: nameOf(r),
  pruefsumme: contentSum(db, r),
  entscheidung: r.decision.ok ? 'angenommen' : 'zurueckgegeben',
  name: r.decision.actor,
  zeitpunkt: r.decision.at,
  begruendung: r.decision.text,
  leitung: r.decision.escalation || '',
  belege: (r.decision.proofs || []).map((p) => [p.id, p.v])
})
export function signDecision(db, r, signer) {
  listed(db, signer)
  r.signature = signBox(signer, 'freigabe', statement(db, r))
}
// Eine frühere Fassung wird nur mit sich selbst verglichen, nicht mit den heutigen Belegen.
export function decisionState(db, r, past = false) {
  const found = readBox('freigabe', r.signature, db.signers)
  if (!found.value) return found
  // Eine echte Unterschrift aus einem anderen Eintrag oder Bereich belegt hier nichts.
  if (found.value.bereich !== db.identity || found.value.eintrag !== r.id) return { state: 'invalid' }
  const same = !!r.decision && equal(found.value, statement(db, r))
  const replaced =
    same && !past && !!r.decision.proofs?.some((p) => db.rows.find((x) => x.id === p.id)?.v !== p.v)
  return { ...found, covers: same && !replaced, replaced }
}

export function signatureText(found) {
  if (found.state === 'none') return 'Ohne Unterschrift.'
  if (found.state === 'invalid') return 'Unterschrift ungültig.'
  return (
    (found.state === 'known'
      ? 'Unterschrift gültig. Schlüssel hinterlegt und verglichen.'
      : 'Unterschrift gültig, Schlüssel nicht bestätigt.') +
    ' Fingerabdruck ' +
    groups(found.keyId) +
    '.'
  )
}
// Für den Verlauf. Gehört vor das erste ' · ', dahinter steht dort nur Eingetragenes.
export const signatureMark = (found) => '. ' + signatureText(found)
// Text und Farbe zu jedem Ergebnis. Ein hinterlegter Name ohne Unterschrift oder mit anderem Schlüssel
// ist der naheliegende Täuschungsversuch und wird eigens genannt. Namen stehen nie im Text, sondern in names.
export function signatureNote(signers, found, name = '', more = '') {
  const own = found.state === 'invalid' ? [] : namedLike(signers, name)
  const foreign = own.length > 0 && !own.some((s) => s.id === found.keyId)
  const text =
    signatureText(found) +
    (found.state === 'unknown' && found.name
      ? ' Der Schlüssel wurde mit der Sicherung übernommen und noch nicht verglichen.'
      : '') +
    more +
    (foreign
      ? ' Für einen bekannten Namen ist ' +
        (found.value ? 'ein anderer Schlüssel' : 'ein Unterschriftsschlüssel') +
        ' hinterlegt.'
      : '')
  const names = [
    found.name && [found.state === 'known' ? nameInList : nameFromBackup, found.name],
    found.value && ['Angegebener Name', found.value.name ?? found.value.by],
    foreign && ['Bekannter Name', own[0].name]
  ].filter(Boolean)
  const tone =
    found.state === 'invalid' || (foreign && found.value)
      ? 'danger'
      : found.state === 'known' && found.covers !== false
        ? 'green'
        : 'amber'
  return { ...found, text, tone, names }
}
const signedBy = ({ zeitpunkt }) => ' Unterschrieben am ' + deTime(zeitpunkt) + '.'
// Leer, solange der Bereich keine Unterschriften verwendet.
export function decisionNote(db, r, past = false) {
  if (!r.signature && !(r.decision && db.signers)) return null
  const found = decisionState(db, r, past)
  let more = ''
  if (found.state === 'none') more = ' Die Angabe zur Person ist nicht geprüft.'
  else if (found.value) {
    more = signedBy(found.value) + ' Die Unterschrift deckt '
    if (past) more += 'diese Fassung ' + (found.covers ? 'ab.' : 'nicht ab.')
    else if (found.covers) more += 'den heutigen Inhalt dieses Eintrags ab.'
    else if (found.replaced)
      more += 'den heutigen Stand nicht mehr ab. Berücksichtigte Nachweise wurden seitdem geändert.'
    else
      more +=
        'den heutigen Stand nicht mehr ab.' +
        (r.decision ? ' Die jetzige Entscheidung ist nicht unterschrieben.' : '')
  }
  return signatureNote(db.signers, found, found.value?.name ?? r.decision?.actor, more)
}

// Prüfpaket: Unterschrieben wird die Prüfsumme des Verzeichnisses SHA256SUMS.
export function signBundle(db, sums, signer, name) {
  listed(db, signer)
  ensure(safeString(name, 90) && name.trim(), 'Unterzeichnende Person angeben.', 'signName')
  return signFile(signer, 'pruefpaket', {
    bereich: db.identity,
    verzeichnis: sumsFile,
    pruefsumme: digest(sums),
    name: name.trim(),
    zeitpunkt: now()
  })
}
export async function checkBundle(list, signers) {
  const files = list.filter((f) => !(f.name.endsWith('/') && !f.data.length))
  const byName = new Map(files.map((f) => [f.name, f.data]))
  ensure(
    byName.size === files.length,
    'Die ZIP-Datei enthält einen Dateinamen mehrfach und ist nicht prüfbar.'
  )
  const sums = byName.get(sumsFile)
  ensure(sums, 'In der ZIP-Datei fehlt SHA256SUMS. Bitte ein Prüfpaket aus ISMS Studio wählen.')
  const expected = new Map()
  const unreadable = 'Das Verzeichnis SHA256SUMS ist nicht lesbar.'
  let rows
  try {
    rows = textBytes(sums).trimEnd().split('\n')
  } catch {
    throw new Error(unreadable)
  }
  for (const row of rows) {
    const [, sum, name] = /^([0-9a-f]{64}) {2}(.+)$/.exec(row) || []
    ensure(name && !expected.has(name), unreadable)
    expected.set(name, sum)
  }
  const box = byName.get(sumsFile + sigEnding)
  let found = { state: 'none' }
  if (box)
    try {
      found = readSignFile('pruefpaket', textBytes(box), signers)
      if (found.value?.pruefsumme !== digest(sums)) found = { state: 'invalid' }
    } catch {
      found = { state: 'invalid' }
    }
  const extra = [],
    changed = []
  for (const [name, data] of byName) {
    if (name === sumsFile || name === sumsFile + sigEnding) continue
    if (!expected.has(name)) extra.push(name)
    else if ((await sha(data)) !== expected.get(name)) changed.push(name)
  }
  return {
    found,
    count: expected.size,
    missing: [...expected.keys()].filter((name) => !byName.has(name)),
    extra,
    changed
  }
}

// Sicherung: Unterschrieben wird die Datei, wie sie auf dem Datenträger liegt.
export async function signBackup(env, bytes, signer, name) {
  ensure(safeString(name, 90) && name.trim(), 'Unterzeichnende Person angeben.', 'signName')
  return signFile(signer, 'sicherung', {
    sicherung: env.id,
    stand: env.rev,
    pruefsumme: await sha(bytes),
    name: name.trim(),
    zeitpunkt: now()
  })
}
export async function checkBackup(text, bytes, signers) {
  needCrypto()
  const found = readSignFile('sicherung', text, signers)
  ensure(
    found.state !== 'invalid',
    'Die Unterschrift zur Sicherung ist ungültig. Es wurde nichts wiederhergestellt.',
    'signatureFile'
  )
  ensure(
    found.value.pruefsumme === (await sha(bytes)),
    'Die Unterschrift gehört zu einer anderen Datei oder die Sicherung wurde verändert. Es wurde nichts wiederhergestellt.',
    'signatureFile'
  )
  return found
}

// Rückgabe eines Fragebogens. Ausgewertet wird nur, was unterschrieben ist.
export function openAnswer(db, p) {
  if (p?.format !== signedType) return { p, found: { state: 'none' } }
  const found = readBox('antwort', p, db.signers)
  ensure(
    found.state !== 'invalid',
    'Die Unterschrift der Antwort ist ungültig. Es wurde nichts übernommen.',
    'file'
  )
  const q = db.requests.find((x) => x.id === found.value.id)
  ensure(
    !q || found.value.fragen === digest(JSON.stringify(q.items)),
    'Die unterschriebene Antwort bezieht sich auf einen anderen Wortlaut der Fragen. Es wurde nichts übernommen.',
    'file'
  )
  return { p: found.value, found, box: { text: p.text, key: p.key, sig: p.sig } }
}
// Übernommene Rückgaben behalten ihre Unterschrift. Das Ergebnis wird bei jeder Anzeige neu geprüft.
export function answerState(db, q) {
  const found = readBox('antwort', q.answer, db.signers)
  return found.value && (found.value.id !== q.id || found.value.fragen !== digest(JSON.stringify(q.items)))
    ? { state: 'invalid' }
    : found
}
export const usesSignature = (db, q) => !!(q.answer || q.sign || db.signers)
// Ob im Bereich überhaupt Unterschriften im Spiel sind. Vorher sehen Berichte aus wie immer.
export const signing = (db) =>
  !!db.signers || db.rows.some((r) => r.signature) || db.requests.some((q) => usesSignature(db, q))
// Leer, solange weder Bereich noch Fragebogen Unterschriften verwenden.
export function answerNote(db, q, found, by = '', more = '') {
  if (found.value) return signatureNote(db.signers, found, by, signedBy(found.value) + more)
  if (found.state === 'invalid') return signatureNote(db.signers, found)
  if (!usesSignature(db, q)) return null
  // Ein ausgedachter Absendername soll nicht verdecken, dass der Empfänger des Bogens unterschreiben könnte.
  return signatureNote(
    db.signers,
    found,
    namedLike(db.signers, by).length ? by : q.to,
    ' Der Absender ist nicht geprüft.' +
      (q.sign ? ' Der Fragebogen war für eine unterschriebene Rückgabe vorbereitet.' : '')
  )
}
