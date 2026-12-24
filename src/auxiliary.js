import { pqEntry, signEntry } from './protection.js'
import { titles, symbols } from './schema.js'
import { deTime, terms } from './rules.js'
import { ensure } from './model.js'
import { persistent, secure, bytes, total } from './vault.js'
import {
  e,
  i,
  button,
  b,
  hr,
  notice,
  empty,
  actionRow,
  pill,
  line,
  pairs,
  stateChip,
  riskChip,
  tileIcon,
  hint,
  brand,
  repo,
  searchBody
} from './ui.js'
import { fieldDetails, historyLines } from './records.js'
import { titleBar, help } from './dashboard.js'
import { signNote } from './signing.js'
export const areaName = (m) => (m.demo ? 'Beispielbereich' : 'Bereich ' + m.id.slice(0, 6).toUpperCase())
export function areaList(metas, active = '') {
  return `<div class="lines">${metas
    .toSorted((a, b) => a.demo - b.demo || b.created.localeCompare(a.created))
    .map((m) =>
      button(
        'select-area',
        tileIcon(m.demo ? 'layers' : 'lock-keyhole') +
          `<span class="line-main"><strong>${areaName(m)}</strong><small>${m.demo ? 'Fiktive Daten · unverschlüsselt' : (m.pq ? 'ML-KEM-768 · ' : '') + 'Erstellt am ' + deTime(m.created)}</small></span>${m.id === active ? pill('Geöffnet', 'good') : i('chevron-right', 17)}`,
        m.id,
        'line'
      )
    )
    .join('')}</div>
 ${!metas.some((m) => m.demo) ? b('demo', 'Demo öffnen', 'circle-play', '', 'flat text') : ''}
 ${actionRow(b('create-area', 'Neuer Bereich', 'plus', '', 'primary'), b('import-area', 'Sicherung öffnen', 'folder-open'), pqEntry(), signEntry())}`
}
export function lockScreen(list, why = '') {
  return `<main class="locked"><div class="lock-card card">${brand()}<h1 tabindex="-1">Arbeitsbereiche</h1>
 ${why ? notice(e(why), 'blue', 'lock-keyhole') : ''}${hint('Geschützte Bereiche zeigen erst nach dem Entsperren ihren Namen. Die Kennung steht in jedem Sicherungsnamen.')}
 ${areaList(list)}<div class="lock-tools">${b('browser', 'Browser testen', 'monitor-check', '', 'flat text')}${repo()}${help()}</div></div></main>`
}
export function areaMenu(list, s) {
  return (
    hint(
      'Daten sind an diesen Browser und den jeweiligen Speicherort der HTML-Datei gebunden. Vor einem Geräte- oder Browserwechsel eine Sicherung erstellen.'
    ) +
    areaList(list, s.meta.id) +
    '<section class="subblock"><h3>Geöffneter Bereich</h3>' +
    hint(s.db.scope.title + ' · ' + areaName(s.meta)) +
    actionRow(
      b('backup', 'Sicherung erstellen', 'file-lock'),
      b(
        'copy-area',
        s.meta.demo
          ? 'Geschützte Kopie'
          : s.meta.pq
            ? 'Kopie nur mit Passphrase'
            : 'Kopie mit neuer Passphrase',
        'copy'
      ),
      !s.meta.demo ? b('lock', 'Sperren', 'lock-keyhole') : '',
      b(
        'remove-area',
        s.meta.demo ? 'Demo zurücksetzen' : 'Bereich löschen',
        'trash-2',
        '',
        'flat text red'
      )
    ) +
    '</section>'
  )
}
export function scopeView(ctx, db, m) {
  return (
    titleBar(
      'Geltungsbereich',
      db.scope.title,
      b('areas', 'Bereiche', 'layers') + b('edit', 'Bearbeiten', 'pencil', 'scope', 'primary')
    ) +
    `<section class="card panel">${hr('Rahmen', pill(areaName(m), 'info'), 'h2')}${fieldDetails(db.scope)}</section><section class="card panel"><h2>Lokale Daten</h2>${hint('Anhänge einschließlich alter Fassungen · ' + bytes(total(db)) + ' von 24 MB. Eine Sicherung enthält gespeicherte Einträge, Papierkorb und Verlauf. Offene Eingaben vorher speichern.')}
 ${actionRow(b('backup', 'Sicherung', 'file-lock'), b('import-area', 'Wiederherstellen', 'folder-open'), pqEntry(), signEntry(), b('browser', 'Browser testen', 'monitor-check'), b('drafts', 'Entwürfe', 'history'), b('help', 'Hilfe', 'circle-help'))}</section><details class="card panel"><summary>Änderungen des Geltungsbereichs</summary>${historyLines(db, 'scope')}</details>`
  )
}
export function meaning() {
  return `<h3>Was zählt als wirksam?</h3>${hint('Der Ring zeigt wirksame im Verhältnis zu anwendbaren Kontrollen. Ungeklärte und begründet ausgenommene Kontrollen stehen darunter. Bei null anwendbaren Kontrollen bleibt der Anteil offen.')}
 <ol class="steps"><li>Anwendbarkeit mit Ja begründen, Zuständigkeit und Termin setzen.</li><li>Umsetzung beschreiben und „Umgesetzt“ auswählen.</li><li>Mindestens einen positiven, gültigen Nachweis verknüpfen und bestätigen.</li><li>Die Prüfung an der Kontrolle abschließen. Jede Bewertung gilt für die geprüfte Fassung.</li></ol>
 ${notice('Ein abgelaufener Prüftermin, der Wegfall des letzten bestätigten Belegs oder eine aktuelle Abweichung setzt die Wirksamkeit aus. Bei einem neuen Beleg die Prüfung wiederholen.')}
 <h3>Welche Kontrollen zählen?</h3>${hint('Die Anwendbarkeitserklärung (Statement of Applicability, SoA) umfasst 93 eigene Prüffragen zu ISO/IEC 27001:2022 Anhang A sowie eigene Kontrollen. Fragen zu den Kapiteln 4 bis 10 und zu § 30 Abs. 2 BSIG werden getrennt ausgewertet. Thematische Hinweise übertragen keine Entscheidungen.')}
 ${hint('Die App prüft keine gesetzliche Betroffenheit und stellt kein Zertifikat aus. Den verbindlichen Wortlaut und die Vollständigkeit mit der eigenen Normausgabe und den geltenden Vorgaben vergleichen.')}`
}
export function riskGuide(ctx, db) {
  return `<h3>Eintritt × Schaden</h3>${hint('Vor und nach der geplanten Behandlung jeweils zwei Stufen von 1 bis 5 wählen. Die Farbe zeigt die feste Klasse. Die Schwelle steuert, ab wann eine zusätzliche Entscheidung erforderlich ist.')}
 ${pairs([
   ['1–4', riskChip(4)],
   ['5–9', riskChip(9)],
   ['10–14', riskChip(12)],
   ['15–25', riskChip(20)]
 ])}
 ${notice('Ab einem Restwert von ' + ctx.threshold + ' ist eine zweite Person mit dokumentierter Leitungsentscheidung erforderlich. Bei geänderter Schwelle können frühere Annahmen eine neue Prüfung benötigen.')}
 ${hint(db.scope.method || 'Die Kriterien für den Bereich sind noch offen.')}
 ${actionRow(b('nav', 'Geltungsbereich', 'settings-2', 'scope'), b('new', 'Risiko anlegen', 'plus', 'risk', 'primary'))}`
}
export function searchResults(q, ctx) {
  const trimmed = q.trim()
  const matches = ctx.live.filter((x) => terms(searchBody(x), trimmed))
  const pages = Object.keys(titles)
    .filter((k) => terms(titles[k], trimmed))
    .slice(0, trimmed ? 12 : 5)
  const best = trimmed ? matches.slice(0, 60) : ctx.dueList.slice(0, 7)
  return (
    (pages.length
      ? `<div class="chips">${pages.map((k) => b('nav', titles[k], symbols[k], k, 'small')).join('')}</div>`
      : '') +
    `<div class="between"><span role="status" class="fine">${trimmed ? matches.length + ' Treffer' + (matches.length > 60 ? ' · die ersten 60' : '') : 'Nächste Termine'}</span></div>
 <div class="lines">${best.map((r) => line(ctx, r, { tail: stateChip(ctx, r) })).join('') || empty('Keine Einträge gefunden', 'Ein anderes Stichwort ausprobieren.')}</div>`
  )
}
export const mcpApi = () =>
  document.modelContext?.registerTool ? document.modelContext : navigator.modelContext
