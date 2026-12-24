import { inspect, byDue, score, band, deDate, deTime, done } from './rules.js'
import { frameworks } from './catalog.js'
import { priority, schema, titles, types, showName, workspaceFields } from './schema.js'
import {
  e,
  b,
  i,
  notice,
  tileIcon,
  button,
  describe,
  pct,
  nice,
  metricNames,
  hint,
  bdi,
  foreign
} from './ui.js'
import { titleBar } from './dashboard.js'
import { exportRows, auditRows, csv, calendar } from './exchange.js'
import { fileBytes, utf, sha } from './vault.js'
import { decisionNote, signBundle, signing, sigEnding, sumsFile } from './signed.js'
import { signNote } from './signing.js'

export const sections = {
  summary: ['Lagebericht', 'Kennzahlen, Risikolage, offene Entscheidungen und Ziele', 'chart-pie'],
  soa: [
    'Anwendbarkeitserklärung',
    'Anhang A und eigene Kontrollen mit Begründung und Belegen',
    'shield-check'
  ],
  treatment: [
    'Risikobehandlungsplan',
    'Alle Szenarien, Zuständigkeiten, Maßnahmen und Entscheidungen',
    'chart-no-axes-combined'
  ],
  audits: ['Auditbericht', 'Prüfprogramm, Befunde und Stand der Korrekturen', 'clipboard-list'],
  policies: ['Richtlinienmappe', 'Dokumente, Versionsstand und Prüfvermerke', 'files'],
  reviews: ['Leitungsbewertungen', 'Protokolle mit dem jeweils festgehaltenen Stand', 'presentation']
}
export function reports(s, ctx, db) {
  const row = (id, label, subtitle, icon, act = 'preview') =>
    button(
      act,
      tileIcon(icon) +
        `<span class="line-main"><strong>${e(label)}</strong><small>${e(subtitle)}</small></span>${i(act === 'preview' ? 'chevron-right' : 'download', 18)}`,
      id,
      'line'
    )
  return (
    titleBar(
      'Berichte',
      'Ausgabe für die Leitung, die Prüfung und die eigene Ablage.',
      b('backup', 'Sicherung', 'file-lock') + b('zip', 'Prüfpaket', 'file-archive', '', 'primary')
    ) +
    notice(
      'Alle Berichte, Kalender und Registerdateien enthalten unverschlüsselte Informationen. Für eine geschützte Kopie des ganzen Bereichs „Sicherung“ verwenden.',
      'blue',
      'lock-keyhole'
    ) +
    `<div class="report-columns"><section class="card listpanel"><h2>Druck und PDF</h2>${hint('Vorschau öffnen und im Druckdialog ein PDF speichern.')}<div class="lines">${Object.entries(
      sections
    )
      .map(([id, a]) => row(id, ...a))
      .join('')}</div></section>
 <section class="card listpanel"><h2>Dateien</h2><div class="lines">
 ${row('soa', 'SoA als CSV', ctx.soa.length + ' Kontrollen mit Umsetzungsstand', 'file-spreadsheet', 'report-file')}
 ${row('risk', 'Risikoregister als CSV', ctx.sets.risk.length + (ctx.sets.risk.length === 1 ? ' Risiko' : ' Risiken') + ' mit Behandlung und Entscheidung', 'file-spreadsheet', 'report-file')}
 ${row('audit', 'Prüfergebnisse als CSV', 'Je eine Zeile pro Audit und Kontrolle', 'file-spreadsheet', 'report-file')}
 ${row('ics', 'Prüfkalender', 'Alle offenen Fristen als lokale ICS-Datei', 'calendar-days', 'report-file')}
 ${row('history', 'Ereignisse als CSV', db.log.length + (db.log.length === 1 ? ' Eintrag' : ' Einträge') + ' aus dem Verlauf', 'history', 'report-file')}
 </div>${hint('Ein gefiltertes Register lässt sich direkt in der jeweiligen Ansicht als CSV speichern.')}</section></div>
 <section class="card panel"><h2>Stand je Regelwerk</h2>${hint('Eine Verknüpfung übernimmt keine Entscheidung. Die Wirksamkeit wird pro Kontrolle bewertet.')}<div class="progress-list">${Object.entries(
   frameworks
 )
   .map(([key, title]) => {
     const m = ctx.stats(ctx.sets.control.filter((r) => r.source === key))
     return button(
       'show-list',
       `<span><strong>${title}</strong><small>${m.working} wirksam · ${m.yes} anwendbar · ${m.unseen} ungeklärt</small><span class="bar"><span style="width:${m.yes ? (m.working / m.yes) * 100 : 0}%"></span></span></span><b>${pct(m.working, m.yes)}</b>${i('chevron-right', 17)}`,
       'control',
       'progress-row',
       '',
       'src:' + key
     )
   })
   .join('')}</div></section>`
  )
}
const p = (t) => '<p>' + e(t) + '</p>'
const info = (name, value) => `<p><b>${e(name)}</b> ${e(value || '–')}</p>`
const subtitle = (title) => '<h2>' + e(title) + '</h2>'
const record = (r, body) => `<article><h3>${e(showName(r))}</h3>${body}</article>`
const reportStyles = `
*{box-sizing:border-box}body{margin:0 auto;padding:24px;color:#192139;background:white;max-width:980px;font:15px/1.48 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}h1{font-size:30px;line-height:1.15;margin:12px 0}h2{font-size:21px;margin:27px 0 10px;color:#3730a3}h3{margin:0 0 6px;font-size:17px}p,td,th,h1,h2,h3{overflow-wrap:anywhere;white-space:pre-wrap}p{margin:4px 0}article{padding:14px 0;border-top:1px solid #c8cee0}header{border-bottom:2px solid #5250c9;padding-bottom:15px}table{width:100%;border-collapse:collapse;table-layout:fixed;margin:12px 0}th,td{font-size:13px;border:1px solid #d5daea;padding:7px;vertical-align:top;text-align:left}th{background:#f1f3fc}.report-meta,footer{font-size:13px;color:#4d5972}header div{font-weight:600;color:#4338ca}footer{margin-top:22px;border-top:1px solid #9faac6;padding:10px 0}h2,h3,thead{break-after:avoid}tr,article,table{break-inside:avoid}
@page{size:A4;margin:16mm 15mm 18mm;@bottom-right{content:'ISMS Studio · ' counter(page) ' / ' counter(pages);color:#56596e;font:9pt system-ui}}@media print{body{padding:0;font-size:10pt}td,th,footer,.report-meta{font-size:9pt}h1{font-size:20pt}h2{font-size:14pt}h3{font-size:12pt}th,td{padding:4pt}article{padding:9pt 0}}
`
const frameStyles =
  ".foreign{display:inline-block;max-width:100%;margin:1px 6px 1px 0;padding:0 6px;border:1px dashed #79859d;vertical-align:top;overflow-wrap:anywhere;white-space:pre-wrap}.foreign small{color:#4d5972}.foreign small::after{content:': '}"
