import {
  kinds,
  types,
  schema,
  signLabels,
  acceptLabel,
  linkTypes,
  mustLink,
  defaults,
  workspaceFields,
  showName,
  singular
} from './schema.js'
import { catalogue } from './catalog.js'
import { inspect, isoDate, day, now, months, lower, ok } from './rules.js'

import { uid, isId, ensure, equal, plain, safeString } from './input.js'
import { validSigners, validBox } from './signed.js'
import { fileSize } from './returns.js'
export { uid, isId, ensure, equal, plain, safeString }
export const maxRows = 6000,
  maxHistory = 2500,
  maxVersions = 400
const catBy = new Map(catalogue.map((c) => [c.ref, c]))
const known = (k) => types.includes(k)
export function values(fields, raw, strict = false) {
  const v = {}
  for (const f of fields) {
    let a = raw[f.id]
    if (a === undefined && !strict) a = f.initial ?? ''
    ensure(safeString(a, f.max || 300), 'Ungültiger oder zu langer Inhalt im Feld „' + f.label + '“.', f.id)
    if (!strict) a = a.trim()
    if (f.required || f.type === 'choice') ensure(a.trim(), 'Bitte „' + f.label + '“ ausfüllen.', f.id)
    if (f.type !== 'memo')
      ensure(!/[\r\n]/.test(a), 'Das Feld „' + f.label + '“ enthält einen Zeilenwechsel.', f.id)
    if (f.type === 'choice')
      ensure(
        f.values.some((w) => (Array.isArray(w) ? w[0] : w) === a),
        'Unbekannte Auswahl bei „' + f.label + '“.',
        f.id
      )
    if (a && f.type === 'date')
      ensure(isoDate(a), 'Bitte ein gültiges Datum für „' + f.label + '“ angeben.', f.id)
    if (a && f.type === 'datetime-local')
      ensure(
        /T([01]\d|2[0-3]):[0-5]\d$/.test(a) && a.length === 16 && isoDate(a.slice(0, 10)),
        'Datum oder Uhrzeit stimmt nicht.',
        f.id
      )
    if (a && f.type === 'number') {
      if (!strict) a = a.replace(',', '.')
      ensure(
        /^-?\d{1,12}(\.\d{1,6})?$/.test(a),
        'Bitte eine Zahl mit bis zu sechs Nachkommastellen eintragen.',
        f.id
      )
    }
    v[f.id] = a
  }
  return v
}
function sequence(db, type) {
  db.count[type] = (db.count[type] || 0) + 1
  return kinds[type][3] + '-' + String(db.count[type]).padStart(3, '0')
}
function entry(db, type, payload) {
  const stamp = now()
  return {
    type,
    id: uid(),
    v: uid(),
    code: sequence(db, type),
    created: stamp,
    at: stamp,
    links: [],
    ...defaults(schema[type]),
    ...payload
  }
}
export function event(db, r, action, before = null, actor = '') {
  const e = {
    id: uid(),
    at: now(),
    action,
    actor,
    subject: r.id || 'scope',
    type: r.type || 'scope',
    code: r.code || '',
    title: r.title
  }
  if (before) e.before = before
  db.log.unshift(e)
  if (db.log.length > maxVersions) delete db.log[maxVersions].before
  if (db.log.length > maxHistory) db.log.length = maxHistory
}
export function createData(scope, demo = false) {
  const db = {
    schema: 1,
    identity: uid(),
    created: now(),
    demo,
    scope: { ...values(workspaceFields, scope), v: uid() },
    count: {},
    rows: [],
    files: {},
    log: [],
    requests: []
  }
  db.rows = catalogue.map((c) => entry(db, 'control', c))
  event(db, db.scope, 'Arbeitsbereich angelegt')
  return db
}
export function saveScope(db, raw) {
  const old = db.scope
  db.scope = { ...values(workspaceFields, raw), v: uid() }
  event(db, db.scope, 'Geltungsbereich geändert', old)
}
function rules(x, db, checkLinks = true, context = null) {
  const k = x.type
  if (k === 'control') {
    if (x.source === 'own') {
      // Bei der Gesamtprüfung sind nur heutige Kennungen eindeutig. Frühere Fassungen dürfen sie teilen.
      if (!context)
        ensure(
          !db.rows.some((c) => c.type === k && c.id !== x.id && lower(c.ref) === lower(x.ref)),
          'Diese Kennung gibt es bereits. Auch Einträge im Papierkorb behalten ihre Kennung.',
          'ref'
        )
    } else {
      const expected = catBy.get(x.ref)
      ensure(
        expected && Object.keys(expected).every((p) => expected[p] === x[p]),
        'Die vorgegebene Prüffrage ist verändert.'
      )
    }
    if (x.applies !== 'Offen')
      ensure(x.note.trim(), 'Die Entscheidung zur Anwendbarkeit bitte begründen.', 'note')
    if (x.applies === 'Ja') {
      ensure(x.owner.trim(), 'Eine verantwortliche Stelle für diese Kontrolle angeben.', 'owner')
      ensure(x.due, 'Einen Prüftermin festlegen.', 'due')
      if (x.status === 'Umgesetzt')
        ensure(x.process.trim(), 'Die Umsetzung der Kontrolle beschreiben.', 'process')
    } else ensure(x.status === 'Offen', 'Umsetzungsstatus nur für anwendbare Kontrollen setzen.', 'status')
  }
  if (k === 'evidence') {
    ensure(x.due >= x.observed, 'Die Gültigkeit endet vor dem Nachweisdatum.', 'due')
    ensure(x.note.trim() || x.attachment, 'Eine Beobachtung eintragen oder eine Datei hinzufügen.', 'note')
  }
  if (k === 'review')
    ensure(x.due >= x.observed, 'Die nächste Bewertung muss am oder nach dem Stichtag liegen.', 'due')
  if (k === 'audit') ensure(x.due >= x.start, 'Der Abschluss liegt vor dem Beginn.', 'due')
  if (k === 'task' && x.status === 'Zur Prüfung')
    ensure(x.result.trim(), 'Zur Prüfung bitte ein Ergebnis festhalten.', 'result')
  if (checkLinks) {
    const targets = x.links.map((id) => (context ? context.by.get(id) : db.rows.find((r) => r.id === id)))
    ensure(
      targets.every((t) => t && !t.deleted && t.id !== x.id && linkTypes[k].includes(t.type)),
      'Eine Verknüpfung ist nicht mehr verfügbar. Bitte erneut auswählen.',
      'links'
    )
    const required = mustLink[k]
    if (required)
      ensure(
        targets.some((y) => y.type === required),
        'Bitte mindestens ein ' + singular(required) + ' verknüpfen.',
        'links'
      )
  }
}
export const auditResults = ['Bestanden', 'Abweichung', 'Hinweis', 'Nicht geprüft']
export function save(db, k, raw, oldId = '', extras = {}) {
  ensure(known(k), 'Unbekanntes Register.')
  const old = oldId ? db.rows.find((r) => r.id === oldId) : null
  if (oldId)
    ensure(old && !old.deleted && old.type === k, 'Der zu ändernde Eintrag ist nicht mehr verfügbar.')
  ensure(
    old || db.rows.length < maxRows,
    'Das Limit für Einträge ist erreicht. Bitte einen weiteren Bereich anlegen.'
  )
  const data = values(schema[k], raw)
  if (k === 'control') {
    data.source = old?.source || 'own'
    if (data.applies !== 'Ja') data.status = 'Offen'
  }
  if (k === 'evidence')
    ensure(data.observed <= day(), 'Ein Nachweis darf nicht in der Zukunft liegen.', 'observed')
  if (k === 'incident')
    ensure(
      new Date(data.observed).getTime() <= Date.now() + 60000,
      'Der Vorfall liegt in der Zukunft.',
      'observed'
    )
  const links = [...new Set(raw.links ?? old?.links ?? [])]
  ensure(links.length <= 500, 'Höchstens 500 Verknüpfungen pro Eintrag.', 'links')
  const next = old ? { ...old, ...data, links } : entry(db, k, { ...data, links })
  if (['evidence', 'policy'].includes(k)) {
    const a = extras.attachment
    if (a === null) delete next.attachment
    else if (a) {
      ensure(!!db.files[a], 'Der Anhang fehlt.')
      next.attachment = a
    }
  }
  if (k === 'review' && (!old || extras.snapshot))
    next.snapshot = { at: now(), values: inspect(db).metrics() }
  if (k === 'audit')
    next.tests = Object.fromEntries(Object.entries(old?.tests || {}).filter(([id]) => links.includes(id)))
  if (k === 'evidence' && extras.batch) next.batch = extras.batch
  if (old && equal(old, next) && !extras.restore) return old
  delete next.decision
  rules(next, db)
  if (old) {
    next.v = uid()
    next.at = now()
    db.rows[db.rows.indexOf(old)] = next
  } else db.rows.push(next)
  event(
    db,
    next,
    extras.restore ? 'Frühere Fassung übernommen' : old ? 'Bearbeitet' : extras.action || 'Angelegt',
    old
  )
  return next
}
export const current = (db, id) => db.rows.find((r) => r.id === id)
export function requireCurrent(db, id, v) {
  const r = id === 'scope' ? db.scope : current(db, id)
  ensure(
    r && !r.deleted && r.v === v,
    'Dieser Stand wurde inzwischen geändert. Bitte den aktuellen Stand öffnen und vergleichen.'
  )
  return r
}
function revise(db, r, changes, action, actor = '') {
  const next = { ...r, ...changes, v: uid(), at: now() }
  for (const key in changes) if (changes[key] === undefined) delete next[key]
  db.rows[db.rows.indexOf(r)] = next
  event(db, next, action, r, actor)
  return next
}
export function decide(db, id, approve, actor, text, escalation = '') {
  const ctx = inspect(db),
    r = ctx.by.get(id)
  ensure(r && !r.deleted && signLabels[r.type], 'Hier ist keine Prüfung vorgesehen.')
  actor = actor.trim()
  text = text.trim()
  ensure(safeString(actor, 90) && actor, 'Prüfende Person angeben.', 'actor')
  ensure(safeString(text, 3000) && text, 'Die Entscheidung bitte begründen.', 'text')
  const decision = { ok: !!approve, actor, text, at: now() }
  if (approve) {
    const problem = ctx.block(r)
    ensure(!problem, problem)
    if (r.type === 'control') decision.proofs = ctx.proofs(r).map((e) => ({ id: e.id, v: e.v }))
    if (r.type === 'risk' && ctx.elevated(r)) {
      ensure(
        safeString(escalation, 600) && escalation.trim(),
        'Die zusätzliche Entscheidung der Leitung festhalten.',
        'escalation'
      )
      ensure(
        lower(actor) !== lower(r.owner),
        'Für das erhöhte Restrisiko ist eine zweite Person erforderlich.',
        'actor'
      )
      decision.escalation = escalation.trim()
    }
  }
  if (r.type === 'task' && ok(r))
    ensure(false, 'Diese Maßnahme ist bereits abgeschlossen. Für Änderungen zuerst bearbeiten.')
  const next = revise(db, r, { decision }, approve ? acceptLabel[r.type] : 'Zurückgegeben', actor)
  if (r.type === 'task' && approve && +r.interval && !db.rows.some((a) => a.previous === id)) {
    ensure(!r.due.startsWith('9999'), 'Fälligkeit für eine Wiederholung zu weit in der Zukunft.')
    const follow = save(
      db,
      'task',
      {
        ...r,
        links: r.links.filter((t) => current(db, t)?.type !== 'evidence'),
        due: months(r.due < day() ? day() : r.due, r.interval),
        status: 'Offen',
        result: ''
      },
      '',
      { action: 'Folgetermin angelegt' }
    )
    follow.previous = r.id
  }
  return next
}
export function examine(db, id, control, result, actor, text) {
  const r = current(db, id),
    c = current(db, control)
  ensure(
    r?.type === 'audit' && !r.deleted && !ok(r) && r.start <= day(),
    'Nur ein begonnenes, offenes Audit kann bearbeitet werden.'
  )
  ensure(
    c?.type === 'control' && !c.deleted && r.links.includes(control),
    'Die Kontrolle gehört nicht zum Prüfprogramm.'
  )
  ensure(auditResults.includes(result), 'Unbekanntes Prüfergebnis.')
  actor = actor.trim()
  text = text.trim()
  ensure(safeString(actor, 90) && actor, 'Prüfende Person angeben.', 'actor')
  ensure(safeString(text, 3000) && text, 'Beobachtung oder Grund angeben.', 'text')
  const tests = { ...r.tests, [control]: { result, actor, text, at: now(), v: c.v } }
  if (result === 'Abweichung') {
    const prior = db.rows.find(
      (x) =>
        x.type === 'finding' && !x.deleted && !ok(x) && x.links.includes(id) && x.links.includes(control)
    )
    const f =
      prior ||
      save(
        db,
        'finding',
        {
          title: ('Abweichung · ' + showName(c)).slice(0, 148),
          owner: c.owner || r.owner,
          due: r.due,
          group: 'Nebenabweichung',
          note: text,
          links: [id, control]
        },
        '',
        { action: 'Aus Audit angelegt' }
      )
    tests[control].finding = f.id
  }
  return revise(db, r, { tests, decision: undefined }, 'Prüfung ' + c.ref + ' · ' + result, actor)
}
export function blockers(db, r) {
  return db.rows.filter(
    (y) =>
      !y.deleted && (y.links.includes(r.id) || Object.values(y.tests || {}).some((p) => p.finding === r.id))
  )
}
export function archive(db, id) {
  const r = current(db, id)
  ensure(r && !r.deleted, 'Eintrag bereits im Papierkorb.')
  ensure(
    r.type !== 'control' || r.source === 'own',
    'Vorgegebene Kontrollen lassen sich ausnehmen, bleiben aber im Katalog.'
  )
  ensure(
    !db.requests.some((q) => q.state === 'Offen' && q.items.some((a) => a.id === id)),
    'Für diese Kontrolle ist noch ein Fragebogen offen.'
  )
  const refs = blockers(db, r)
  ensure(
    !refs.length,
    'Zuerst die Verknüpfungen lösen, unter anderem zu ' + refs.slice(0, 3).map(showName).join(', ') + '.'
  )
  return revise(db, r, { deleted: now(), decision: undefined }, 'In den Papierkorb gelegt')
}
export function restore(db, id) {
  const r = current(db, id)
  ensure(r?.deleted, 'Eintrag bereits wiederhergestellt.')
  rules(r, db)
  return revise(db, r, { deleted: undefined, decision: undefined }, 'Aus Papierkorb wiederhergestellt')
}
export function restoreVersion(db, eventId) {
  const log = db.log.find((e) => e.id === eventId)
  ensure(log?.before && !log.before.deleted, 'Die Fassung ist nicht mehr verfügbar.')
  const b = log.before
  if (log.subject === 'scope') {
    saveScope(db, b)
    return db.scope
  }
  const now = current(db, b.id)
  ensure(now && !now.deleted, 'Eintrag zuerst aus dem Papierkorb holen.')
  return save(db, b.type, b, b.id, { restore: true, attachment: b.attachment || null })
}
export function collectFiles(db) {
  const keep = new Set(
    [...db.rows, ...db.log.map((l) => l.before)].map((r) => r?.attachment).filter(Boolean)
  )
  for (const id of Object.keys(db.files)) if (!keep.has(id)) delete db.files[id]
}

