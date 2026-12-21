import { b, button, e, hint, notice, tileIcon, i, actionRow, fileInput, passFields } from './ui.js'

export const fingerprint = (keyId) =>
  `<div class="pq-fingerprint"><strong>${i('fingerprint')} SHA-256 · öffentlicher Schlüssel</strong><code dir="ltr">${
    /^[a-f0-9]{64}$/.test(keyId)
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
