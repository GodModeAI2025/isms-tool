import {
  symbols,
  nameOf,
  showName,
  signLabels,
  acceptLabel,
  linkTypes,
  mustLink,
  schema,
  defaults,
  workspaceFields,
  singular,
  collection
} from './schema.js'
import { frameworks } from './catalog.js'
import { auditResults } from './model.js'
import { score, ok, done, day, days, deDate, deTime, terms } from './rules.js'
import { fileAccept, bytes } from './vault.js'
import { decisionNote } from './signed.js'
import { proofNote, proofParts } from './exchange.js'
import { signDetails, signResult } from './protection.js'
import {
  e,
  i,
  button,
  b,
  hr,
  pre,
  foreign,
  logAction,
  logNames,
  aria,
  notice,
  actionRow,
  pill,
  fieldView,
  fmemo,
  fselect,
  fileInput,
  checkBox,
  stamp,
  line,
  pairs,
  describe,
  stateChip,
  linkEntry,
  fullName,
  options,
  riskChip,
  sizeBadge,
  metricList,
  hint
} from './ui.js'

export const editDefaults = (db, k, base = {}) => {
  const d = k === 'scope' ? workspaceFields : schema[k]
  const values = defaults(d)
  if ('due' in values)
    values.due = days(
      k === 'incident'
        ? 1
        : k === 'task' || k === 'audit' || k === 'finding'
          ? 14
          : k === 'policy'
            ? 365
            : 90
    )
  if ('start' in values) values.start = day()
  if ('edition' in values) values.edition = '1.0'
  if ('observed' in values) {
    const t = new Date()
    values.observed = k === 'incident' ? day() + 'T' + t.toTimeString().slice(0, 5) : day()
  }
  if ('owner' in values) values.owner = db?.scope.owner || ''
  if (k === 'control') values.group = 'Eigene Kontrollen'
  return { ...values, links: [], ...base }
}
function teamField(label, value) {
  return fieldView({ id: 'actor', label, type: 'person', required: true, max: 90 }, value, { wide: true })
}
export function riskValues(v, ctx) {
  return `<div class="risk-pair"><div><small>Ausgangswert</small>${riskChip(score(v, false))}</div>${i('arrow-right')}<div><small>Restrisiko</small>${riskChip(score(v))}</div></div>${score(v) >= ctx.threshold ? notice('Ab ' + ctx.threshold + ' braucht die Annahme eine zweite Person und eine Entscheidung der Leitung.', 'amber', 'triangle-alert') : ''}`
}
export function pickLinks(ctx, k, selected = [], omit = '', q = '', group = '', mode = 'link') {
  const answer = mode === 'issue'
  const keys = answer ? ['control'] : linkTypes[k]
  const choices = keys
    .flatMap((t) => ctx.sets[t])
    .filter((r) => r.id !== omit && (!answer || r.applies !== 'Nein'))
  const remaining = choices.filter(
    (r) =>
      !selected.includes(r.id) &&
      (!group || r.type === group) &&
      terms([fullName(r), r.group, r.question].join(' '), q)
  )
  const included = selected.map((id) => ctx.by.get(id)).filter((r) => r && !r.deleted)
  const chips = included
    .map((r) =>
      button(
        'unlink',
        e(showName(r)) + i('x', 15),
        r.id,
        'chip',
        aria('Auswahl entfernen · ' + showName(r))
      )
    )
    .join('')
  const groupChoice = answer
    ? ''
    : `<label class="picker"><span class="sr">Register einschränken</span><select id="link-kind" autocomplete="off">${options([['', 'Alle Register'], ...keys.map((t) => [t, collection(t)])], group)}</select>${i('chevron-down', 16)}</label>`
  return `<div id="link-list" class="link-list"><div class="chips">${chips}</div><div class="link-filters"><label class="filter-text">${i('search', 16)}<input type="search" id="link-search" value="${e(q)}" placeholder="Titel oder Kennung" aria-label="Auswahl durchsuchen"></label>${groupChoice}</div>
 <div class="picks">${remaining.map((r) => button('link', i(symbols[r.type], 16) + '<span>' + e(showName(r)) + '</span>' + i('plus', 15), r.id, 'flat pick', aria('Auswählen · ' + showName(r)))).join('') || hint('Keine weiteren Treffer.')}</div>
 <div class="between"><span role="status" class="fine">${included.length} ausgewählt · ${remaining.length} verfügbar</span>${answer && remaining.length ? b('pick-visible', 'Treffer hinzufügen', 'plus', '', 'small', '', '') : ''}</div></div>`
}
export function workspaceForm(scope, prefix = 'input-', minimal = false) {
  return `<div class="fields">${workspaceFields
    .filter((f) => !minimal || ['title', 'owner', 'scope', 'due'].includes(f.id))
    .map((f) => fieldView(f, scope[f.id], { prefix, wide: f.id === 'unit' }))
    .join('')}</div>`
}
export function editor(k, ctx, db, values, id) {
  if (k === 'scope') return hint('Pflichtfelder sind mit * gekennzeichnet.') + workspaceForm(values)
  const r = id ? ctx.by.get(id) : null
  const fixed = r?.type === 'control' && r.source !== 'own'
  const base =
    k === 'risk'
      ? ['likelihood', 'remainingL']
      : k === 'asset'
        ? ['privacy']
        : k === 'control'
          ? ['applies']
          : k === 'incident'
            ? ['notify']
            : k === 'objective'
              ? ['measure']
              : []
  const insert = (f) => {
    let before = ''
    if (base.includes(f.id))
      before = `<h3 class="wide section-label">${{ likelihood: 'Vor der Behandlung', remainingL: 'Nach der Behandlung', privacy: 'Schutzbedarf', applies: 'Einordnung', notify: 'Meldewege', measure: 'Erfolgskriterium' }[f.id]}</h3>`
    if (k === 'policy' && f.id === 'note')
      before += `<div class="wide between"><span class="fine">Eigene Vorlagen</span>${b('template', 'Vorlage einsetzen', 'file-text', '', 'small')}</div>`
    if (k === 'evidence' && f.id === 'result')
      before += hint(
        'Eine Abweichung setzt die zugehörigen Wirksamkeitsbewertungen aus. Ein zurückgegebener Nachweis zählt nicht mit.'
      )
    const lock = !!fixed && ['title', 'question', 'ref', 'group'].includes(f.id)
    if (lock) return `<input type="hidden" name="${f.id}" value="${e(values[f.id])}">`
    const full = ['title', 'service', 'origin', 'process', 'question', 'measure', 'contact'].includes(f.id)
    const info =
      f.id === 'team'
        ? hint('Je Zeile ein Name.')
        : k === 'control' && f.id === 'note'
          ? hint(
              'Bei Ja und Nein erforderlich. Anwendbare Kontrollen benötigen Verantwortliche und einen Prüftermin.'
            )
          : k === 'control' && f.id === 'process'
            ? hint('Bei „Umgesetzt“ erforderlich.')
            : k === 'task' && f.id === 'result'
              ? hint('Für den Status „Zur Prüfung“ erforderlich.')
              : ''
    let after = ''
    if (k === 'risk' && f.id === 'remainingI')
      after = `<div class="wide" id="risk-values" aria-live="polite">${riskValues(values, ctx)}</div>`
    if (k === 'objective' && f.id === 'actual')
      after = `<p class="hint wide" role="status" id="objective-status"></p>`
    return before + fieldView(f, values[f.id], { wide: full, after: info }) + after
  }
  const links = mustLink[k]
  const attachment = r?.attachment ? db.files[r.attachment] : null
  const doc = ['evidence', 'policy'].includes(k)
  const prevDecision = r?.decision
    ? notice(
        'Bei einer inhaltlichen Änderung ist eine neue Prüfung nötig. Der bisherige Vermerk bleibt im Verlauf.',
        'amber',
        'history'
      )
    : ''
  const recurrence = r && db.rows.find((x) => x.previous === r.id)
  return (
    prevDecision +
    (recurrence
      ? notice('Die Folgemaßnahme ' + e(recurrence.code) + ' wurde bereits erzeugt und bleibt unverändert.')
      : '') +
    (fixed
      ? notice('<strong>' + e(showName(r)) + '</strong>' + hint(r.question), 'blue', 'shield-check')
      : '') +
    hint('Pflichtfelder sind mit * gekennzeichnet.') +
    `<div class="fields">${schema[k].map(insert).join('')}</div>` +
    (k === 'review'
      ? r
        ? checkBox('snapshot', 'Kennzahlen mit dem heutigen Stand aktualisieren')
        : notice('Beim Speichern wird der aktuelle Stand der Kennzahlen festgehalten.')
      : '') +
    (doc
      ? `<section class="subblock"><h3>Anhang</h3>${attachment ? foreign('Dateiname', attachment.name) + hint(bytes(attachment.size)) + checkBox('noFile', 'Bisherigen Anhang aus dieser Fassung entfernen') : ''}${fileInput(attachment ? 'Anhang ersetzen' : 'Datei wählen', fileAccept, 'attachment', false)}${hint('Bis 8 MB je Datei und 24 MB pro Bereich einschließlich des Verlaufs. Internen Quellenverweis eintragen, wenn die Datei im geschützten Originalsystem bleiben soll. Anhänge werden erst beim Speichern übernommen.')}</section>`
      : '') +
    `<section class="subblock">${hr('Verknüpfungen')}${links ? hint('Mindestens ein ' + singular(links) + ' auswählen.') : hint('Verbindungen sind an beiden Einträgen sichtbar.')}${pickLinks(ctx, k, values.links, id, '', links || '')}</section>`
  )
}
export function signForm(r, ctx, signing) {
  const blocker = ctx.block(r)
  const elevated = r.type === 'risk' && ctx.elevated(r)
  return `<p><strong>${e(showName(r))}</strong></p>${blocker ? notice(e(blocker), 'amber', 'triangle-alert') : ''}
 ${r.type === 'control' ? hint('Aktuelle bestätigte Belege · ' + (ctx.proofs(r).map(nameOf).join(', ') || 'keine')) : ''}
 ${r.type === 'evidence' ? notice('Prüfergebnis des Nachweises · <b>' + e(r.result) + '</b>') : ''}
 ${r.type === 'risk' ? riskValues(r, ctx) : ''}
 ${r.type === 'task' && +r.interval ? notice('Nach dem ersten Abschluss entsteht eine neue Maßnahme mit dem gewählten Abstand.') : ''}
 ${r.type === 'audit' && ctx.selected(r).some((c) => r.tests[c.id]?.result === 'Nicht geprüft') ? notice('Es gibt als „Nicht geprüft“ dokumentierte Fragen. Die Einschränkung bleibt im Bericht sichtbar.', 'amber') : ''}
 <div class="fields">${fselect('answer', 'Entscheidung', [...(blocker ? [] : [['yes', acceptLabel[r.type]]]), ['no', 'Zur Überarbeitung zurückgeben']], blocker ? 'no' : 'yes', { wide: true })}
 ${teamField('Prüfende Person', '')}
 ${fmemo('text', 'Begründung')}
 ${elevated ? fmemo('escalation', 'Zusätzliche Entscheidung der Leitung bei Annahme', '', 600, false) : ''}</div>
 ${hint(`Der Vermerk dient der internen Dokumentation. ${signing ? 'Ohne Unterschrift sind Namen' : 'Namen sind'} Selbstauskünfte ohne Identitätsprüfung oder elektronische Signatur.`)}${signing ? signDetails('Entscheidung unterschreiben') : ''}`
}
export function auditForm(a, c) {
  const last = a.tests[c.id]
  return (
    '<h3>' +
    e(showName(c)) +
    '</h3>' +
    hint(c.question) +
    hint('Umsetzung · ' + (c.process || 'Noch nicht beschrieben')) +
    fselect('result', 'Ergebnis', auditResults, last?.result || 'Nicht geprüft') +
    teamField('Prüfende Person', last?.actor || a.owner) +
    fmemo('text', 'Beobachtung oder Grund', last?.text || '') +
    notice(
      '„Nicht geprüft“ hält den Prüfpunkt und das Audit offen. Eine Abweichung wird als Feststellung verknüpft oder neu angelegt. Die Nachprüfung erfolgt getrennt.'
    )
  )
}
function program(r, ctx) {
  const list = ctx.selected(r)
  const n = list.filter((c) => ctx.tested(r, c)).length
  return `<section class="subblock">${hr('Prüfprogramm', sizeBadge(n + ' / ' + list.length))}${r.start > ctx.date ? hint('Prüfung ab ' + deDate(r.start) + ' möglich.') : ''}${
    list
      .map((c) => {
        const t = r.tests[c.id]
        return `<div class="question"><strong>${e(showName(c))}</strong>${hint(c.question)}
  ${t ? pill(t.result, t.result === 'Abweichung' ? 'bad' : t.result === 'Bestanden' ? 'good' : 'plain') + foreign('Beobachtung', t.text, true) + foreign('Prüfende Person', t.actor) + hint(deTime(t.at)) + (ctx.testState(r, c) === 'Geändert' ? pill('Kontrolle geändert', 'warn') : '') + (t.finding ? linkEntry(ctx.by.get(t.finding)) : '') : ''}
  ${actionRow(b('open', 'Zur Kontrolle', 'arrow-right', c.id, 'small'), !ok(r) && r.start <= ctx.date ? b('examine', t ? 'Erneut prüfen' : 'Prüfen', 'clipboard-check', r.id, 'small primary', aria((t ? 'Erneut prüfen' : 'Prüfen') + ' · ' + showName(c)), c.id) : '')}</div>`
      })
      .join('') || hint('Über „Bearbeiten“ Kontrollen für das Audit auswählen.')
  }</section>`
}
export function historyLines(db, id) {
  return (
    db.log
      .filter((l) => l.subject === id)
      .map((l) =>
        button(
          'event',
          i('history', 16) +
            `<span class="line-main"><strong>${logAction(l)}</strong><small>${e(deTime(l.at))}</small>${logNames(l)}</span>${i('chevron-right', 16)}`,
          l.id,
          'line'
        )
      )
      .join('') || hint('Keine Ereignisse im gespeicherten Zeitraum.')
  )
}
export function fieldDetails(r, parts = {}) {
  const fields = r.type ? schema[r.type] : workspaceFields
  return pairs(
    fields
      .filter((f) => f.id !== 'title' && r[f.id])
      .map((f) => [
        f.label,
        parts[f.id]
          ? (parts[f.id][0] && pre(parts[f.id][0])) + foreign(parts[f.id][1], parts[f.id][2], true)
          : pre(describe(r, f)),
        f.type === 'memo' || f.id === 'origin' || f.id === 'service'
      ])
  )
}
const signatureView = (db, r, past) => signResult(decisionNote(db, r, past)) + signResult(proofNote(db, r))
export function eventView(log, ctx, db) {
  const r = log.before,
    x = ctx.by.get(log.subject)
  const can = !!r && !r.deleted && (log.type === 'scope' || (x && !x.deleted))
  return `<p>${logAction(log)} · ${e(deTime(log.at))}</p>${logNames(log)}<h3>${e(log.title)}</h3>
 ${r ? '<section class="subblock"><h3>Stand vor dieser Änderung</h3>' + hint(r.title) + fieldDetails(r, proofParts(db, r)) + (r.links?.length ? hint('Bezüge · ' + r.links.map((id) => nameOf(ctx.by.get(id))).join(', ')) : '') + (r.decision ? decisionText(r, ctx) : '') + (r.type ? signatureView(db, r, true) : '') + (r.attachment ? fileButton('old-file', db.files[r.attachment].name, log.id) : '') + '</section>' : hint('Keine ältere Fassung zu diesem Schritt.')}
 ${can ? notice('„Felder übernehmen“ kopiert Inhalte, Verknüpfungen und Anhang. Prüfvermerke, Auditprogramm-Ergebnisse und frühere Kennzahlen werden nicht übernommen.') : ''}
 ${actionRow(b('open', 'Aktueller Stand', 'arrow-right', log.subject), can ? b('restore-version', 'Felder übernehmen', 'history', log.id, 'primary') : '')}`
}
// Der Dateiname kommt aus der hochgeladenen Datei oder aus einer fremden Sicherung.
const fileButton = (act, name, id) =>
  button(act, i('download') + foreign('Anhang laden', name), id, 'flat text')