const table = (fields, rows) =>
  rows.length
    ? `<table><thead><tr>${fields.map((k) => '<th scope="col">' + e(k) + '</th>').join('')}</tr></thead><tbody>${rows.map((a) => '<tr>' + a.map((t) => '<td>' + (t?.html ?? e(t ?? '–')) + '</td>').join('') + '</tr>').join('')}</tbody></table>`
    : p('Keine Einträge.')
const metricsTable = (v) =>
  table(
    ['Kennzahl', 'Wert', 'Kennzahl', 'Wert'],
    Object.keys(metricNames).flatMap((a, j, keys) =>
      j % 2 ? [] : [[metricNames[a], v[a], metricNames[keys[j + 1]] || '', v[keys[j + 1]] ?? '']]
    )
  )
const signature = (r, db, framed) => {
  const note = decisionNote(db, r),
    d = r.decision
  return (
    (!d
      ? p('Keine Prüfung dokumentiert.')
      : framed
        ? info(d.ok ? 'Prüfvermerk' : 'Rückgabe', deTime(d.at)) +
          foreign('Prüfende Person', d.actor) +
          foreign('Begründung', d.text, true) +
          (d.escalation ? foreign('Entscheidung der Leitung', d.escalation, true) : '')
        : info(d.ok ? 'Prüfvermerk' : 'Rückgabe', d.actor + ' · ' + deTime(d.at) + ' · ' + d.text) +
          (d.escalation ? info('Leitung', d.escalation) : '')) +
    (note
      ? info('Unterschrift', note.text) + note.names.map(([label, name]) => foreign(label, name)).join('')
      : '')
  )
}
const linked = (ctx, r, k) =>
  ctx
    .related(r, k)
    .map((y) => showName(y) + ' (' + ctx.status(y) + ')')
    .join('\n')
