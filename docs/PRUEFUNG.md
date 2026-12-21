# Prüfbericht für ISMS Studio 1.1.1

**Geprüft am 21. Dezember 2026.** Alle 30 Fachtests und 122 Browserszenarien bestanden. Die Browserläufe verwendeten 134 getrennte Profile mit fiktiven Daten. Die Prüfung der Kopfzeile mit zwölf Profilen und die Wechselprobe mit neun Profilen sind separat erfasst. Die Kennzahlen gelten ausschließlich für die folgende App-Datei.

| Merkmal | Ergebnis |
| --- | --- |
| Datei | `index.html`, im Download `ISMS-Studio.html` |
| Größe | 324.145 Bytes |
| SHA-256 | `d35da7515d50bdb3a11d954b6326164449a8e1738e3b3cdc002eab02b0b1661e` |
| Browser | Google Chrome 159.0.8154.113, Playwright WebKit 27.2 und Firefox 162.0.1 |
| Start | Lokale Datei und identische Auslieferung über einen temporären Webserver auf dem eigenen Gerät |
| Protokollierte Bedienung | 5.355 vom Browser als vertrauenswürdig gekennzeichnete Aktivierungen von Schaltflächen, Links oder Klapptexten. Alle 71 in der zentralen Aktionsbehandlung verglichenen Aktionsnamen wurden beobachtet. |
| Netzwerk und Fehler | Keine unerwartete Anfrage und kein protokollierter Anwendungs- oder Konsolenfehler in den geprüften Abläufen, einschließlich des Schließens der Profile |

Die Zahl der Aktivierungen enthält Wiederholungen und auch Abbrüche. Eingaben, einzelne Tastendrücke, Ziehbewegungen und Dateiinhalte werden zusätzlich auf ihre Wirkung geprüft. Die Zählung belegt keine vollständige Abdeckung aller möglichen Kombinationen von Inhalten, Browsern und Zuständen.

## Was aus dem Vergleich entstanden ist

