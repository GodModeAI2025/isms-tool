import { types, priority, protect, acceptLabel, showName } from './schema.js'
import { cross } from './catalog.js'

export const now = () => new Date().toISOString()
export const day = (dt = new Date()) =>
  [
    dt.getFullYear(),
    String(dt.getMonth() + 1).padStart(2, '0'),
    String(dt.getDate()).padStart(2, '0')
  ].join('-')
export const atDay = (date, offset = 0) =>
  new Date(Date.parse(date + 'T00:00:00Z') + offset * 86400000).toISOString().slice(0, 10)
export const days = (n) => atDay(day(), n)
export function months(date, offset) {
  const d = new Date(date + 'T00:00:00Z'),
    max = new Date(d)
  max.setUTCMonth(d.getUTCMonth() + Number(offset) + 1, 0)
  d.setUTCMonth(d.getUTCMonth() + Number(offset), Math.min(d.getUTCDate(), max.getUTCDate()))
  return d.toISOString().slice(0, 10)
}
export const byTitle = (a, b) => a.localeCompare(b, 'de', { numeric: true, sensitivity: 'base' })
export const byDue = (a, b) =>
  byTitle(a.due || '9999-12-31', b.due || '9999-12-31') || byTitle(a.code || a.title, b.code || b.title)
export const isoDate = (t) =>
  typeof t === 'string' &&
  /^[1-9]\d{3}-[01]\d-[0-3]\d$/.test(t) &&
  !Number.isNaN(Date.parse(t)) &&
  atDay(t) === t
export const deDate = (t) =>
  t ? t.slice(0, 10).split('-').reverse().join('.') + (t.length > 10 ? ' · ' + t.slice(11, 16) : '') : '–'
const clock = new Intl.DateTimeFormat('de-DE', { dateStyle: 'medium', timeStyle: 'short' })
export const deTime = (t) => (t ? clock.format(new Date(t)) : '–')
export const lower = (s) =>
  String(s ?? '')
    .trim()
    .normalize('NFC')
    .toLocaleLowerCase('de')
export const terms = (s, q) =>
  !q ||
  lower(q)
    .split(/\s+/)
    .every((t) => lower(s).includes(t))
export const score = (r, residual = true) =>
  residual ? r.remainingL * r.remainingI : r.likelihood * r.impact
export const band = (n) => (n >= 15 ? 3 : n >= 10 ? 2 : n >= 5 ? 1 : 0)
export const tones = ['good', 'mid', 'warn', 'bad']
export const maxCIA = (r) =>
  Math.max(...[r.privacy, r.integrity, r.availability].map((k) => protect.indexOf(k)))
export const goalMet = (r) =>
  r.op === 'Mindestens' ? Number(r.actual) >= Number(r.target) : Number(r.actual) <= Number(r.target)
export const proofActive = (e, date) =>
  e.type === 'evidence' && !e.deleted && e.observed <= date && e.due >= date
