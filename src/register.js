import { titles, types, priority, kinds, nameOf, showName, taskStates, collection } from './schema.js'

import { byTitle, byDue, score, done, terms, deDate, deTime } from './rules.js'
import {
  e,
  i,
  button,
  b,
  ib,
  pill,
  attr,
  aria,
  hr,
  line,
  tileIcon,
  priorityChip,
  notice,
  empty,
  seg,
  sizeBadge,
  person,
  dateOf,
  select,
  txtInput,
  pager,
  pageCount,
  searchBody,
  options,
  stateChip,
  riskChip,
  nice,
  hint,
  foreign,
  logAction,
  logNames
} from './ui.js'
import { reveal } from './input.js'
import { titleBar, heatmap, quick } from './dashboard.js'
const specials = {
  open: 'Offen oder in Arbeit',
  late: 'Überfällig',
  soon: 'Nächste 30 Tage',
  high: 'Ab Risikoschwelle',
  noProof: 'Ohne bestätigten Beleg',
  out: 'Ausgenommen',
  applies: 'Anwendbar',
  unseen: 'Anwendbarkeit offen',
  working: 'Wirksam',
  verify: 'Prüfung offen',
  todo: 'Umsetzung offen',
  active: 'Gültig und positiv'
}
export const scopes = [
  ['soa', 'SoA'],
  ['annex', 'Anhang A'],
  ['iso', 'Kapitel'],
  ['bsig', 'BSIG'],
  ['own', 'Eigene'],
  ['all', 'Alle']
]
export const filters = () => ({
  q: '',
  which: '',
  owner: '',
  group: '',
  source: 'soa',
  sort: 'default',
  state: '',
  p: 0
})
export function inCollection(ctx, r, source) {
  return source === 'soa' ? ['annex', 'own'].includes(r.source) : source === 'all' || r.source === source
}
function special(ctx, r, key) {
  if (!key) return true
  if (key.startsWith('grid:')) {
    const [, rest, y, x] = key.split(':')
    return (
      (rest === '1' ? r.remainingL : r.likelihood) === y && (rest === '1' ? r.remainingI : r.impact) === x
    )
  }
  switch (key) {
    case 'high':
      return ctx.elevated(r)
    case 'open':
      return !done(r)
    case 'late':
      return ctx.late(r)
    case 'soon':
      return ctx.soon(r)
    case 'noProof':
      return !ctx.proofs(r).length && r.applies === 'Ja'
    case 'out':
      return r.applies === 'Nein'
    case 'applies':
      return r.applies === 'Ja'
    case 'unseen':
      return r.applies === 'Offen'
    case 'working':
      return ctx.effective(r)
    case 'verify':
      return r.status === 'Umgesetzt' && !ctx.effective(r)
    case 'todo':
      return r.applies === 'Ja' && r.status !== 'Umgesetzt'
    case 'active':
      return ctx.status(r) === 'Bestätigt' && r.result === 'Positiv'
  }
  return true
}
const sourceOf = (s, ctx) =>
  s.page === 'control' ? ctx.sets.control.filter((r) => inCollection(ctx, r, s.f.source)) : ctx.sets[s.page]