| Anregung | Umsetzung in der HTML-Datei | Grenze |
| --- | --- | --- |
| [Athereon](https://www.athereon.de/produkt/isms) beschreibt Aufgabenverteilung, Abläufe und automatisierte Berichte. | Getrennte Geltungsbereiche, wiederkehrende Maßnahmen, Prüfentscheidungen mit Begründung und sechs Berichte | Benannte Verantwortung, keine zentrale Rechteverwaltung oder automatische Zustellung |
| [Intervalid](https://intervalid.com/intervalid-isms/) verbindet die Erfassung des Schutzbedarfs mit Fragebögen, Kennzahlen und Audits. | Asset-Bezüge, Risikobewertung vor und nach Behandlung, ausfüllbare Fragebögen, Feststellungen und Leitungsbewertungen | Kein Anbieterportal. Der externe Austausch erfolgt durch Dateien. |
| [Vanta](https://www.vanta.com/landing/iso-27001) beschreibt fortlaufende Überwachung, automatisches Sammeln von Belegen und Bezüge zwischen Regelwerken. | Prüfmonitor mit Fristen und Belegversionen, thematische Verknüpfungen, lokale Auswertung von drei Arten von Prüflisten | Keine Verbindung zu Cloud-Konten. Aktualität und Vollständigkeit hängen von der eingelesenen Quelle ab. |

Die Anwendung, ihre Texte und das Beispielszenario sind eigenständig. Der Funktionsvergleich bezieht sich auf öffentlich beschriebene Angebote. Es wurden keine Kundenkonten oder geschützten Ansichten der Anbieter verwendet.

Die 93 Referenzen aus [Anhang A](https://www.iso-27001.at/iso-270012022-annex-a-alle-93-controls/) verteilen sich auf 37 organisatorische, acht personenbezogene, 14 physische und 34 technische Fragen. Dazu kommen sieben Arbeitsfragen zu den Kapiteln der [ISO/IEC 27001](https://www.iso.org/standard/27001) und zehn gesonderte Themen nach [§ 30 Abs. 2 BSIG](https://www.gesetze-im-internet.de/bsig_2025/__30.html). Die Fragen ersetzen weder den Normtext noch eine fachliche Prüfung der Anwendbarkeit. Sie ergeben keine Aussage zur gesetzlichen Betroffenheit oder Zertifizierung.

## Was die Prüfungen belegen

| Bereich | Szenarien | Profile | Aktivierungen | Geprüfte Wirkung |
| --- | ---: | ---: | ---: | --- |
| [Post-Quanten-Schutz](../tests/postquantum.mjs) | 6 | 6 | 351 | Schlüsseldateien, Kopie, zweites Fenster, Empfänger, Wiederherstellung und Löschung |
| Kernfunktionen | 32 | 32 | 1.822 | Filter, Matrix, Suche, Freigaben, Vorfälle, Richtlinien, Maßnahmen, Audits, Fragebögen, Wiederherstellung und echte Downloads |
| Datenerhalt und Sonderfälle | 30 | 30 | 1.020 | Papierkorb, frühere Fassungen, fehlerhafte Sicherungen, parallele Entwürfe, Bereichskopien und fehlender lokaler Speicher |
| Geschützte Rückgabe | 6 | 6 | 192 | Tatsächlich heruntergeladener Fragebogen, unvollständiger Entwurf, Abbruch, Übernahme und erneute Öffnung |
| Rückgabe über drei Browser | 6 | 18 | 192 | Je ein Browser erstellt den Bogen, einer speichert den Entwurf und einer gibt die fertige Antwort zurück. Alle sechs Reihenfolgen wurden geprüft. |
| Bereichswechsel per Sicherung | 7 | 7 | 104 | Eine Ausgangsdatei und sechs aufeinanderfolgende Wechsel zwischen den Browsern, jeweils in einem neuen Profil |
| Darstellung | 16 | 16 | 1.460 | Je 50 Ansichten, zugängliche Namen, Schaltflächentexte, Größen, Scrollbereiche, Hell- und Dunkelmodus |
| Weitere Bedienwege | 19 | 19 | 214 | Tastatur, Ziehen auf dem Board, mobile Tippziele, WebMCP, Druck und PDF |
| **Summe** | **122** | **134** | **5.355** | **1.239 dokumentierte Prüfschritte mit zugehörigen Zustands- und Dateivergleichen** |

- **Schutz und Datenübernahme.** Der Test öffnete die ausgegebene Sicherung nach jeder Übergabe erneut. Alle 500 Assetzeilen einschließlich mehrzeiligem Text, Unicode, Semikolon und Anführungszeichen, die Referenzen und der Anhang mit 1.230.288 Bytes blieben erhalten. Ein zusätzlicher Verlaufseintrag dokumentiert jeweils die Wiederherstellung. 501 Importzeilen wurden ohne Teilübernahme abgelehnt. Für Dateinamen wurden gleichwertige Unicode-Schreibweisen berücksichtigt. Der Inhalt wurde bytegenau verglichen.
- **Absturz.** In Chrome wurde unter beiden Startarten der Renderer per DevTools-Protokoll beendet. Nach Wiederöffnung war der letzte bestätigte Bearbeitungsentwurf verfügbar. Der reguläre Datensatz blieb bis zur bewussten Übernahme unverändert. Speicherentzug wurde simuliert. Die Inaktivitätssperre wurde mit vorgestellter Browseruhr geprüft. Es gab keinen Stromausfalltest und keine Zusicherung für die letzten noch ungespeicherten Eingaben.
- **Prüfentscheidungen.** Eine positive Feststellung über die Wirksamkeit verlangt einen aktuellen bestätigten Nachweis. Geänderte Fassungen, Gültigkeit, Abweichungen und Wiedervorlagen wurden getrennt geprüft. Bei erhöhtem Restrisiko wurden die zweite Angabe und die Leitungsentscheidung kontrolliert. Freitext ist kein Nachweis einer Identität.
- **Austausch.** Bei den Fragebögen wurden der Zwischenstand, die endgültige Antwort, falsche Passphrasen, das Verwerfen der Vorschau und die beiden ungeprüften Nachweise nach dem erneuten Öffnen geprüft. Beim Prüfpaket wurden die ZIP-Einträge ausgelesen und die gespeicherten Prüfsummen nachgerechnet. Die angehängte Datei wurde mit und ohne ausdrückliche Auswahl geprüft.
- **Druck.** Die sechs gespeicherten HTML-Berichte wurden separat geöffnet. Am Aufruf von `window.print` wurde der Druckinhalt abgegriffen, mit Chrome als A4-PDF gesetzt und mit `pdftotext -layout` erneut gelesen. Die sechs PDF-Dateien enthalten insgesamt 39 Seiten. Die Anwendbarkeitserklärung enthält alle 93 Referenzen genau einmal. Bedienelemente der App fehlen im Drucktext. Der native Systemdialog und ein Papierdruck blieben ungeprüft.
- **WebMCP.** In Chrome mit eingeschalteter Testfunktion `--enable-features=WebMCP` wurde `isms_overview` über die echte Browserschnittstelle lokal und über HTTP abgerufen. Der Test verglich die vier Zahlen und prüfte Abbruch, Widerruf, Bereichswechsel sowie Sperren. Kein externer Assistent erhielt Daten. Das Ergebnis gilt nicht für alle Browserkonfigurationen.

## Schlüsseldateien und Wechsel von 1.0 auf 1.1

Die [Gesamtbilanz](bilanz.json) erfasst unter anderem die sechs neuen Schlüsselläufe. Jede Browser-Engine öffnete die HTML-Datei lokal sowie über einen lokalen Webserver. Ein falsch zugeordnetes Schlüsselpaar und eine falsche Passphrase wurden abgewiesen. Die öffentliche Datei ließ sich aus der privaten Datei bytegleich wiederherstellen. Der Test bestätigte den Entwurf nach erneutem Laden, Sicherungen aus dem jeweils zweiten Tab in beiden Richtungen, den Abbruch ohne Download und die erneute Sicherung der wiederhergestellten Kopie. Nur die zum Löschen ausgewählte Kopie wurde entfernt.

Der [unabhängige Empfängertest](../tests/pq.test.mjs) lief in Node.js 24.19.0 mit dessen experimenteller nativer ML-KEM-768-Unterstützung. Node erzeugte ein eigenes Schlüsselpaar. Die Anwendung erstellte für den öffentlichen Schlüssel eine Sicherung. Der native Empfänger öffnete die Datei und verglich die vollständigen Daten. Ein erster Versuch mit dem vollständigen Kapseltext als Kontext überschritt das 1.024-Byte-Limit des Prüfempfängers. Das endgültige Format bindet den SHA-256-Wert der binären Kapsel ein. Die erneute Gegenprobe bestand. Im Browserlauf prüfte ein erster Test die Anzahl der Bereiche vor der Anzeige des Dialogs. Der Nachtest wartet auf die Überschrift und ermittelt erst dann die Anzahl.

**Zusätzliche Wechselprobe mit neun Profilen.** Der [Versionswechsel](../tests/versionswechsel.mjs) ist getrennt von der obigen Summe dokumentiert. Drei Sitzungen erstellten je einen klassischen Bereich mit Anhang in 1.0.0. Nach dem Wechsel zur aktuellen Datei am selben Ort blieb die Sicherung in Chrome, WebKit und Firefox jeweils bytegleich. Drei neue Profile lasen die alten Sicherungen ein und verschlüsselten sie für die beiden anderen Browser. Die drei Empfängerprofile öffneten alle sechs Dateien, verglichen jeweils die 49.500 Bytes des Anhangs und öffneten den erneut gesicherten Stand. [Einzelergebnisse und Prüfsummen](Versionswechsel.json)

Die Prüfung belegt den getesteten Austausch und die Wiederherstellung. Es gab keine formale Validierung, Zertifizierung oder externe Prüfung der kryptografischen Implementierung. Zu Schlüsselverlust, Empfängerprüfung und Klartextausgaben siehe [Schutz und Grenzen](SCHLUESSEL.md#grenzen).

## Suche auf Touchgeräten

In Version 1.1.0 begrenzte die Regel für Touchgeräte die Suche auf 44 Pixel Breite. Bei 1.024 CSS-Pixeln verteilte Chrome „Durchsuchen“ auf elf Zeilen und „⌘ K“ auf zwei. Die Kopfzeile war dadurch rund 217 Pixel hoch. In Version 1.1.1 misst die Suche an derselben Stelle in allen drei Browsern 215 × 44 Pixel. Text und Tastenkürzel stehen in einer Zeile. Die Kopfzeile ist 64 Pixel hoch.

Die [Prüfung der Kopfzeile](../tests/search.mjs) erfasst Textrechtecke, Zeilen, Abstände und das Ziel in der Mitte der Schaltfläche. Die zwölf Profile kombinieren drei Browser mit Maus oder Touch sowie lokaler Datei oder lokalem HTTP. Elf Breiten von 320 bis 1.440 CSS-Pixeln und Grundschriftgrößen von 100, 135 und 200 Prozent ergeben 396 Messungen.

Beim Wechsel zwischen Hoch- und Querformat öffnete sich der Treffer „Supporteingang“ in allen zwölf Profilen. Auch die Suche bei ausgeblendeter Seitenleiste sowie das Öffnen mit ⌘ K und Strg K und das Schließen mit Escape wurden geprüft. Mit `npm run qa:search` lässt sich diese Prüfung separat ausführen. Die Messwerte stehen in `artifacts/Suche.json`.

## Bedienung und Gestaltung

![Maßnahmen auf dem Board im Dunkelmodus](board.png)

Desktop und schmale Ansicht folgen den Gestaltungsregeln aus [Apple Design Skill](https://github.com/dickwu/apple-design-skill/tree/eb3fb3a0dccdd957c53a48a28c258cd9163d942b) und [Apple Design von Emil Kowalski](https://github.com/emilkowalski/skills/tree/82d613b20ae1ef6e8c1951232d8f8edabf784f95/skills/apple-design). Die [Seitenleiste](https://developer.apple.com/design/human-interface-guidelines/sidebars) ordnet die Register am Desktop. Auf schmalen Flächen bietet die [Tableiste](https://developer.apple.com/design/human-interface-guidelines/tab-bars) vier direkte Ziele und „Mehr“. Systemschrift, sichtbarer Tastaturfokus und eine reduzierte Bewegungseinstellung orientieren sich an [Typografie](https://developer.apple.com/design/human-interface-guidelines/typography) und [Barrierefreiheit](https://developer.apple.com/design/human-interface-guidelines/accessibility). Die violette Akzentfarbe, Matrix und verdichtete Darstellung sind eigene Gestaltungsentscheidungen.

- Je 50 Ansichten in Chrome und WebKit mit 320, 390, 768, 820, 1.024 und 1.440 CSS-Pixeln. Hinzu kamen 390 Pixel mit auf 135 Prozent gesetzter Grundschrift und 1.440 Pixel im Dunkelmodus. Insgesamt wurden 800 Zustände untersucht. Im geprüften Umfang gab es keine überbreite Seite oder abgeschnittenen Schaltflächentexte. Für schmale Ansichten wurden die im Test erfassten Bedienziele auf mindestens 44 × 44 CSS-Pixel kontrolliert.
- axe-core prüfte 100 Ansichten und zwölf zusätzliche Fragebogenzustände in Chrome. Die gewählten Regeln meldeten keine Verletzungen. In den Hauptansichten blieben für axe 120 Farbkontraste unentscheidbar. Eine zweite Berechnung verwendete die Hintergrundebenen und bei der teiltransparenten Leiste die beiden extremen Untergründe. Das kleinste Verhältnis dieser Fälle war 6,09 zu 1. Die 41 definierten Farbpaare ergaben je Profil mindestens 4,94 zu 1.
- Bei geöffneter Berichtsvorschau wurden die Mittelpunkte und Fokusversuche an 176 dahinterliegenden Navigationszielen geprüft. Alle blieben gesperrt. Die sechs Berichte waren bei 320 und 1.440 Pixeln in allen drei Browsern mit Tabulator, Bild auf und ab, Pos1, Ende und Escape bedienbar.
- Die kleinen Bildschirmgrößen und Berührungen wurden im Browser simuliert. WebKit ist hier die Test-Engine. Physische Geräte, VoiceOver und die native Safari-App waren nicht Teil des Nachweises. Die Prüfung ist keine formelle WCAG-Abnahme.

## Befunde und Nachtests

| Früherer Befund | Korrektur und Prüfung |
| --- | --- |
| Ein mehrfach geöffneter Entwurf konnte die andere Fassung verdrängen. | Versionsvergleich beim Sichern und eigene Kopie für konkurrierende Entwürfe. Drei Fenster, veralteter Löschversuch und beide Inhalte im Download geprüft. |
| Ein alter Verlaufseintrag konnte nach erneuter Vergabe einer eigenen Kontrollkennung die Wiederherstellung behindern. | Historische Fassungen werden getrennt validiert. Übernahme der Sicherung, Wiedergabe des früheren Anhangs und Schutz vor unzulässigen Doppelungen geprüft. |
| „Nicht geprüft“ konnte einen Prüfpunkt als erledigt erscheinen lassen. | Ein solcher Eintrag lässt die Quote bei 0 von 1 und verhindert den Abschluss. CSV, HTML und erneute Prüfung stimmen überein. |
| Beim Ziehen konnte der Bildlauf die Karte unter dem Zeiger verändern. | Die Kennung der anfangs berührten Karte bleibt maßgeblich. Sperrfall, übrige Karten und Zustand nach Reload kontrolliert. |
| Die Anfrage für dauerhaften Speicher konnte offen bleiben. | Der Dialog lässt sich schließen. Die weitere Arbeit und der Download bleiben möglich. Der Browser entscheidet über die Speicherzusage. |
| Kleine Ziele und Auswahlfelder im mobilen Fragebogen. | Maße, Zeilenumbrüche und Kontraste überarbeitet. Erneute Prüfung der Darstellung und der Bedienung. |
| Chrome meldete beim Verlassen einen blockierten Aufruf des eingebetteten Symbols. | Die geschützte Ansicht wird sofort geräumt. Erst bei Rückkehr wird der Sperrbildschirm aufgebaut. Zurücknavigation, simulierte Cache-Rückkehr und Konsolenmeldungen bis nach dem Schließen geprüft. |
| Der Bildlauf in der Berichtsvorschau war über die Tastatur schwer erreichbar. Sehr schnelle Sprünge wurden teils verschluckt. | Benannter, fokussierbarer Lesebereich mit eigenem Tastaturweg. 36 Kombinationen einschließlich schneller Wiederholungen und Fokusrückkehr bestanden. |

## Nachvollziehen

Für eine frische Entwicklungsumgebung werden Node.js ab 22.16, npm, die Playwright-Browser sowie `pdftotext` aus Poppler benötigt. Die Testdaten gehören in ein frisches, isoliertes Arbeitsverzeichnis. Für Installation und Browser-Download wird Netzwerkzugriff benötigt. Die App selbst bleibt eine einzelne lokale Datei.

~~~sh
npm ci --ignore-scripts
npx playwright install chromium firefox webkit
npm run build
npm run format:check
npm run qa:all
~~~

Für die zusätzliche Wechselprobe eine unveränderte HTML-Datei aus [Version 1.0.0](https://github.com/GodModeAI2025/isms-tool/releases/tag/v1.0.0) bereithalten. Das Prüfprogramm prüft deren SHA-256 vor der ersten Verwendung und arbeitet anschließend in einem eigenen temporären Verzeichnis.

~~~sh
QA_PREVIOUS_HTML="/Pfad/zur/alten/ISMS-Studio.html" QA_OUT=wechsel node tests/versionswechsel.mjs
~~~

Die Prüfprogramme verwenden neue Profile, die Datei und einen nur lokal erreichbaren temporären HTTP-Ursprung. `CHROME` kann auf die lokale Chrome-Programmdatei zeigen. Diese Abnahme verwendete Google Chrome in der Chromium-Konfiguration. Der WebMCP-Test erfordert die entsprechende Testfunktion. Ohne die benötigte Browserunterstützung wird er nicht als bestanden gewertet.

Die Einzelprotokolle, Beispielausgaben und Bilder landen unter `artifacts/`. Die Auswertung in `tools/bilanz.mjs` prüft Dateihash, vollständige Matrix, Fehlerlisten, registrierte Aktionsnamen, Profilwechsel, Farbproben und die erzeugten PDF-Dateien. Für die verwendete Sperrdatei lieferte `npm audit` am Prüftag keine gemeldeten Schwachstellen. Daraus folgt keine allgemeine Sicherheitsfreigabe. Die [Bedienungsanleitung](ANLEITUNG.md) beschreibt den sicheren Umgang mit eigenen Daten und die Grenzen der lokalen Speicherung.
