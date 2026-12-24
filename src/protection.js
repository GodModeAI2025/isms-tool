import {
  b,
  button,
  e,
  hint,
  notice,
  tileIcon,
  i,
  actionRow,
  fileInput,
  passFields,
  ftext,
  fieldView,
  headRow,
  foreign,
  pill,
  aria
} from './ui.js'
import { deTime } from './rules.js'
import { reveal } from './input.js'
import { signNote } from './signing.js'
import { nameFromBackup, nameInList } from './signed.js'

export const fingerprint = (keyId, label = 'öffentlicher Schlüssel') =>
  `<div class="pq-fingerprint"><strong>${i('fingerprint')} SHA-256 · ${label}</strong><code dir="ltr">${
    /^([a-f0-9]{32}){1,2}$/.test(keyId)
      ? e(
          String(keyId)
            .toUpperCase()
            .match(/.{1,4}/g)
            .join(' ')
        )
      : 'Ungültige Kennung'
  }</code></div>`
export const privateInput = () => fileInput('Private Schlüsseldatei', '.isms-key', 'privateFile')
export const privateFields = (expected = '') =>
  (expected ? fingerprint(expected) : '') +
  hint('Private Datei auswählen und mit ihrer Passphrase öffnen. Die App speichert die Datei nicht.') +
  privateInput() +
  passFields(false)

export const pqEntry = () => b('pq', 'Post-Quanten-Schutz', 'key-round')
const entry = (action, icon, title, description) =>
  button(
    action,
    tileIcon(icon) +
      `<span class="line-main"><strong>${e(title)}</strong><small>${e(description)}</small></span>${i('chevron-right', 17)}`,
    '',
    'line'
  )

export function protectionMenu(meta) {
  return (
    notice(
      'ML-KEM-768 schützt den Zugang zum Datenschlüssel. AES-256-GCM verschlüsselt den Bereich, seine Entwürfe und die Sicherungen.',
      'blue',
      'shield-check'
    ) +
    (meta?.pq
      ? '<h3>Aktiver Schutz</h3>' +
        fingerprint(meta.pq.keyId) +
        hint('„Sicherung erstellen“ behält diesen Schutz bei.')
      : '') +
    '<h3>Schlüsseldateien</h3><div class="lines">' +
    entry(
      'pq-keys',
      'key-round',
      'Schlüsselpaar erstellen',
      'Privaten Schlüssel schützen und öffentlichen Schlüssel erhalten.'
    ) +
    entry(
      'pq-check',
      'file-check',
      'Schlüsseldatei prüfen',
      'Passphrase testen und öffentlichen Schlüssel erneut laden.'
    ) +
    '</div><h3>Arbeitsbereiche</h3><div class="lines">' +
    entry(
      'pq-new',
      'file-plus-2',
      'Neuen Bereich schützen',
      'Mit der eigenen privaten Schlüsseldatei beginnen.'
    ) +
    (meta
      ? entry(
          'pq-copy',
          'copy',
          'Geschützte Kopie anlegen',
          'Eine Kopie mit einer Schlüsseldatei schützen. Das Original bleibt erhalten.'
        )
      : '') +
    (meta
      ? entry(
          'pq-export',
          'file-down',
          'Für Empfänger sichern',
          'Vollständige Kopie mit einem öffentlichen Schlüssel verschlüsseln.'
        )
      : '') +
    entry(
      'pq-open',
      'folder-open',
      'Post-Quanten-Sicherung öffnen',
      'Eine .isms-pq-Datei als neuen geschützten Bereich öffnen.'
    ) +
    '</div>' +
    hint(
      'Schlüsseldatei, Passphrase und Sicherung getrennt aufbewahren. Wer die private Datei oder die Passphrase verliert, kann den Bereich und seine Sicherungen nicht mehr öffnen.'
    )
  )
}
export function readyKeys(keys) {
  return (
    notice(
      keys.privateFile
        ? 'Schlüsselpaar erstellt. Speichere zuerst die private Datei und lege eine getrennte Sicherheitskopie davon an.'
        : 'Schlüsseldatei und Passphrase stimmen überein.',
      'green',
      'circle-check'
    ) +
    fingerprint(keys.keyId) +
    (keys.privateFile
      ? '<h3>Privat aufbewahren</h3>' +
        hint(
          'Die Datei .isms-key und ihre Passphrase brauchst du bei jedem Öffnen. Lade sie vor dem Schließen dieses Fensters herunter.'
        ) +
        actionRow(b('pq-download', 'Private Datei laden', 'file-lock', 'private', 'primary'))
      : '') +
    '<h3>Zur Weitergabe</h3>' +
    hint(
      'Mit der öffentlichen Datei .isms-pub können andere für dich verschlüsseln. Gleiche den Fingerabdruck über einen zweiten, vertrauten Weg ab.'
    ) +
    actionRow(b('pq-download', 'Öffentliche Datei laden', 'file-key', 'public')) +
    '<hr>' +
    actionRow(b('pq', 'Zurück zur Übersicht', 'arrow-left', '', 'flat text'))
  )
}

