import { titles, kinds, symbols, priority, likelihood, impact, navigation } from './schema.js'

import { byDue, band, done } from './rules.js'
import {
  e,
  i,
  brand,
  repo,
  button,
  b,
  ib,
  attr,
  aria,
  line,
  pct,
  tileIcon,
  notice,
  empty,
  actionRow,
  seg,
  person,
  dateOf
} from './ui.js'

export const quick = (k) => b('new', kinds[k][0] + ' anlegen', 'plus', k, 'primary')
export const help = () => ib('help', 'Hilfe, Datenschutz und Lizenzen', 'circle-help')
export const browserTest = () => ib('browser', 'Browser testen', 'monitor-check')
const deskNav = (s, ctx) => {
  const late = ctx.sets.task.filter(ctx.late).length
  return navigation
    .map(
      ([group, items]) =>
        `<section class="nav-group">${group ? '<h2>' + group + '</h2>' : ''}${items.map((key) => button('nav', i(symbols[key], 18) + `<span>${titles[key]}</span>` + (key === 'task' && late ? `<span class="num" aria-label="${late} überfällig">${late}</span>` : ''), key, 'nav-item', s.page === key ? ' aria-current="page"' : '')).join('')}</section>`
    )
    .join('')
}
export function navMobile(s, ctx) {
  return `<nav class="full-nav" aria-label="Bereiche">${deskNav(s, ctx)}${actionRow(b('areas', 'Bereiche', 'folder-open'), b('browser', 'Browser testen', 'monitor-check'), repo(), help())}</nav>`
}
export function frame(s, ctx, db, body, stored, pq = false) {
  const demo = db.demo
  const nav = deskNav(s, ctx)
  const tabs = ['home', 'risk', 'task', 'control', 'more']
  const status = !stored ? 'Nur im Arbeitsspeicher' : demo ? 'Beispieldaten' : 'Lokal gespeichert'
  const toggle = button(
    'areas',
    `${tileIcon(demo ? 'layers' : 'lock-keyhole', 'iris', 17)}<span class="space-title"><strong>${e(db.scope.title)}</strong> <small>${demo ? 'Beispieldaten' : pq ? 'ML-KEM-768' : 'Geschützt'}</small></span><span class="sr">Arbeitsbereich wechseln</span>${i('chevrons-up-down', 16)}`,
    '',
    'space',
    attr('title', db.scope.title + ' · Arbeitsbereich wechseln')
  )
  const top = `<header class="top">
  <div class="top-left">
    ${ib('sidebar', s.thin ? 'Seitenleiste einblenden' : 'Seitenleiste ausblenden', 'panel-left', '', 'flat desktop')}
    <div class="mobile">${brand()}</div>
    ${button('search', i('search', 17) + '<span>Durchsuchen</span><kbd>⌘ K</kbd>', '', 'global-search', aria('Durchsuchen ⌘ K · alternativ Strg und K'))}
  </div>
  <div class="top-right">
   ${button('areas', i(!stored ? 'circle-alert' : demo ? 'circle-play' : 'circle-check', 15) + `<span>${status}</span>`, '', 'flat status ' + (demo ? 'sample' : 'stored'), attr('title', status + ' · Arbeitsbereiche'))}
   ${demo ? b('create-area', 'Eigener Bereich', 'plus', '', 'small desktop') : ib('lock', 'Bereich sperren', 'lock-keyhole')}
   <span class="desktop divider"></span>${browserTest()}${repo()}${help()}
  </div>
 </header>`
  return `<a class="skip" href="#main">Zum Inhalt</a><div class="app${s.thin ? ' thin' : ''}">
  <aside class="sidebar" aria-label="Seitenleiste"><div class="side-head">${brand()}${toggle}</div><nav aria-label="Hauptnavigation" class="side-nav">${nav}</nav><div class="side-foot">${button('backup', i('file-lock', 17) + '<span>Sicherung erstellen</span>', '', 'flat', attr('title', 'Verschlüsselte Sicherung erstellen'))}</div></aside>
  <div class="surface">${top}<main id="main" tabindex="-1">
  <div class="workspace-mobile">${toggle}${demo ? b('create-area', 'Eigener Bereich', 'plus', '', 'small') : ''}</div>
  ${!stored ? notice('Browser-Speicher fehlt. Beim Schließen gehen alle Änderungen verloren. Bitte eine Sicherung erstellen.', 'danger') : ''}
  ${s.draftCount ? notice(button('drafts', e(s.draftCount === 1 ? '1 Entwurf wiederherstellen' : s.draftCount + ' Entwürfe anzeigen') + i('arrow-right', 16), '', 'flat text'), 'blue', 'history') : ''}
  ${body}
  </main></div>
  <nav class="bottom" aria-label="Schnellzugriff">${tabs.map((key) => button(key === 'more' ? 'more' : 'nav', i(symbols[key] || 'menu', 21) + '<span>' + (titles[key] || 'Mehr') + '</span>', key, '', key === s.page || (key === 'more' && !tabs.includes(s.page)) ? ' aria-current="page"' : '')).join('')}</nav>
  <datalist id="team-names">${[...new Set([db.scope.owner, ...db.scope.team.split('\n'), ...ctx.live.map((r) => r.owner)].filter(Boolean))].map((x) => '<option value="' + e(x) + '"></option>').join('')}</datalist>
 </div>`
}
export function titleBar(label, subtitle, actions = '', eyebrow = '') {
  return `<section class="page-head"><div class="page-copy">${eyebrow ? '<div class="eyebrow">' + e(eyebrow) + '</div>' : ''}<h1 tabindex="-1">${e(label)}</h1>${subtitle ? '<p>' + e(subtitle) + '</p>' : ''}</div><div class="actions">${actions}</div></section>`
}
function metric(title, value, sub, icon, tone, id, mode) {
  return button(
    'show-list',
    `<span class="metric-head">${tileIcon(icon, tone, 19)}<span>${e(title)}</span></span><strong>${value}</strong><span class="metric-sub">${sub}</span>${i('arrow-up-right', 16)}`,
    id,
    'metric card',
    '',
    mode
  )
}
export function metrics(ctx) {
  const m = ctx.metrics(),
    d = m.all - m.unseen
  const audits = ctx.sets.audit.filter((r) => !done(r)).length
  const important = (n, str) =>
    n ? '<em class="red">' + n + ' ' + str + '</em>' : '<em class="green">Keine ' + str + '</em>'
  return `<section class="metrics" aria-label="Kennzahlen">
 ${metric('Kontrollen wirksam', m.working + '<small> / ' + m.yes + '</small>', d + ' von ' + m.all + ' bewertet', 'shield-check', 'iris', 'control', 'applies')}
 ${metric('Risiken', m.risks, important(m.high, 'mit Restwert ab ' + ctx.threshold), 'chart-no-axes-combined', 'peach', 'risk', '')}
 ${metric('Maßnahmen offen', m.open, m.late ? '<em class="red">' + m.late + ' überfällig</em>' : '<em class="green">Alle im Zeitplan</em>', 'square-check-big', 'teal', 'task', 'open')}
 ${metric('Audits offen', audits, m.findings + ' offene ' + (m.findings === 1 ? 'Feststellung' : 'Feststellungen'), 'clipboard-list', 'azure', 'audit', 'open')}
 </section>`
}
export function heatmap(ctx, residual = true) {
  const rows = ctx.sets.risk
  const grid = [5, 4, 3, 2, 1]
    .map((y) => {
      return (
        `<span class="axis tick">${y}</span>` +
        [1, 2, 3, 4, 5]
          .map((x) => {
            const n = rows.filter(
              (r) =>
                +r[residual ? 'remainingL' : 'likelihood'] === y &&
                +r[residual ? 'remainingI' : 'impact'] === x
            ).length
            const text = `${n} ${n === 1 ? 'Risiko' : 'Risiken'} · Eintritt ${y} (${likelihood[y - 1]}), Schaden ${x} (${impact[x - 1]}), Wert ${x * y}`
            const cls = 'cell level' + band(x * y)
            return n
              ? button(
                  'show-list',
                  String(n),
                  'risk',
                  cls,
                  aria(text) + attr('title', text),
                  'grid:' + Number(residual) + ':' + y + ':' + x
                )
              : `<span class="${cls} zero" title="${e(text)}" aria-hidden="true"></span>`
          })
          .join('')
      )
    })
    .join('')
  return `<div class="matrix">
 <div class="matrix-body"><span class="axis y-title">Eintritt</span>
 <div class="cells">${grid}<span></span>${[1, 2, 3, 4, 5].map((n) => '<span class="axis">' + n + '</span>').join('')}</div>
 </div><span class="axis x-title">Schaden</span></div>
 <div class="heat-key">${priority.map((t, n) => `<span><i class="swatch level${n}"></i>${t}</span>`).join('')}</div>`
}
export function ring(ctx) {
  const { yes, working, done } = ctx.stats()
  const parts = [
    [working, 'Wirksam', 'working', '--accent'],
    [done - working, 'Prüfung offen', 'verify', '--sky'],
    [yes - done, 'Umsetzung offen', 'todo', '--mist']
  ]
  let from = 0
  const pieces = parts
    .map(([n, , , color]) => {
      if (!n) return ''
      const arc = (n / yes) * 100,
        res = `<circle cx="100" cy="100" r="83" pathLength="100" stroke="var(${color})" stroke-width="23" stroke-dasharray="${arc === 100 ? 100 : Math.max(0.15, arc - 0.54)} 101" stroke-dashoffset="${-from}" />`
      from += arc
      return res
    })
    .join('')
  const graph = `<svg viewBox="0 0 200 200" aria-hidden="true" fill="none"><circle cx="100" cy="100" r="83" stroke="var(--track)" stroke-width="23"/>${pieces}</svg><span><strong>${pct(working, yes)}</strong><small>wirksam</small></span>`
  return `<div class="donut-wrap">${button('show-list', graph, 'control', 'donut', aria(pct(working, yes) + ' wirksam · ' + working + ' von ' + yes + ' anwendbaren Kontrollen'), 'applies')}<div class="legends">${parts.map(([n, t, mode, color]) => button('show-list', `<span class="dot" style="background:var(${color})"></span><span>${t}</span><b>${n}</b>`, 'control', 'legend', '', mode)).join('')}</div></div>`
}
export function home(s, ctx, db) {
  const m = ctx.metrics()
  const act =
    b('nav', 'Berichte', 'chart-column', 'reports', '') + b('choose-new', 'Neu', 'plus', '', 'primary')
  const dt = new Intl.DateTimeFormat('de-DE', { dateStyle: 'full' }).format(new Date())
  const header = titleBar('Übersicht', '', act, dt)
  const intro =
    !db.demo && !ctx.sets.asset.length
      ? notice(
          '<strong>Mit dem Geltungsbereich beginnen</strong><p>Lege danach das erste Asset an, bewerte ein Risiko und verknüpfe eine Maßnahme.</p>' +
            actionRow(
              b('nav', 'Rahmen prüfen', 'settings-2', 'scope', 'small'),
              b('new', 'Asset anlegen', 'plus', 'asset', 'small primary')
            ),
          'blue',
          'shield-check'
        )
      : ''
  const controls = `<article class="card panel controls-card"><div class="panel-head"><div><h2>Stand der Kontrollen</h2><p>Anwendbare Kontrollen der SoA</p></div>${ib('meaning', 'Wie wird die Wirksamkeit berechnet?', 'info')}</div>
 ${ring(ctx)}
 <div class="ring-base">${b('show-list', m.unseen + ' ungeklärt', '', 'control', 'flat text', '', 'unseen')}<span>·</span>${b('show-list', m.na + ' ausgenommen', '', 'control', 'flat text', '', 'out')}${ib('show-list', 'Anwendbarkeit öffnen', 'arrow-right', 'control', 'flat', '', 'soa')}</div></article>`
  const risks = `<article class="card panel matrix-card"><div class="panel-head"><div><h2>Risikomatrix</h2><p>${m.risks} ${m.risks === 1 ? 'Szenario' : 'Szenarien'}</p></div>${seg(
    'matrix',
    [
      ['before', 'Vorher'],
      ['after', 'Restrisiko']
    ],
    s.matrix,
    'Bewertungszeitpunkt'
  )}</div>${heatmap(ctx, s.matrix !== 'before')}</article>`
  const tasks = ctx.sets.task.filter((r) => !done(r)).sort(byDue)
  const issues = ctx.alerts().filter((a) => a.number > 1 && a.row.type !== 'task')
  const next = `<article class="card listpanel"><div class="panel-head"><h2>Fällige Maßnahmen</h2>${b('show-list', 'Alle ansehen', 'arrow-right', 'task', 'flat text trailing', '', 'open')}</div><div class="lines">${
    tasks
      .slice(0, 5)
      .map((r) =>
        line(ctx, r, {
          lead: tileIcon('square-check-big', r.priority === 'Kritisch' ? 'peach' : 'plain', 17),
          bottom: person(r.owner),
          tail: dateOf(ctx, r, true)
        })
      )
      .join('') || empty('Keine offenen Maßnahmen', '', b('new', 'Maßnahme anlegen', 'plus', 'task'))
  }</div></article>`
  const alerts = `<article class="card listpanel"><div class="panel-head"><h2>Prüfhinweise</h2>${b('nav', 'Prüfmonitor', 'arrow-right', 'checks', 'flat text trailing')}</div><div class="lines">${
    issues
      .slice(0, 5)
      .map((x) =>
        line(ctx, x.row, {
          id: x.row.id || 'scope',
          lead: tileIcon(
            x.number === 3 ? 'triangle-alert' : 'circle-alert',
            x.number === 3 ? 'peach' : 'gold',
            18
          ),
          bottom: e(x.title),
          tail: '',
          label: x.title + ' · ' + x.row.title
        })
      )
      .join('') || empty('Keine dringenden Hinweise', 'Prüftermine und Regeln im Monitor ansehen.')
  }</div></article>`
  return (
    header +
    intro +
    metrics(ctx) +
    `<div class="dashboard">${controls}${risks}${next}${alerts}</div><p class="footnote">${db.demo ? 'Fiktive Beispieldaten · Für eigene Daten einen geschützten Bereich anlegen.' : 'Die Übersicht beruht auf den Angaben in diesem Bereich. Sie ist keine Zertifizierung.'}</p>`
  )
}
