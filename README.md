# ISMS Studio

**Welches Risiko gehört zu welchem System? Wer kümmert sich darum? Und reicht der Nachweis noch aus?** ISMS Studio verbindet diese Fragen in einem lokalen Informationssicherheitsmanagementsystem. Es läuft als einzelne HTML-Datei auf Deutsch. Der Betrieb erfordert weder ein Konto noch einen Anwendungsserver.

[Im Browser öffnen](https://godmodeai2025.github.io/isms-tool/) · [HTML herunterladen](https://github.com/GodModeAI2025/isms-tool/releases/download/v1.2.0/ISMS-Studio.html) · [Paket mit Anleitung](https://github.com/GodModeAI2025/isms-tool/releases/download/v1.2.0/ISMS-Studio.zip) · [Arbeitsabläufe und Datenschutz](docs/ANLEITUNG.md) · [Prüfbericht](docs/PRUEFUNG.md) · [Lizenzen](THIRD_PARTY_NOTICES.md)

![Übersicht des fiktiven Bereichs Digitaler Betrieb mit Risikomatrix, Kontrollen und Fristen](docs/uebersicht.png)

## In drei Schritten starten

1. **Datei öffnen.** Die heruntergeladene `ISMS-Studio.html` oder die `index.html` aus dem Repository in einem aktuellen Browser öffnen. Über „Browser testen“ lassen sich die Voraussetzungen prüfen. Für den Einstieg im Beispielbereich auf eine belegte Zelle der Risikomatrix klicken.
2. **Eigene Daten trennen.** Für den klassischen Schutz „Eigener Bereich“ wählen, Geltungsbereich und Verantwortung eintragen und eine starke Passphrase festlegen. Für einen Bereich mit Schlüsseldatei die Bereichsauswahl öffnen und „Post-Quanten-Schutz“ wählen. Die Demo speichert unverschlüsselt. Die Passphrase eines eigenen Bereichs kann niemand zurücksetzen.
3. **Regelmäßig sichern.** Den ersten Download aufbewahren. Nach Änderungen über „Sicherung erstellen“ eine aktuelle `.isms`- oder `.isms-pq`-Datei getrennt vom Browserprofil ablegen. Die Wiederherstellung öffnet eine eigene Kopie.

## Wenn du schon mit 1.1.1 oder älter gearbeitet hast

Bis Version 1.1.1 schrieb Firefox mehrzeilige Texte und Auswahllisten beim Ausfüllen oder Bearbeiten, teils schon beim Öffnen eines Eintrags, lesbar in sein Profil auf der Festplatte. Das galt auch für verschlüsselte Bereiche und für den ausfüllbaren Fragebogen. Einzeilige Felder und Passphrasen waren nicht dabei. Chrome legte auf diese Weise die Person ab, die im Registerfilter ausgewählt war. Seit Version 1.1.2 ist das behoben, alte Reste räumt das Update aber nicht weg.

Erstelle vor dem Aufräumen eine Sicherung. **In beiden Browsern ist im Löschdialog von Haus aus auch das Häkchen für Cookies und Website-Daten gesetzt. Nimm es heraus, sonst löschst du deine Bereiche mit.**

- **Firefox:** Im Menü „Chronik“ auf „Neueste Chronik löschen…“ gehen und „Gesamter Zeitraum“ wählen. Bei „Cookies und Website-Daten“ und den übrigen Punkten das Häkchen entfernen, nur „Browser- und Download-Chronik“ bleibt angehakt. Nach dem Löschen Firefox einmal beenden.
- **Chrome:** In den Einstellungen unter „Datenschutz und Sicherheit“ auf „Browserdaten löschen“ gehen und über „Mehr“ die „Gesamte Zeit“ wählen. Bei „Cookies und andere Websitedaten“ und den übrigen Punkten das Häkchen entfernen, nur „Browserverlauf“ bleibt angehakt. Nach dem Löschen Chrome neu starten und wieder beenden.

Noch offene Fragebögen über „HTML erneut laden“ neu ausgeben. [Messung und Einzelheiten](docs/PRUEFUNG.md#eingaben-im-browserprofil)

## Mit einer Schlüsseldatei arbeiten

Unter **Arbeitsbereiche → Post-Quanten-Schutz** ein Schlüsselpaar erstellen. Die private Datei (`.isms-key`) und die Passphrase getrennt aufbewahren. Beides wird bei jeder Entsperrung benötigt. Mit **Schlüsseldatei prüfen** die Datei vor der ersten Nutzung kontrollieren.

- **Neuen Bereich schützen** richtet einen leeren Bereich mit ML-KEM-768 und AES-256-GCM ein.
- **Geschützte Kopie anlegen** übernimmt den gespeicherten Stand eines offenen Bereichs. Der ursprüngliche Bereich und frühere Dateien behalten ihren bisherigen Schutz.
- **Für Empfänger sichern** verwendet die öffentliche Datei (`.isms-pub`) der anderen Person. Vor dem Download den vollständigen Fingerabdruck über einen zweiten vertrauenswürdigen Weg vergleichen.

[Einrichtung und Wiederherstellung](docs/ANLEITUNG.md#post-quanten-schutz) · [Technisches Dateiformat](docs/SCHLUESSEL.md)

## Unterschreiben, wenn es gebraucht wird

Unter **Arbeitsbereiche → Unterschriften** lässt sich ein eigenes Unterschriftspaar erstellen. Die private Datei (`.isms-sign-key`) und ihre Passphrase werden bei jeder Unterschrift abgefragt und nicht gespeichert. Die öffentliche Datei (`.isms-sign-pub`) wird im Bereich mit selbst vergebenem Namen und verglichenem Fingerabdruck hinterlegt. Ab dann bieten Freigaben und Prüfpakete eine Unterschrift an.

- **Freigaben** zeigen, ob die Unterschrift den heutigen Inhalt des Eintrags noch abdeckt. Bei Kontrollen gilt das auch für die geprüften Nachweise.
- **Prüfpakete** erhalten auf Wunsch eine Unterschrift über das Verzeichnis aller Dateien. Beim Prüfen nennt die App fehlende, zusätzliche und geänderte Dateien. Eine ZIP-Datei, die andere Programme anders auspacken könnten, weist sie ab.
- **Sicherungen** bleiben unverändert. Die Unterschrift liegt als eigene Datei (`.isms-sig`) daneben.
- **Fragebögen** können so ausgegeben werden, dass die antwortende Stelle ihre Rückgabe unterschreibt. Die Unterschrift bleibt am Fragebogen und wird bei jeder Anzeige neu geprüft. Fingerabdruck und öffentliche Datei zeigt der Bogen nach jeder Unterschrift und auf Wunsch erneut.

Namen, Dateinamen und Texte anderer stehen in einem beschrifteten Rahmen, getrennt vom Prüfergebnis der App. In Berichten gilt das erst, wenn der Bereich Unterschriften verwendet.

Eine Unterschrift belegt den verwendeten Schlüssel, nicht die Person. Sie ist keine qualifizierte elektronische Signatur nach eIDAS. Wem ein Schlüssel gehört, regelt die Organisation. Wer keine Unterschriften verwendet, speichert und exportiert wie bisher. Berichte und Prüfpakete sind dann unverändert, nur in den Ansichten der App stehen die Rahmen trotzdem. Sobald ein Bereich Unterschriften verwendet, öffnen ihn Fassungen vor 1.2.0 nicht mehr. [So geht es](docs/ANLEITUNG.md#8-optional-unterschriften-verwenden)

## Eine Kontrolle vom Risiko bis zum Bericht verfolgen

Für einen kritischen Dienst wird ein Ausfall als Risiko erfasst. Eine zuständige Person erhält die Aufgabe, die Wiederherstellung zu proben. Der Prüfbericht belegt das Ergebnis. Sobald die Kontrolle und ein gültiger positiver Nachweis bestätigt sind, kann die Kontrolle als wirksam zählen. Läuft der Beleg ab, weist der Prüfmonitor darauf hin. Ein Klick führt zurück zum betroffenen Eintrag.

| Aufgabe | Werkzeuge |
| --- | --- |
| Den Rahmen bestimmen | Getrennte Bereiche, Schutzbedarf für Vertraulichkeit, Integrität und Verfügbarkeit, Zuständigkeiten und Prüftermine |
| Risiken behandeln | Ausgangs- und Restwerte in der 5×5-Matrix, Schwelle für eine zweite Entscheidung, Maßnahmen als Liste oder auf dem Board |
| Anwendbarkeit erklären | 93 selbst formulierte Fragen zu Anhang A, eigene Kontrollen, separate Fragen zu den Kapiteln 4–10 sowie zu zehn Themen aus § 30 Abs. 2 BSIG |
| Belege sammeln | Anhänge und Prüfsummen, lokale CSV-Auswertungen, ausfüllbare Offline-Fragebögen mit geschützter Rückgabe |
| Prüfen und nachhalten | Richtlinien, Lieferanten, Vorfälle, Audits mit Prüfliste, Feststellungen, Ziele und Leitungsbewertungen |
| Ergebnisse weitergeben | Sechs druckfähige Berichte, CSV-Register, Kalenderdatei und ZIP-Prüfpaket mit optionalen Anhängen |

**Einsatzgrenzen.** Das Werkzeug unterstützt die eigene Beurteilung. Die Kennzahlen bewerten Einträge im gewählten Bereich. Sie geben weder einen Zertifizierungsstand noch eine rechtliche Einstufung an. Es gibt keine automatische Untersuchung von IT-Systemen, kein zentrales Benutzerverzeichnis und keinen Versand an Dritte. Freigaben ohne Unterschrift sind lokale Prüfvermerke mit selbst angegebenem Namen. Das Prüfpaket und die Berichte enthalten Klartext.

## Entwicklung

Für die fertige Datei genügen Browser und lokaler Speicher. Zum Bauen aus dem Quellcode wird Node.js ab 22.16 mit npm benötigt.

~~~sh
npm ci --ignore-scripts
npm run build
npm test
~~~

`src/` enthält die Fachlogik, Oberfläche und Vorlagen. `tools/build.mjs` bündelt die App, den separaten Fragebogen in zwei Fassungen (ohne und mit Unterschrift) und den ZIP-Worker. `npm run check` vergleicht die ausgelieferten Dateien mit einem neuen Build. Die Browserläufe mit getrennten Profilen sind im [Prüfbericht](docs/PRUEFUNG.md) beschrieben.

**Daten vertraulich behandeln.** Halte echte Register, Rückläufe, Prüfpakete, Schlüssel- und Unterschriftsdateien, Passphrasen und Sicherungen aus dem Repository heraus.
