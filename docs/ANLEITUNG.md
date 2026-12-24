# Mit ISMS Studio arbeiten

[Start](../README.md) · [Prüfung und Grenzen](PRUEFUNG.md) · [Quellen und Lizenzen](../THIRD_PARTY_NOTICES.md)

## 1. Den ersten Bereich einrichten

Öffne die HTML-Datei in einem aktuellen Browser auf einem vertrauenswürdigen Gerät. Du kannst im Beispiel „Digitaler Betrieb“ alles ausprobieren. Die Organisation und sämtliche Daten dort sind erfunden. **Die Demo speichert ohne Verschlüsselung.** Wenn beim Start „Nur im Arbeitsspeicher“ steht, gehen diese Änderungen beim Schließen verloren.

Wähle **Browser testen** in der oberen Leiste. Eigene Bereiche benötigen IndexedDB und Web Crypto. Die Prüfung informiert auch über optionale Fähigkeiten. Ein WebMCP-Hinweis oder eine ausstehende Bestätigung für dauerhaften Speicher verhindert die Arbeit mit einem verfügbaren lokalen Speicher nicht.

Für die Variante mit einer privaten Schlüsseldatei gehe direkt zu [Post-Quanten-Schutz](#post-quanten-schutz). Für den bisherigen Schutz mit einer Passphrase folge diesen Schritten.

1. Wähle **Eigener Bereich** in der Demo oder **Neuer Bereich** in der Bereichsauswahl.
2. Trage Name, Verantwortung und Geltungsbereich ein. Beispiel für die Abgrenzung eines Systems wäre „Betrieb des internen Bestellportals einschließlich Sicherung und Wiederanlauf“.
3. Verwende eine lange, einmalige Passphrase mit mindestens zwölf Zeichen. Hinterlege sie getrennt nach den Regeln deiner Organisation. Es gibt keine zentrale Wiederherstellung.
4. Überprüfe, ob die erste Sicherung heruntergeladen wurde. Der Dateiname zeigt eine kurze Bereichskennung und das Datum. Der Name des Bereichs wird beim gesperrten Start ausgeblendet.
5. Ergänze unter **Geltungsbereich** die Grenzen, Beteiligten, Vorgaben, Zuständigkeiten und Bewertungskriterien. Lege fest, ab welchem Restwert eine weitere Entscheidung erforderlich ist.

Am Desktop findest du alle Bereiche links. Auf einem schmalen Bildschirm öffnet **Mehr** die vollständige Navigation. Tippe oben auf **Durchsuchen** oder auf die Lupe, um alle Register zu durchsuchen. Bei wenig Platz zeigt die Kopfzeile nur die Lupe. **⌘ K** und **Strg K** öffnen die Suche auch dann. **Escape** schließt einen Dialog. Bei bearbeiteten Daten auf die Rückfrage achten.

### Post-Quanten-Schutz

Du kannst einen einzelnen Bereich oder eine Kopie für einen Empfänger mit einem Schlüsselpaar schützen. Es gibt keine automatische Umstellung. Vorhandene `.isms`-Dateien bleiben lesbar.

1. Klicke oben auf den aktuellen Arbeitsbereich oder wähle auf dem Startbildschirm **Post-Quanten-Schutz**. Wähle **Schlüsselpaar erstellen** und bestätige eine lange, einzigartige Passphrase.
2. Lade die **private Datei** (`.isms-key`) und die **öffentliche Datei** (`.isms-pub`) herunter. Bewahre die private Datei, ihre Sicherheitskopie, die Passphrase und die Datensicherungen getrennt auf. Gib nur die öffentliche Datei weiter. Die App hat keinen Ersatzschlüssel.
3. Öffne **Schlüsseldatei prüfen** und wähle die private Datei und ihre Passphrase. Vergleiche den Fingerabdruck. Hier kannst du die zugehörige öffentliche Datei später erneut herunterladen.
4. Über **Neuen Bereich schützen** kannst du mit einem leeren Bereich beginnen. Für bestehende Daten öffne den bisherigen Bereich, speichere alle offenen Eingaben und wähle **Geschützte Kopie anlegen**. Die Kopie enthält den gespeicherten Stand mit Verlauf, Papierkorb und Anhängen. Unbestätigte Entwürfe verbleiben im alten Bereich. Die ursprüngliche Demo bleibt unverschlüsselt.
5. Lege die erste Sicherung (`.isms-pq`) an einem geschützten Ort ab. Öffne sie probeweise in einem zweiten Browserprofil über **Post-Quanten-Sicherung öffnen**. Wähle dazu die Sicherung, die private Schlüsseldatei und deren Passphrase. Öffne einen konkreten Eintrag und vergleiche seine Anhänge. Prüfe den gesicherten Stand, bevor du über die Aufbewahrung des Originals entscheidest.

**Regelmäßig sichern.** Die Aktion **Sicherung erstellen** übernimmt den Schutz des geöffneten Arbeitsbereichs. Der Bereich ist beim nächsten Start mit „ML-KEM-768“ und seiner Kennung markiert. Du benötigst die passende private Datei und deren Passphrase zum Entsperren, zum Wiederherstellen und zum Löschen über die App.

**Weitergabe.** Vereinbare einen zweiten vertrauenswürdigen Kontaktweg. Lass dir vom Empfänger nur die öffentliche Datei geben. Wähle **Für Empfänger sichern**. Vergleiche den vollständigen SHA-256-Fingerabdruck in allen 16 Gruppen mit der Anzeige des Empfängers. Bei Abweichung abbrechen. Die Datei enthält den gesamten gespeicherten Bestand inklusive Papierkorb. Sie wird auf dein Gerät heruntergeladen. Die Übermittlung organisierst du selbst. Wer den öffentlichen Schlüssel besitzt, kann Dateien für den Empfänger erstellen. Prüfe den Absender separat.

**Schlüsselwechsel.** Erzeuge und prüfe ein neues Schlüsselpaar. Öffne den alten Bereich mit dem alten Schlüssel und lege eine geschützte Kopie mit dem neuen Schlüssel an. Frühere Sicherungen benötigen weiterhin den alten Schlüssel. **Kopie nur mit Passphrase** erzeugt ausdrücklich einen klassischen Bereich. Bei Verdacht auf Verlust prüfe, welche früheren Kopien noch im Umlauf sind.

**Verlust.** Weder der öffentliche Schlüssel noch die Passphrase allein können die private Datei ersetzen. Ist der Bereich noch offen, kannst du eine neue geschützte Kopie mit einem anderen Schlüsselpaar erstellen. Ist er gesperrt und fehlen die nötigen Zugangsdaten, bleibt nur eine unabhängig lesbare Sicherung.

[Verfahren und Dateiformate](SCHLUESSEL.md)

## 2. Einen realen Vorgang abbilden

### Asset, Risiko und Behandlung

Lege unter **Assets** einen Dienst, eine Information oder ein System an. Beurteile Vertraulichkeit, Integrität und Verfügbarkeit einzeln. Der höchste Wert bestimmt den angezeigten Schutzbedarf. Verknüpfe anschließend unter **Risiken** ein konkretes Szenario mit mindestens einem Asset.

Bewerte Eintritt und Schaden auf der Skala von 1 bis 5 jeweils vor der Behandlung und für die verbleibende Gefährdung. Die Matrix multipliziert die beiden Werte. Im Beispiel ergeben 4 × 5 den Wert 20. Nach einer erprobten Wiederherstellung könnten 2 × 3 verbleiben. Hinterlege die Gründe für die Schätzung.

| Wert | Einstufung im Studio |
| --- | --- |
| 1–4 | Niedrig |
| 5–9 | Mittel |
| 10–14 | Hoch |
| 15–25 | Kritisch |

Die Farben bezeichnen feste Klassen. Die Schwelle für eine zusätzliche Entscheidung ist davon unabhängig. Ab dem gewählten Wert, anfangs 10, erfordert die Annahme des Restrisikos eine zweite Namensangabe und die dokumentierte Leitungsentscheidung. **Ein eingegebener Name ist kein Identitätsnachweis.** Bei Bedarf außerhalb der Anwendung authentisiert freigeben und einen Beleg hinterlegen. Eine freiwillige [Unterschrift](#8-optional-unterschriften-verwenden) belegt zusätzlich, mit welchem Schlüssel die Entscheidung bestätigt wurde.

Wechsle in der Übersicht zwischen **Vorher** und **Restrisiko**. Eine belegte Zelle öffnet genau die passenden Szenarien. Eine offene Maßnahme allein senkt keinen eingetragenen Wert. Prüfe und begründe die Restbewertung bei Änderungen erneut.

### Von der Aufgabe zur Kontrolle

1. Erstelle eine **Maßnahme** mit Auftrag, Zuständigkeit, Termin und Erfolgskriterium. Verknüpfe das Risiko oder die betreffende Kontrolle. Bei einem Wiederherstellungstest könnte das Ziel lauten, dass der Dienst innerhalb von vier Stunden wieder verfügbar ist.
2. Ändere den Status auf dem Board oder im Formular. Trage das tatsächliche Ergebnis ein, wähle **Zur Prüfung** und dokumentiere die Entscheidung. Bei wiederkehrenden Aufgaben erzeugt der bestätigte Abschluss einen Folgetermin.
3. Bewerte die Anwendbarkeit der **Kontrolle**, etwa A.8.13 für das Sicherungsbeispiel. Begründe die Entscheidung. Ist das Verfahren bereits eingeführt, dokumentiere den Stand **Umgesetzt**.
4. Erfasse unter **Nachweise** das Ergebnis, seine Herkunft, den Beobachtungszeitpunkt und die Gültigkeit. Verknüpfe die Kontrolle. Bestätige erst nach inhaltlicher Prüfung den Nachweis, dann die Kontrolle. Für Änderungen steht die Rückgabe mit Begründung zur Verfügung.

Die App zählt eine Kontrolle als wirksam, solange sie anwendbar, umgesetzt, bestätigt und fristgerecht ist und mindestens eine bei der Entscheidung berücksichtigte positive Nachweisfassung noch gilt. Ein gültiger abweichender Beleg setzt die Bewertung bereits vor Bestätigung aus. Die dokumentierte Rückgabe einer fehlerhaften Abweichung wird berücksichtigt. Wird die einzige positive Nachweisfassung geändert, ist eine neue Prüfung nötig. Unter **Prüfmonitor** findest du unter anderem abgelaufene Belege, offene Entscheidungen und Fristen.

### Was bedeutet der Ring in der Übersicht?

Die **Anwendbarkeitserklärung** oder **SoA** (Statement of Applicability) umfasst die 93 Referenzen aus Anhang A und die selbst hinzugefügten Kontrollen. Im Nenner des Rings stehen die als anwendbar bewerteten Kontrollen, im Zähler die davon wirksamen. Beim Demo-Start sind das 29 von 47, gerundet 62 Prozent. Die weiteren 43 offenen und drei ausgenommenen Einträge bleiben separat sichtbar. Prüfe diese Zahlen gemeinsam. Der Ring ist keine Bewertung der Zertifizierungsreife.

Die sieben Fragen zu den Kapiteln 4–10 und die zehn Fragen zu den Themen des § 30 Abs. 2 BSIG werden getrennt geführt. Die thematischen Bezüge zwischen Kontrollen sind Orientierungshilfen. Ein verknüpfter Nachweis kann für mehrere Fragen relevant sein. Jede Kontrolle erhält ihre eigene Entscheidung. Die Prüffragen sind eigenständig verfasst. Für die tatsächlichen Anforderungen die maßgebliche Fassung der [ISO/IEC 27001](https://www.iso.org/standard/27001) und die einschlägigen [gesetzlichen Vorgaben](https://www.gesetze-im-internet.de/bsig_2025/__30.html) heranziehen.

## 3. Nachweise ohne Systemzugriff sammeln

### CSV einlesen

Wähle im jeweiligen Register **Import** oder unter **Nachweise** die Aktion **Prüfliste auswerten**. Wähle die Vorlage aus und lade die zugehörige Beispiel-CSV herunter. Nutze UTF-8, eindeutige Spaltennamen wie in der Vorlage, Datum im Format `JJJJ-MM-TT` sowie Ja oder Nein für Prüfergebnisse.

| Vorlage | Auswertung |
| --- | --- |
| Assets | Bis zu 500 neue Einträge je Datei mit Zuständigkeit und Schutzbedarf |
| Eigene Kontrollen | Bis zu 500 Kennungen mit Bezeichnung, Gruppe und Prüffrage |
| Mehrfaktor-Anmeldung | Aktive Konten mit zweitem Faktor. Inaktive Konten werden getrennt gezählt. |
| Wiederherstellungstest | Geprüfte Dienste mit erfolgreicher Rücksicherung |
| Schulungsteilnahme | Teilnahme je eindeutiger Kennung |

Für die drei Prüflisten sind jeweils bis zu 10.000 Zeilen möglich. Pro Datei gilt die Grenze von 2.000.000 Bytes. Doppelte Kennungen oder ungültige Zeilen stoppen den Import. Kontrolliere die Vorschau vor der Übernahme. Verwende für Personen und Konten möglichst neutrale Kennungen.

Die Prüflisten ergeben jeweils einen zusammengefassten Nachweis mit Summen und SHA-256-Prüfsumme der Ausgangsdatei. Bewahre die Quelle gemäß deinem Nachweiskonzept auf. Die Einzelzeilen der Prüfliste werden verworfen. Ein Prüflauf liest nur die von dir ausgewählte Datei und nimmt keine Verbindung zum Quellsystem auf.

### Externe Stellen befragen

1. Unter **Fragebögen → Fragen auswählen** Empfänger, Rückgabetermin und bis zu 100 Fragen festlegen. Kontrolliere die Auswahl vor dem Download.
2. Prüfe, welche Inhalte du weitergeben darfst. Die einzelne HTML-Datei enthält die ausgewählten Fragen, ihre Titel und Kennungen sowie den Termin im Klartext. Empfängername, interne Nachweise und andere Antworten bleiben im Studio.
3. Übermittle den Bogen über einen vereinbarten Weg. Der Empfänger öffnet die Datei in seinem Browser. Ein Zwischenstand lässt sich mit eigener Passphrase schützen und im gleichen Bogen fortsetzen. Der Bogen speichert Eingaben nicht automatisch.
4. Lass dir die **fertige** geschützte JSON-Antwort zurückgeben. Vereinbare die Rückgabe-Passphrase über einen getrennten Kanal. Die Passphrase deines Arbeitsbereichs bleibt bei dir.
5. Mit **Antwort einlesen** öffnest du den Rücklauf. Kontrolliere Absender, Inhalt und Zuordnung. Übernimm erst nach dem Vergleich. Neue Belege sind ungeprüft. Zwischenzeitlich geänderte Kontrollen erfordern Klärung. Ein bereits abgeschlossener oder zurückgezogener Bogen nimmt keine weitere Antwort an.

Ohne Unterschrift bestätigt der Dateiaustausch keinen Absender. Mit dem Haken **Antwort kann unterschrieben werden** enthält der Bogen die Funktion zum Unterschreiben. Er wird dadurch etwa 70 KB größer. Eine ausdrücklich gewählte ungeschützte JSON-Datei legt sämtliche Antworten offen. Das Zurückziehen im Studio löscht keine schon weitergegebene Datei.

## 4. Prüfen und nachhalten

| Register | Sinnvoller nächster Schritt |
| --- | --- |
| Richtlinien | Eigene Vorgaben verfassen oder eine Vorlage anpassen. Platzhalter ausfüllen, Versionsstand und Wiedervorlage pflegen und die Freigabe dokumentieren. |
| Lieferanten | Leistung, Kritikalität, Sicherheitsvereinbarung, Meldeweg und Ausstieg erfassen. Mit betroffenen Assets und Kontrollen verbinden. |
| Vorfälle | Festhalten, wann und was bemerkt wurde. Die Meldeentscheidung außerhalb des Studios klären, dokumentieren und offene Punkte bearbeiten. Die App verschickt keine Meldungen. |
| Audits | Umfang, Zeitraum und Prüfleitung festlegen. Jede ausgewählte Kontrolle einzeln in der aktuellen Fassung prüfen. „Nicht geprüft“ bleibt offen und verhindert den Abschluss. |
| Feststellungen | Bei einer Abweichung im Audit wird eine Feststellung angelegt oder die bestehende offene Feststellung zugeordnet. Ursache und Korrektur festhalten und die Wirksamkeit nachprüfen. |
| Ziele | Messverfahren sowie Soll, Ist und Richtung angeben. „Mindestens“ und „Höchstens“ werden getrennt ausgewertet. |
| Bewertungen | Die Sicht der Leitung mit Kennzahlen zum erfassten Stand, Beschlüssen und nächsten Schritten dokumentieren. |

Eine Änderung am freigegebenen Inhalt verlangt eine neue Prüfung. Frühere Inhalte kannst du im **Verlauf** einsehen und, soweit hinterlegt, wieder übernehmen. Vorab die aktuelle Fassung prüfen. Die frühere Entscheidung wird dabei nicht als heutige Freigabe angewendet. Verknüpfungen zu aktiven Datensätzen können das Ablegen im Papierkorb verhindern. Vorgegebene Prüffragen bleiben im Katalog.

## 5. Ausgaben passend zum Zweck wählen

| Ausgabe | Enthalten | Schutz |
| --- | --- | --- |
| **Post-Quanten-Sicherung** `.isms-pq` | Gespeicherter Arbeitsbereich, Verlauf, Papierkorb und Anhänge | Mit passender privater Datei und Passphrase wiederherstellbar |
| **Sicherung** `.isms` | Gespeicherter Arbeitsbereich, Verlauf, Papierkorb und Anhänge | Mit Passphrase verschlüsselt, zur Wiederherstellung geeignet |
| **Prüfpaket** `.zip` | HTML-Berichte, Register, Kalender und Prüfsummen. Anhänge aktiver Einträge nur auf ausdrückliche Auswahl. | Klartext, kann auch ohne Anhänge sensible Namen, Notizen und Dateiinformationen enthalten |
| **Unterschriftsdatei** `.isms-sig` | Unterschrift, öffentlicher Schlüssel, angegebener Name, Zeitpunkt und Prüfsumme der Sicherung | Klartext, enthält keine Daten aus dem Bereich |
| **HTML speichern** oder **Drucken / PDF** | Einzelner Bericht | Klartext, Umfang vor der Weitergabe kontrollieren |
| **CSV** | Register, gefilterte Ansicht, SoA, Prüfergebnisse oder Ereignisse | Klartext, UTF-8 mit Semikolon. Bei möglichen Tabellenformeln wird ein Apostroph vorangestellt. |
| **Prüfkalender** `.ics` | Offene Prüftermine | Klartext, einmalige Datei. Ein späterer Import in eine Kalender-App kann Termine synchronisieren. |

Unter **Berichte** stehen Lagebericht, Anwendbarkeitserklärung, Risikobehandlungsplan, Auditbericht, Richtlinienmappe und Leitungsbewertungen bereit. Die Vorschau lässt sich mit der Tabulatortaste erreichen. Mit Bild auf und Bild ab kannst du darin blättern. Pos1 und Ende springen an den Rand. Escape führt zurück zur Auswahl. Wähle im Druckdialog ein PDF-Ziel. Wenn sich der Datenstand während der Vorschau geändert hat, prüfe die aktualisierte Version vor der Ausgabe.

Für den Austausch eines vollständigen Arbeitsbereichs die passende `.isms`- oder `.isms-pq`-Datei verwenden. Das Prüfpaket dient der Einsicht. Die darin enthaltenen Prüfsummen helfen beim Dateivergleich. Für sich allein sind sie keine Unterschrift und bestätigen keine Urheberschaft. Ist ein Schlüssel hinterlegt, lässt sich das Verzeichnis beim Erstellen [unterschreiben](#8-optional-unterschriften-verwenden).

## 6. Speichern, wechseln und wiederherstellen

**Routine für jeden Arbeitstag**

- Gleiches Browserprofil und möglichst denselben Speicherort der HTML-Datei verwenden. Vor einem Update oder Ortswechsel erst die aktuelle Sicherung herunterladen.
- Bei längeren Änderungen auf die Meldung **Entwurf gespeichert** achten. Sie betrifft Eingaben im Eintragseditor. Bei einem Abbruch können letzte Tastendrücke, unbestätigte Dialoge und neu ausgewählte Dateien fehlen. Einen neuen Anhang beim Fortsetzen erneut auswählen.
- Mit der Sperrfunktion einen eigenen Bereich verlassen. Unter **Geltungsbereich** kannst du eine automatische Sperre nach 5, 15, 30 oder 60 Minuten wählen. Vorgabe sind 15 Minuten. Ein pausierter Browser kann die Prüfung verzögern. Bei einer Abwesenheit das Gerät zusätzlich sperren.
- Eine Sicherung auf einem getrennten, geeigneten Datenträger ablegen. Dateien mit mehreren Ständen eindeutig zuordnen. Eine Kopie in einem getrennten Testprofil wieder öffnen und stichprobenartig Register und Anhänge vergleichen.

**Nach einem Abbruch.** Öffne dieselbe Datei im selben Profil. Entsperre den Bereich mit der passenden Kennung. Prüfe die angebotenen Entwürfe oder wähle **Geltungsbereich → Entwürfe**. Ein Entwurf wird erst mit dem Speichern zum regulären Eintrag. Hältst du denselben Bereich in mehreren Fenstern offen, werden gespeicherte Änderungen abgeglichen. Der Editor hält parallele Entwürfe auseinander. Beim Vergleich konkurrierender Änderungen die Felder sorgfältig prüfen. Die Wahl des eigenen Entwurfs übernimmt die gezeigte Fassung vollständig.

**Beim Browserwechsel.** Öffne die HTML-App im Zielbrowser. Wähle die Bereichsauswahl und **Sicherung öffnen**. Lade die `.isms`-Datei mit der zugehörigen Passphrase. Bei `.isms-pq` wähle stattdessen **Post-Quanten-Sicherung öffnen** und verwende zusätzlich die private Datei. Die Wiederherstellung erzeugt einen zusätzlichen Bereich mit eigener Kennung. Alte und neue Kopie entwickeln sich unabhängig. Offene Eingabeentwürfe befinden sich ausschließlich im ursprünglichen Browserprofil. Benenne die neue Kopie nach Bedarf im Geltungsbereich um.

**Bei Änderung der klassischen Passphrase.** Mit **Kopie mit neuer Passphrase** entsteht ein eigener Stand. Alte Sicherungen und der ursprüngliche Bereich behalten die alte Passphrase. Prüfe die neue Sicherung vor einer Löschung. Eine Demo lässt sich ebenfalls als geschützte Kopie übernehmen. Dabei bleibt die ursprüngliche Demo unverschlüsselt, bis du sie zurücksetzt oder entfernst.

**Bei Speicherproblemen.** Ein voller Browser-Speicher kann Schreibvorgänge verhindern. Bei einer Fehlermeldung ungespeicherte Eingaben separat sichern, den letzten gespeicherten Stand exportieren und den verfügbaren Platz prüfen. Beim Löschen der Browserdaten, im privaten Modus oder bei einem Geräteverlust kann der lokale Stand verloren gehen. Eine Speicherzusage des Browsers ersetzt keine Sicherung.

### Schutz und Grenzen

- In eigenen Bereichen speichert die App die Nutzdaten, zugehörige Anhänge und Entwürfe verschlüsselt in IndexedDB. Sie verwendet die Browserfunktionen für AES-GCM mit 256 Bit und PBKDF2-HMAC-SHA-256 mit individuellem zufälligem Salz und 600.000 Durchläufen. Beim Post-Quanten-Schutz schützt diese Ableitung die private Datei. Der Datenschlüssel entsteht mit ML-KEM-768 und HKDF. Bereichskennung, Erstellzeit und technische Speicherinformationen inklusive des öffentlichen Fingerabdrucks bleiben sichtbar. Die [Quellen](../THIRD_PARTY_NOTICES.md) beschreiben die verwendeten Schnittstellen.
- Im entsperrten Fenster kann jeder mit Zugang die geöffneten Inhalte lesen. Nutze ein vertrauenswürdiges Gerät und ein geeignetes, geschütztes Profil. Bei internem Hosting eine eigene vertrauenswürdige Webadresse verwenden. Seiten unter demselben Ursprung können denselben Browserspeicher nutzen.
- Die Anwendung benötigt im normalen Betrieb keine Netzwerkverbindung. Externe Verweise wie GitHub öffnen erst auf Wunsch. Heruntergeladene Dokumente, die Zwischenablage, Browsererweiterungen, ein Assistent und Betriebssystemfunktionen liegen außerhalb der Speicherverschlüsselung. Prüfe fremde Anhänge vor dem Öffnen.
- Bearbeitungszeit, Fälligkeit und Prüfmonitor verwenden die Geräteuhr. Verlauf und Entscheidungen dienen der Nachvollziehbarkeit innerhalb des Arbeitsbereichs. Sie sind kein revisionssicheres Archiv. Für getrennte Rollen, verbindliche Unterschriften, gemeinsame Arbeit über Geräte hinweg und gesetzliche Meldungen sind eigene organisatorische Abläufe nötig.

### Umfang je Bereich

| Gegenstand | Grenze |
| --- | --- |
| Einträge | 6.000 einschließlich Katalog und Papierkorb |
| Verlauf | 2.500 Ereignisse. Frühere Inhalte liegen für Änderungen innerhalb der letzten 400 Ereignisse vor. |
| Fragebögen | 300 einschließlich abgeschlossener und zurückgezogener Bögen |
| Anhänge | 8 MiB je Datei, 24 MiB zusammen einschließlich früherer Fassungen |
| Gespeicherter Bereich | 48 MiB für die serialisierten Daten. Eingebettete Dateien beanspruchen darin zusätzlichen Platz. |

Bei Anhängen sind TXT, MD, PDF, PNG, JPG, JPEG, CSV, JSON, WebP, DOCX, XLSX, ODT und ODS vorgesehen. Halte große Originale in deiner geregelten Ablage und dokumentiere die Fundstelle. Kleinere Speichergrenzen des Browsers können früher greifen.

## 7. Optional einen Browser-Assistenten verwenden

[WebMCP](https://developer.chrome.com/docs/ai/webmcp/updates) ermöglicht kompatiblen Browser-Assistenten, Werkzeuge direkt in einer geöffneten Seite zu verwenden. Die Freigabe ist anfangs ausgeschaltet.

1. Öffne den gewünschten Bereich und **Browser testen**. Wenn WebMCP verfügbar ist, wähle **Vier Summen freigeben** und bestätige.
2. Frage den verbundenen Assistenten beispielsweise „Wie viele Maßnahmen sind offen?“ Das rein lesende Werkzeug `isms_overview` liefert ausschließlich die Anzahl der Risiken, offenen Maßnahmen sowie anwendbaren und wirksamen Kontrollen.
3. Beende die Freigabe über **Browser testen → Freigabe beenden**. Sperren, Wechsel des Bereichs und Neuladen beenden sie ebenfalls.

Ein Assistent kann diese Zahlen extern verarbeiten. Freigabe nur nach eigener Prüfung erteilen. Benötigt der Assistent darüber hinaus Zugriff auf Seiteninhalte, betrifft das eine eigene Berechtigung. Alle Kernfunktionen arbeiten auch ohne WebMCP.

## 8. Optional Unterschriften verwenden

Unterschriften sind freiwillig. Solange im Bereich kein Schlüssel hinterlegt, nichts unterschrieben und kein Fragebogen für eine unterschriebene Rückgabe ausgegeben ist, bleiben gespeicherte Angaben, Berichte und Prüfpakete wie bisher. Fragebögen ohne Unterschrift behalten Wortlaut und Aussehen. In den Ansichten der App stehen eingetragene Namen, Dateinamen, Antworten und Begründungen auch dann in einem [beschrifteten Rahmen](#unterschriebene-rückgabe-eines-fragebogens).

**Was eine Unterschrift aussagt.** Sie belegt den verwendeten Schlüssel, nicht die Person. Sie ist keine qualifizierte elektronische Signatur nach eIDAS. Wem ein Schlüssel gehört, regelt deine Organisation. Halte fest, wer welchen Fingerabdruck verwendet und was bei Verlust gilt.

### Einrichten

1. Öffne **Arbeitsbereiche → Unterschriften → Unterschriftspaar erstellen** und wähle eine lange, einzigartige Passphrase. Das geht auch auf dem Startbildschirm ohne offenen Bereich.
2. Lade die **private Datei** (`.isms-sign-key`) und die **öffentliche Datei** (`.isms-sign-pub`) herunter. Der geheime Teil steckt nur in der privaten Datei. Bewahre sie getrennt von der Passphrase auf und lege eine Sicherheitskopie an. Sie öffnet keine Bereiche und ersetzt keine `.isms-key`-Datei.
3. Wähle im Bereich **Öffentlichen Schlüssel hinterlegen**. Vergib selbst einen Namen und vergleiche alle acht Gruppen des Fingerabdrucks mit der anderen Person über einen zweiten vertrauten Weg. Das gilt für deinen eigenen Schlüssel ebenso wie für die von Prüfern oder antwortenden Stellen.

Nach einer Wiederherstellung stehen übernommene Schlüssel auf **Nicht verglichen**, denn die Liste stammt aus der Datei. Bis zum erneuten Vergleich erscheinen ihre Unterschriften mit Fingerabdruck und dem Hinweis „nicht bestätigt“.

### Freigaben unterschreiben

Klappe im Dialog der Prüfentscheidung **Entscheidung unterschreiben** auf. Wähle die private Datei und gib ihre Passphrase ein. Beides wird für diese eine Unterschrift verwendet und danach verworfen. Unterschrieben werden die Kennungen von Bereich und Eintrag, die Prüfsumme des freigegebenen Inhalts samt Verknüpfungen und Anhang sowie die Entscheidung mit Begründung, Name und Zeitpunkt.

Solange nichts geändert wurde, steht dort „Die Unterschrift deckt den heutigen Inhalt dieses Eintrags ab“. Wird der Eintrag später inhaltlich geändert, zeigt er „Die Unterschrift deckt den heutigen Stand nicht mehr ab“. Das gilt bei Kontrollen auch, wenn ein geprüfter Nachweis geändert oder neu bestätigt wurde. Ob die Entscheidung insgesamt noch trägt, etwa nach einer gesenkten Risikoschwelle, zeigt weiterhin der Status. Die unterschriebene Fassung bleibt im Verlauf, solange dort frühere Inhalte vorliegen. Eine Freigabe ohne Unterschrift bleibt eine Angabe ohne Identitätsprüfung und wird in einem Bereich mit hinterlegten Schlüsseln so bezeichnet.

### Prüfpaket unterschreiben und prüfen

Beim Erstellen des ZIP-Pakets **Prüfpaket unterschreiben** aufklappen. Im Paket liegt danach zusätzlich `SHA256SUMS.isms-sig`. Zum Prüfen **Unterschriften → Prüfpaket prüfen** wählen. Die App vergleicht jede Datei mit dem Verzeichnis und nennt fehlende, zusätzliche und geänderte Dateien. Prüfe die ZIP-Datei so, wie du sie erhalten hast. Ein auf dem Mac im Finder neu gepacktes Paket weist die App ab, ebenso jede ZIP-Datei, aus der andere Programme etwas anderes auspacken könnten. Fehlt die Unterschrift, belegt der Vergleich nur, dass Dateien und Verzeichnis zusammenpassen.

### Sicherung unterschreiben und prüfen

**Unterschriften → Sicherung unterschreiben** erzeugt zu einer heruntergeladenen `.isms`- oder `.isms-pq`-Datei eine eigene Datei mit der Endung `.isms-sig`. Die Sicherung selbst wird nicht verändert. Bewahre beide zusammen auf. Beim Wiederherstellen kannst du unter **Unterschrift der Sicherung prüfen** die Unterschriftsdatei auswählen. Ist die Unterschrift ungültig oder gehört sie zu einer anderen Datei, bricht der Vorgang ab, bevor etwas angelegt wird. Ist sie gültig, der Schlüssel aber nicht hinterlegt, zeigt die App den Fingerabdruck und fragt nach. Ohne Auswahl meldet sie „Unterschrift nicht geprüft“, sobald im offenen oder im wiederhergestellten Bereich Schlüssel hinterlegt sind.

Die Prüfung verwendet die Schlüsselliste des gerade offenen Bereichs. Ist keiner offen, zeigt sie den Fingerabdruck zum Vergleich.

### Unterschriebene Rückgabe eines Fragebogens

Setze beim Erstellen des Bogens den Haken **Antwort kann unterschrieben werden**. Die antwortende Stelle kann im Bogen selbst ein Unterschriftspaar erstellen oder eine vorhandene private Datei verwenden. Die Unterschrift umfasst die Antworten und die Prüfsumme der gestellten Fragen. Erst danach wird die Rückgabe verschlüsselt. Nach dem Unterschreiben zeigt der Bogen den Fingerabdruck und bietet die öffentliche Datei an, die du zum Hinterlegen brauchst. **Unterschriftsdatei prüfen** zeigt im Bogen beides später erneut, auch nach dem Neuladen.

Beim Einlesen steht über der Vorschau, was die Prüfung ergeben hat.

| Anzeige | Bedeutung |
| --- | --- |
| Unterschrift gültig. Schlüssel hinterlegt und verglichen. | Der Schlüssel wurde in diesem Bereich verglichen. Darunter steht unter **Name in der Schlüsselliste** der Name, den du vergeben hast. |
| Unterschrift gültig, Schlüssel nicht bestätigt. | Unverändert seit der Unterschrift. Den Fingerabdruck vergleichen, bevor du dich darauf verlässt. |
| Für einen bekannten Namen ist ein anderer Schlüssel hinterlegt. | Steht rot hinter einer gültigen Unterschrift. Der angegebene Name ist dir bekannt, der Schlüssel gehört aber nicht dazu. Vor der Übernahme über einen zweiten Weg nachfragen. |
| Ohne Unterschrift. | Absender nicht geprüft. Die App weist darauf hin, wenn der Bogen für eine Unterschrift vorbereitet war oder zu dem angegebenen Namen ein Schlüssel hinterlegt ist. |
| Fehlermeldung | Inhalt, Schlüssel oder Unterschrift passen nicht zusammen, oder die Antwort gehört zu anderen Fragen. Es wird nichts übernommen. |

**Was der Rahmen bedeutet.** Namen, Dateinamen, Antworten und Begründungen stehen in einem gestrichelten Rahmen mit Beschriftung. Jemand hat sie eingetragen. Das Ergebnis der App steht immer außerhalb. Liest sich ein Text im Rahmen wie ein Prüfergebnis, stammt er nicht von der App. Unsichtbare Steuer- und Richtungszeichen erscheinen dort als Kennung, zum Beispiel `[U+202E]`. Weiche Trennzeichen aus kopierten Texten bleiben unsichtbar. Berichte zeigen den Rahmen erst, wenn der Bereich Unterschriften verwendet.

Nach der Übernahme bleibt die Unterschrift am Fragebogen. Fragebogen und Nachweise zeigen das Ergebnis, das die App bei jeder Anzeige neu berechnet. Am Nachweis steht auch, ob er die unterschriebene Antwort noch unverändert wiedergibt. Unter **Quelle oder Ablage** und **Beobachtung oder Prüfergebnis** stehen Name und Antwort des Absenders im Rahmen. Verlass dich dort auf keine Aussage zur Unterschrift.

### Rückfragen und Abbruch

Rückfragen nehmen die Bestätigung erst eine halbe Sekunde nach dem Öffnen an. So bestätigt ein Doppeltipp keinen Fingerabdruck, den du noch nicht gelesen hast. **Abbrechen** und **Escape** wirken sofort.

Schließt du einen Dialog, während die App die Schlüsseldatei öffnet, wird nichts unterschrieben und nichts gespeichert. Hat das Speichern schon begonnen, läuft es zu Ende, und die App meldet das Ergebnis.

Ist die private Datei eines neuen Unterschriftspaars noch nicht geladen, fragt die App vor dem Schließen nach. Im Fragebogen lässt sich bis dahin kein zweites Paar erstellen.

### Grenzen

- Der Zeitpunkt stammt von der Geräteuhr der unterschreibenden Stelle. Es gibt keinen unabhängigen Zeitstempel und keine Sperrliste. Einen verlorenen oder kopierten Schlüssel im Bereich entfernen und die Betroffenen informieren.
- Die Unterschrift unter Sicherungen und Prüfpaketen nennt keinen Empfänger. Wird die Datei weitergegeben, bleibt sie auch dort gültig.
- Bekannte Namen erkennt die App auch mit anderer Schreibweise von Groß- und Kleinbuchstaben oder unsichtbaren Zeichen. Ähnlich aussehende Buchstaben anderer Schriften erkennt sie nicht. Maßgeblich bleibt der Fingerabdruck.
- Titel, die übrigen Felder eines Eintrags und CSV-Register zeigen eingetragene Texte ohne Rahmen. Im Verlauf einer fremden Sicherung kann der Absender auch die Bezeichnung der Ereignisse selbst geschrieben haben.
- CSV-Register enthalten keine Angabe zur Unterschrift. In den Berichten steht sie dort, wo der Prüfvermerk ausgegeben wird.
- Bereiche mit hinterlegten Schlüsseln, unterschriebenen Freigaben, unterschriebenen Antworten oder einem Fragebogen für unterschriebene Rückgabe lassen sich in älteren Fassungen der App nicht öffnen. Bereiche ohne Unterschriften sind davon nicht betroffen.

[Dateien und Verfahren](SCHLUESSEL.md#unterschriften)