export function filtered(s, ctx) {
  const f = s.f,
    k = s.page
  const results = sourceOf(s, ctx).filter(
    (r) =>
      special(ctx, r, f.which) &&
      (!f.owner || (r.owner || '–') === f.owner) &&
      (!f.state || ctx.status(r) === f.state) &&
      (!f.group || (r.group || r.priority) === f.group) &&
      terms(searchBody(r), f.q)
  )
  return results.sort((a, b) => {
    switch (f.sort) {
      case 'abc':
        return byTitle(a.title, b.title)
      case 'due':
        return byDue(a, b)
      case 'score':
        return score(b) - score(a)
      case 'created':
        return b.created.localeCompare(a.created)
      case 'changed':
        return b.at.localeCompare(a.at)
      case 'owner':
        return byTitle(a.owner || '–', b.owner || '–')
      case 'status':
        return byTitle(ctx.status(a), ctx.status(b))
      case 'priority':
        return priority.indexOf(b.priority) - priority.indexOf(a.priority) || byDue(a, b)
    }
    if (k === 'risk') return score(b) - score(a) || byDue(a, b)
    if (k === 'control') return byTitle(a.ref, b.ref)
    return Number(done(a)) - Number(done(b)) || byDue(a, b)
  })
}
function filterStrip(s, ctx, rows) {
  const f = s.f,
    k = s.page,
    all = sourceOf(s, ctx)
  const distinct = (fn) => [...new Set(all.map(fn).filter(Boolean))].sort(byTitle)
  const owners = distinct((r) => r.owner || '–'),
    groups = distinct((r) => r.group || r.priority),
    states = distinct(ctx.status)
  const choices = ['late', 'soon']
  if (k === 'control') choices.push('unseen', 'out', 'applies', 'working', 'todo', 'verify', 'noProof')
  if (k === 'risk') choices.push('high')
  if (k === 'evidence') choices.push('active')
  if (['task', 'incident', 'audit', 'finding'].includes(k)) choices.unshift('open')
  const sorts = [
    ['default', k === 'control' ? 'Kennung' : k === 'risk' ? 'Restrisiko' : 'Offene zuerst'],
    ['abc', 'Titel A–Z'],
    ['due', 'Früheste Frist'],
    ['owner', 'Zuständigkeit'],
    ['status', 'Status'],
    ['changed', 'Zuletzt geändert'],
    ['created', 'Neueste zuerst']
  ]
  if (all.some((r) => r.priority)) sorts.push(['priority', 'Dringlichkeit'])
  const option = (name, label, opts) => {
    // Bleibt die letzte Person oder der letzte Status nicht erhalten, ist der aktive Filter weiter sichtbar.
    const selected = f[name]
    const keep = selected && !opts.some((x) => (Array.isArray(x) ? x[0] : x) === selected)
    return select(
      label,
      name,
      [['', label], ...opts, ...(keep ? [[selected, selected + ' · 0 Treffer']] : [])],
      selected
    )
  }
  const grid = f.which.startsWith('grid:')
  const gridInfo = grid ? f.which.split(':') : []
  const clear = Object.keys(f).some((key) => key !== 'p' && key !== 'source' && f[key] !== filters()[key])
  return `<div class="filter-strip register-filters${s.filterOpen ? ' expanded' : ''}">${txtInput('q', 'Suchen', f.q)}${b('more-filters', 'Filter', 'list-filter', '', 'filter-toggle' + (clear ? ' on' : ''), attr('aria-expanded', !!s.filterOpen))}${option('which', 'Alle Fälle', [...choices.map((x) => [x, specials[x]]), ...(grid ? [[f.which, 'Matrixauswahl']] : [])])}
 ${states.length || f.state ? option('state', 'Alle Status', states) : ''}
 ${groups.length || f.group ? option('group', k === 'control' ? 'Alle Gruppen' : all[0]?.priority ? 'Alle Stufen' : 'Alle Arten', groups) : ''}
 ${option('owner', 'Zuständigkeit', owners)}
 ${select('Sortieren nach', 'sort', sorts, f.sort)}
 ${clear ? ib('reset', 'Filter zurücksetzen', 'rotate-ccw', '', 'soft') : ''}</div>
 <div class="filter-meta"><span role="status">${rows.length} von ${all.length}${grid ? ' · ' + (gridInfo[1] === '1' ? 'Rest' : 'Ausgang') + 'wert ' + gridInfo[2] * gridInfo[3] + ' · Eintritt ' + gridInfo[2] + ' × Schaden ' + gridInfo[3] : ''}</span>
 ${b('csv', 'CSV', 'file-down', k, 'flat text', aria('CSV · Gefilterte Liste exportieren') + (rows.length ? '' : ' disabled'))}</div>`
}
function summary(ctx, r) {
  switch (r.type) {
    case 'risk':
      return `<span class="values"><span class="point">${score(r, false)}</span>${i('arrow-right', 13)}${riskChip(score(r))}</span>`
    case 'control':
      return r.applies === 'Ja'
        ? ctx.proofs(r).length + ' bestätigt'
        : r.applies === 'Nein'
          ? 'Ausgenommen'
          : '–'
    case 'task':
    case 'vendor':
    case 'incident':
      return priorityChip(r.priority)
    case 'objective':
      return e(nice(r.actual) + ' / ' + nice(r.target) + ' ' + r.unit)
    case 'evidence':
      return e(r.result)
    case 'policy':
      return 'Version ' + e(r.edition)
    case 'audit':
      return (
        ctx.selected(r).filter((c) => ctx.tested(r, c)).length + ' / ' + ctx.selected(r).length + ' geprüft'
      )
    case 'review':
      return deDate(r.observed)
    default:
      return e(r.group)
  }
}
const detailName = {
  risk: 'Ausgang → Rest',
  control: 'Belege',
  task: 'Priorität',
  vendor: 'Kritikalität',
  incident: 'Schwere',
  objective: 'Ist / Soll',
  evidence: 'Ergebnis',
  policy: 'Fassung',
  audit: 'Programm',
  review: 'Stichtag',
  finding: 'Einstufung'
}
function table(ctx, k, rows) {
  const second = detailName[k] || 'Art'
  return `<div class="data-grid ${k}-grid" role="group" aria-label="${e(collection(k))}">
 <div class="table-head" aria-hidden="true"><span>${kinds[k][0]}</span><span>${second}</span><span>${k === 'asset' ? 'Schutzbedarf' : 'Status'}</span><span>Verantwortlich</span><span>Termin</span><span></span></div>
 ${rows.map((r) => button('open', `<span class="row-title"><small>${e(nameOf(r))}${k === 'control' ? ' · ' + e(r.group) : ''}</small><strong>${e(r.title)}</strong></span><span class="detail"><span class="sr">${second} </span>${summary(ctx, r)}</span><span class="row-state">${stateChip(ctx, r)}</span><span class="row-owner">${e(r.owner || '–')}</span><span class="row-date">${dateOf(ctx, r)}</span>${i('chevron-right', 16)}`, r.id, 'data-row')).join('')}</div>`
}
export function board(ctx, rows) {
  return `<div class="board">${[...taskStates, 'Erledigt']
    .map((state, j) => {
      const list = rows.filter((r) => (done(r) ? j === 3 : r.status === state))
      return `<section class="lane" data-lane="${j}">${hr(state, sizeBadge(list.length), 'h2')}<div class="lane-body">${
        list
          .map(
            (r) => `<article class="ticket" draggable="${!done(r)}" data-task="${r.id}">
   ${button('open', `<span class="between"><span class="fine">${e(r.code)}</span>${priorityChip(r.priority)}</span><strong>${e(r.title)}</strong><span>${person(r.owner)}</span>${dateOf(ctx, r)}`, r.id, 'ticket-link')}
   ${done(r) ? stateChip(ctx, r) : r.decision?.ok === false ? b('open', 'Zurückgegeben', 'circle-alert', r.id, 'flat text red') : ''}
   ${done(r) ? '' : `<label class="picker"><span class="sr">Status für ${e(showName(r))}</span><select data-task-state="${r.id}" autocomplete="off">${options(taskStates, r.status)}</select>${i('chevron-down', 16)}</label>`}
   </article>`
          )
          .join('') || '<span class="fine">Keine Maßnahmen</span>'
      }</div></section>`
    })
    .join('')}</div>`
}
export function register(s, ctx) {
  const k = s.page,
    f = s.f,
    rows = filtered(s, ctx)
  const action =
    (k === 'control' ? b('issue', 'Fragebogen', 'send') : '') +
    (['control', 'asset', 'evidence'].includes(k)
      ? b('import-csv', k === 'evidence' ? 'Prüfliste auswerten' : 'Import', 'file-up', k)
      : '') +
    (k === 'control' ? b('new', 'Eigene Kontrolle', 'plus', k, 'primary') : quick(k))
  const cover = titleBar(titles[k], kinds[k][4], action)
  const ctl = k === 'control',
    tasks = k === 'task' && s.taskView === 'board'
  const t = ctl ? ctx.stats(sourceOf(s, ctx)) : null
  const choice = ctl
    ? `<div class="source-bar">${seg('source', scopes, f.source, 'Regelwerke', 'wrap')}${ib('meaning', 'Regelwerke und SoA erklärt', 'info')}</div>
 <div class="stats-bar card">${[
   ['applies', 'Anwendbar', t.yes],
   ['out', 'Ausgenommen', t.na],
   ['unseen', 'Ungeklärt', t.unseen],
   ['working', 'Wirksam', t.working]
 ]
   .map(([key, l, n]) =>
     button('toggle-filter', `<strong>${n}</strong>${l}`, key, '', attr('aria-pressed', f.which === key))
   )
   .join('')}</div>`
    : k === 'task'
      ? seg(
          'taskView',
          [
            ['list', 'Liste', 'list'],
            ['board', 'Board', 'columns-3']
          ],
          s.taskView,
          'Darstellung'
        )
      : k === 'risk'
        ? `<div class="between">${b('risk-guide', 'Bewertung und Schwelle ' + ctx.threshold, 'scale', '', 'flat text')}${seg(
            'riskView',
            [
              ['list', 'Liste', 'list'],
              ['grid', 'Matrix', 'grid-2x2']
            ],
            s.riskView,
            'Darstellung'
          )}</div>`
        : ''
  const matrix =
    k === 'risk' && s.riskView === 'grid'
      ? `<section class="matrix-pair">${[false, true].map((res) => `<article class="card panel"><h2>${res ? 'Restrisiko' : 'Ausgangsrisiko'}</h2>${heatmap(ctx, res)}</article>`).join('')}</section>`
      : ''
  const limit = tasks ? 60 : 24,
    p = pageCount(rows.length, f.p, limit)
  const part = rows.slice(p * limit, (p + 1) * limit)
  const nothing = empty(
    !sourceOf(s, ctx).length ? 'Hier gibt es noch keine Einträge' : 'Keine Treffer',
    '',
    sourceOf(s, ctx).length ? b('reset', 'Filter zurücksetzen', 'rotate-ccw') : quick(k)
  )
  return (
    cover +
    choice +
    matrix +
    `<section class="card table-card">${filterStrip(s, ctx, rows)}${!rows.length ? nothing : !tasks ? table(ctx, k, part) : ''}${!tasks ? pager(rows.length, p) : ''}</section>` +
    (tasks && rows.length ? board(ctx, part) + pager(rows.length, p, limit) : '') +
    (ctl
      ? hint(
          'SoA umfasst Anhang A und eigene Kontrollen. Prüffragen sind Arbeitshilfen. Kapitel und BSIG werden getrennt ausgewertet.'
        )
      : '')
  )
}
export function monitor(s, ctx) {
  const alerts = ctx.alerts(),
    f = s.f
  const available = alerts.filter(
    (a) =>
      (!f.state || a.number === +f.state) &&
      (!f.group || f.group === (a.row.type || 'scope')) &&
      terms([a.title, a.text, a.row.title, a.row.owner].join(' '), f.q)
  )
  const p = pageCount(available.length, f.p)
  return (
    titleBar(
      'Prüfmonitor',
      'Aktuelle Hinweise aus den lokalen Einträgen. Jede Regel lässt sich am betroffenen Eintrag nachvollziehen.',
      b('import-csv', 'Prüfliste auswerten', 'file-spreadsheet', 'evidence', 'primary')
    ) +
    `<section class="card"><div class="filter-strip">${txtInput('q', 'Hinweise suchen', f.q)}${select(
      'Dringlichkeit',
      'state',
      [
        ['', 'Alle Stufen'],
        ['3', 'Dringend'],
        ['2', 'Zu klären'],
        ['1', 'Vormerken']
      ],
      f.state
    )}${select('Register', 'group', [['', 'Alle Register'], ...[...new Set(alerts.map((a) => a.row.type || 'scope'))].map((t) => [t, titles[t]])], f.group)}${ib('reset', 'Filter zurücksetzen', 'rotate-ccw')}</div>
 <div class="filter-meta"><span role="status">${available.length} ${available.length === 1 ? 'Hinweis' : 'Hinweise'}</span>${b('show-list', ctx.stats().unseen + (ctx.stats().unseen === 1 ? ' offene SoA-Frage' : ' offene SoA-Fragen'), 'arrow-right', 'control', 'flat text trailing', '', 'unseen')}</div>
 <div class="lines">${
   available
     .slice(24 * p, 24 * p + 24)
     .map((a) =>
       line(ctx, a.row, {
         lead: tileIcon(
           a.number === 3 ? 'triangle-alert' : 'circle-alert',
           ['', 'azure', 'gold', 'peach'][a.number]
         ),
         bottom: e(a.title + ' · ' + a.text),
         label: a.row.title + ' · ' + a.title + ' · ' + a.text,
         tail: pill(
           ['', 'Vormerken', 'Zu klären', 'Dringend'][a.number],
           ['', 'info', 'warn', 'bad'][a.number]
         ),
         id: a.row.id || 'scope'
       })
     )
     .join('') || empty('Keine Hinweise in dieser Auswahl', '')
 } </div>${pager(available.length, p)}</section>` +
    hint(
      'Der Monitor nutzt Fälligkeiten, Belege und Geltungsbereich. Externe Systeme werden nicht abgefragt. Für einzelne Prüfungen lassen sich CSV-Berichte lokal auswerten.'
    )
  )
}
export function historyView(s, ctx, db, bin) {
  const f = s.f
  const rows = (
    bin ? db.rows.filter((r) => r.deleted).sort((a, b) => b.deleted.localeCompare(a.deleted)) : db.log
  ).filter(
    (r) => (!f.group || r.type === f.group) && terms([r.code, r.title, r.actor, r.action].join(' '), f.q)
  )
  const p = pageCount(rows.length, f.p)
  return (
    titleBar(
      bin ? 'Papierkorb' : 'Verlauf',
      bin
        ? 'Wiederhergestellte Einträge durchlaufen die Prüfung erneut.'
        : 'Die letzten 2.500 Ereignisse und bis zu 400 vorherige Fassungen. Die Liste ist lokal und kein manipulationssicheres Protokoll.'
    ) +
    `<section class="card"><div class="filter-strip">${txtInput('q', 'Einträge suchen', f.q)}${select('Register', 'group', [['', 'Alle Register'], ...[...types, ...(bin ? [] : ['scope'])].map((t) => [t, titles[t]])], f.group)}</div><div class="lines">${
      rows
        .slice(p * 24, (p + 1) * 24)
        .map((r) =>
          line(ctx, r, {
            action: bin ? 'open' : 'event',
            bottom:
              (bin ? 'Entfernt' : logAction(r)) +
              ' · ' +
              e(deTime(bin ? r.deleted : r.at)) +
              (bin ? '' : logNames(r)),
            label: reveal(
              r.title +
                ' · ' +
                (bin ? 'Wiederherstellen' : r.action) +
                ' · ' +
                deTime(bin ? r.deleted : r.at)
            ),
            tail: pill(r.code || 'ISMS')
          })
        )
        .join('') || empty(bin ? 'Papierkorb leer' : 'Keine Treffer', '')
    }</div>${pager(rows.length, p)}</section>`
  )
}
export function requests(s, ctx, db) {
  const qs = [...db.requests].reverse()
  return (
    titleBar(
      'Fragebögen',
      'Prüffragen als HTML-Datei weitergeben und die Antworten als ungeprüfte Nachweise einlesen.',
      b('receive', 'Antwort einlesen', 'file-up') + b('issue', 'Fragen auswählen', 'plus', '', 'primary')
    ) +
    `<section class="card listpanel">${hr('Ausgaben', sizeBadge(qs.length), 'h2')}<div class="lines">${qs.map((q) => button('questionnaire', tileIcon('send') + `<span class="line-main">${foreign('Gesendet an', q.to)}<small>${q.id.slice(0, 8)} · ${q.items.length} ${q.items.length === 1 ? 'Frage' : 'Fragen'} · ${deDate(q.due)}</small></span>${pill(q.state, q.state === 'Eingegangen' ? 'good' : q.state === 'Offen' ? 'info' : 'plain')}${i('chevron-right', 16)}`, q.id, 'line')).join('') || empty('Noch kein Fragebogen', 'Die empfangende Stelle benötigt nur einen Browser. Ihre Antworten schickt sie als Datei über einen vereinbarten Weg zurück.', '', 'send')}</div></section>` +
    notice(
      'Die Datei enthält die gewählten Kennungen, Titel und Fragen sowie den Rückgabetermin. Namen der Empfangenden, Antworten anderer Stellen und Anhänge bleiben im Arbeitsbereich. Die Fragen sind im Klartext. Für vertrauliche Antworten die geschützte Ausgabe wählen und die Passphrase separat austauschen.',
      'blue',
      'file-text'
    )
  )
}
