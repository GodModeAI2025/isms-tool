# Schlüsseldateien und Sicherungen in ISMS Studio 1.1

[Bedienung](ANLEITUNG.md#post-quanten-schutz) · [Prüfbericht](PRUEFUNG.md) · [Lizenzen](../THIRD_PARTY_NOTICES.md)

Die Anwendung führt alle Arbeitsschritte im Browser auf einem gewöhnlichen Rechner aus. Für neue Bereiche und Kopien ist ein optionaler Post-Quanten-Schutz eingebaut. Bestehende Bereiche werden beim Öffnen nicht umgestellt. Die Wahl des Verfahrens gilt für eine konkrete Kopie.

## Dateien

| Datei | Inhalt | Umgang |
| --- | --- | --- |
| `.isms-pub` | Öffentlicher ML-KEM-768-Schlüssel und sein SHA-256-Fingerabdruck | Zur Verschlüsselung für den Empfänger. Fingerabdruck über einen zweiten vertrauenswürdigen Weg prüfen. |
| `.isms-key` | Mit Passphrase geschützter privater Schlüssel, Fingerabdruck, Parameter zum Öffnen | Privat halten, sichern und getrennt von der Passphrase aufbewahren. |
| `.isms-pq` | Gespeicherter Arbeitsbereich, Anhangsdaten, Verlauf und Papierkorb mit Schlüsselverkapselung | Zum Öffnen sind private Datei und Passphrase erforderlich. |
| `.isms` | Klassischer Arbeitsbereich mit seinem bisherigen Passphrasenschutz | Funktioniert weiterhin ohne Schlüsseldatei. |
| `.isms-sign-pub` | Öffentlicher Unterschriftsschlüssel und sein Fingerabdruck | Zum Prüfen von Unterschriften. Fingerabdruck über einen zweiten vertrauenswürdigen Weg prüfen. |
| `.isms-sign-key` | Mit Passphrase geschützter geheimer Unterschriftsschlüssel | Privat halten. Wird für jede Unterschrift einzeln geöffnet. Ungeeignet zum Entsperren von Bereichen. |
| `.isms-sig` | Abgesetzte Unterschrift zu einer Sicherung oder zum Verzeichnis eines Prüfpakets | Zusammen mit der unterschriebenen Datei aufbewahren. |

Entwürfe sind nur im ursprünglichen Browserprofil verfügbar und werden mit dem Schlüssel des jeweiligen Bereichs geschützt. Die unverschlüsselte Demo enthält ausschließlich fiktive Daten. Die separaten Fragebögen, Prüfpakete, Berichte, Anhänge, CSV- und Kalenderexporte behalten ihre eigenen Formate. Der Post-Quanten-Schutz gilt jeweils für den gespeicherten Arbeitsbereich und seine `.isms-pq`-Sicherungen.

## Format und Implementierung

Die Formate von ISMS Studio sind anwendungsspezifische UTF-8-JSON-Dokumente. Binärfelder sind als Standard-Base64 mit Auffüllzeichen kodiert. Fingerabdrücke sind hexadezimal in Kleinbuchstaben gespeichert. Die gruppierte Anzeige im Dialog dient dem manuellen Vergleich.

- Die App verwendet [ML-KEM-768 gemäß FIPS 203](https://csrc.nist.gov/pubs/fips/203/final) aus [@noble/post-quantum 0.8.0](https://github.com/paulmillr/noble-post-quantum). Die technischen Grundlagen zur Schlüsselverkapselung stehen in [NIST SP 800-227](https://csrc.nist.gov/pubs/sp/800/227/final). Es gibt keine Online-Schlüsselverwaltung.
- Die öffentliche Datei `isms-public` und die private Datei `isms-private` verwenden Formatversion 1. Die Kennung `keyId` ist der SHA-256-Wert der 1.184 öffentlichen Schlüsselbytes. Der öffentliche Schlüssel lässt sich nach dem Entsperren der privaten Datei erneut exportieren.
- Die Passphrase schützt die private Datei. Web Crypto leitet mit [PBKDF2](https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/deriveKey), SHA-256, 600.000 Iterationen und einem frischen 16-Byte-Salz einen AES-Schlüssel ab. [AES-256-GCM](https://developer.mozilla.org/en-US/docs/Web/API/AesGcmParams) verschlüsselt den privaten Schlüssel mit zufälligem 12-Byte-IV und 128-Bit-Tag. Die zusätzlichen authentifizierten Daten binden den Verwendungszweck, die Parameter und die Kennung.
- Beim Anlegen, Wiederherstellen oder Verschlüsseln für einen Empfänger erzeugt ML-KEM eine neue Kapsel und gemeinsames Schlüsselmaterial. [HKDF mit SHA-256](https://www.rfc-editor.org/rfc/rfc5869) leitet mit einem frischen 32-Byte-Salz einen nicht exportierbaren AES-256-GCM-Schlüssel für den Bereich ab. Die Kontextdaten enthalten die Formatkennung, die Version, die Verfahrensnamen, die Bereichskennung, den Fingerabdruck und den SHA-256-Wert der binären Kapsel.
- Die verschlüsselte Sicherung `isms-studio` in Version 2 enthält die Bereichskennung, Revision, Verfahrensangaben, `pq`-Metadaten mit Kapsel und Salz sowie IV und verschlüsselten Inhalt. Ein neuer Speichervorgang verwendet eine neue Revision und einen neuen zufälligen IV. Die authentifizierten Daten unterscheiden Arbeitsbereich und Entwurf und enthalten die jeweilige Kennung und Revision. Der reguläre Sicherungsdownload übernimmt die zuletzt gespeicherte verschlüsselte Fassung.
- Details stehen im Quellcode für [Schlüsseldateien](../src/pq.js), [Speicherschutz](../src/codec.js) und [Bereiche](../src/vault.js). Der [Interoperabilitätstest](../tests/pq.test.mjs) verwendet als unabhängigen Empfänger die native [Web-Crypto-API von Node.js](https://nodejs.org/api/webcrypto.html). Die ausgelieferte HTML-Datei braucht weder Node.js noch native ML-KEM-Unterstützung des Browsers.

## Unterschriften

Unterschriftsschlüssel sind eigene Dateien. Die Schlüssel für die Verschlüsselung und ihre Formate bleiben davon unberührt.

- Jede Unterschrift besteht aus [ML-DSA-65 gemäß FIPS 204](https://csrc.nist.gov/pubs/fips/204/final) und [Ed25519 gemäß RFC 8032](https://www.rfc-editor.org/rfc/rfc8032), beide aus den Paketen von [noble](https://github.com/paulmillr/noble-post-quantum). Sie gilt nur, wenn beide Teile stimmen.
- `isms-sign-public` und `isms-sign-private` verwenden Formatversion 1. Die Kennung `keyId` besteht aus den ersten 128 Bit des SHA-256-Werts über den öffentlichen Schlüssel. Die Anzeige teilt sie in acht Gruppen.
- Die private Datei wird wie `.isms-key` mit PBKDF2, SHA-256 und 600.000 Iterationen sowie AES-256-GCM geschützt. Die authentifizierten Daten beginnen mit `sign-key-file/` und binden Verfahren, Kennung und Revision. Eine umbenannte Datei der anderen Art lässt sich deshalb auch mit richtiger Passphrase nicht öffnen.
- Unterschrieben wird immer ein fertiger UTF-8-Text. Beim Prüfen wird zuerst die Unterschrift über genau diese Bytes kontrolliert, danach wird der Text gelesen. Jede Dokumentart hat einen festen Zweck, der mit in die Unterschrift eingeht.

| Zweck | Unterschriebene Angaben | Ablage |
| --- | --- | --- |
| `isms-studio/freigabe/1` | Kennungen von Bereich und Eintrag, Nummer, Prüfsumme des Inhalts samt Titel, Entscheidung, Name, Zeitpunkt, Begründung, Entscheidung der Leitung, berücksichtigte Belegfassungen | Am Eintrag im verschlüsselten Bereich |
| `isms-studio/pruefpaket/1` | Bereichskennung, Name und Prüfsumme des Verzeichnisses, Name, Zeitpunkt | `SHA256SUMS.isms-sig` im ZIP |
| `isms-studio/sicherung/1` | Kennung und Revision der Sicherung, Prüfsumme der ganzen Datei, Name, Zeitpunkt | Eigene Datei neben der Sicherung |
| `isms-studio/antwort/1` | Vollständige Antwort mit Fragebogenkennung, Prüfsumme der gestellten Fragen und Zeitpunkt | In der Rückgabe, vor der Verschlüsselung. Nach der Übernahme am Fragebogen im verschlüsselten Bereich |

Die Prüfsumme einer Freigabe umfasst alle Felder des Eintrags in der Reihenfolge des Schemas, seine Verknüpfungen, Name und SHA-256 des Anhangs sowie bei Audits die Prüfpunkte und bei Bewertungen die erfassten Kennzahlen. Zur Kontrolle bildet die App die Aussage aus dem heutigen Inhalt des Eintrags neu und vergleicht sie mit der unterschriebenen. Bei Kontrollen müssen außerdem die berücksichtigten Nachweise noch in derselben Fassung vorliegen. Verknüpfte Einträge anderer Art, die Risikoschwelle und Termine gehören nicht zu diesem Vergleich. Was daraus folgt, zeigt der Status des Eintrags.

Bei einer übernommenen Antwort prüft die App die aufbewahrte Unterschrift bei jeder Anzeige neu. Am Nachweis vergleicht sie zusätzlich Quelle, Stand, Ergebnis, Beobachtung und die Verknüpfung zur Kontrolle mit dem unterschriebenen Text. Der Name in der Quelle und der Text der Antwort stammen vom Absender. Die App zeigt beides getrennt vom eigenen Text in einem beschrifteten Rahmen. Das Prüfergebnis erscheint nie in diesen Feldern.

Ein Prüfpaket liest die App nur, wenn Inhaltsverzeichnis und lokale Köpfe der ZIP-Datei übereinstimmen, die Einträge die Datei lückenlos füllen und jeder Datenstrom genau die angegebene Länge und CRC-32 ergibt. Sonst könnte ein Programm, das von vorn liest, andere Dateien auspacken als die geprüften.

Eingetragene Namen, Dateinamen und Texte setzt die App nie in einen eigenen Satz. Sie stehen als eigenes Element mit `<bdi>` unter einer Beschriftung. Steuer- und Richtungszeichen aus den Unicode-Klassen Cc, Cf, Zl und Zp erscheinen als Kennung wie `[U+202E]`. Ausgenommen sind die Verbinder U+200C und U+200D, die manche Schriften und Emojis brauchen, sowie Tabulator und Zeilenumbruch in mehrzeiligen Texten. Das betrifft nur die Anzeige, gespeicherte Daten bleiben unverändert.

Hinterlegte öffentliche Schlüssel liegen im Bereich mit selbst vergebenem Namen. Der Vermerk über den Vergleich gilt nur für die Kopie, in der verglichen wurde, und entfällt beim Wiederherstellen.

Der Quellcode steht in [signatur.js](../src/signatur.js), [signing.js](../src/signing.js) und [signed.js](../src/signed.js). Die Angriffe aus dem [Prüfbericht](PRUEFUNG.md#unterschriften) prüfen [Fachtest](../tests/signatures.test.mjs) und [Browserlauf](../tests/signatures.mjs).

## Grenzen

Die öffentliche Kennung kann mehrere Sicherungen demselben Schlüssel zuordnen. Zeit- und Größenangaben sowie technische Kennungen können sichtbar bleiben. Die Kennung beweist keine Identität. Die Sicherung selbst enthält keine Angabe zum Absender, dafür gibt es die abgesetzte Unterschriftsdatei. Der Import einer gültigen älteren Fassung bleibt möglich.

Schütze die Schlüsseldatei und verwende eine lange, einzigartige Passphrase. Eine Kopie der privaten Datei bleibt auch nach dem Erstellen eines neuen Schlüssels für alte Sicherungen verwendbar. Bei einem Wechsel den früheren Schlüssel so lange getrennt aufbewahren, wie zugehörige Sicherungen benötigt werden.

Ein entsperrtes Fenster, kompromittierte Geräte, Browsererweiterungen und externe Downloads erfordern eigene Schutzmaßnahmen. Die App speichert die private Datei nicht in ihrer Datenbank. Das Überschreiben temporärer Bytepuffer garantiert keine vollständige Löschung aller Kopien aus dem Speicher der JavaScript-Laufzeit. Die Funktionsprüfungen sind keine externe Sicherheitsprüfung oder Zertifizierung.