function decisionText(r, ctx) {
  const d = r.decision
  return `<div class="decision">${pill(d.ok ? acceptLabel[r.type] : 'Zurückgegeben', d.ok ? 'good' : 'warn')}${foreign('Begründung', d.text, true)}${d.escalation ? foreign('Entscheidung der Leitung', d.escalation, true) : ''}
 ${d.proofs?.length ? hint('Geprüfte Fassungen · ' + d.proofs.map((p) => nameOf(ctx.by.get(p.id)) + (ctx.by.get(p.id)?.v !== p.v ? ' (geändert)' : '')).join(', ')) : ''}
 ${foreign('Prüfende Person', d.actor)}<small>${e(deTime(d.at))}</small></div>`
}
const quickLinks = {
  asset: ['risk', 'task', 'evidence'],
  risk: ['task', 'evidence', 'incident'],
  task: ['evidence'],
  control: ['evidence', 'task', 'audit', 'risk'],
  policy: ['task', 'evidence'],
  vendor: ['asset', 'task', 'evidence', 'audit'],
  incident: ['task', 'risk', 'evidence'],
  audit: ['finding', 'task', 'evidence'],
  finding: ['task', 'evidence', 'risk'],
  objective: ['task', 'evidence'],
  review: ['task', 'evidence'],
  evidence: ['task']
}
export function detail(ctx, db, r) {
  const k = r.type,
    synthetic = k === 'control' && r.source !== 'own'
  const related = ctx.related(r),
    topics = synthetic ? ctx.topics(r) : []
  const support = synthetic
    ? [...new Set(topics.flatMap((c) => ctx.related(c, 'evidence')))].filter((e) => !related.includes(e))
    : []
  const attachment = r.attachment && db.files[r.attachment]
  const problem =
    signLabels[k] && (!ok(r) || ctx.status(r) === 'Erneut prüfen' || ctx.status(r) === 'Abweichung')
      ? ctx.block(r)
      : ''
  const sign =
    signLabels[k] &&
    (!ok(r) || ctx.status(r) === 'Erneut prüfen' || (k === 'control' && ctx.status(r) === 'Abweichung')) &&
    (k !== 'control' || r.applies === 'Ja')
  const prev = db.rows.find((x) => x.previous === r.id)
  const other = (r.previous ? linkEntry(ctx.by.get(r.previous)) : '') + (prev ? linkEntry(prev) : '')
  return `<div class="between">${stamp(r)}${r.deleted ? pill('Papierkorb') : stateChip(ctx, r)}</div><h2 class="record-title">${e(r.title)}</h2>
 ${r.deleted ? notice('Im Papierkorb seit ' + deTime(r.deleted) + '. Prüfung nach der Wiederherstellung erneut vornehmen.', 'amber', 'trash-2') + actionRow(b('restore', 'Wiederherstellen', 'undo-2', r.id, 'primary')) : actionRow(b('edit', 'Bearbeiten', 'pencil', r.id, 'primary'), sign ? b('decide', signLabels[k], 'stamp', r.id) : '', k === 'task' && r.status !== 'Zur Prüfung' && !done(r) ? b('prepare', 'Ergebnis eintragen', 'check-check', r.id) : '')}
 ${synthetic ? hint(frameworks[r.source]) : ''}
 ${k === 'risk' ? riskValues(r, ctx) : ''}
 ${problem ? notice(e(problem), 'amber', 'info') : ''}
 ${r.decision ? decisionText(r, ctx) : ''}${signatureView(db, r)}
 ${fieldDetails(r, proofParts(db, r))}
 ${attachment ? `<section class="subblock"><h3>Anhang</h3>${fileButton('get-file', attachment.name, r.id)}${hint(bytes(attachment.size) + ' · SHA-256 ' + attachment.hash)}</section>` : ''}
 ${
   r.deleted
     ? ''
     : `${k === 'audit' ? program(r, ctx) : ''}
 ${k === 'review' ? '<details><summary>Kennzahlen vom ' + deTime(r.snapshot.at) + '</summary>' + metricList(r.snapshot.values) + '</details>' : ''}
 <section class="subblock">${hr('Verknüpfungen', sizeBadge(related.length))}
 <div class="lines">${related.map((y) => line(ctx, y, { bottom: e(nameOf(y) + ' · ' + singular(y.type)), tail: stateChip(ctx, y) })).join('')}</div>${actionRow(...quickLinks[k].map((y) => b('new', singular(y), 'plus', y, 'small', aria(singular(y) + ' zu ' + nameOf(r) + ' anlegen'), r.id)))}
 ${other ? '<h3 class="section-label">Wiederholung</h3>' + other : ''}</section>
 ${
   topics.length
     ? `<section class="subblock"><h3>Thematische Bezüge</h3>${hint('Die inhaltliche Zuordnung ist eine Arbeitshilfe. Anwendbarkeit und Wirksamkeit jeweils selbst bewerten.')}
 <div class="lines">${topics.map((x) => line(ctx, x, { tail: stateChip(ctx, x) })).join('')}</div>
 ${support.length ? '<h3 class="section-label">Mögliche weitere Belege</h3>' + support.map((y) => actionRow(linkEntry(y), b('reuse', 'Verknüpfen', 'link-2', y.id, 'small', aria('Verknüpfen · ' + showName(y)), r.id))).join('') : ''}</section>`
     : ''
 }`
 }
 <details><summary>Verlauf</summary>${historyLines(db, r.id)}</details>
 ${!synthetic && !r.deleted ? b('archive', 'In den Papierkorb', 'trash-2', r.id, 'flat text red') : ''}`
}
