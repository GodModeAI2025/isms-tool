import { createData, save, decide, examine, event } from './model.js'
import { days, day, inspect } from './rules.js'
export function demoData() {
  const it = 'IT-Betrieb',
    org = 'Organisation',
    ciso = 'ISMS-Team',
    lead = 'Leitung',
    hr = 'Personal',
    qa = 'Interne Revision'
  const db = createData(
    {
      title: 'Digitaler Betrieb',
      owner: ciso,
      team: [it, org, ciso, lead, hr, qa].join('\n'),
      scope:
        'Betrieb eines fiktiven Kundenportals einschließlich Support und Verwaltung der Zugriffsrechte.',
      unit: 'Beispielbereich Nord',
      exclusions:
        'Der Betrieb der Gebäude liegt außerhalb des Bereichs. Der Zutritt zum Büro wird einbezogen.',
      stakeholders:
        'Nutzende erwarten Verfügbarkeit. Beschäftigte brauchen klare Meldewege. Partner vereinbaren einen Notbetrieb.',
      obligations:
        'Eigene Sicherheitsleitlinie und vereinbarte Servicezeiten. Anwendbarkeit weiterer Vorgaben gesondert klären.',
      method:
        'Ab einem Restrisiko von 10 zusätzlich die Leitung einbeziehen. Maßnahmen erhalten einen Nachweis und einen Termin.',
      due: days(64)
    },
    true
  )
  const refs = inspect(db).refs,
    id = (ref) => refs.get(ref).id
  const add = (k, title, owner, due, fields = {}, links = []) =>
    save(db, k, { title, owner, due: days(due), ...fields, links })
  const approve = (r, actor, text) => decide(db, r.id, true, actor, text)
  const v = add('vendor', 'Rechenzentrum Nord · Beispiel', org, 42, {
    service: 'Betrieb der virtuellen Server',
    priority: 'Hoch',
    contract: 'Vereinbart',
    note: 'Zutrittsliste quartalsweise prüfen. Nachweis zur Wiederherstellung anfordern.',
    chain: 'Unterauftragnehmer vorab anzeigen. Rückgabe der Datenträger dokumentieren.'
  })
  const w = add('vendor', 'Versanddienst · Beispiel', org, 8, {
    service: 'Versand von Benachrichtigungen',
    priority: 'Hoch',
    contract: 'Offen',
    note: 'Löschfrist für Adressen klären.'
  })
  approve(v, qa, 'Prüfprotokoll der Betriebsstätte liegt vor.')
  const asset = (title, owner, group, privacy, integrity, availability, links = []) =>
    add(
      'asset',
      title,
      owner,
      75,
      { group, privacy, integrity, availability, place: 'Standort Nord' },
      links
    ).id
  const portal = asset('Kundenportal', it, 'Anwendung', 'Hoch', 'Hoch', 'Sehr hoch', [v.id])
  const directory = asset('Verzeichnisdienst', it, 'Dienst', 'Sehr hoch', 'Sehr hoch', 'Hoch', [portal])
  const files = asset('Vertragsarchiv', org, 'Information', 'Sehr hoch', 'Hoch', 'Normal')
  const office = asset('Arbeitsgeräte', it, 'Gerät', 'Hoch', 'Hoch', 'Normal')
  const service = asset('Supporteingang', org, 'Prozess', 'Hoch', 'Normal', 'Hoch', [w.id])
  const archive = asset('Sicherungsziel', it, 'System', 'Hoch', 'Sehr hoch', 'Hoch', [v.id])
  const policy = add(
    'policy',
    'Zugriffe und Rollen',
    ciso,
    58,
    {
      edition: '1.2',
      note: 'Rechte werden auf Antrag erteilt. Die fachliche Leitung bestätigt den Bedarf vor der Zuweisung.\n\nDer IT-Betrieb vergleicht jedes Quartal die vergebenen Berechtigungen mit den aktuellen Rollen und entzieht nicht mehr benötigte Rechte.'
    },
    [directory, id('A.5.18')]
  )
  approve(policy, lead, 'Verteiler und Zuständigkeit sind festgelegt.')
  add(
    'policy',
    'Notfallhandbuch',
    it,
    18,
    {
      edition: '0.3',
      note: 'Entwurf für den Wiederanlauf des Portals.\n\nZuerst den betroffenen Dienst und die letzte nutzbare Sicherung bestimmen. Wiederanlauf im Vier-Augen-Prinzip prüfen.'
    },
    [archive, id('A.5.30')]
  )
  const packs = [
    [
      'Freigabeprotokoll der Leitung',
      ciso,
      ['A.5.1', 'A.5.2', 'A.5.4'],
      'Leitung und Stellvertretung haben die Leitlinien mit ihrem Geltungsbereich verabschiedet.'
    ],
    [
      'Bestandsliste mit Zuständigkeiten',
      org,
      ['A.5.9', 'A.5.10', 'A.5.12', 'A.5.13'],
      'Jeder Dienst ist mit Schutzklasse, Nutzungshinweis und Ansprechperson erfasst.'
    ],
    [
      'Rollenabgleich des Verzeichnisdienstes',
      it,
      ['A.5.15', 'A.5.16', 'A.5.17', 'A.5.18', 'A.8.2', 'A.8.3'],
      'Stichprobe von zwölf Berechtigungen mit dem freigegebenen Rollenplan abgeglichen.'
    ],
    [
      'Rückgabeprotokoll bei Rollenwechsel',
      hr,
      ['A.5.11', 'A.6.2', 'A.6.5', 'A.6.6'],
      'Austrittsliste mit Gerätequittungen, Pflichten und deaktivierten Konten abgeglichen.'
    ],
    [
      'Übung zum Vorfallablauf',
      ciso,
      ['A.5.24', 'A.5.25', 'A.5.26', 'A.5.27', 'A.6.8'],
      'Beispielereignis mit dem Team bewertet, gemeldet und nachbesprochen.'
    ],
    [
      'Schließbuch des Standorts',
      org,
      ['A.7.1', 'A.7.2', 'A.7.3'],
      'Empfang, Zutrittsliste und Schließbereiche bei einer Begehung geprüft.'
    ],
    [
      'Protokoll der Geräteverwaltung',
      it,
      ['A.8.1', 'A.8.7', 'A.8.8', 'A.8.9'],
      'Die geprüften Geräte nutzen die freigegebene Konfiguration und den aktuellen Wartungsstand.'
    ],
    [
      'Probelauf der Wiederherstellung',
      it,
      ['A.8.13', 'A.5.30'],
      'Sicherung aus einem unabhängigen Ziel in eine leere Testumgebung eingespielt.'
    ]
  ]
  for (const [index, [title, owner, keys, note]] of packs.entries()) {
    for (const ref of keys) {
      const c = refs.get(ref)
      save(
        db,
        'control',
        {
          ...c,
          owner,
          applies: 'Ja',
          due: days(90 + index),
          note: 'Der Betrieb des Portals benötigt einen geregelten Ablauf für „' + c.title + '“.',
          status: 'Umgesetzt',
          process: note
        },
        c.id
      )
    }
    const e = add(
      'evidence',
      title,
      owner,
      index === 7 ? -3 : index === 2 ? 9 : 60 + index,
      { origin: 'Prüfordner · Abschnitt ' + (index + 1), observed: days(-35), result: 'Positiv', note },
      keys.map(id)
    )
    if (index !== 7) {
      approve(e, qa, 'Inhalt und Quelle anhand der Stichprobe geprüft.')
      for (const ref of keys) approve({ id: id(ref) }, qa, 'Die Stichprobe zeigt den vorgesehenen Ablauf.')
    }
  }
  for (const ref of [
    'A.5.19',
    'A.5.20',
    'A.5.21',
    'A.5.22',
    'A.5.23',
    'A.5.29',
    'A.6.3',
    'A.6.7',
    'A.7.7',
    'A.7.9',
    'A.8.5',
    'A.8.14',
    'A.8.15',
    'A.8.16',
    'A.8.24',
    'A.8.32',
    'Kap. 4',
    'Kap. 6',
    '§ 30 Nr. 3',
    '§ 30 Nr. 7'
  ]) {
    const c = refs.get(ref)
    save(
      db,
      'control',
      {
        ...c,
        owner: ref === 'A.6.3' ? hr : it,
        applies: 'Ja',
        note: 'Die Anforderung betrifft den Portalbetrieb und die daran beteiligten Stellen.',
        status: 'In Arbeit',
        due: days(45)
      },
      c.id
    )
  }
  for (const ref of ['A.7.6', 'A.8.30', 'A.8.33']) {
    const c = refs.get(ref)
    save(
      db,
      'control',
      {
        ...c,
        owner: ciso,
        applies: 'Nein',
        note:
          ref === 'A.7.6'
            ? 'Der Bereich betreibt keine eigenen gesonderten Sicherheitszonen.'
            : ref === 'A.8.30'
              ? 'Im Beispielbereich wird keine Softwareentwicklung ausgelagert.'
              : 'Im Beispielbereich findet keine Entwicklung mit Testdaten statt. Bitte beim Aufbau eines Entwicklungsteams neu bewerten.'
      },
      c.id
    )
  }
  const risk = (title, owner, levels, asset, ref, note, plan, reason, due) =>
    add(
      'risk',
      title,
      owner,
      due,
      {
        likelihood: levels[0],
        impact: levels[1],
        remainingL: levels[2],
        remainingI: levels[3],
        note,
        plan,
        reason
      },
      [asset, id(ref)]
    ).id
  const rc = risk(
    'Ausfall des Kundenportals',
    it,
    '4535',
    portal,
    'A.8.14',
    'Ein einzelner Betriebsstandort kann den Dienst unterbrechen.',
    'Zweiten Standort testen und Wiederanlaufzeit messen.',
    'Umschaltprobe steht noch aus.',
    4
  )
  const ra = risk(
    'Fehlende zweite Anmeldestufe',
    it,
    '5444',
    directory,
    'A.8.5',
    'Einzelne aktive Konten haben keinen zweiten Faktor.',
    'Ausnahmen auslaufen lassen und Abdeckung kontrollieren.',
    'Ausnahmen im Bereitschaftsdienst sind noch aktiv.',
    12
  )
  const rb = risk(
    'Unvollständige Sicherung',
    it,
    '4525',
    archive,
    'A.8.13',
    'Vorhaltedauer deckt längere Ausfälle nicht ab.',
    'Rücksicherung unter realistischen Bedingungen wiederholen.',
    'Sicherung des letzten Zeitraums ist noch zu prüfen.',
    18
  )
  const rd = risk(
    'Unbeabsichtigte Weitergabe',
    org,
    '3423',
    files,
    'A.5.14',
    'Verträge können beim Versand falsch zugeordnet werden.',
    'Zugriff auf erforderliche Rollen begrenzen.',
    'Adressprüfung und separate Freigabe senken die Häufigkeit.',
    40
  )
  const re = risk(
    'Verlust eines Arbeitsgeräts',
    it,
    '3413',
    office,
    'A.7.9',
    'Mobile Geräte verlassen regelmäßig das Gebäude.',
    'Geräte inventarisieren und Rückgabe protokollieren.',
    'Die Geräte enthalten nur temporäre Daten.',
    55
  )
  const rf = risk(
    'Verspätete Supportantwort',
    org,
    '4232',
    service,
    'A.5.20',
    'Der Versand externer Hinweise kann ausfallen.',
    'Ersatzweg mit dem Dienstleister vereinbaren.',
    'Das Team kann Anfragen im Portal weiter bearbeiten.',
    66
  )
  const rg = risk(
    'Unklare Vertretung im Notfall',
    ciso,
    '4433',
    portal,
    'A.5.29',
    'Bei Abwesenheit verzögert sich die Übergabe.',
    'Vertretung in einer Übung erproben.',
    'Übergabeprotokoll liegt als Entwurf vor.',
    34
  )
  const rh = risk(
    'Veraltete Rollen nach Wechsel',
    hr,
    '4322',
    directory,
    'A.5.18',
    'Alte Rechte können erhalten bleiben.',
    'Berechtigungen im Quartal abgleichen.',
    'Der letzte Vergleich war vollständig.',
    71
  )
  for (const i of [rd, re, rh])
    decide(db, i, true, lead, 'Bewertung akzeptiert. Im nächsten Turnus erneut vorlegen.')
  const inc = add(
    'incident',
    'Verzögerte Portalantwort',
    it,
    6,
    {
      priority: 'Mittel',
      observed: days(-2) + 'T09:18',
      status: 'Eingedämmt',
      note: 'Zugriffe waren für acht Minuten verzögert. Ausweichdienst aktiviert.',
      notify: 'Keine Meldung nötig',
      reason: 'Im Übungsszenario war ausschließlich der Testdienst betroffen.'
    },
    [portal, rc]
  )
  const audit = add(
    'audit',
    'Zugriffsprüfung',
    qa,
    13,
    { start: days(-5), note: 'Stichprobe der Rollen und Anmelderegeln für den Portalbetrieb.' },
    [id('A.5.18'), id('A.8.5'), directory]
  )
  examine(db, audit.id, id('A.5.18'), 'Bestanden', qa, 'Alle neuen Rollen wurden freigegeben.')
  examine(
    db,
    audit.id,
    id('A.8.5'),
    'Abweichung',
    qa,
    'Zwei Konten sind noch von der Mehrfaktor-Anmeldung ausgenommen.'
  )
  add(
    'audit',
    'Wiederanlauf und Notbetrieb',
    qa,
    56,
    { start: days(48), note: 'Wiederanlauf und Vertretung mit dem Betrieb durchspielen.' },
    [id('A.8.13'), id('A.5.30')]
  )
  const finding = inspect(db).sets.finding[0]
  const task = (title, owner, due, priority, links, status = 'Offen', result = '', interval = '0') =>
    add(
      'task',
      title,
      owner,
      due,
      {
        priority,
        status,
        interval,
        result,
        note: 'Ergebnis und Rückmeldung im Arbeitsbereich hinterlegen.'
      },
      links
    )
  task('Mehrfaktor-Anmeldung abschließen', it, -4, 'Kritisch', [ra, id('A.8.5'), finding.id], 'In Arbeit')
  task('Wiederherstellung testen', it, -1, 'Hoch', [rb, id('A.8.13')], 'In Arbeit', '', '3')
  task('Lieferantenvereinbarung ergänzen', org, 2, 'Hoch', [w.id, rf])
  task('Ausweichstandort erproben', it, 5, 'Hoch', [rc, inc.id])
  task(
    'Vertretungsplan bestätigen',
    ciso,
    9,
    'Mittel',
    [rg],
    'Zur Prüfung',
    'Übergabe mit beiden Vertretungen durchgespielt.'
  )
  task('Schulung aktualisieren', hr, 16, 'Mittel', [id('A.6.3')], 'Offen', '', '12')
  task('Ablagekonzept abstimmen', org, 22, 'Niedrig', [files, rd])
  const t = task(
    'Rollenabgleich durchführen',
    it,
    -12,
    'Mittel',
    [rh, id('A.5.18')],
    'Zur Prüfung',
    'Quartalsliste geprüft.'
  )
  approve(t, qa, 'Vollständiger Abgleich bestätigt.')
  add(
    'objective',
    'Wirksame Anmeldung',
    it,
    28,
    {
      measure: 'Konten mit zweitem Faktor',
      unit: '%',
      target: '100',
      actual: '96',
      note: 'Auswertung des monatlichen Kontenberichts.'
    },
    [id('A.8.5'), ra]
  )
  add(
    'objective',
    'Notfallreaktion',
    it,
    47,
    {
      measure: 'Zeit bis zur ersten Reaktion',
      op: 'Höchstens',
      unit: 'Minuten',
      target: '30',
      actual: '19',
      note: 'Aus dem Protokoll der letzten Notfallübung.'
    },
    [id('A.5.26')]
  )
  add(
    'review',
    'Quartalsgespräch',
    lead,
    90,
    {
      observed: day(),
      note: 'Die Zugriffsprüfung zeigt zwei ausstehende Änderungen. Der Notfallablauf wurde geübt.',
      result: 'Kapazität für die Umstellung und den nächsten Wiederherstellungstest einplanen.'
    },
    [audit.id, ra, rb]
  )
  db.log = []
  event(db, db.scope, 'Beispielbereich eingerichtet')
  return db
}