let mcpController
export function clearTool() {
  if (!mcpController) return
  mcpController.abort()
  mcpController = null
  try {
    mcpApi()?.unregisterTool?.('isms_overview')
  } catch {}
}
export const toolOn = () => !!mcpController
export async function registerTool(snapshot) {
  const api = mcpApi()
  ensure(api?.registerTool, 'Dieser Browser bietet kein WebMCP.')
  if (mcpController) return
  const controller = new AbortController()
  const { signal } = controller
  const tool = {
    name: 'isms_overview',
    title: 'ISMS-Übersicht',
    description:
      'Liest vier aggregierte Zahlen im geöffneten Bereich. Keine Texte, Identitäten, Einzeleinträge oder Dateien.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true },
    execute: async () => {
      ensure(!signal.aborted, 'Freigabe beendet.')
      const m = await snapshot()
      ensure(!signal.aborted && m, 'Freigabe beendet.')
      const totals = {
        risiken: m.risks,
        offeneMassnahmen: m.open,
        anwendbareKontrollen: m.yes,
        wirksameKontrollen: m.working
      }
      return { content: [{ type: 'text', text: JSON.stringify(totals) }] }
    }
  }
  mcpController = controller
  try {
    await api.registerTool(tool, { signal })
  } catch (error) {
    clearTool()
    throw error
  }
}
export async function browserView(inSession) {
  const mcp = !!mcpApi()?.registerTool
  let worker = false
  try {
    worker = await new Promise((resolve) => {
      const url = URL.createObjectURL(new Blob(['self.postMessage(true)'], { type: 'text/javascript' }))
      let w
      const finish = (result) => {
        URL.revokeObjectURL(url)
        w?.terminate()
        resolve(result)
      }
      try {
        w = new Worker(url)
        w.onmessage = () => finish(true)
        w.onerror = () => finish(false)
        setTimeout(() => finish(false), 2500)
      } catch {
        finish(false)
      }
    })
  } catch {}
  let persist = 'Keine Angabe'
  try {
    const yes = await navigator.storage?.persisted?.()
    if (typeof yes === 'boolean')
      persist = yes ? 'Dauerhaft angefordert und gewährt' : 'Vom Browser verwaltet'
  } catch {}
  const rows = [
    [
      'Lokaler Speicher',
      persistent(),
      'IndexedDB für dieses Profil. Wenn blockiert, bleiben Daten nur bis zum Schließen.'
    ],
    [
      'Verschlüsselung',
      secure(),
      'Web Crypto für Arbeitsbereiche und Sicherungen. Der optionale Schlüsselschutz mit ML-KEM-768 läuft ebenfalls lokal.'
    ],
    [
      'Dateiausgabe',
      'download' in document.createElement('a'),
      'Die tatsächliche Freigabe von Downloads hängt vom Browser ab.'
    ],
    ['Lokale ZIP-Erstellung', worker, 'Arbeitsprogramm im eigenen Browser.'],
    ['Druckdialog', typeof window.print === 'function', 'PDF über die Druckfunktion des Systems.'],
    ['WebMCP', mcp, 'Optionale Übergabe von Summen an einen Browser-Assistenten.']
  ]
  return (
    rows
      .map(
        ([l, pass, text]) =>
          `<section class="checkrow">${hr(l, pill(pass ? 'Verfügbar' : 'Fehlt', pass ? 'good' : 'warn'))}${hint(text)}</section>`
      )
      .join('') +
    notice(
      'Speicherstatus · <span id="persist-state">' +
        persist +
        '</span>. Regelmäßig verschlüsselte Sicherungen außerhalb des Browserprofils ablegen. Ein erfolgreiches Öffnen von IndexedDB garantiert keinen dauerhaften Speicher.'
    ) +
    (inSession && navigator.storage?.persist && persistent()
      ? b('persist', 'Dauerhaften Speicher anfragen', 'database') +
        '<div id="persist-result" role="status" hidden></div>'
      : '') +
    '<section class="subblock"><h3>WebMCP im Browser</h3>' +
    hint(
      'Über WebMCP kann ein kompatibler Assistent Werkzeuge der geöffneten Seite verwenden. Nach Freigabe liest „isms_overview“ die Anzahl der Risiken, offenen Maßnahmen sowie anwendbaren und wirksamen Kontrollen. Diese Zahlen können vom Assistenten extern verarbeitet werden.'
    ) +
    hint(
      'Zum Ausprobieren die Freigabe für diesen Tab einschalten und den Assistenten nach der Anzahl offener Maßnahmen fragen. Bei Sperre, Bereichswechsel oder Neuladen endet die Freigabe.'
    ) +
    (inSession && mcp
      ? b(
          'mcp',
          toolOn() ? 'Freigabe beenden' : 'Vier Summen freigeben',
          toolOn() ? 'lock-keyhole' : 'network',
          '',
          'primary'
        )
      : hint(inSession ? 'WebMCP wird hier nicht angeboten.' : 'Zuerst einen Bereich öffnen.')) +
    '</section>'
  )
}
export function helpText() {
  return `<h3>Mit einem eigenen Bereich beginnen</h3>
 <p>Über „Eigener Bereich“ einen geschützten Arbeitsbereich einrichten. Eine geeignete Passphrase getrennt aufbewahren. Die Demo enthält frei bearbeitbare Beispieldaten und wird unverschlüsselt gespeichert.</p>
 <ol class="steps"><li>Rahmen, Beteiligte und Kriterien im Geltungsbereich festhalten.</li><li>Assets mit Schutzbedarf aufnehmen und Risiken daran bewerten.</li><li>Kontrollen einordnen, Aufgaben vergeben und Belege prüfen.</li><li>Über den Prüfmonitor Fristen und Abweichungen bearbeiten. Für die Leitung einen Bericht erzeugen.</li></ol>
 <p>Mit Befehl oder Strg und K durchsuchen Sie die Register. Escape schließt Dialoge. Bearbeitungsentwürfe sind über den Geltungsbereich erreichbar. Für einen Anhang die Datei nach einer Unterbrechung erneut auswählen.</p>
 <details><summary>Datenschutz und Wiederherstellung</summary>
 <p>Die Anwendung kontaktiert selbst keine Server. Externe Verweise öffnen erst auf Wunsch. Die optionale Assistentenfreigabe wird unter „Browser testen“ beschrieben. Keine echten Zugangsdaten, geheimen Schlüssel oder Fremddaten in der Demo speichern.</p>
 <p>Geschützte Bereiche und ihre Eingabeentwürfe verwenden AES-GCM mit 256 Bit. Beim klassischen Schutz entsteht der Schlüssel aus der Passphrase durch PBKDF2 mit SHA-256, 600.000 Durchläufen und zufälligem Salz. Die Bereichskennung, Erstellzeit und technische Speicherinformationen bleiben sichtbar.</p>
 <h3>Post-Quanten-Schutz</h3>
 <p>Unter „Arbeitsbereiche → Post-Quanten-Schutz“ ein Schlüsselpaar erstellen. Die private Datei (.isms-key) getrennt von ihrer Passphrase aufbewahren. Anschließend die Datei prüfen und einen neuen Bereich oder eine geschützte Kopie anlegen. Das Original behält seinen bisherigen Schutz.</p>
 <p>ML-KEM-768 und HKDF mit SHA-256 liefern den Schlüssel für diesen Bereich. Die Passphrase schützt die private Datei mit PBKDF2 und AES-GCM. Wer die Datei oder die Passphrase verliert, kann auch Sicherungen (.isms-pq) nicht mehr öffnen. Kennung und Fingerabdruck des öffentlichen Schlüssels bleiben sichtbar.</p>
 <p>Für die Weitergabe nur die öffentliche Datei (.isms-pub) austauschen und den ganzen Fingerabdruck über einen zweiten vertrauenswürdigen Weg vergleichen. Alle mit dieser Datei können Sicherungen adressieren. Die Sicherung selbst nennt keinen Absender. Berichte, CSV und ausgegebene Anhänge bleiben im Klartext.</p>
 <p>Browserdaten können gelöscht werden oder in einer anderen Dateikopie fehlen. Nach Änderungen eine Sicherung getrennt aufbewahren und die Wiederherstellung erproben. Entwürfe und noch nicht gespeicherte Anhänge fehlen in der Sicherung. Der Papierkorb und frühere Fassungen sind enthalten.</p>
 <p>Nur auf einem vertrauenswürdigen Gerät mit geschütztem Browserprofil öffnen. Ein entsperrter Bereich, lokale Downloads, Browsererweiterungen und der Druckdialog liegen außerhalb des Speicherschutzes. Die Sperre verhindert keine Zugriffe auf bereits exportierte Dateien.</p></details>
 <details><summary>Unterschriften</summary><p>Unterschriften sind freiwillig. Unter „Arbeitsbereiche → Unterschriften“ ein Unterschriftspaar erstellen. Die private Datei (.isms-sign-key) und ihre Passphrase werden für jede Unterschrift gebraucht und nicht gespeichert. Die öffentliche Datei (.isms-sign-pub) im Bereich mit eigenem Namen und verglichenem Fingerabdruck hinterlegen. Danach lassen sich Prüfentscheidungen und Prüfpakete unterschreiben. Zu einer Sicherung entsteht eine eigene Datei (.isms-sig).</p>
 <p>${signNote} Unterschrieben wird mit ML-DSA-65 und Ed25519, beide müssen stimmen. Nach einer Änderung am Eintrag oder an den geprüften Nachweisen einer Kontrolle steht dort, dass die Unterschrift den heutigen Stand nicht mehr abdeckt.</p>
 <p>Namen, Dateinamen, Antworten und Begründungen stehen in einem gestrichelten Rahmen mit Beschriftung, in Berichten erst, wenn der Bereich Unterschriften verwendet. Das Prüfergebnis der App steht immer außerhalb.</p></details>
 <details><summary>Fragebögen sicher austauschen</summary><p>Die HTML-Datei für Dritte enthält die ausgewählten Fragen im Klartext. Vor der Weitergabe vertrauliche Inhalte entfernen. Sie lässt sich ohne Installation ausfüllen. Die antwortende Stelle kann Zwischenstände verschlüsselt sichern und später mit derselben HTML-Datei weiterarbeiten.</p><p>Die fertige Antwort geschützt als JSON herunterladen und ihre eigene Passphrase über einen anderen Weg vereinbaren. Nur der endgültige Rücklauf gehört in „Antwort einlesen“. Identität und Inhalt vor dem Bestätigen separat prüfen. Keine Passphrase des Arbeitsbereichs weitergeben.</p></details>
 <details><summary>Grenzen der Beurteilung</summary>${meaning()}<p>Freigaben ohne Unterschrift dokumentieren Angaben ohne Identitätsprüfung. Die Anwendung versendet keine Nachrichten, Meldungen oder Einladungen und untersucht keine Infrastruktur. Der Prüfmonitor verwendet die Einträge und das lokale Gerätedatum.</p></details>
 <details><summary>Quellen und Lizenzen</summary>${NOTICES}</details>
 <p class="fine">ISMS Studio · ${APP_VERSION} · Deutsch</p>${actionRow(b('browser', 'Browser testen', 'monitor-check'), repo())}`
}
