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

Entwürfe sind nur im ursprünglichen Browserprofil verfügbar und werden mit dem Schlüssel des jeweiligen Bereichs geschützt. Die unverschlüsselte Demo enthält ausschließlich fiktive Daten. Die separaten Fragebögen, Prüfpakete, Berichte, Anhänge, CSV- und Kalenderexporte behalten ihre eigenen Formate. Der Post-Quanten-Schutz gilt jeweils für den gespeicherten Arbeitsbereich und seine `.isms-pq`-Sicherungen.

## Format und Implementierung

Die Formate von ISMS Studio sind anwendungsspezifische UTF-8-JSON-Dokumente. Binärfelder sind als Standard-Base64 mit Auffüllzeichen kodiert. Fingerabdrücke sind hexadezimal in Kleinbuchstaben gespeichert. Die gruppierte Anzeige im Dialog dient dem manuellen Vergleich.

- Die App verwendet [ML-KEM-768 gemäß FIPS 203](https://csrc.nist.gov/pubs/fips/203/final) aus [@noble/post-quantum 0.8.0](https://github.com/paulmillr/noble-post-quantum). Die technischen Grundlagen zur Schlüsselverkapselung stehen in [NIST SP 800-227](https://csrc.nist.gov/pubs/sp/800/227/final). Es gibt keine Online-Schlüsselverwaltung.
- Die öffentliche Datei `isms-public` und die private Datei `isms-private` verwenden Formatversion 1. Die Kennung `keyId` ist der SHA-256-Wert der 1.184 öffentlichen Schlüsselbytes. Der öffentliche Schlüssel lässt sich nach dem Entsperren der privaten Datei erneut exportieren.
- Die Passphrase schützt die private Datei. Web Crypto leitet mit [PBKDF2](https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/deriveKey), SHA-256, 600.000 Iterationen und einem frischen 16-Byte-Salz einen AES-Schlüssel ab. [AES-256-GCM](https://developer.mozilla.org/en-US/docs/Web/API/AesGcmParams) verschlüsselt den privaten Schlüssel mit zufälligem 12-Byte-IV und 128-Bit-Tag. Die zusätzlichen authentifizierten Daten binden den Verwendungszweck, die Parameter und die Kennung.
- Beim Anlegen, Wiederherstellen oder Verschlüsseln für einen Empfänger erzeugt ML-KEM eine neue Kapsel und gemeinsames Schlüsselmaterial. [HKDF mit SHA-256](https://www.rfc-editor.org/rfc/rfc5869) leitet mit einem frischen 32-Byte-Salz einen nicht exportierbaren AES-256-GCM-Schlüssel für den Bereich ab. Die Kontextdaten enthalten die Formatkennung, die Version, die Verfahrensnamen, die Bereichskennung, den Fingerabdruck und den SHA-256-Wert der binären Kapsel.
- Die verschlüsselte Sicherung `isms-studio` in Version 2 enthält die Bereichskennung, Revision, Verfahrensangaben, `pq`-Metadaten mit Kapsel und Salz sowie IV und verschlüsselten Inhalt. Ein neuer Speichervorgang verwendet eine neue Revision und einen neuen zufälligen IV. Die authentifizierten Daten unterscheiden Arbeitsbereich und Entwurf und enthalten die jeweilige Kennung und Revision. Der reguläre Sicherungsdownload übernimmt die zuletzt gespeicherte verschlüsselte Fassung.
- Details stehen im Quellcode für [Schlüsseldateien](../src/pq.js), [Speicherschutz](../src/codec.js) und [Bereiche](../src/vault.js). Der [Interoperabilitätstest](../tests/pq.test.mjs) verwendet als unabhängigen Empfänger die native [Web-Crypto-API von Node.js](https://nodejs.org/api/webcrypto.html). Die ausgelieferte HTML-Datei braucht weder Node.js noch native ML-KEM-Unterstützung des Browsers.

## Grenzen

Die öffentliche Kennung kann mehrere Sicherungen demselben Schlüssel zuordnen. Zeit- und Größenangaben sowie technische Kennungen können sichtbar bleiben. Die Kennung beweist keine Identität und der Absender signiert die Datei nicht. Der Import einer gültigen älteren Fassung bleibt möglich.

Schütze die Schlüsseldatei und verwende eine lange, einzigartige Passphrase. Eine Kopie der privaten Datei bleibt auch nach dem Erstellen eines neuen Schlüssels für alte Sicherungen verwendbar. Bei einem Wechsel den früheren Schlüssel so lange getrennt aufbewahren, wie zugehörige Sicherungen benötigt werden.

Ein entsperrtes Fenster, kompromittierte Geräte, Browsererweiterungen und externe Downloads erfordern eigene Schutzmaßnahmen. Die App speichert die private Datei nicht in ihrer Datenbank. Das Überschreiben temporärer Bytepuffer garantiert keine vollständige Löschung aller Kopien aus dem Speicher der JavaScript-Laufzeit. Die Funktionsprüfungen sind keine externe Sicherheitsprüfung oder Zertifizierung.