export function reportBody(type, ctx, db) {
  const main = db.scope,
    framed = signing(db)
  const head = `<header><div>ISMS Studio · ${db.demo ? 'Beispieldaten' : 'Intern'}</div><h1>${sections[type][0]}</h1><p>${e(main.title)} · ${e(main.owner)}</p><p class="report-meta">Stand ${deDate(ctx.date)} · Bereich ${db.identity.slice(0, 8)}</p>${info('Geltungsbereich', main.scope)}${info('Grenzen', main.exclusions)}</header>`
  let body = ''
  if (type === 'summary') {
    body =
      subtitle('Rahmen') +
      workspaceFields
        .filter((f) => ['unit', 'stakeholders', 'obligations', 'method', 'due'].includes(f.id))
        .map((f) => info(f.label, describe(main, f)))
        .join('') +
      subtitle('Steuerung') +
      metricsTable(ctx.metrics()) +
      p(
        'Die SoA umfasst Anhang A und eigene Kontrollen. Wirksame Kontrollen benötigen eine aktuelle positive Prüfung mit gültigem Beleg.'
      ) +
      subtitle('Regelwerke') +
      table(
        ['Bereich', 'Offen', 'Ausnahmen', 'Anwendbar', 'Umgesetzt', 'Wirksam'],
        Object.entries(frameworks).map(([source, t]) => {
          const m = ctx.stats(ctx.sets.control.filter((r) => r.source === source))
          return [t, m.unseen, m.na, m.yes, m.done, m.working]
        })
      ) +
      subtitle('Restrisiken ab ' + main.threshold) +
      table(
        ['Szenario', 'Restwert', 'Verantwortlich', 'Entscheidung'],
        ctx.sets.risk
          .filter(ctx.elevated)
          .sort((a, b) => score(b) - score(a))
          .map((r) => [showName(r), score(r), r.owner, ctx.status(r)])
      ) +
      subtitle('Zielerreichung') +
      table(
        ['Ziel', 'Soll', 'Ist', 'Stand'],
        ctx.sets.objective.map((r) => [
          showName(r),
          r.op + ' ' + nice(r.target) + ' ' + r.unit,
          nice(r.actual) + ' ' + r.unit,
          ctx.status(r)
        ])
      ) +
      subtitle('Dringende Punkte') +
      table(
        ['Gegenstand', 'Hinweis', 'Handlungsbedarf'],
        ctx
          .alerts()
          .filter((a) => a.number > 1)
          .map((a) => [a.row.id ? showName(a.row) : a.row.title, a.title, a.text])
      ) +
      subtitle('Offene Maßnahmen') +
      table(
        ['Aufgabe', 'Verantwortlich', 'Fällig', 'Bearbeitung'],
        ctx.sets.task
          .filter((r) => !done(r))
          .sort(byDue)
          .map((r) => [showName(r), r.owner, deDate(r.due), ctx.status(r)])
      )
  } else if (type === 'soa') {
    const m = ctx.stats()
    body =
      subtitle('Entscheidungen zur Anwendbarkeit') +
      p(
        'ISO/IEC 27001:2022 · Kennungen aus Anhang A und eigene Kontrollen. Die Kurzbezeichnungen sind eigene Arbeitshilfen. Offene Entscheidungen vor einer Freigabe prüfen.'
      ) +
      p(
        m.all +
          ' erfasst · ' +
          m.yes +
          ' anwendbar · ' +
          m.na +
          ' ausgenommen · ' +
          m.unseen +
          ' ungeklärt · ' +
          m.working +
          ' wirksam'
      ) +
      ctx.soa
        .map((r) =>
          record(
            r,
            info('Anwendbar', r.applies) +
              info('Begründung', r.note) +
              (r.applies === 'Ja'
                ? info('Umsetzung', r.status + ' · ' + (r.process || 'Offen')) +
                  info('Wirksamkeit', ctx.effective(r) ? 'Bestätigt' : 'Offen') +
                  info(
                    'Gültige, für die Prüfung bestätigte Belege',
                    ctx.supports(r).map(showName).join('\n')
                  )
                : '') +
              info('Zuständigkeit und Termin', (r.owner || 'Offen') + ' · ' + deDate(r.due)) +
              info('Risiken', linked(ctx, r, 'risk')) +
              info('Maßnahmen', linked(ctx, r, 'task')) +
              info('Belege', linked(ctx, r, 'evidence')) +
              (r.decision || r.signature ? signature(r, db, framed) : '')
          )
        )
        .join('')
  } else if (type === 'treatment') {
    body =
      subtitle('Risikokriterien') +
      p(
        'Eintritt × Schaden auf einer Skala von jeweils 1 bis 5. Erhöhte Prüfung ab ' + ctx.threshold + '.'
      ) +
      p(main.method) +
      ctx.sets.risk
        .toSorted((a, b) => score(b) - score(a))
        .map((r) =>
          record(
            r,
            info('Verantwortung', r.owner + ' · ' + deDate(r.due)) +
              info('Betroffene Werte', linked(ctx, r, 'asset')) +
              info('Ursachen und Folgen', r.note) +
              info('Vorher', r.likelihood + ' × ' + r.impact + ' = ' + score(r, false)) +
              info(r.treatment, r.plan) +
              info(
                'Restrisiko',
                r.remainingL + ' × ' + r.remainingI + ' = ' + score(r) + ' · ' + priority[band(score(r))]
              ) +
              p(r.reason) +
              info('Entscheidung', ctx.status(r)) +
              signature(r, db, framed) +
              info('Kontrollen', linked(ctx, r, 'control')) +
              table(
                ['Maßnahme', 'Zuständigkeit', 'Fällig', 'Stand'],
                ctx.related(r, 'task').map((t) => [showName(t), t.owner, deDate(t.due), ctx.status(t)])
              )
          )
        )
        .join('')
  } else if (type === 'audits') {
    body = ctx.sets.audit
      .map(
        (r) =>
          subtitle(showName(r)) +
          info(
            'Leitung',
            r.owner + ' · ' + deDate(r.start) + ' bis ' + deDate(r.due) + ' · ' + ctx.status(r)
          ) +
          p(r.note) +
          table(
            ['Kontrolle', 'Stand', 'Ergebnis', 'Beobachtung', 'Prüfung'],
            ctx.selected(r).map((c) => {
              const t = r.tests[c.id]
              return [
                showName(c),
                ctx.testState(r, c),
                t?.result,
                t && framed ? { html: bdi(t.text, true) } : t?.text,
                t &&
                  (framed
                    ? { html: bdi(t.actor) + ' · ' + e(deTime(t.at)) }
                    : t.actor + ' · ' + deTime(t.at))
              ]
            })
          ) +
          info('Schlussfolgerung', r.result) +
          signature(r, db, framed) +
          subtitle('Feststellungen') +
          (ctx
            .related(r, 'finding')
            .map((f) =>
              record(
                f,
                info(f.group, f.note) +
                  info('Ursache', f.reason) +
                  info('Wirksamkeit', f.result) +
                  info('Nachprüfung', f.owner + ' · ' + deDate(f.due) + ' · ' + ctx.status(f)) +
                  info('Maßnahmen', linked(ctx, f, 'task')) +
                  signature(f, db, framed)
              )
            )
            .join('') || p('Keine Feststellungen.'))
      )
      .join('')
  } else {
    const list = type === 'reviews' ? ctx.sets.review : ctx.sets.policy
    body = list
      .map((r) =>
        record(
          r,
          info('Stand', ctx.status(r)) +
            schema[r.type]
              .slice(1)
              .map((f) => info(f.label, describe(r, f)))
              .join('') +
            (r.snapshot
              ? info('Kennzahlen erfasst', deTime(r.snapshot.at)) + metricsTable(r.snapshot.values)
              : '') +
            signature(r, db, framed)
        )
      )
      .join('')
  }
  return (
    head +
    (body || p('Keine Einträge im Geltungsbereich.')) +
    '<footer>ISMS Studio · Lokale Arbeitsfassung · Die dokumentierten Angaben und Prüfvermerke setzen eine fachliche Bewertung voraus.</footer>'
  )
}
export function reportPage(type, ctx, db) {
  return `<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"><title>${e(sections[type][0])}</title><style>${reportStyles}${signing(db) ? frameStyles : ''}</style></head><body>${reportBody(type, ctx, db)}</body></html>`
}
export function dataFile(ctx, db, key) {
  if (key === 'audit') return auditRows(ctx)
  if (key === 'history')
    return csv([
      ['Zeit UTC', 'Nummer', 'Titel', 'Aktion', 'Prüfende Person'],
      ...db.log.map((l) => [l.at, l.code, l.title, l.action, l.actor])
    ])
  if (key === 'ics') return calendar(ctx, db)
  if (key === 'soa') return exportRows(ctx, db, 'control', ctx.soa)
  if (key === 'risk') return exportRows(ctx, db, 'risk', ctx.sets.risk)
}
export async function makeBundle(db, include, signer = null, name = '') {
  const ctx = inspect(db),
    files = []
  const add = (name, t, store = false) =>
    files.push({ name, data: typeof t === 'string' ? utf(t) : t, store })
  add(
    'LESEN.txt',
    'ISMS Studio · Interne Arbeitsfassung vom ' +
      deDate(ctx.date) +
      '\n\nUnverschlüsselte Ausgabe. Die HTML-Berichte lassen sich offline öffnen und drucken. Register als UTF-8 mit Semikolon. Prüfsummen in SHA256SUMS. Sie helfen, Dateien zu vergleichen und bestätigen keine Urheberschaft.\n\nAnhänge aktiver Einträge ' +
      (include
        ? 'enthalten. Vor dem Öffnen die Herkunft prüfen.'
        : 'ausgenommen. Dateinamen und Prüfsummen stehen in den Registern.') +
      (signer
        ? '\n\n' +
          sumsFile +
          sigEnding +
          ' ist eine Unterschrift über SHA256SUMS. ISMS Studio prüft das Paket unter „Unterschriften“ und nennt fehlende, zusätzliche und geänderte Dateien. ' +
          signNote
        : '') +
      '\n\nDieses Paket dient der Prüfung. Für eine Wiederherstellung ist die separate verschlüsselte ISMS-Datei erforderlich.'
  )
  for (const id in sections) add('Berichte/' + sections[id][0] + '.html', reportPage(id, ctx, db))
  for (const k of types) add('Register/' + titles[k] + '.csv', exportRows(ctx, db, k, ctx.sets[k]))
  add('Register/SoA.csv', dataFile(ctx, db, 'soa'))
  add('Register/Pruefprogramm.csv', dataFile(ctx, db, 'audit'))
  add('Register/Ereignisse.csv', dataFile(ctx, db, 'history'))
  add(
    'Register/Pruefhinweise.csv',
    csv([
      ['Bezug', 'Stufe', 'Hinweis', 'Detail'],
      ...ctx.alerts().map((a) => [a.row.id ? showName(a.row) : a.row.title, a.number, a.title, a.text])
    ])
  )
  add('Fristen.ics', calendar(ctx, db))
  if (include)
    for (const r of ctx.live.filter((r) => r.attachment)) {
      const f = db.files[r.attachment]
      add('Anhaenge/' + r.code + '-' + f.name, await fileBytes(f), true)
    }
  const sums = []
  for (const f of files) sums.push((await sha(f.data)) + '  ' + f.name)
  add(sumsFile, sums.join('\n') + '\n')
  if (signer) add(sumsFile + sigEnding, signBundle(db, files.at(-1).data, signer, name))
  return files
}
export const bundleZip = (files, signal) =>
  zipJob(
    { files },
    files.map((f) => f.data.buffer),
    signal
  )
export const openZip = (zip, signal) => zipJob({ zip }, [zip.buffer], signal)
function zipJob(job, buffers, signal) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(new Blob([ZIP_WORKER], { type: 'text/javascript' }))
    let worker
    const abort = () => end(null, 'Die Ausgabe wurde abgebrochen.')
    function end(bytes, error) {
      URL.revokeObjectURL(url)
      worker?.terminate()
      signal?.removeEventListener('abort', abort)
      if (bytes) resolve(bytes)
      else reject(new Error(error || 'Der lokale ZIP-Worker ist in diesem Browser nicht verfügbar.'))
    }
    try {
      if (signal?.aborted) return abort()
      worker = new Worker(url)
      signal?.addEventListener('abort', abort)
      worker.onmessage = (e) => end(e.data.bytes, e.data.error)
      worker.onerror = () => end()
      worker.postMessage(job, buffers)
    } catch {
      end()
    }
  })
}
