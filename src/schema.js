// Das Register beschreibt Anzeige und Eingabe gemeinsam. Technische Kennungen bleiben sprachneutral.
export const kinds = {
  asset: ['Asset', 'Assets', 'boxes', 'AS', 'Informationen, Dienste und Systeme mit ihrem Schutzbedarf.'],
  risk: [
    'Risiko',
    'Risiken',
    'chart-no-axes-combined',
    'R',
    'Von der ersten Bewertung bis zur Entscheidung über das Restrisiko.'
  ],
  task: [
    'Maßnahme',
    'Maßnahmen',
    'square-check-big',
    'M',
    'Arbeit verteilen, Ergebnisse festhalten und die Erledigung prüfen.'
  ],
  control: [
    'Kontrolle',
    'Kontrollen',
    'shield-check',
    'K',
    'Anwendbarkeit begründen, Umsetzung beschreiben und Wirksamkeit prüfen.'
  ],
  evidence: ['Nachweis', 'Nachweise', 'paperclip', 'N', 'Belege mit Herkunft, Prüfvermerk und Gültigkeit.'],
  policy: [
    'Richtlinie',
    'Richtlinien',
    'files',
    'D',
    'Arbeitsanweisungen verfassen, freigeben und termingerecht überarbeiten.'
  ],
  vendor: [
    'Lieferant',
    'Lieferanten',
    'building-2',
    'L',
    'Externe Leistungen und Vereinbarungen im Blick behalten.'
  ],
  incident: [
    'Vorfall',
    'Vorfälle',
    'siren',
    'V',
    'Ereignisse bewerten, Entscheidungen festhalten und Maßnahmen ableiten.'
  ],
  audit: [
    'Audit',
    'Audits',
    'clipboard-list',
    'A',
    'Prüfprogramm, zugehörige Kontrollen und Feststellungen.'
  ],
  finding: [
    'Feststellung',
    'Feststellungen',
    'scan-search',
    'F',
    'Abweichungen und Verbesserungen bis zur Nachprüfung begleiten.'
  ],
  objective: [
    'Ziel',
    'Ziele',
    'target',
    'Z',
    'Messgrößen der Informationssicherheit mit ihren Sollwerten vergleichen.'
  ],
  review: [
    'Bewertung',
    'Bewertungen',
    'presentation',
    'B',
    'Kennzahlen und Entscheidungen der Leitung zu einem Stichtag festhalten.'
  ]
}
export const types = Object.keys(kinds)
export const titles = {
  home: 'Übersicht',
  checks: 'Prüfmonitor',
  requests: 'Fragebögen',
  reports: 'Berichte',
  scope: 'Geltungsbereich',
  history: 'Verlauf',
  bin: 'Papierkorb',
  ...Object.fromEntries(types.map((k) => [k, kinds[k][1]]))
}
export const symbols = {
  home: 'layout-dashboard',
  checks: 'activity',
  requests: 'send',
  reports: 'chart-column',
  scope: 'settings-2',
  history: 'history',
  bin: 'trash-2',
  ...Object.fromEntries(types.map((k) => [k, kinds[k][2]]))
}
export const navigation = [
  ['', ['home', 'task', 'checks']],
  ['Sicherheit', ['asset', 'risk', 'control', 'evidence', 'policy', 'vendor']],
  ['Prüfung', ['incident', 'audit', 'finding', 'requests', 'objective', 'review', 'reports']],
  ['Verwaltung', ['scope', 'history', 'bin']]
]
export const priority = ['Niedrig', 'Mittel', 'Hoch', 'Kritisch']
export const protect = ['Normal', 'Hoch', 'Sehr hoch']
export const likelihood = ['Sehr selten', 'Selten', 'Gelegentlich', 'Häufig', 'Sehr häufig']
export const impact = ['Gering', 'Begrenzt', 'Erheblich', 'Schwer', 'Existenzbedrohend']
export const levels = (v) => v.map((label, i) => [String(i + 1), i + 1 + ' · ' + label])
export const field = (id, label, type = 'text', extra = {}) => ({ id, label, type, ...extra })
const text = (id, label, required = false, max = 200) => field(id, label, 'text', { required, max })
const memo = (id, label, required = false, rows = 3, max = 5000) =>
  field(id, label, 'memo', { required, rows, max })
const choice = (id, label, values, initial) =>
  field(id, label, 'choice', {
    values,
    initial: initial ?? (Array.isArray(values[0]) ? values[0][0] : values[0])
  })
const date = (id, label, required = true) => field(id, label, 'date', { required })
const score = (id, label, values, v) => choice(id, label, levels(values), v)
const owner = (label = 'Verantwortlich', required = true) =>
  field('owner', label, 'person', { required, max: 90 })
