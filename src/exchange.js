import { schema, showName, displayField, protect, priority, collection } from './schema.js'
import { frameworks } from './catalog.js'
import { lower, isoDate, day, score, maxCIA, band, deDate, relationText } from './rules.js'
import { save, ensure, uid, event, values, safeString, plain, isId, current } from './model.js'
import { utf } from './vault.js'
import { answerNote, answerState, quote, signatureMark, usesSignature } from './signed.js'

export const safeCsv = (s) => {
  const t = String(s ?? '')
  return (
    '"' +
    (/^[\s\u200B-\u200F\uFEFF]*(?:[=@+\-＝＋－＠]|\t|\r|\n)/u.test(t) ? "'" : '') +
    t.replaceAll('"', '""') +
    '"'
  )
}
export const csv = (rows) => '\ufeff' + rows.map((a) => a.map(safeCsv).join(';')).join('\r\n') + '\r\n'
export function parseCSV(raw) {
  ensure(
    typeof raw === 'string' && raw.length <= 2_000_000 && !raw.includes('\0'),
    'Ungültige CSV oder größer als 2 MB.'
  )
  const text = raw.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
  const sep = [';', ',', '\t']
    .map((c) => [c, text.split('\n', 1)[0].split(c).length])
    .sort((a, b) => b[1] - a[1])[0][0]
  const rows = []
  let row = [],
    value = '',
    quote = false,
    closed = false
  for (let i = 0; i <= text.length; i++) {
    const ch = i === text.length ? '\n' : text[i]
    if (quote) {
      if (ch === '"' && text[i + 1] === '"') {
        value += '"'
        i++
      } else if (ch === '"') {
        quote = false
        closed = true
      } else value += ch
      continue
    }
    if (ch === '"' && !closed && !value.length) {
      quote = true
      continue
    }
    if (ch === sep || ch === '\n') {
      row.push(value.trim())
      ensure(row.length <= 64, 'Die Datei enthält mehr als 64 Spalten.')
      value = ''
      closed = false
      if (ch === '\n') {
        if (row.some(Boolean)) rows.push(row)
        row = []
        ensure(rows.length <= 10001, 'Höchstens 10.000 Datensätze importieren.')
      }
    } else if (closed && ch === ' ') continue
    else {
      ensure(ch !== '"' && !closed, 'Anführungszeichen vor Datensatz ' + (rows.length + 1) + ' prüfen.')
      value += ch
    }
  }
  ensure(!quote, 'Ein Textfeld in der CSV ist nicht geschlossen.')
  ensure(rows.length > 1, 'Die erste Zeile enthält Überschriften. Mindestens eine Datenzeile ergänzen.')
  const heads = rows.shift().map(lower)
  ensure(
    new Set(heads).size === heads.length && heads.every(Boolean),
    'Die Spaltennamen müssen eindeutig und ausgefüllt sein.'
  )
  for (const [i, r] of rows.entries())
    ensure(
      r.length === heads.length,
      'Datensatz ' + (i + 1) + ' hat ' + r.length + ' statt ' + heads.length + ' Feldern.'
    )
  return { heads, rows }
}
export const imports = {
  asset: {
    title: 'Assets',
    fields: {
      title: 'Bezeichnung',
      group: 'Art',
      owner: 'Verantwortlich',
      place: 'Ort',
      due: 'Prüfung',
      privacy: 'Vertraulichkeit',
      integrity: 'Integrität',
      availability: 'Verfügbarkeit',
      note: 'Notizen'
    },
    sample: [
      'Musterarchiv',
      'Information',
      'Dokumentation',
      'Bereich Süd',
      '2030-07-01',
      'Hoch',
      'Hoch',
      'Normal',
      'Beispiel'
    ]
  },
  control: {
    title: 'Eigene Kontrollen',
    fields: { ref: 'Kennung', title: 'Bezeichnung', group: 'Gruppe', question: 'Prüffrage' },
    sample: ['EIG-01', 'Vertretung', 'Organisation', 'Wer übernimmt den Bereitschaftsdienst bei Ausfall?']
  },
  mfa: {
    title: 'Mehrfaktor-Anmeldung',
    fields: { unit: 'Konto', active: 'Aktiv', pass: 'MFA' },
    ref: 'A.8.5',
    sample: ['K01', 'Ja', 'Nein']
  },
  restore: {
    title: 'Wiederherstellungstest',
    fields: { unit: 'Dienst', pass: 'Wiederhergestellt' },
    ref: 'A.8.13',
    sample: ['S01', 'Ja']
  },
  training: {
    title: 'Schulungsteilnahme',
    fields: { unit: 'Kennung', pass: 'Teilgenommen' },
    ref: 'A.6.3',
    sample: ['P01', 'Ja']
  }
}
export function csvTemplate(kind) {
  const t = imports[kind]
  return csv([Object.values(t.fields), t.sample])
}
export function prepareCsv(db, k, text) {
  const format = imports[k]
  ensure(Object.hasOwn(imports, k), 'Unbekannte Tabelle.')
  const { heads, rows } = parseCSV(text)
  const pairs = Object.entries(format.fields)
  ensure(
    heads.length === pairs.length && pairs.every(([, v]) => heads.includes(lower(v))),
    'Spalten gemäß Vorlage verwenden. Erwartet werden ' + pairs.map(([, v]) => v).join(', ') + '.'
  )
  ensure(format.ref || rows.length <= 500, 'Bitte höchstens 500 Einträge je Import verwenden.')
  const seen = new Set(
    db.rows.filter((x) => x.type === k).map((r) => lower(k === 'asset' ? r.title : r.ref))
  )
  const processed = []
  let pass = 0,
    skip = 0
  const yesno = (t) => {
    const c = lower(t)
    ensure(['ja', 'nein', '1', '0', 'true', 'false'].includes(c), 'Als Antwort Ja oder Nein verwenden.')
    return ['ja', '1', 'true'].includes(c)
  }
  for (const [i, row] of rows.entries()) {
    try {
      const record = Object.fromEntries(
        pairs.map(([field, name]) => [field, row[heads.indexOf(lower(name))]])
      )
      const key = lower(format.ref ? record.unit : k === 'asset' ? record.title : record.ref)
      ensure(
        key && !seen.has(key),
        'Leere oder doppelte Kennung beziehungsweise Bezeichnung im Bestand oder in der Datei.'
      )
      seen.add(key)
      if (format.ref) {
        if (k === 'mfa' && !yesno(record.active)) skip++
        else if (yesno(record.pass)) pass++
      } else processed.push(values(schema[k], record))
    } catch (e) {
      throw new Error('Datensatz ' + (i + 1) + ' · ' + e.message)
    }
  }
  if (format.ref) ensure(skip < rows.length, 'Die Datei enthält keine aktiven Einträge.')
  return { processed, pass, skip, fail: rows.length - skip - pass, count: rows.length, kind: k }
}
export function applyCsv(db, k, text) {
  ensure(k === 'asset' || k === 'control', 'Nur Stammdaten lassen sich hier importieren.')
  const { processed } = prepareCsv(db, k, text)
  return processed.map((a) => save(db, k, a, '', { action: 'CSV importiert' }).id)
}
export function proofFromCsv(db, stats, hash) {
  const t = imports[stats.kind]
  const c = db.rows.find((x) => x.type === 'control' && x.ref === t.ref)
  ensure(c && t.ref, 'Bezugskontrolle nicht gefunden.')
  const mark = stats.kind + '-' + hash
  ensure(
    !db.rows.some((x) => x.batch === mark),
    'Diese Auswertung liegt bereits im Bereich oder im Papierkorb.'
  )
  return {
    title: t.title + ' · ' + deDate(day()),
    owner: c.owner || db.scope.owner,
    observed: day(),
    origin: 'CSV-Prüfung · SHA-256 ' + hash,
    result: stats.fail ? 'Abweichung' : 'Positiv',
    note:
      'Lokale Prüfung von ' +
      stats.count +
      (stats.count === 1 ? ' Zeile. ' : ' Zeilen. ') +
      stats.pass +
      ' erfüllt, ' +
      stats.fail +
      ' abweichend, ' +
      stats.skip +
      ' ausgenommen. Einzelwerte werden nicht übernommen.',
    links: [c.id],
    batch: mark
  }
}
export function exportRows(ctx, db, k, rows) {
  const fields = schema[k]
  const labels = fields.map((f) => f.label)
  const extra =
    {
      risk: [
        'Ausgangswert',
        'Ausgangsklasse',
        'Restwert',
        'Restklasse',
        'Schwelle erreicht',
        'Verknüpfte Maßnahmen'
      ],
      control: ['Katalog', 'Wirksam', 'Positive Belege der Prüfung', 'Aktuelle Nachweise', 'Maßnahmen'],
      asset: ['Schutzbedarf'],
      review: ['Kennzahlen bei Erfassung']
    }[k] || []
  const header = [
    'Nummer',
    ...labels,
    ...extra,
    'Bewertung',
    'Verknüpfungen',
    'Prüfende Person',
    'Geprüft am (UTC)',
    'Begründung der Prüfung',
    'Entscheidung der Leitung',
    'Anhang',
    'SHA-256',
    'Geändert (UTC)'
  ]
  const relations = (r, type) =>
    ctx
      .related(r, type)
      .map((x) => showName(x) + ' (' + ctx.status(x) + ')')
      .join(' | ')
  return csv([
    header,
    ...rows.map((r) => {
      let details = []
      if (k === 'risk')
        details = [
          score(r, false),
          priority[band(score(r, false))],
          score(r),
          priority[band(score(r))],
          ctx.elevated(r) ? 'Ja' : 'Nein',
          relations(r, 'task')
        ]
      if (k === 'control')
        details = [
          frameworks[r.source],
          ctx.effective(r) ? 'Ja' : 'Nein',
          ctx.supports(r).map(showName).join(' | '),
          relations(r, 'evidence'),
          relations(r, 'task')
        ]
      if (k === 'asset') details = [protect[maxCIA(r)]]
      if (k === 'review') details = [JSON.stringify(r.snapshot)]
      const f = db.files[r.attachment]
      return [
        r.code,
        ...fields.map((a) => displayField(a, r[a.id])),
        ...details,
        ctx.status(r),
        relationText(ctx, r),
        r.decision?.actor,
        r.decision?.at,
        r.decision?.text,
        r.decision?.escalation,
        f?.name,
        f?.hash,
        r.at
      ]
    })
  ])
}
export function auditRows(ctx) {
  return csv([
    ['Audit', 'Kontrolle', 'Stand', 'Befund', 'Prüfung', 'Geprüft am (UTC)', 'Beobachtung', 'Feststellung'],
    ...ctx.sets.audit.flatMap((a) =>
      ctx.selected(a).map((c) => {
        const t = a.tests[c.id]
        return [
          showName(a),
          showName(c),
          ctx.testState(a, c),
          t?.result,
          t?.actor,
          t?.at,
          t?.text,
          t?.finding ? showName(ctx.by.get(t.finding)) : ''
        ]
      })
    )
  ])
}
function wrap(line) {
  let bytes = 0,
    out = ''
  for (const s of line) {
    const n = utf(s).length
    if (bytes + n > 75) {
      out += '\r\n '
      bytes = 1
    }
    out += s
    bytes += n
  }
  return out
}
export function calendar(ctx, db) {
  const esc = (t) => t.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/[;,]/g, '\\$&')
  const ymd = (t) => t.replaceAll('-', '')
  const stamp = new Date().toISOString().replaceAll(/[-:]/g, '').slice(0, 15) + 'Z'
  const items = [...ctx.dueList, { ...db.scope, id: db.identity, type: 'scope', code: 'ISMS' }]
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//ISMS Studio//Fristen 1.0//DE',
    'CALSCALE:GREGORIAN',
    ...items.flatMap((r) => [
      'BEGIN:VEVENT',
      'UID:' + r.id + '@isms-studio.invalid',
      'DTSTAMP:' + stamp,
      'DTSTART;VALUE=DATE:' + ymd(r.due),
      'SUMMARY:' + esc(showName(r)),
      'DESCRIPTION:' + esc(collection(r.type) + ' · ' + (r.owner || 'Offen')),
      'CLASS:PRIVATE',
      'TRANSP:TRANSPARENT',
      'END:VEVENT'
    ]),
    'END:VCALENDAR',
    ''
  ]
    .map(wrap)
    .join('\r\n')
}
export function issue(db, ids, to, due, sign = false) {
  ensure(safeString(to, 90) && to.trim(), 'Empfangende Stelle angeben.', 'to')
  ensure(isoDate(due) && due >= day(), 'Ein heutiges oder künftiges Datum wählen.', 'due')
  ensure(
    ids.length > 0 && ids.length <= 100 && new Set(ids).size === ids.length,
    'Eine bis 100 Fragen auswählen.'
  )
  const controls = ids.map((id) => current(db, id))
  ensure(
    controls.every((c) => c?.type === 'control' && !c.deleted && c.applies !== 'Nein'),
    'Kontrollauswahl ist nicht mehr aktuell.'
  )
  const q = {
    id: uid(),
    due,
    to: to.trim(),
    items: controls.map((c) => ({ id: c.id, v: c.v, ref: c.ref, title: c.title, question: c.question })),
    state: 'Offen',
    ...(sign && { sign: true })
  }
  ensure(db.requests.length < 300, 'Maximal 300 Fragebögen pro Arbeitsbereich.')
  db.requests.push(q)
  event(db, db.scope, 'Fragebogen erstellt · ' + q.to)
  return q
}
export function checkReturn(db, p) {
  ensure(
    plain(p) && p.format === 'isms-antwort-1' && isId(p.id) && Array.isArray(p.answers),
    'Keine passende Antwortdatei.'
  )
  const q = db.requests.find((x) => x.id === p.id)
  ensure(q, 'Für diese Antwort ist in diesem Arbeitsbereich kein Fragebogen angelegt.')
  ensure(q.state === 'Offen', 'Der Fragebogen ist bereits abgeschlossen oder zurückgezogen.')
  ensure(
    safeString(p.by, 90) && p.by.trim() && isoDate(p.date) && p.date <= day(),
    'Absender oder Antwortdatum fehlen oder liegen in der Zukunft.'
  )
  ensure(q.items.length === p.answers.length, 'Unvollständige Antwort.')
  return q.items.map((item, i) => {
    const a = p.answers[i]
    ensure(
      plain(a) &&
        item.id === a.id &&
        item.v === a.v &&
        ['Ja', 'Nein', 'Unklar'].includes(a.reply) &&
        safeString(a.text, 2400) &&
        a.text.trim(),
      'Antwort zu ' + item.ref + ' ist unvollständig.'
    )
    const r = current(db, item.id)
    ensure(r && !r.deleted, 'Kontrolle im Papierkorb. Bitte wiederherstellen und abgleichen.')
    return { r, question: item.question, reply: a.reply, text: a.text, changed: r.v !== item.v }
  })
}
const changedNote = 'Kontrolle seit Versand geändert. Erneut abgleichen.\n'
// Was aus einer Antwort in den Nachweis übergeht. Später dient es zum Vergleich mit dem Unterschriebenen.
const proofFrom = (db, q, p, { question, reply, text }, changed) => ({
  observed: p.date,
  // Der Name stammt vom Absender. Wo Unterschriften im Spiel sind, steht er deshalb als Angabe am Ende.
  origin:
    'Selbstauskunft · ' +
    (usesSignature(db, q)
      ? q.id.slice(0, 8) + ' · Angegebener Name ' + quote(p.by)
      : p.by + ' · ' + q.id.slice(0, 8)),
  result: changed || reply === 'Unklar' ? 'Ungeklärt' : reply === 'Ja' ? 'Positiv' : 'Abweichung',
  note: (changed ? changedNote : '') + question.slice(0, 2000) + '\n\n' + reply + ' · ' + text
})
// Zur Anzeige eines Nachweises aus einer Antwort. Eigener Wortlaut und Angaben des Absenders getrennt,
// nach einer Bearbeitung oder in älterer Form steht das ganze Feld als fremde Angabe da.
export function proofParts(db, r) {
  const q = db.requests.find((x) => x.sources?.includes(r.id))
  if (!q) return {}
  const whole = 'Enthält Angaben des Absenders'
  const from = 'Selbstauskunft · ' + q.id.slice(0, 8),
    by = from + ' · Angegebener Name „'
  const question = q.items[q.sources.indexOf(r.id)].question.slice(0, 2000) + '\n\n',
    own = [question, changedNote + question].find((t) => r.note.startsWith(t)) ?? '',
    reply = own && /^(Ja|Nein|Unklar) · /.exec(r.note.slice(own.length))
  return {
    origin:
      r.origin.startsWith(by) && r.origin.endsWith('“')
        ? [from, 'Angegebener Name', r.origin.slice(by.length, -1)]
        : ['', whole, r.origin],
    note: reply
      ? [own + reply[1], 'Text aus der Antwortdatei', r.note.slice(own.length + reply[0].length)]
      : ['', whole, r.note]
  }
}
export function takeReturn(db, p, due, box) {
  ensure(isoDate(due) && due >= day(), 'Eine Gültigkeit ab heute angeben.', 'due')
  const rows = checkReturn(db, p),
    q = db.requests.find((x) => x.id === p.id)
  if (box) q.answer = box
  const ids = rows.map(
    (row) =>
      save(
        db,
        'evidence',
        {
          title: ('Rückmeldung · ' + row.r.ref + ' · ' + q.to).slice(0, 148),
          owner: row.r.owner || db.scope.owner,
          due,
          ...proofFrom(db, q, p, row, row.changed),
          links: [row.r.id]
        },
        '',
        { action: 'Antwort eingelesen' }
      ).id
  )
  q.state = 'Eingegangen'
  q.sources = ids
  const mark = usesSignature(db, q) ? signatureMark(answerState(db, q)) : ''
  event(db, db.scope, ('Antwort erhalten' + mark + ' · ' + q.to).slice(0, 250))
  return ids
}
// Ergebnis zu einer übernommenen Antwort, am Fragebogen und mit r an einem ihrer Nachweise.
export function returnNote(db, q, r) {
  if (q?.state !== 'Eingegangen') return null
  const found = answerState(db, q)
  let more = ''
  if (r && found.value) {
    const j = q.sources.indexOf(r.id),
      item = q.items[j],
      row = { ...found.value.answers?.[j], question: item.question }
    found.covers =
      r.links.includes(item.id) &&
      !r.attachment &&
      [false, true].some((changed) =>
        Object.entries(proofFrom(db, q, found.value, row, changed)).every(
          ([k, v]) => r[k] === String(v).trim()
        )
      )
    more = found.covers
      ? ' Dieser Nachweis gibt die unterschriebene Antwort unverändert wieder.'
      : ' Dieser Nachweis gibt die unterschriebene Antwort nicht mehr unverändert wieder.'
  }
  return answerNote(db, q, found, found.value?.by, more)
}
export function proofNote(db, r) {
  const q = db.requests.find((x) => x.sources?.includes(r.id))
  const note = returnNote(db, q, r)
  return note && { ...note, text: 'Antwort zum Fragebogen ' + q.id.slice(0, 8) + ' · ' + note.text }
}
