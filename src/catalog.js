// Eigenständige Arbeitshilfen. Die Kennungen erleichtern das Nachschlagen mit der eigenen Normausgabe.
export const frameworks = {
  annex: 'ISO 27001 · Anhang A',
  iso: 'ISO 27001 · Kapitel',
  bsig: 'BSIG · § 30 Abs. 2',
  own: 'Eigene Kontrollen'
}
export const groups = {
  5: 'Organisation',
  6: 'Menschen',
  7: 'Physische Sicherheit',
  8: 'Technik',
  m: 'Managementsystem',
  b: 'Risikomanagement',
  o: 'Eigener Katalog'
}
export const topics = [
  [
    5,
    `Leitlinien freigeben|Welche verabschiedete Leitlinie gilt an diesem Standort und wie erfahren Betroffene von einer Änderung?
Zuständigkeiten klären|Wer entscheidet für den Dienst über Schutzmaßnahmen, wer vertritt diese Person?
Getrennte Freigaben|Zeige an einer konkreten Änderung, wie Beantragung und Genehmigung getrennt sind.
Führung einbinden|Woran erkennt die Leitung, dass die vereinbarten Regeln im Team ankommen?
Behörden erreichen|Wo ist die zuletzt geprüfte Liste der für einen Vorfall zuständigen Stellen?
Fachlicher Austausch|Welche externe Fachrunde lieferte zuletzt einen für uns nützlichen Hinweis?
Gefahrenlage beobachten|Welche Meldung hat zu einer Neubewertung eines eigenen Risikos geführt?
Sicherheit in Projekten|Wie wurde eine Schutzanforderung vor der letzten Projektfreigabe berücksichtigt?
Bestand der Werte|Welche Probe zeigt, dass das Inventar den tatsächlichen Bestand einschließlich Verantwortlichen abbildet?
Zulässige Nutzung|Wie erfährt eine neue Person, wofür sie betriebliche Geräte verwenden darf?
Rückgabe bei Austritt|Womit belegt das Team die Rückgabe von Geräten und Unterlagen bei einem Austritt?
Informationen einstufen|Wie ergibt sich die Schutzklasse aus den Auswirkungen für die Betroffenen?
Informationen kennzeichnen|An welchem Beispiel ist die Einstufung für die Empfänger sichtbar?
Sicher weitergeben|Wie wird ein passender Übertragungsweg vor dem Versand ausgewählt?
Zugriffe begrenzen|Welche fachliche Regel begrenzt den Zugriff auf vertrauliche Bestände?
Identitäten verwalten|Wie werden Konten bei Eintritt, Wechsel und Austritt einer Person angepasst?
Anmeldedaten verwahren|Wer darf Zugangsdaten ausgeben oder zurücksetzen und wie wird die Übergabe bestätigt?
Berechtigungen prüfen|Welche Zugriffsrechte wurden bei der letzten Überprüfung entzogen?
Dienstleister auswählen|Woran erkennt der Einkauf einen Anbieter, dessen Ausfall den Betrieb gefährdet?
Vertragliche Zusagen|Wo ist dokumentiert, was ein Anbieter bei einem Sicherheitsereignis leisten muss?
Technische Lieferkette|Welche kritischen Abhängigkeiten entstehen durch Unterauftragnehmer und bezogene Komponenten?
Anbieter überprüfen|Wie bewertet die Fachstelle Änderungen oder Abweichungen bei einem laufenden Auftrag?
Cloud-Dienste steuern|Wie sind Einführung, zulässige Daten und ein möglicher Ausstieg für einen Cloud-Dienst geregelt?
Vorfallbereitschaft|Welche Übung hat die Erreichbarkeit der zuständigen Personen zuletzt bestätigt?
Ereignisse bewerten|An welchem Fall ist nachvollziehbar, warum ein Ereignis als Vorfall eingestuft wurde?
Auf Vorfälle reagieren|Wer koordiniert die Bearbeitung und hält die Entscheidungen fest?
Aus Vorfällen lernen|Welche konkrete Verbesserung wurde nach einem abgeschlossenen Fall überprüft?
Beweismittel sichern|Wie bleibt bei der Übergabe einer relevanten Datei ihre Herkunft nachvollziehbar?
Schutz im Notbetrieb|Welche Sicherheitsvorgaben gelten auch bei Ausfall eines Kernprozesses?
Technischer Wiederanlauf|Erreichte der letzte Wiederanlauftest die vereinbarte Dauer und den zulässigen Datenverlust?
Bindende Vorgaben|Wer prüft neue Verpflichtungen auf Relevanz für den Geltungsbereich?
Rechte an Inhalten|Wo ist die Nutzungserlaubnis für eingesetzte Software und Unterlagen belegt?
Aufzeichnungen erhalten|Welche Fristen und Zugriffsregeln gelten für verbindliche Aufzeichnungen?
Personenbezogene Daten|Woran sieht man, dass nur berechtigte Stellen die erforderlichen personenbezogenen Daten erhalten?
Unabhängig prüfen|Wer außerhalb des geprüften Arbeitsablaufs hinterfragt dessen Wirksamkeit?
Regeln einhalten|Welche Stichprobe belegt die Einhaltung einer wichtigen internen Regel?
Betrieb beschreiben|Kann die Vertretung mit der aktuellen Anleitung einen wichtigen Betriebsschritt nachvollziehen?`
  ],
  [
    6,
    `Eignung vor dem Einsatz|Welche zulässigen und der Aufgabe angemessenen Prüfungen sind vor dem Einsatz abgeschlossen?
Pflichten vereinbaren|Wo sind für die Rolle die vereinbarten Sicherheitsaufgaben festgehalten?
Lernen und sensibilisieren|Woran erkennt das Team nach der Schulung, dass das Gelernte anwendbar ist?
Regelverstöße bearbeiten|Wie werden mögliche Verstöße vertraulich und nach einem einheitlichen Verfahren behandelt?
Rollenwechsel und Austritt|Welche Vertraulichkeitspflichten bestehen auch nach dem Wechsel der Aufgabe fort?
Vertraulichkeit vereinbaren|Für welche Zusammenarbeit sind Zusagen zur Verschwiegenheit vereinbart und überprüft?
Mobiles Arbeiten|Welche Schutzvorkehrungen gelten bei der Arbeit unterwegs oder von zu Hause?
Ereignisse melden|Können neue Mitarbeitende den internen Meldeweg ohne Hilfe finden und nutzen?`
  ],
  [
    7,
    `Schutzbereiche abgrenzen|Wie sind öffentlich zugängliche Flächen von Bereichen mit sensiblen Werten getrennt?
Zutritt regeln|Wie lässt sich für einen Besuch die erteilte Zutrittsberechtigung nachvollziehen?
Räume absichern|Welche Prüfung zeigt, dass vertrauliche Unterlagen am Standort angemessen geschützt sind?
Standort überwachen|Wer erkennt einen unberechtigten Zutritt und bearbeitet den Hinweis?
Umweltgefahren berücksichtigen|Welche Vorkehrungen sind für standorttypische Gefahren wie Hitze oder Wasser dokumentiert?
In Schutzzonen arbeiten|Welche Einweisung ist vor Arbeiten in besonders geschützten Räumen nötig?
Arbeitsplatz verlassen|Wie werden Bildschirme und Unterlagen bei Abwesenheit gesichert?
Geräte aufstellen|Wie ist ein wichtiges Gerät vor unbeabsichtigter Beschädigung oder Einsicht geschützt?
Werte außer Haus|Wie werden Geräte während Transport und Außenterminen verwahrt?
Speichermedien verwalten|Wie bleiben Ausgabe, Transport und Rückgabe von Datenträgern nachvollziehbar?
Versorgung absichern|Was zeigt der letzte Funktionstest der Ersatzversorgung?
Leitungswege schützen|Wie werden sensible Kabelwege vor Beschädigung und unbefugtem Zugriff geschützt?
Wartung begleiten|Wer begleitet Wartungseinsätze und bestätigt den ordnungsgemäßen Abschluss?
Geräte aussondern|Wie wird vor Weitergabe oder Entsorgung die sichere Bereinigung bestätigt?`
  ],
  [
    8,
    `Endgeräte verwalten|Welche Geräte weichen vom freigegebenen Schutzprofil ab und wie werden die Lücken bearbeitet?
Erhöhte Rechte|Wie werden weitreichende Rechte befristet und nach ihrem Einsatz überprüft?
Zugriff auf Daten beschränken|Welche Stichprobe zeigt, dass nur die vorgesehenen Rollen einen Datenbestand sehen?
Quellcodezugriff|Wer darf Quelltexte ändern und wer prüft die Berechtigungen dafür?
Anmeldung absichern|Welche Nachweise zur Anmeldung belegen den vorgesehenen zweiten Faktor und geregelte Ausnahmen?
Kapazität planen|Welche Messung zeigt ausreichende Reserven für die erwartete Last?
Schutz vor Schadsoftware|Wo werden Abweichungen beim Schutz der verwendeten Geräte bearbeitet?
Sicherheitsupdates steuern|Wie werden relevante Herstellerhinweise priorisiert und die Erledigung nachverfolgt?
Konfigurationen pflegen|Wie werden Abweichungen vom freigegebenen Sollzustand nachvollziehbar behandelt?
Daten löschen|Welche Probe bestätigt, dass ein abgelaufener Datenbestand gemäß Löschkonzept entfernt wurde?
Sensible Inhalte verdecken|Welche Datenfelder sehen Personen ohne fachlichen Bedarf nur in gekürzter Form?
Unerwünschte Weitergabe|Wie kontrolliert das Team die erlaubten Wege für vertrauliche Informationen?
Sichern und zurückspielen|Welche Rücksicherung zeigt, dass die benötigten Daten vollständig wiederverwendbar sind?
Ausweichbetrieb|Welche Komponente kann bei einem Ausfall übernehmen und wann wurde dies geprobt?
Protokolle führen|Welche wichtigen Vorgänge lassen sich mit den geschützten Protokollen nachvollziehen?
Betrieb beobachten|Wer nimmt Auffälligkeiten entgegen und wie werden Entscheidungen dazu festgehalten?
Uhrzeiten abgleichen|Wie wird die Vergleichbarkeit der Zeitstempel in verschiedenen Systemen geprüft?
Systemwerkzeuge begrenzen|Wer darf besonders mächtige Wartungswerkzeuge verwenden?
Software freigeben|Wie ist für eine Installation die Herkunft und Freigabe belegt?
Netze betreiben|Welche Verantwortlichen prüfen die vereinbarten Schutzvorgaben im laufenden Netzbetrieb?
Netzdienste vereinbaren|Welche Sicherheitszusagen und Prüfungen sind für bezogene Netzdienste vereinbart?
Netzbereiche trennen|Wie ist belegt, dass die vorgesehenen Grenzen zwischen Netzbereichen eingehalten werden?
Webzugriffe steuern|Wer entscheidet über Regeln und begründete Ausnahmen beim Zugriff auf Webseiten?
Verschlüsselung einsetzen|Wie werden Schutzbedarf, eingesetzte Verfahren und die Verantwortung für Schlüssel festgelegt?
Sicher entwickeln|Welche Schutzprüfungen durchläuft eine Änderung von der Planung bis zur Auslieferung?
Sicherheit einer Anwendung|An welcher Anforderung lässt sich das erwartete Sicherheitsverhalten einer Anwendung ablesen?
Architekturentscheidungen|Wie wurde eine wichtige Vertrauensgrenze bei der Systemgestaltung berücksichtigt?
Qualität des Quellcodes|Welche vereinbarten Regeln zur sicheren Programmierung sind in einer Prüfung belegt?
Prüfungen vor Freigabe|Welche sicherheitsbezogenen Abnahmekriterien wurden vor der letzten Auslieferung bestätigt?
Entwicklung durch Dritte|Wer überprüft die vereinbarten Sicherheitsleistungen externer Entwicklungsteams?
Umgebungen trennen|Wie sind Entwicklung, Abnahme und produktiver Betrieb voneinander abgegrenzt?
Änderungen steuern|Was zeigen Freigabe, Rückfallplanung und Abschlusskontrolle einer konkreten Änderung?
Daten für Tests|Wie wird verhindert, dass in einer Testumgebung unnötige Echtdaten auftauchen?
Prüfungen im Betrieb|Wie werden Prüfzeit, erlaubter Umfang und Schutz des laufenden Betriebs abgestimmt?`
  ],
  [
    'm',
    `Kontext und Grenzen|Welche internen und externen Themen, betroffenen Gruppen und Schnittstellen bestimmen den Geltungsbereich?
Verantwortung der Leitung|Wie belegt die Leitung ihre Entscheidungen, die Sicherheitsziele und die Verteilung von Verantwortung?
Planung|Wie sind Ziele, Chancen, Risiken und geplante Änderungen im Arbeitsplan verankert?
Unterstützung|Welche Ressourcen, Kompetenzen und gelenkten Dokumente stehen zur Verfügung?
Umsetzung im Betrieb|Wie werden geplante Abläufe und die Behandlung der Risiken im Alltag gesteuert?
Leistung bewerten|Wie gelangen Messwerte und Erkenntnisse aus Audits in die Bewertung durch die Leitung?
Verbesserung|Was wurde nach einer Abweichung geändert und wie wurde die Verbesserung überprüft?`
  ],
  [
    'b',
    `Risiko und Leitlinien|Wo werden die Risiken des IT-Betriebs bewertet und die dazugehörigen Regeln beschlossen?
Vorfälle bewältigen|Wer bewertet, koordiniert und dokumentiert Sicherheitsvorfälle?
Geschäftsbetrieb aufrechterhalten|Welche Übung verbindet Krisenführung, Ersatzbetrieb und die Wiederherstellung gesicherter Daten?
Lieferkette|Wie werden Risiken unmittelbarer Dienstleister vor und während der Zusammenarbeit bewertet?
Lebenszyklus der IT|Wie fließen Sicherheitsanforderungen in Beschaffung, Entwicklung, Wartung und den Umgang mit Schwachstellen ein?
Wirksamkeit beurteilen|Mit welchen Prüfungen wird festgestellt, ob die Schutzmaßnahmen ihr Ziel erreichen?
Grundlagen und Schulungen|Welche alltäglichen Sicherheitspraktiken werden wiederholt eingeübt?
Kryptografische Verfahren|Wer entscheidet über die Auswahl, Nutzung und regelmäßige Überprüfung der Verfahren?
Personal, Zugriffe und Werte|Wie werden Mitarbeitende, ihre Berechtigungen und zugeordnete Systeme gemeinsam verwaltet?
Anmeldung und Kommunikation|Wo sind starke Anmeldung und geschützte Kommunikationswege auch für einen Notfall vorgesehen?`
  ]
]
export const catalogue = topics.flatMap(([section, rows]) =>
  rows.split('\n').map((line, i) => {
    const [title, question] = line.split('|')
    const source = section === 'm' ? 'iso' : section === 'b' ? 'bsig' : 'annex'
    const ref =
      section === 'm'
        ? 'Kap. ' + (i + 4)
        : section === 'b'
          ? '§ 30 Nr. ' + (i + 1)
          : 'A.' + section + '.' + (i + 1)
    return { ref, title, question, source, group: groups[section] }
  })
)
export const cross = {
  '§ 30 Nr. 1': ['A.5.1', 'A.5.7', 'A.5.8', 'Kap. 6'],
  '§ 30 Nr. 2': ['A.5.24', 'A.5.25', 'A.5.26', 'A.5.27', 'A.5.28', 'A.6.8'],
  '§ 30 Nr. 3': ['A.5.29', 'A.5.30', 'A.8.13', 'A.8.14'],
  '§ 30 Nr. 4': ['A.5.19', 'A.5.20', 'A.5.21', 'A.5.22'],
  '§ 30 Nr. 5': ['A.8.8', 'A.8.25', 'A.8.26', 'A.8.29'],
  '§ 30 Nr. 6': ['A.5.35', 'A.5.36', 'Kap. 9'],
  '§ 30 Nr. 7': ['A.6.3', 'A.6.8'],
  '§ 30 Nr. 8': ['A.8.24'],
  '§ 30 Nr. 9': ['A.5.9', 'A.5.15', 'A.5.16', 'A.5.18', 'A.6.5'],
  '§ 30 Nr. 10': ['A.8.5', 'A.8.20', 'A.8.21']
}
export const templates = {
  Zugriffsregelung: `Zweck
Nur berechtigte Personen erhalten Zugriff auf die für ihre Aufgabe benötigten Informationen.

Beantragen und freigeben
Die fachlich zuständige Stelle dokumentiert Zweck, Umfang und Laufzeit. Eine zweite Person prüft die Freigabe für besonders weitreichende Rechte.

Änderungen
Bei Rollenwechsel oder Austritt prüft die verantwortliche Stelle die bisher vergebenen Zugänge.

Prüfung
[Prüfintervall, verantwortliche Funktion und Ablage der Stichproben ergänzen.]`,
  'Sicherung und Wiederanlauf': `Geltungsbereich
[Systeme und Datenbestände eintragen.]

Ziele
[Zulässigen Datenverlust und Wiederherstellungszeit je Dienst festlegen.]

Ablauf
Sicherungen werden getrennt vom laufenden System verwahrt. Das Betriebsteam prüft Fehlschläge und dokumentiert Rücksicherung, Dauer und Ergebnis einer Übung.

Freigabe
[Verantwortung und Prüfintervall ergänzen.]`,
  'Umgang mit Vorfällen': `Erkennen
Ereignisse über den vereinbarten internen Meldeweg mit Zeitpunkt und betroffenen Diensten erfassen.

Bearbeiten
Die zuständige Stelle bewertet die Auswirkung und dokumentiert Maßnahmen, Belege und Entscheidungen über weitere Meldungen.

Nachbereiten
Ursachen und Verbesserungen in einer gemeinsamen Nachbesprechung festhalten.

[Kontakte, Vertretung und geprüfte Meldewege ergänzen.]`,
  Sicherheitsleitlinie: `Ziel
[Schutzziele, betroffene Gruppen und Geltungsbereich beschreiben.]

Verantwortung
Die Leitung bestimmt Zuständigkeiten und überprüft die Zielerreichung. Beschäftigte erhalten verständliche Hinweise und einen Meldeweg.

Verbesserung
Ergebnisse aus Vorfällen, Risiken und Audits fließen in die nächste Bewertung ein.

[Verantwortliche und Termine ergänzen.]`
}
