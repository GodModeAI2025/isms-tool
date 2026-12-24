# Prüfbericht für ISMS Studio 1.2.0

**Geprüft am 23. Dezember 2026.** Die vollständige Reihe mit 164 Browserszenarien und alle 48 Fachtests bestanden mit genau der Datei, deren Prüfsumme unten steht. Die Browserläufe verwendeten 176 getrennte Profile mit fiktiven Daten. Die Prüfung der Kopfzeile mit zwölf Profilen, die [Prüfung der Felder](#eingaben-im-browserprofil) und die Wechselprobe mit neun Profilen sind separat erfasst. Die Summen stehen in der [Gesamtbilanz](bilanz.json).

| Merkmal | Ergebnis |
| --- | --- |
| Datei | `index.html`, im Download `ISMS-Studio.html` |
| Größe | 492.599 Bytes, vor den Unterschriften in 1.1.2 324.257 Bytes |
| SHA-256 | `4c7d459cbe171cf921aca99dfe377d07acc76b197772b72d381059f3c2eec453` |
| Browser | Google Chrome 159.0.8154.113, Playwright WebKit 27.2 und Firefox 162.0 |
| Start | Lokale Datei und identische Auslieferung über einen temporären Webserver auf dem eigenen Gerät |
| Protokollierte Bedienung | 7.419 vom Browser als vertrauenswürdig gekennzeichnete Aktivierungen von Schaltflächen, Links oder Klapptexten. Alle 80 in der zentralen Aktionsbehandlung verglichenen Aktionsnamen wurden beobachtet. |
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
| [Unterschriften](../tests/signatures.mjs) | 42 | 42 | 2.064 | Sechs ganze Abläufe mit Unterschriftspaar, hinterlegten Schlüsseln, Freigaben, Prüfpaket, Sicherung und Rückgabe eines Fragebogens, dazu 36 Einzelläufe zu früher gefundenen Mängeln |
| Kernfunktionen | 32 | 32 | 1.822 | Filter, Matrix, Suche, Freigaben, Vorfälle, Richtlinien, Maßnahmen, Audits, Fragebögen, Wiederherstellung und echte Downloads |
| Datenerhalt und Sonderfälle | 30 | 30 | 1.020 | Papierkorb, frühere Fassungen, fehlerhafte Sicherungen, parallele Entwürfe, Bereichskopien und fehlender lokaler Speicher |
| Geschützte Rückgabe | 6 | 6 | 192 | Tatsächlich heruntergeladener Fragebogen, unvollständiger Entwurf, Abbruch, Übernahme und erneute Öffnung |
| Rückgabe über drei Browser | 6 | 18 | 192 | Je ein Browser erstellt den Bogen, einer speichert den Entwurf und einer gibt die fertige Antwort zurück. Alle sechs Reihenfolgen wurden geprüft. |
| Bereichswechsel per Sicherung | 7 | 7 | 104 | Eine Ausgangsdatei und sechs aufeinanderfolgende Wechsel zwischen den Browsern, jeweils in einem neuen Profil |
| Darstellung | 16 | 16 | 1.460 | Je 50 Ansichten, zugängliche Namen, Schaltflächentexte, Größen, Scrollbereiche, Hell- und Dunkelmodus |
| Weitere Bedienwege | 19 | 19 | 214 | Tastatur, Ziehen auf dem Board, mobile Tippziele, WebMCP, Druck und PDF |
| **Summe** | **164** | **176** | **7.419** | **1.431 dokumentierte Prüfschritte mit zugehörigen Zustands- und Dateivergleichen** |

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

## Unterschriften

Die acht übrigen Browsergruppen der Bilanz haben dieselbe Zahl an Profilen, Aktivierungen und Prüfschritten wie vor dem Einbau. Ohne hinterlegten Schlüssel zeigen Freigabe und Prüfpaket keine Unterschriftsfelder, Rückgabe und Wiederherstellung melden dasselbe wie bisher, und der gespeicherte Bestand enthält keine neuen Angaben. Sichtbar bleiben die Einstiege: die Schaltfläche **Unterschriften** unter Arbeitsbereiche und Geltungsbereich, der Haken beim Erstellen eines Fragebogens und ein zugeklappter Abschnitt beim Wiederherstellen. Auch einzelne Hilfetexte erwähnen die Funktion. Eine `.isms`- und eine `.isms-pq`-Sicherung aus einem solchen Bereich ließen sich mit dem Code der Version 1.1.1 öffnen und am 24. Dezember auch mit der veröffentlichten Version 1.1.2. Umgekehrt las die neue Fassung beide Arten der bisherigen, auch mit einem Richtungszeichen im Namen des Absenders. Bereiche mit hinterlegten Schlüsseln, Unterschriften oder einem Bogen für unterschriebene Rückgabe weisen beide Versionen ab. Der Speicher bleibt dabei unverändert, und 1.2.0 öffnet alles wieder.

Die [Fachtests](../tests/signatures.test.mjs) und der [Browserlauf](../tests/signatures.mjs) in Chrome, WebKit und Firefox, jeweils als lokale Datei und über HTTP, enthalten diese Angriffe.

| Versuch | Ergebnis |
| --- | --- |
| Inhalt, Unterschrift, Schlüssel oder Zweck einzeln verändert | Ungültig. Bei Sicherung und Antwort wird nichts übernommen. |
| Unterschrift entfernt | „Ohne Unterschrift“, mit eigenem Hinweis bei hinterlegtem Schlüssel oder vorbereitetem Bogen |
| Mit fremdem Schlüssel neu unterschrieben | Gültig, aber nicht bestätigt. Angezeigt wird der Fingerabdruck. |
| Dieselbe Antwort zweimal eingelesen | Abgewiesen, der Bogen ist abgeschlossen |
| Unterschrift bei einem anderen Eintrag, Bereich oder Fragebogen vorgelegt | Ungültig oder abgewiesen |
| Unterschriebene Antwort in einem fremden Bereich eingelesen | Abgewiesen, dort gibt es den Fragebogen nicht |
| Unterschriebene Sicherung oder unterschriebenes Prüfpaket an Dritte weitergegeben | Bleibt gültig, denn die Unterschrift nennt keinen Empfänger. Ohne eigenen Vergleich erscheint nur der Fingerabdruck. |
| Freigegebener Inhalt ohne neue Entscheidung geändert | Die Unterschrift deckt den heutigen Stand nicht mehr ab |
| Beleg einer freigegebenen Kontrolle ausgetauscht und neu bestätigt | Die Unterschrift deckt den heutigen Stand nicht mehr ab, mit Hinweis auf geänderte Nachweise |
| Unterschrift mit bekanntem Namen und fremdem Schlüssel, auch mit anderer Großschreibung oder unsichtbaren Zeichen | Gültig, in Rot mit dem Hinweis auf den anderen hinterlegten Schlüssel. Beim Hinterlegen eines zweiten Schlüssels unter demselben Namen fragt die App nach. |
| Absendername, Dateiname oder Antworttext, der wie ein Prüfvermerk formuliert ist | Steht unter eigener Beschriftung in einem Rahmen. Das Prüfergebnis erscheint außerhalb und wird aus der aufbewahrten Unterschrift berechnet. |
| Steuer- und Richtungszeichen in Namen und Dateinamen | Erscheinen als Kennung, zum Beispiel `[U+202E]`. Der Text der App daneben behält seine Reihenfolge. |
| Doppeltipp auf eine Taste, unter der die Bestätigung der Rückfrage liegt | Der zweite Tipp bleibt ohne Wirkung. Die Rückfrage nimmt erst nach 500 Millisekunden eine Bestätigung an. |
| Dialog während der Berechnung geschlossen | Nichts wird unterschrieben, gespeichert oder heruntergeladen. Hat das Speichern schon begonnen, läuft es zu Ende und die App meldet das Ergebnis. |
| Übernommenen Nachweis nachträglich geändert | Der Nachweis gibt die unterschriebene Antwort nicht mehr unverändert wieder |
| Datei und `SHA256SUMS` im Prüfpaket gemeinsam angepasst | Dateien passen zum Verzeichnis, die Unterschrift ist ungültig |
| Doppelter Dateiname im ZIP | Abgewiesen |
| ZIP mit gekürzter Längenangabe, mit einem Eintrag außerhalb des Inhaltsverzeichnisses oder mit einem Eintrag hinter dem Ende eines Datenstroms | Abgewiesen |
| `SHA256SUMS` mit ungültigem UTF-8 | Verständliche Meldung statt eines rohen Browserfehlers |
| Name ohne Schlüsseldatei beim Unterschreiben | Abgewiesen, es entsteht kein Paket ohne Unterschrift |
| Browser ohne Web Crypto | Hinweis auf die fehlende Funktion |
| Schlüsseldateien für Verschlüsselung und Unterschrift vertauscht oder umbenannt | Abgewiesen, auch bei gleicher Passphrase |

Nach dem Unterschreiben wurden IndexedDB, `localStorage` und `sessionStorage` sowie der entschlüsselte Bestand nach Passphrase und geheimem Schlüssel durchsucht. Es gab keinen Treffer. axe-core meldete in den geprüften Unterschriftsansichten in Chrome keine Verletzungen, am Desktop hell und mit 390 Pixeln dunkel.

Der ausfüllbare Fragebogen mit einer Frage ist ohne Unterschrift 16.393 Bytes groß und mit Unterschrift 88.949 Bytes. Der Code zum Unterschreiben steckt nur in Bögen, die dafür erstellt werden. Die Inhaltsrichtlinie der App ist unverändert. Der Bogen für unterschriebene Rückgaben hat bei sonst gleicher Richtlinie den Hash seines eigenen Skripts.

Eine unabhängige Durchsicht fand neun Mängel in der ersten Fassung der Unterschriften. Vier davon waren schwer: Ein ZIP konnte in anderen Programmen Dateien enthalten, die die Prüfung nicht sah. Das Prüfergebnis einer Antwort stand als Text in **Quelle oder Ablage**, wo es sich nachahmen ließ und nach Änderungen stehen blieb. Eine Freigabe galt nach dem Austausch eines Belegs weiter als gedeckt. Ein fremder Schlüssel unter bekanntem Namen fiel nicht auf. Alle neun ließen sich nachstellen und sind behoben. Zu jedem der vier schweren und zum fehlenden Web Crypto kam ein Fachtest hinzu. Baut man eine der vier Korrekturen zurück, schlägt der zugehörige Test fehl. Der Browserlauf geht dieselben Fälle in der Oberfläche durch.

Eine zweite Durchsicht fand neun weitere Mängel in Rückfragen, Anzeige und Abbruch. Alle neun ließen sich in Chrome, WebKit und Firefox nachstellen und sind behoben.

| Befund | Heutiges Verhalten | Browserlauf |
| --- | --- | --- |
| Ein Doppeltipp bestätigte den Fingerabdruck, bevor die Rückfrage lesbar war. | Bestätigung erst nach 500 Millisekunden. Das gilt für alle Rückfragen, für die Übernahme von Antworten und CSV-Zeilen sowie im Fragebogen. **Abbrechen** wirkt sofort. | `doppeltipp` |
| Der Schlüsselname aus einer fremden Sicherung stand mitten in der Aufforderung zum Vergleich und konnte sie ins Gegenteil verkehren. | Der Name steht im Rahmen, bis zum Vergleich mit der Beschriftung **Name aus der Sicherung**. | `fremdname` |
| Der Absendername stand im Prüfvermerk, nur durch Anführungszeichen getrennt. | Der Vermerk enthält keinen Namen mehr. Angegebener und hinterlegter Name stehen einzeln darunter, auch im Bericht. | `vermerk` |
| Dateinamen im Prüfpaket konnten eigene Zeilen und umgekehrte Endungen vortäuschen. | Jeder Name ist ein eigener Listenpunkt, Steuerzeichen sind sichtbar. | `dateinamen` |
| Der Antworttext stand ohne Beschriftung unter der Prüffrage. | Vergleich und Nachweis zeigen ihn als **Text aus der Antwortdatei**. | `antworttext` |
| Eine abgebrochene Dateiauswahl schloss den ganzen Dialog. | Der Dialog bleibt mit allen Eingaben offen. | `dateiauswahl` |
| Der Fragebogen zeigte Fingerabdruck und öffentliche Datei nur direkt nach dem Erstellen. | Beides erscheint nach jeder Unterschrift und über **Unterschriftsdatei prüfen**. | `fingerabdruck` |
| Zweimal Escape schloss den Dialog, die Freigabe wurde trotzdem unterschrieben. | Schließen beendet den Vorgang. **Schließen** bleibt auch während der Berechnung bedienbar, ebenso mit der Tabulatortaste. | `abbruch` |
| Ein Richtungszeichen im Schlüsselnamen vertauschte Datum und Uhrzeit im Verlauf. | Angaben zum Ereignis stehen getrennt vom Zeitpunkt. | `verlauf` |

Jeder dieser neun Läufe öffnet die lokale Datei. Er schlägt mit der vorherigen Fassung in allen drei Browsern fehl und besteht mit der jetzigen. Einzeln lassen sie sich mit `QA_CASES` starten, gegen eine andere Datei mit `QA_INPUT`. Zusätzlich wurden sechs Schutzstellen für Abbruch, Sperrzeit und Tastatur probeweise einzeln entfernt. Der Browserlauf meldete jede davon. Das Abbrechen der Dateiauswahl lief in Chrome über einen echten Mausklick mit abgefangenem Systemdialog. In WebKit und Firefox wurde das Ereignis des Dateifelds nachgebildet.

Eine dritte Durchsicht fand fünf weitere Mängel, vier im Verhalten und einen in zwei Sätzen von README und Anleitung. Drei neue Browserläufe decken die vier ab. Sie schlagen mit der vorherigen Fassung in allen drei Browsern fehl und bestehen mit der jetzigen.

| Befund | Heutiges Verhalten | Browserlauf |
| --- | --- | --- |
| Auch ohne Unterschriften sahen Berichte, Prüfpaket und Fragebogen anders aus als vor dem Einbau. | Solange im Bereich kein Schlüssel hinterlegt, nichts unterschrieben und kein Bogen für eine unterschriebene Rückgabe ausgegeben ist, gleichen die sechs Berichte denen der veröffentlichten Fassung Byte für Byte. Der Fragebogen ohne Unterschrift hat wieder denselben Wortlaut und dasselbe Aussehen. | `ohneja` |
| Weiche Trennzeichen aus kopierten Texten erschienen als `[U+00AD]`. | Sie bleiben unsichtbar. Richtungs- und Steuerzeichen werden weiter angezeigt. | `ohneja` |
| Auf niedrigen Bildschirmen lag die Warnung vor einem anderen Schlüssel beim Öffnen der Rückfrage außerhalb des Bildes. Der Hinweis zur ungeschützten Antwort im Fragebogen ebenso. | Passt der Inhalt nicht ins Bild, liegt der Fokus auf der Überschrift statt auf **Abbrechen**. Gemessen mit 844 × 390 Pixeln. | `querformat` |
| Ein neues Unterschriftspaar ging verloren, wenn der Dialog vor dem Laden der privaten Datei geschlossen oder im Fragebogen ein zweites erstellt wurde. | Die App fragt nach. Im Fragebogen ist die Schaltfläche bis dahin gesperrt. | `paarverlust` |

Ein Teil des ersten Befunds bleibt offen: In den Ansichten der App stehen Namen, Dateinamen, Antworten und Begründungen auch ohne Unterschriften im Rahmen, zum Beispiel in Verlauf, Audit, Freigabe und Antwortvergleich. Das weicht von der veröffentlichten Fassung ab. Ohne den Rahmen könnte ein fremder Text dort weiter wie ein Prüfergebnis der App aussehen. Ebenfalls überall gelten die halbe Sekunde in Rückfragen und das Beenden einer laufenden Berechnung beim Schließen. Gespeicherte Texte sind unverändert.

Die ZIP-Prüfung ist streng. Neu gepackte Pakete aus dem Finder werden abgewiesen. Mit `zip` neu gepackte Pakete werden gelesen, melden Dateinamen mit Umlauten aber als abweichend. Als Gegenprobe außerhalb der Testreihe prüfte Node.js 24.19.0 mit seiner eigenen Umsetzung von ML-DSA-65 und Ed25519 eine Unterschrift der App. Beide Teile wurden bestätigt, nach einer Änderung am Text abgelehnt. Das Skript dafür liegt nicht im Repository. Eine externe Prüfung des Verfahrens ersetzt das nicht.

## Eingaben im Browserprofil

Browser sichern halb ausgefüllte Seiten, damit sie nach einem Absturz wieder da sind. Firefox schreibt dafür laufend eine Sitzungsdatei in sein Profil, und zwar lesbar. Die Dialoge der App waren mit `autocomplete="off"` am Formular davon ausgenommen. Firefox wendet diese Angabe aber nur auf einzeilige Felder an. Mehrzeilige Textfelder und Auswahllisten müssen sie selbst tragen, und das fehlte bis Version 1.1.1.

Am 23. Dezember wurde Version 1.1.1 in Firefox 162.0 und Chrome 159 nachgemessen, mit einem eigenen Bereich samt Passphrase und frischen Profilen:

- **Beim Tippen.** Während ein Vorfall erfasst wurde, standen Auswirkungen, Meldeentscheidung und Ursache in Firefox innerhalb von 20 Sekunden lesbar auf der Festplatte, ebenso die gewählten Listeneinträge.
- **Beim Bearbeiten.** Kurz nach dem Start der App genügte es, einen Eintrag zum Bearbeiten zu öffnen. Seine Textfelder standen dann ohne jede Eingabe in der Sitzungsdatei. Lief die App schon länger, blieb die Datei beim bloßen Öffnen leer. Dann reichte eine einzige Änderung, etwa am Titel, und Firefox schrieb auch alle unberührten Textfelder dieses Eintrags weg.
- **Nach dem Sperren.** Das Sperren half nicht. Je nach Ablauf blieben die Texte auch nach dem Beenden von Firefox liegen, zum Beispiel wenn der Tab mit offenem Dialog geschlossen wurde.
- **Im Fragebogen.** Antworten und Begründungen der ausfüllenden Stelle lagen ebenfalls lesbar im Profil, auch nach dem geschützten Herunterladen und dem Schließen der Seite.
- **In Chrome.** Gespeichert wurde die im Registerfilter „Zuständigkeit“ gewählte Person, weil diese Liste zu keinem Formular gehört. Die übrigen Filterlisten waren genauso gebaut. Auch die Vorlage, die beim Anlegen einer Richtlinie im Rückfragedialog gewählt wurde, lag im Profil. Das ist ein fester Titel aus der App, keine eigene Eingabe. Die übrigen Dialoge und der Fragebogen hinterließen nichts.

Titel, Namen in den Dialogen und Passphrasen tauchten in keiner Messung auf. Safari wurde nicht gemessen.

Seit Version 1.1.2 tragen diese Felder die Angabe selbst. Derselbe Ablauf hinterließ danach in beiden Browsern nichts Lesbares mehr, auch mit 1.2.0. Damit das so bleibt, geht die [Prüfung der Felder](../tests/fields.mjs) in drei Browsern durch je 61 Ansichten mit Registern, Dialogen und Fragebogen und meldet jedes ungeschützte Feld. In Version 1.1.1 fand sie je Browser 222 Stellen, in 1.2.0 mit 404 Feldern keine. Sie läuft mit `npm run qa:fields`.

### Alte Reste entfernen

Das Update löscht nichts, was schon im Profil liegt. Nach drei Neustarts mit der neuen Fassung standen die alten Texte immer noch in den Sitzungsdateien von Firefox.

1. Auf 1.1.2 oder neuer wechseln, jeden eigenen Bereich sichern und alle Tabs mit einer älteren Fassung oder einem älteren Fragebogen schließen.
2. In Firefox im Menü „Chronik“ auf „Neueste Chronik löschen…“ gehen und „Gesamter Zeitraum“ wählen. Voreingestellt ist die letzte Stunde.
3. **Bei „Cookies und Website-Daten“ den Haken entfernen, Firefox setzt ihn von sich aus.** Dort liegen die Bereiche der App. Ohne Sicherung wären sie verloren. Angehakt bleibt nur „Browser- und Download-Chronik“.
4. Auf „Löschen“ klicken und Firefox einmal beenden.

In Chrome steht „Browserdaten löschen“ in den Einstellungen unter „Datenschutz und Sicherheit“. Den Zeitraum „Gesamte Zeit“ gibt es dort über „Mehr“. **Auch hier ist „Cookies und andere Websitedaten“ schon angehakt und muss abgewählt werden.** Angehakt bleibt nur „Browserverlauf“. Nach dem Löschen Chrome neu starten und wieder beenden.

Beide Löschdialoge wurden am 23. Dezember auf Deutsch bedient, in Firefox 162.0.2 und Chrome 159, mit frischen Profilen und Resten aus 1.1.1. Blieb nur die Chronik oder der Browserverlauf angehakt, war danach nichts mehr lesbar, und der Vorfall im verschlüsselten Bereich war noch da. Mit den voreingestellten Haken war der Bereich in beiden Browsern gelöscht. Die App startete dann wieder mit dem Beispielbereich. In Chrome verschwand die gewählte Vorlage erst mit dem Neustart. In beiden Browsern sind dann auch die Listen der besuchten Seiten und der geschlossenen Tabs weg. Kopien des Profils in einer Datensicherung des Rechners erreicht das nicht.

Ein mit 1.1.1 oder älter ausgegebener Fragebogen behält den Fehler, weil er eine eigenständige Datei ist. Offene Fragebögen deshalb über „HTML erneut laden“ neu ausgeben. Ein schon gesicherter Zwischenstand ließ sich im neuen Bogen weiterführen. Wer einen alten Bogen in Firefox ausgefüllt hat, sollte dort ebenfalls die Chronik löschen.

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
| Bis Version 1.1.1 schrieb Firefox mehrzeilige Texte und Auswahllisten beim Ausfüllen oder Bearbeiten, teils schon beim Öffnen eines Eintrags, lesbar in sein Profil, auch aus verschlüsselten Bereichen und aus dem Fragebogen. Chrome legte die im Registerfilter gewählte Person ab. | Die Felder schließen das jetzt selbst aus. `npm run qa:fields` geht durch 61 Ansichten je Browser und meldet jedes ungeschützte Feld. Alte Reste verschwinden erst, wenn die Chronik für den gesamten Zeitraum gelöscht und der Browser danach neu gestartet und beendet wird. Dabei den voreingestellten Haken bei „Cookies und Website-Daten“ entfernen, dort liegen die Bereiche. [Schritt für Schritt](../README.md#wenn-du-schon-mit-111-oder-älter-gearbeitet-hast) |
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