export const ok = (r) => r?.decision?.ok === true
export const done = (r) => ['task', 'incident', 'audit', 'finding'].includes(r.type) && ok(r)
export const applicable = (r) => r.type !== 'control' || r.applies !== 'Nein'
export function inspect(db, date = day()) {
  const by = new Map(db.rows.map((r) => [r.id, r])),
    live = db.rows.filter((r) => !r.deleted)
  const sets = Object.fromEntries(types.map((t) => [t, []])),
    refs = new Map(),
    edges = new Map()
  for (const r of live) {
    sets[r.type].push(r)
    edges.set(r.id, new Set())
    if (r.type === 'control') refs.set(r.ref, r)
  }
  for (const r of live)
    for (const id of r.links)
      if (edges.has(id)) {
        edges.get(r.id).add(by.get(id))
        edges.get(id).add(r)
      }
  const related = (r, type) => [...(edges.get(r.id) || [])].filter((x) => !type || x.type === type)
  const proofs = (r) =>
    related(r, 'evidence').filter((e) => proofActive(e, date) && ok(e) && e.result === 'Positiv')
  const failed = (r) =>
    related(r, 'evidence').some(
      (e) => proofActive(e, date) && e.result === 'Abweichung' && e.decision?.ok !== false
    )
  const supports = (r) =>
    proofs(r).filter((e) => r.decision?.proofs?.some((p) => p.id === e.id && p.v === e.v))
  const topics = (r) =>
    [
      ...new Set([
        ...(Object.hasOwn(cross, r.ref) ? cross[r.ref] : []),
        ...Object.keys(cross).filter((k) => cross[k].includes(r.ref))
      ])
    ]
      .map((ref) => refs.get(ref))
      .filter(Boolean)
  const late = (r) => applicable(r) && !done(r) && !!r.due && r.due < date
  const soon = (r) => applicable(r) && !done(r) && !!r.due && r.due >= date && r.due <= atDay(date, 30)
  const effective = (r) =>
    r.type === 'control' &&
    ok(r) &&
    r.applies === 'Ja' &&
    r.status === 'Umgesetzt' &&
    !late(r) &&
    !failed(r) &&
    supports(r).length > 0
  const dueList = live.filter((r) => applicable(r) && r.due && !done(r)).sort(byDue)
  const threshold = +db.scope.threshold
  const elevated = (r) => score(r) >= threshold
  function status(r) {
    if (r.deleted) return 'Im Papierkorb'
    if (r.type === 'control') {
      if (r.applies === 'Nein') return 'Ausgenommen'
      if (r.applies === 'Offen') return 'Ungeklärt'
      if (failed(r)) return 'Abweichung'
      if (effective(r)) return 'Wirksam'
      if (ok(r)) return 'Erneut prüfen'
    }
    if (r.type === 'evidence') {
      if (late(r)) return 'Abgelaufen'
      if (r.result === 'Abweichung' && ok(r)) return 'Abweichung'
      if (r.result === 'Ungeklärt' && ok(r)) return 'Ungeklärt'
    }
    if (r.type === 'objective') return goalMet(r) ? 'Erreicht' : 'Unter Plan'
    if (r.type === 'asset') return protect[maxCIA(r)]
    if (r.decision?.ok === false) return 'Zurückgegeben'
    if (ok(r)) {
      if (!done(r) && late(r)) return 'Erneut prüfen'
      if (r.type === 'risk' && elevated(r) && !r.decision.escalation) return 'Erneut prüfen'
      return acceptLabel[r.type]
    }
    return (
      r.status ||
      {
        audit: 'Geplant',
        policy: 'Entwurf',
        risk: 'Zu entscheiden',
        evidence: 'Ungeprüft',
        review: 'Entwurf'
      }[r.type] ||
      'Offen'
    )
  }
  function tone(r) {
    const s = status(r)
    if (['Abweichung', 'Abgelaufen', 'Zurückgegeben', 'Unter Plan', 'Sehr hoch'].includes(s)) return 'bad'
    if (late(r) || s === 'Erneut prüfen' || s === 'Hoch') return 'warn'
    if (['Ungeklärt', 'Ausgenommen', 'Offen', 'Entwurf', 'Normal'].includes(s)) return 'plain'
    if (ok(r) || s === 'Erreicht') return 'good'
    return 'info'
  }
  function testState(audit, c) {
    const entry = audit.tests?.[c.id]
    if (!entry) return 'Offen'
    if (entry.v !== c.v) return 'Geändert'
    return entry.result === 'Nicht geprüft' ? 'Offen' : 'Aktuell'
  }
  const tested = (audit, c) => testState(audit, c) === 'Aktuell'
  const selected = (r) => r.links.map((id) => by.get(id)).filter((c) => c?.type === 'control' && !c.deleted)
  function block(r) {
    if (r.deleted) return 'Der Eintrag liegt im Papierkorb.'
    if (late(r) && !['incident', 'task', 'audit', 'finding'].includes(r.type))
      return 'Der Prüftermin ist verstrichen. Bitte den Stand aktualisieren.'
    switch (r.type) {
      case 'control':
        if (r.applies !== 'Ja' || r.status !== 'Umgesetzt')
          return 'Die Kontrolle muss als anwendbar und umgesetzt bewertet sein.'
        if (failed(r))
          return 'Ein aktueller Nachweis weist eine Abweichung aus. Zuerst klären und dokumentieren.'
        if (!proofs(r).length) return 'Ein bestätigter, positiver und aktuell gültiger Nachweis fehlt.'
        break
      case 'evidence':
        if (r.observed > date) return 'Das Beobachtungsdatum liegt in der Zukunft.'
        if (r.result === 'Ungeklärt') return 'Zuerst das Ergebnis des Nachweises klären.'
        break
      case 'task':
        if (r.status !== 'Zur Prüfung' || !r.result?.trim())
          return 'Ergebnis ergänzen und die Maßnahme auf „Zur Prüfung“ setzen.'
        break
      case 'vendor':
        if (r.contract === 'Offen' || !r.note?.trim())
          return 'Sicherheitsvereinbarung beurteilen und Schutzvorgaben dokumentieren.'
        break
      case 'incident':
        if (['Zu prüfen', 'Meldung nötig'].includes(r.notify) || !r.reason || !r.result)
          return 'Meldungen klären, Entscheidung und Lehren festhalten.'
        break
      case 'audit':
        if (r.start > date) return 'Das Audit hat noch nicht begonnen.'
        if (!selected(r).length) return 'Mindestens eine Kontrolle für das Audit auswählen.'
        if (selected(r).some((c) => !tested(r, c)))
          return 'Jede ausgewählte Kontrolle in ihrer aktuellen Fassung prüfen.'
        if (!r.result) return 'Die Schlussfolgerung im Audit ergänzen.'
        break
      case 'finding':
        if (!r.result || !r.reason) return 'Ursache, Korrektur und Wirksamkeit dokumentieren.'
        break
      case 'policy':
        if (/\[[^\]\n]*ergänzen\.?\]/i.test(r.note)) return 'Platzhalter der Vorlage ausfüllen.'
    }
    return ''
  }
  const soa = sets.control.filter((r) => ['annex', 'own'].includes(r.source))
  function stats(rows = soa) {
    const yes = rows.filter((r) => r.applies === 'Ja'),
      na = rows.filter((r) => r.applies === 'Nein').length
    const working = yes.filter(effective).length,
      done = yes.filter((r) => r.status === 'Umgesetzt').length
    return { all: rows.length, yes: yes.length, na, unseen: rows.length - yes.length - na, working, done }
  }
  const metrics = () => ({
    ...stats(),
    risks: sets.risk.length,
    high: sets.risk.filter(elevated).length,
    open: sets.task.filter((r) => !done(r)).length,
    late: sets.task.filter(late).length,
    outdated: sets.evidence.filter(late).length,
    findings: sets.finding.filter((r) => !done(r)).length,
    incidents: sets.incident.filter((r) => !done(r)).length,
    goals: sets.objective.filter(goalMet).length,
    totalGoals: sets.objective.length
  })
  function alerts() {
    const list = []
    function add(row, number, title, text) {
      list.push({ row, number, title, text })
    }
    if (db.scope.due < date)
      add(db.scope, 2, 'Geltungsbereich prüfen', 'Grenzen und Verantwortlichkeiten bestätigen.')
    for (const r of live) {
      if (!applicable(r) || done(r)) continue
      const missing = r.type === 'control' && r.applies === 'Offen'
      if (late(r))
        add(
          r,
          r.type === 'incident' || r.type === 'task' ? 3 : 2,
          r.type === 'evidence' ? 'Nachweis abgelaufen' : 'Termin überschritten',
          'Seit ' + deDate(r.due) + ' fällig.'
        )
      else if (soon(r)) add(r, 1, 'Innerhalb von 30 Tagen', 'Termin am ' + deDate(r.due) + '.')
      if (r.type === 'incident' && ['Zu prüfen', 'Meldung nötig'].includes(r.notify))
        add(r, 3, 'Meldung klären', 'Zuständigkeiten und Fristen im Einzelfall prüfen.')
      if (r.type === 'risk') {
        if (elevated(r) && status(r) !== 'Akzeptiert')
          add(
            r,
            3,
            'Erhöhtes Restrisiko',
            'Restwert ' + score(r) + ' erreicht die Schwelle ' + threshold + '.'
          )
        if (r.treatment !== 'Akzeptieren' && !related(r, 'task').length && !ok(r))
          add(r, 2, 'Behandlung ohne Maßnahme', 'Die Planung in eine konkrete Aufgabe überführen.')
      }
      if (r.type === 'control' && !missing) {
        if (failed(r)) add(r, 3, 'Abweichung im Beleg', 'Ein aktueller Beleg meldet eine Abweichung.')
        else if (r.status === 'Umgesetzt' && !proofs(r).length)
          add(r, 2, 'Nachweis fehlt', 'Positiven Beleg verknüpfen und bestätigen.')
        else if (r.status === 'Umgesetzt' && !effective(r))
          add(r, 1, 'Wirksamkeit prüfen', 'Stand und Nachweise gemeinsam bewerten.')
      }
      if (r.type === 'objective' && !goalMet(r))
        add(r, 2, 'Ziel verfehlt', r.measure + ' · ' + r.actual + ' statt ' + r.target + ' ' + r.unit)
      if (r.type === 'vendor' && r.contract === 'Offen' && priority.indexOf(r.priority) > 1)
        add(r, 2, 'Vereinbarung offen', 'Anforderungen an den Dienst abstimmen.')
      if (r.type === 'asset' && maxCIA(r) === 2 && !related(r, 'risk').length)
        add(r, 2, 'Risikoanalyse fehlt', 'Sehr hoher Schutzbedarf ohne verknüpftes Risiko.')
      if (r.decision?.ok === false) add(r, 2, 'Rückgabe bearbeiten', r.decision.text)
    }
    return list.sort((a, b) => b.number - a.number || byDue(a.row, b.row))
  }
  return {
    date,
    by,
    refs,
    live,
    sets,
    related,
    proofs,
    failed,
    supports,
    topics,
    late,
    soon,
    effective,
    dueList,
    threshold,
    elevated,
    status,
    tone,
    tested,
    testState,
    selected,
    block,
    soa,
    stats,
    metrics,
    alerts
  }
}
export const relationText = (ctx, r) => ctx.related(r).map(showName).join(' | ')