const stamp = (t) =>
  typeof t === 'string' &&
  /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(t) &&
  Number.isFinite(Date.parse(t))
const shape = (x, fields) => plain(x) && Object.keys(x).every((a) => fields.includes(a))
const props = (fields) => fields.map((f) => f.id)
const listOfIds = (a, n) =>
  Array.isArray(a) && a.length <= n && a.every(isId) && new Set(a).size === a.length
const extraFields = {
  control: ['source'],
  task: ['previous'],
  audit: ['tests'],
  evidence: ['batch', 'attachment'],
  policy: ['attachment'],
  review: ['snapshot']
}
function validScope(scope) {
  ensure(
    shape(scope, ['v', ...props(workspaceFields)]) && isId(scope.v),
    'Geltungsbereich ist unvollständig.'
  )
  values(workspaceFields, scope, true)
}
function validateRow(r, db, ctx, prior = false) {
  ensure(
    plain(r) && known(r.type) && isId(r.id) && isId(r.v) && stamp(r.created) && stamp(r.at),
    'Ein Eintrag ist unvollständig.'
  )
  const k = r.type
  ensure(
    shape(r, [
      'id',
      'code',
      'type',
      'v',
      'at',
      'created',
      'decision',
      'signature',
      'deleted',
      'links',
      ...props(schema[k]),
      ...(extraFields[k] || [])
    ]),
    'Unbekannte Felder in ' + k + '.'
  )
  ensure(
    safeString(r.code, 12) &&
      r.code.startsWith(kinds[k][3] + '-') &&
      /^[A-Z]+-\d{3,5}$/.test(r.code) &&
      +r.code.split('-')[1] <= db.count[k],
    'Unbekannte Nummer.'
  )
  ensure(
    !('deleted' in r) || (stamp(r.deleted) && !r.decision && (k !== 'control' || r.source === 'own')),
    'Ungültiger Papierkorb.'
  )
  ensure(
    listOfIds(r.links, 500) &&
      r.links.every((id) => id !== r.id && linkTypes[k].includes(ctx.by.get(id)?.type)),
    'Defekte Verknüpfungen.'
  )
  if ('attachment' in r)
    ensure(isId(r.attachment) && Object.hasOwn(db.files, r.attachment), 'Ein Anhang fehlt.')
  if ('previous' in r)
    ensure(
      isId(r.previous) && r.previous !== r.id && ctx.by.get(r.previous)?.type === 'task',
      'Ungültiger Folgetermin.'
    )
  if ('batch' in r) ensure(safeString(r.batch, 90), 'Ungültige Herkunft.')
  if ('signature' in r)
    ensure(signLabels[k] && validBox(r.signature), 'Unlesbare Unterschrift in ' + r.code + '.')
  if ('decision' in r) {
    const d = r.decision
    ensure(
      signLabels[k] &&
        shape(d, ['actor', 'ok', 'text', 'at', 'escalation', 'proofs']) &&
        typeof d.ok === 'boolean' &&
        stamp(d.at) &&
        safeString(d.actor, 90) &&
        d.actor.trim() &&
        safeString(d.text, 3000) &&
        d.text.trim(),
      'Ungültige Prüfung in ' + r.code + '.'
    )
    if ('escalation' in d)
      ensure(
        k === 'risk' &&
          safeString(d.escalation, 600) &&
          d.escalation.trim() &&
          lower(d.actor) !== lower(r.owner),
        'Ungültige Freigabe.'
      )
    if (k === 'control' && d.ok) {
      ensure(
        r.applies === 'Ja' &&
          r.status === 'Umgesetzt' &&
          Array.isArray(d.proofs) &&
          d.proofs.length > 0 &&
          d.proofs.every(
            (p) => shape(p, ['id', 'v']) && isId(p.id) && isId(p.v) && ctx.by.get(p.id)?.type === 'evidence'
          ),
        'Prüfbezüge fehlen.'
      )
    } else ensure(!('proofs' in d), 'Ungültiger Prüfbezug.')
  }
  if (k === 'audit') {
    ensure(
      plain(r.tests) &&
        Object.entries(r.tests).every(
          ([id, a]) =>
            r.links.includes(id) &&
            ctx.by.get(id)?.type === 'control' &&
            shape(a, ['v', 'at', 'actor', 'text', 'result', 'finding']) &&
            isId(a.v) &&
            stamp(a.at) &&
            safeString(a.actor, 90) &&
            a.actor &&
            safeString(a.text, 3000) &&
            a.text &&
            auditResults.includes(a.result) &&
            (!('finding' in a) || (isId(a.finding) && ctx.by.get(a.finding)?.type === 'finding'))
        ),
      'Fehler im Prüfprogramm.'
    )
  }
  if (k === 'review') {
    const m = Object.keys(ctx.metrics())
    ensure(
      shape(r.snapshot, ['at', 'values']) &&
        stamp(r.snapshot.at) &&
        shape(r.snapshot.values, m) &&
        m.every((p) => Number.isSafeInteger(r.snapshot.values[p]) && r.snapshot.values[p] >= 0),
      'Ungültige Kennzahlen.'
    )
  }
  values(schema[k], r, true)
  rules(r, db, !r.deleted && !prior, ctx)
}
export function validateData(db) {
  ensure(
    shape(db, [
      'schema',
      'identity',
      'demo',
      'scope',
      'count',
      'rows',
      'files',
      'log',
      'created',
      'requests',
      'signers'
    ]) &&
      db.schema === 1 &&
      isId(db.identity) &&
      stamp(db.created) &&
      typeof db.demo === 'boolean',
    'Diese Sicherung wird nicht unterstützt.'
  )
  validScope(db.scope)
  if ('signers' in db)
    ensure(validSigners(db.signers, stamp), 'Ungültige Liste der Unterschriftsschlüssel.')
  ensure(
    Array.isArray(db.rows) &&
      db.rows.length <= maxRows &&
      db.rows.every((x) => plain(x) && known(x.type) && listOfIds(x.links, 500)),
    'Unbekannte Einträge.'
  )
  ensure(
    shape(db.count, types) &&
      Object.values(db.count).every((v) => Number.isSafeInteger(v) && v >= 1 && v <= maxRows),
    'Ungültige Nummern.'
  )
  ensure(plain(db.files) && Object.keys(db.files).every(isId), 'Ungültige Anhangsliste.')

  const ctx = inspect(db)
  ensure(
    ctx.by.size === db.rows.length && new Set(db.rows.map((r) => r.code)).size === db.rows.length,
    'Doppelte Einträge.'
  )
  const codes = db.rows.filter((r) => r.type === 'control').map((r) => lower(r.ref))
  ensure(
    catalogue.every((c) => ctx.refs.has(c.ref)) && new Set(codes).size === codes.length,
    'Der Katalog ist unvollständig oder mehrdeutig.'
  )
  for (const r of db.rows) validateRow(r, db, ctx)
  ensure(
    Array.isArray(db.requests) &&
      db.requests.length <= 300 &&
      listOfIds(
        db.requests.map((q) => q?.id),
        300
      ),
    'Ungültige Fragebögen.'
  )
  for (const q of db.requests) {
    ensure(
      shape(q, ['id', 'due', 'to', 'items', 'state', 'sources', 'sign', 'answer']) &&
        (!('sign' in q) || q.sign === true) &&
        (!('answer' in q) || (q.state === 'Eingegangen' && validBox(q.answer, fileSize))) &&
        isoDate(q.due) &&
        safeString(q.to, 90) &&
        ['Offen', 'Eingegangen', 'Zurückgezogen'].includes(q.state),
      'Ungültiger Fragebogen.'
    )
    ensure(
      Array.isArray(q.items) &&
        q.items.length &&
        listOfIds(
          q.items.map((i) => i?.id),
          100
        ) &&
        q.items.every(
          (i) =>
            shape(i, ['id', 'v', 'ref', 'title', 'question']) &&
            isId(i.v) &&
            ctx.by.get(i.id)?.type === 'control' &&
            safeString(i.ref, 44) &&
            safeString(i.title, 148) &&
            safeString(i.question, 5000)
        ),
      'Unbekannte Prüffrage.'
    )
    ensure(
      q.state === 'Eingegangen'
        ? listOfIds(q.sources, 100) &&
            q.sources.length === q.items.length &&
            q.sources.every((id) => ctx.by.get(id)?.type === 'evidence')
        : !('sources' in q),
      'Ungültige Nachweise zum Fragebogen.'
    )
  }
  for (const c of catalogue) ensure(ctx.refs.get(c.ref).source === c.source, 'Der Katalog wurde ersetzt.')
  ensure(Array.isArray(db.log) && db.log.length <= maxHistory, 'Ungültiger Verlauf.')
  for (const [i, e] of db.log.entries()) {
    ensure(
      shape(e, ['id', 'at', 'action', 'actor', 'subject', 'title', 'type', 'code', 'before']) &&
        isId(e.id) &&
        stamp(e.at) &&
        safeString(e.action, 250) &&
        safeString(e.actor, 90) &&
        safeString(e.code, 12) &&
        safeString(e.title, 148) &&
        (e.subject === 'scope'
          ? e.type === 'scope'
          : isId(e.subject) && ctx.by.get(e.subject)?.type === e.type),
      'Unlesbarer Verlauf.'
    )
    if ('before' in e) {
      ensure(i < maxVersions, 'Zu viele frühere Fassungen.')
      if (e.subject === 'scope') validScope(e.before)
      else {
        validateRow(e.before, db, ctx, true)
        ensure(e.before.id === e.subject && e.before.type === e.type, 'Falsche Zuordnung im Verlauf.')
      }
    }
  }
  return db
}