const title = (label = 'Titel') => text('title', label, true, 148)
const status = (options) => choice('status', 'Bearbeitung', options)
const due = (label = 'Nächste Prüfung', required = true) => date('due', label, required)
const note = (label = 'Notizen', required = false) => memo('note', label, required)
const role = () => owner('Verantwortlich')
export const taskStates = ['Offen', 'In Arbeit', 'Zur Prüfung']
export const actOptions = ['Verringern', 'Vermeiden', 'Übertragen', 'Akzeptieren']
export const schema = {
  asset: [
    title('Bezeichnung'),
    choice('group', 'Art', [
      'Information',
      'Anwendung',
      'System',
      'Prozess',
      'Dienst',
      'Gerät',
      'Raum',
      'Sonstiges'
    ]),
    role(),
    text('place', 'Standort oder Ablage'),
    due(),
    choice('privacy', 'Vertraulichkeit', protect),
    choice('integrity', 'Integrität', protect),
    choice('availability', 'Verfügbarkeit', protect),
    note('Begründung und Abhängigkeiten')
  ],
  risk: [
    title('Risikoszenario'),
    owner('Risikoverantwortung'),
    due(),
    note('Ursache und mögliche Folgen', true),
    score('likelihood', 'Eintritt vor Behandlung', likelihood, '3'),
    score('impact', 'Schaden vor Behandlung', impact, '3'),
    choice('treatment', 'Behandlung', actOptions),
    memo('plan', 'Geplante oder umgesetzte Behandlung', true),
    score('remainingL', 'Eintritt nach Behandlung', likelihood, '2'),
    score('remainingI', 'Schaden nach Behandlung', impact, '3'),
    memo('reason', 'Begründung der Restbewertung', true)
  ],
  task: [
    title('Maßnahme'),
    role(),
    due('Fällig am'),
    choice('priority', 'Priorität', priority, 'Mittel'),
    status(taskStates),
    choice('interval', 'Wiederholung nach Abschluss', [
      ['0', 'Einmalig'],
      ['1', 'Monatlich'],
      ['3', 'Vierteljährlich'],
      ['6', 'Halbjährlich'],
      ['12', 'Jährlich']
    ]),
    note('Auftrag und Erfolgskriterium'),
    memo('result', 'Ergebnis für die Prüfung')
  ],
  control: [
    title('Kurzbezeichnung'),
    text('ref', 'Kennung', true, 44),
    text('group', 'Gruppe', true, 65),
    memo('question', 'Prüffrage', true),
    choice('applies', 'Anwendbarkeit', ['Offen', 'Ja', 'Nein']),
    owner('Verantwortlich', false),
    note('Begründung der Entscheidung'),
    status(['Offen', 'In Arbeit', 'Umgesetzt']),
    due('Nächste Prüfung', false),
    memo('process', 'Umsetzung im Geltungsbereich')
  ],
  evidence: [
    title('Bezeichnung des Nachweises'),
    role(),
    text('origin', 'Quelle oder Ablage', true, 340),
    date('observed', 'Stand des Nachweises'),
    due('Gültig bis einschließlich'),
    choice('result', 'Ergebnis', ['Positiv', 'Abweichung', 'Ungeklärt']),
    note('Beobachtung oder Prüfergebnis')
  ],
  policy: [
    title('Dokumenttitel'),
    role(),
    text('edition', 'Dokumentversion', true, 32),
    due('Wiedervorlage'),
    memo('note', 'Inhalt der Richtlinie', true, 8, 30000)
  ],
  vendor: [
    title('Lieferant oder Partner'),
    role(),
    text('service', 'Leistung', true, 240),
    choice('priority', 'Kritikalität', priority, 'Mittel'),
    due('Nächste Beurteilung'),
    choice('contract', 'Sicherheitsvereinbarung', ['Offen', 'Vereinbart', 'Nicht erforderlich']),
    text('contact', 'Kontakt oder Meldeweg'),
    note('Schutzvorgaben und offene Punkte'),
    memo('chain', 'Unterauftragnehmer und Ausstieg')
  ],
  incident: [
    title('Ereignis'),
    owner('Einsatzleitung'),
    field('observed', 'Bemerkt am', 'datetime-local', { required: true }),
    choice('priority', 'Schweregrad', priority, 'Mittel'),
    status(['Gemeldet', 'Bewertet', 'In Bearbeitung', 'Eingedämmt']),
    due('Nächste Bearbeitung'),
    note('Auswirkungen und Sofortmaßnahmen', true),
    choice('notify', 'Entscheidung über Meldungen', [
      'Zu prüfen',
      'Meldung nötig',
      'Gemeldet',
      'Keine Meldung nötig'
    ]),
    memo('reason', 'Entscheidung, Zeitpunkt und Empfänger'),
    memo('result', 'Ursache und Lehren')
  ],
  audit: [
    title('Auditbezeichnung'),
    owner('Prüfleitung'),
    choice('group', 'Art', ['Intern', 'Extern', 'Lieferant']),
    date('start', 'Beginn'),
    due('Geplanter Abschluss'),
    note('Umfang und Prüfkriterien', true),
    memo('result', 'Schlussfolgerung')
  ],
  finding: [
    title('Feststellung'),
    role(),
    due('Nachprüfung'),
    choice('group', 'Einstufung', ['Hinweis', 'Verbesserung', 'Nebenabweichung', 'Hauptabweichung']),
    note('Soll, Ist und Beobachtung', true),
    memo('reason', 'Ursache'),
    memo('result', 'Korrektur und Wirksamkeit')
  ],
  objective: [
    title('Ziel der Informationssicherheit'),
    role(),
    due('Stichtag'),
    text('measure', 'Kennzahl', true, 90),
    text('unit', 'Einheit', true, 32),
    choice('op', 'Zielrichtung', ['Mindestens', 'Höchstens']),
    field('target', 'Sollwert', 'number', { required: true }),
    field('actual', 'Istwert', 'number', { required: true }),
    note('Messverfahren und Quelle', true)
  ],
  review: [
    title('Anlass oder Zeitraum'),
    owner('Leitung'),
    date('observed', 'Stichtag'),
    due('Nächste Bewertung'),
    memo('note', 'Veränderungen, Rückmeldungen und offene Punkte', true),
    memo('result', 'Entscheidungen, Ressourcen und Verbesserungen', true)
  ]
}
export const linkTypes = {
  asset: ['vendor', 'asset', 'control', 'policy'],
  risk: ['asset', 'control', 'vendor', 'incident', 'finding', 'policy', 'objective', 'evidence'],
  task: [
    'risk',
    'control',
    'asset',
    'evidence',
    'policy',
    'vendor',
    'incident',
    'finding',
    'audit',
    'objective',
    'review'
  ],
  control: ['asset', 'vendor', 'policy', 'control', 'risk', 'evidence'],
  evidence: [
    'control',
    'task',
    'asset',
    'vendor',
    'policy',
    'incident',
    'finding',
    'audit',
    'risk',
    'objective',
    'review'
  ],
  policy: ['control', 'asset', 'vendor'],
  vendor: ['asset', 'control', 'policy'],
  incident: ['asset', 'risk', 'control', 'vendor', 'policy'],
  audit: ['control', 'asset', 'vendor', 'policy', 'risk'],
  finding: ['audit', 'control', 'asset', 'vendor', 'risk'],
  objective: ['control', 'asset', 'risk'],
  review: ['objective', 'audit', 'incident', 'risk', 'vendor', 'finding', 'policy']
}
export const mustLink = { risk: 'asset', finding: 'audit' }
export const signLabels = {
  control: 'Prüfung abschließen',
  risk: 'Restrisiko entscheiden',
  task: 'Abschluss prüfen',
  policy: 'Freigabe prüfen',
  evidence: 'Nachweis prüfen',
  vendor: 'Beurteilung abgeben',
  incident: 'Abschluss prüfen',
  audit: 'Audit abschließen',
  finding: 'Nachprüfung vornehmen',
  review: 'Bewertung freigeben'
}
export const acceptLabel = {
  control: 'Wirksam',
  risk: 'Akzeptiert',
  task: 'Erledigt',
  policy: 'Freigegeben',
  evidence: 'Bestätigt',
  vendor: 'Geprüft',
  incident: 'Geschlossen',
  audit: 'Abgeschlossen',
  finding: 'Behoben',
  review: 'Freigegeben'
}
export const workspaceFields = [
  text('title', 'Name des Arbeitsbereichs', true, 86),
  owner('ISMS-Verantwortung'),
  text('unit', 'Organisationseinheit oder Standort', false, 120),
  memo('scope', 'Geltungsbereich', true, 3, 3000),
  memo('exclusions', 'Grenzen und Ausnahmen'),
  memo('stakeholders', 'Interessierte Parteien, Erwartungen und Schnittstellen'),
  memo('obligations', 'Verpflichtungen und einbezogene Regelwerke'),
  memo('team', 'Zuständigkeiten · ein Name je Zeile', false, 3, 1600),
  choice(
    'threshold',
    'Erhöhte Prüfung ab Risikowert',
    ['5', '6', '8', '9', '10', '12', '15', '16', '20', '25'],
    '10'
  ),
  memo('method', 'Kriterien für die Risikobehandlung'),
  due('Geltungsbereich prüfen am'),
  choice(
    'timeout',
    'Sperren nach Inaktivität',
    [
      ['5', '5 Minuten'],
      ['15', '15 Minuten'],
      ['30', '30 Minuten'],
      ['60', '60 Minuten']
    ],
    '15'
  )
]
export const displayField = (f, v) => {
  if (f.type === 'choice') {
    const a = f.values.find((t) => (Array.isArray(t) ? t[0] : t) === v)
    return Array.isArray(a) ? a[1] : v
  }
  return v
}
export const singular = (k) => kinds[k]?.[0] || 'Eintrag'
export const collection = (k) => kinds[k]?.[1] || titles[k] || 'Einträge'
export const nameOf = (x) => (x?.type === 'control' ? x.ref : x?.code || '')
export const showName = (x) => nameOf(x) + ' · ' + x.title
export function defaults(fields) {
  return Object.fromEntries(fields.map((f) => [f.id, f.initial ?? '']))
}