export const signResult = (note, icon = 'stamp') =>
  note
    ? notice(e(note.text), note.tone, icon) +
      note.names.map(([label, name]) => foreign(label, name)).join('')
    : ''
// Bis zum Vergleich ist der Name nur eine Angabe aus der fremden Sicherung.
export const signerName = (s) => foreign(s.at ? nameInList : nameFromBackup, s.name)
export const signPrint = (keyId) => fingerprint(keyId, 'Unterschriftsschlüssel')
export const signEntry = () => b('sign', 'Unterschriften', 'stamp')
export const signFields = (required = false) =>
  fileInput('Private Unterschriftsdatei', '.isms-sign-key', 'signFile', required) +
  fieldView(
    { id: 'signPass', label: 'Passphrase der Unterschriftsdatei', type: 'password', max: 256, required },
    '',
    { wide: true, extra: ' autocomplete="off"' }
  )
export const signName = (required = false) =>
  ftext('signName', 'Unterzeichnende Person', '', 90, required, { wide: true })
// Bleibt zugeklappt. Unterschrieben wird erst, wenn eine Datei gewählt ist.
export const signDetails = (title, extra = '') =>
  `<details><summary>${e(title)}</summary>${hint('Freiwillig. Ohne ausgewählte Datei wird nichts unterschrieben. Die App speichert die Datei nicht.')}${extra}${signFields()}${hint(signNote)}</details>`

export function signMenu(db) {
  const list = db?.signers || []
  return (
    notice(signNote, 'blue', 'stamp') +
    (db
      ? '<h3>Hinterlegte Schlüssel</h3>' +
        (list
          .map(
            (s) =>
              `<section class="checkrow">${headRow(signerName(s), pill(s.at ? 'Verglichen' : 'Nicht verglichen', s.at ? 'good' : 'warn'), 'h4')}${signPrint(s.id)}${hint(
                s.at
                  ? 'Fingerabdruck bestätigt am ' + deTime(s.at)
                  : 'Aus einer Sicherung übernommen. Bis zum Vergleich gilt der Schlüssel als nicht bestätigt.'
              )}${actionRow(
                s.at
                  ? ''
                  : b('sign-confirm', 'Fingerabdruck vergleichen', 'fingerprint', s.id, 'small primary'),
                b(
                  'sign-remove',
                  'Entfernen',
                  'trash-2',
                  s.id,
                  'flat text red',
                  aria('Entfernen · ' + reveal(s.name))
                )
              )}</section>`
          )
          .join('') ||
          hint(
            'Noch kein Schlüssel hinterlegt. Freigaben und Prüfpakete lassen sich unterschreiben, sobald ein eigener Schlüssel hier eingetragen ist.'
          )) +
        '<div class="lines">' +
        entry(
          'sign-add',
          'file-key',
          'Öffentlichen Schlüssel hinterlegen',
          'Namen selbst vergeben und den Fingerabdruck vergleichen.'
        ) +
        '</div>'
      : '') +
    '<h3>Unterschriftsdateien</h3><div class="lines">' +
    entry(
      'sign-keys',
      'key-round',
      'Unterschriftspaar erstellen',
      'Private Datei zum Unterschreiben und öffentliche Datei zum Prüfen.'
    ) +
    entry(
      'sign-check',
      'file-check',
      'Unterschriftsdatei prüfen',
      'Passphrase testen und öffentliche Datei erneut laden.'
    ) +
    '</div><h3>Sicherungen und Prüfpakete</h3><div class="lines">' +
    entry(
      'sign-backup',
      'file-lock',
      'Sicherung unterschreiben',
      'Zu einer .isms- oder .isms-pq-Datei eine eigene Unterschriftsdatei erzeugen.'
    ) +
    entry(
      'sign-bundle',
      'file-archive',
      'Prüfpaket prüfen',
      'Unterschrift prüfen und fehlende, zusätzliche oder geänderte Dateien nennen.'
    ) +
    '</div>'
  )
}
export function readySigner(keys) {
  return (
    notice(
      keys.privateFile
        ? 'Unterschriftspaar erstellt. Speichere zuerst die private Datei und lege eine getrennte Sicherheitskopie davon an.'
        : 'Unterschriftsdatei und Passphrase stimmen überein.',
      'green',
      'circle-check'
    ) +
    signPrint(keys.keyId) +
    (keys.privateFile
      ? '<h3>Privat aufbewahren</h3>' +
        hint(
          'Die Datei .isms-sign-key und ihre Passphrase brauchst du für jede Unterschrift. Sie öffnet keine Bereiche. Lade sie vor dem Schließen dieses Fensters herunter.'
        ) +
        actionRow(b('sign-download', 'Private Datei laden', 'file-lock', 'private', 'primary'))
      : '') +
    '<h3>Zur Weitergabe</h3>' +
    hint(
      'Mit der öffentlichen Datei .isms-sign-pub prüfen andere deine Unterschriften. Gleiche den Fingerabdruck über einen zweiten, vertrauten Weg ab.'
    ) +
    actionRow(b('sign-download', 'Öffentliche Datei laden', 'file-key', 'public')) +
    '<hr>' +
    actionRow(b('sign', 'Zurück zur Übersicht', 'arrow-left', '', 'flat text'))
  )
}
