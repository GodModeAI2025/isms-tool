import { symbols, showName, nameOf, displayField, priority } from './schema.js'

import { deDate, deTime, band, tones } from './rules.js'
import { reveal } from './input.js'
export const e = (s) =>
  String(s ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
export const i = (name, size = 18) =>
  name
    ? `<svg class="icon" width="${size}" height="${size}" viewBox="0 0 ${name === 'github' ? '16 16' : '24 24'}" aria-hidden="true" focusable="false" ${name === 'github' ? 'fill="currentColor"' : 'fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"'}>${ICON_SET[name] || ''}</svg>`
    : ''
export const brand = () =>
  `<div class="brand"><img width="34" height="34" alt="" src="${LOGO}"><span>ISMS Studio</span></div>`
export const repo = () =>
  `<a class="btn iconbtn flat repo" href="https://github.com/GodModeAI2025/isms-tool" rel="noopener noreferrer" target="_blank" aria-label="Projekt auf GitHub · öffnet neuen Tab" title="Projekt auf GitHub">${i('github', 20)}</a>`
export const attr = (name, value) => ` ${name}="${e(value)}"`
export const aria = (t) => attr('aria-label', t)
export const button = (act, html, id = '', cls = '', extra = '', x = '') =>
  `<button type="button" class="btn ${cls}" data-act="${act}"${id !== '' ? attr('data-id', id) : ''}${x !== '' ? attr('data-x', x) : ''} ${extra}>${html}</button>`
export const b = (act, label, icon = '', id = '', cls = '', extra = '', x = '') =>
  button(act, i(icon) + (label ? '<span>' + e(label) + '</span>' : ''), id, cls, extra, x)
export const ib = (act, label, icon, id = '', cls = 'flat', extra = '', x = '') =>
  button(act, i(icon, 19), id, 'iconbtn ' + cls, aria(label) + attr('title', label) + extra, x)
export const sizeBadge = (n) => `<span class="counter">${n}</span>`
export const pill = (text, tone = 'plain', dot = false) =>
  `<span class="pill ${tone}">${dot ? '<span class="dot"></span>' : ''}${e(text)}</span>`
export const stateChip = (ctx, r) => pill(ctx.status(r), ctx.tone(r), true)
export const priorityChip = (n) => pill(n, tones[priority.indexOf(n)])
export const riskChip = (n) => pill(n + ' · ' + priority[band(n)], tones[band(n)])
export const tileIcon = (icon, tone = 'iris', n = 19) =>
  `<span class="tile-icon ${tone}">${i(icon, n)}</span>`
export const notice = (html, tone = 'blue', icon = 'info') =>
  `<div class="notice ${tone}">${i(icon, 18)}<div>${html}</div></div>`
export const hint = (t) => '<p class="hint">' + e(t) + '</p>'
export const actionRow = (...list) => `<div class="actions">${list.join('')}</div>`
export const empty = (title, text, action = '', symbol = 'inbox') =>
  `<div class="empty">${tileIcon(symbol, 'plain', 24)}<h3>${e(title)}</h3>${text ? hint(text) : ''}${action}</div>`
export const headRow = (html, tail = '', el = 'h3') =>
  `<div class="between"><${el}>${html}</${el}>${tail}</div>`
export const hr = (txt, tail, el) => headRow(e(txt), tail, el)
export const linkEntry = (r, cls = 'flat text') => b('open', showName(r), symbols[r.type], r.id, cls)
export const pairs = (items) =>
  `<dl class="facts">${items.map(([t, h, wide]) => `<div${wide ? ' class="wide"' : ''}><dt>${e(t)}</dt><dd>${h || '–'}</dd></div>`).join('')}</dl>`
export const pre = (t) => `<span class="pre">${e(t)}</span>`
// Namen, Dateinamen und Antworten aus fremder Hand. Beschriftung und Rahmen trennen sie vom Text der App.
export const bdi = (t, lines) => `<bdi>${e(reveal(t, lines))}</bdi>`
export const foreign = (label, t, lines) =>
  `<span class="foreign">${label ? `<small>${e(label)}</small>` : ''}${bdi(t, lines)}</span>`
// Im Verlauf folgt auf die Aktion der App oft ein eingetragener Name, etwa der eines Schlüssels.
export const logAction = (l) => bdi(l.action.split(' · ', 1)[0])
export const logNames = ({ action, actor }) =>
  (action.includes(' · ') ? foreign('Angabe zum Ereignis', action.slice(action.indexOf(' · ') + 3)) : '') +
  (actor ? foreign('Prüfende Person', actor) : '')
export const pct = (n, total) => (total ? Math.round((100 * n) / total) + ' %' : '–')
export const nice = (n) => Number(n).toLocaleString('de-DE', { maximumFractionDigits: 6 })
export const who = (x) =>
  (x || '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => [...w][0])
    .join('')
    .toLocaleUpperCase('de')
export const person = (x) =>
  x
    ? `<span class="person"><span class="avatar" aria-hidden="true">${e(who(x))}</span>${e(x)}</span>`
    : 'Offen'
export const dateOf = (ctx, r, relative = false) => {
  if (!r.due) return '–'
  const label = relative && r.due === ctx.date ? 'Heute' : deDate(r.due)
  return `<span class="date ${ctx.late(r) ? 'red' : ''}">${ctx.late(r) ? i('clock', 14) : ''}${e(label)}</span>`
}
export function line(ctx, r, options = {}) {
  const { bottom, tail, lead, cls = '', label = showName(r), action = 'open', id = r.id } = options
  return button(
    action,
    `${lead ?? tileIcon(symbols[r.type], 'plain', 17)}<span class="line-main"><strong>${e(r.title)}</strong><small>${bottom ?? [nameOf(r), r.owner].filter(Boolean).map(e).join(' · ')}</small></span>${tail ?? dateOf(ctx, r, true)}${bottom !== undefined && r.code && !String(bottom).includes(nameOf(r)) ? '<span class="sr">' + e(nameOf(r)) + '</span>' : ''}${i('chevron-right', 16)}`,
    id,
    'line ' + cls,
    attr('title', label)
  )
}
export const options = (pairs, v) =>
  pairs
    .map((a) => {
      const [key, title] = Array.isArray(a) ? a : [a, a]
      return `<option value="${e(key)}"${String(v) === String(key) ? ' selected' : ''}>${e(title)}</option>`
    })
    .join('')
export const select = (label, key, opts, value, cls = '') =>
  `<label class="picker ${cls}"><span class="sr">${e(label)}</span><select data-filter="${key}" autocomplete="off">${options(opts, value)}</select>${i('chevron-down', 15)}</label>`
export const seg = (key, values, v, label, cls = '') =>
  `<div class="seg ${cls}" role="group"${aria(label)}>${values.map(([id, text, ic]) => b('switch', text, ic, id, '', attr('aria-pressed', String(v) === String(id)), key)).join('')}</div>`
export function describe(r, f) {
  const v = r[f.id]
  if (!v) return '–'
  if (f.type === 'date' || f.type === 'datetime-local') return deDate(v)
  if (f.type === 'number') return nice(v)
  return displayField(f, v)
}
export const fullName = (r) => [nameOf(r), r.title, r.owner].filter(Boolean).join(' · ')
export const searchBody = (r) =>
  [
    r.code,
    r.ref,
    r.title,
    r.question,
    r.owner,
    r.note,
    r.process,
    r.plan,
    r.reason,
    r.service,
    r.place,
    r.result,
    r.origin,
    r.group,
    r.measure
  ].join(' ')
export const stamp = (r) => `<span class="fine">${e(nameOf(r))} · ${e(deTime(r.at))}</span>`
export const metricNames = {
  all: 'Kontrollen der SoA',
  yes: 'Anwendbar',
  na: 'Ausgenommen',
  unseen: 'Ungeklärt',
  done: 'Umgesetzt',
  working: 'Wirksam',
  risks: 'Risiken',
  high: 'Ab Schwelle',
  open: 'Offene Maßnahmen',
  late: 'Überfällige Maßnahmen',
  outdated: 'Abgelaufene Belege',
  findings: 'Offene Feststellungen',
  incidents: 'Offene Vorfälle',
  goals: 'Erreichte Ziele',
  totalGoals: 'Alle Ziele'
}
export const metricList = (v) => pairs(Object.entries(metricNames).map(([k, label]) => [label, e(v[k])]))
export const formError = '<div class="error" role="alert" hidden></div>'
export const submit = (label, icon = 'check', cls = 'primary') =>
  `<button type="submit" class="btn ${cls}">${i(icon)}<span>${e(label)}</span></button>`
export const submitBar = (label, icon = 'check', left = '', cls = 'primary') =>
  `<footer class="buttons">${left}${b('cancel', 'Abbrechen', '', '', 'flat')}${submit(label, icon, cls)}</footer>`
export function fieldView(f, v = '', opts = {}) {
  const { type, id, label, required, max, rows } = f,
    key = (opts.prefix || 'input-') + id
  // Firefox legt Textfelder und Auswahllisten sonst lesbar in seiner Sitzungsdatei ab. Dafür zählt nur das
  // Attribut am Feld selbst, nicht das am Formular.
  const a =
    attr('id', key) +
    attr('name', id) +
    (required ? ' required' : '') +
    (max ? ' maxlength="' + max + '"' : '') +
    (opts.locked ? ' readonly' : '') +
    (opts.auto ? ' autofocus' : '') +
    (opts.extra || ' autocomplete="off"')
  let child
  if (type === 'choice') child = `<select${a}>${options(f.values, v)}</select>`
  else if (type === 'memo') child = `<textarea${a} rows="${rows || 3}">${e(v)}</textarea>`
  else
    child = `<input${a} type="${type === 'person' || type === 'number' ? 'text' : type || 'text'}"${type === 'person' ? ' list="team-names"' : type === 'number' ? ' inputmode="decimal"' : ''} value="${e(v)}">`
  return `<div class="field ${type === 'memo' || opts.wide ? 'wide' : ''}" data-field="${id}"><label for="${key}">${e(label)}${required ? '<span class="required" aria-hidden="true"> *</span>' : ''}</label>${child}${opts.after || ''}</div>`
}
export const ftext = (id, label, v = '', max = 90, required = true, extra = {}) =>
  fieldView({ id, label, max, type: 'text', required }, v, extra)
export const fmemo = (id, label, v = '', max = 3000, required = true, rows = 3, extra = {}) =>
  fieldView({ id, label, max, type: 'memo', required, rows }, v, extra)
export const fdate = (id, label, v = '', extra = {}) =>
  fieldView({ id, label, type: 'date', required: true }, v, extra)
export const fselect = (id, label, values, v = '', opts) =>
  fieldView({ id, label, type: 'choice', values }, v, opts)
export const checkBox = (id, label, active = false) =>
  `<label class="check"><input type="checkbox" name="${id}" ${active ? 'checked' : ''}><span>${e(label)}</span></label>`
export function fileInput(label, accept, id = 'file', required = true) {
  return `<label class="field wide"><span>${e(label)}${required ? ' *' : ''}</span><input type="file" name="${id}" accept="${e(accept)}"${required ? ' required' : ''}></label>`
}
export const passFields = (repeat = true) =>
  fieldView(
    {
      id: 'pass',
      label: repeat ? 'Neue Passphrase' : 'Passphrase',
      type: 'password',
      max: 256,
      required: true
    },
    '',
    {
      wide: true,
      extra: repeat ? ' autocomplete="new-password"' : ' autocomplete="current-password"',
      after: repeat
        ? hint('Mindestens 12 Zeichen. Ohne die Passphrase gibt es keine Wiederherstellung.')
        : ''
    }
  ) +
  (repeat
    ? fieldView(
        { id: 'repeat', label: 'Passphrase wiederholen', type: 'password', max: 256, required: true },
        '',
        { wide: true, extra: ' autocomplete="new-password"' }
      )
    : '')
export function pager(n, p, limit = 24) {
  const pages = Math.ceil(n / limit)
  if (pages < 2) return ''
  return `<nav class="pager" aria-label="Seiten">${ib('page', 'Vorherige Seite', 'chevron-left', String(p - 1), 'soft', p ? '' : ' disabled')}<span>${p + 1} von ${pages}</span>${ib('page', 'Nächste Seite', 'chevron-right', String(p + 1), 'soft', p + 1 < pages ? '' : ' disabled')}</nav>`
}
export const pageCount = (n, p, size = 24) =>
  Math.min(Math.max(0, Math.ceil(n / size) - 1), Math.max(p || 0, 0))
export const txtInput = (name, placeholder = 'Einträge filtern', value = '') =>
  `<label class="filter-text">${i('search', 17)}<input type="search" data-filter="${name}" placeholder="${e(placeholder)}"${aria(placeholder)} value="${e(value)}" autocomplete="off"></label>`
