import { e } from './ui.js'
import { deDate } from './rules.js'
import { signNote } from './signing.js'
const signPanel = () => `
 <div class="panel"><h2>Antwort unterschreiben</h2><p>Freiwillig. Mit einer privaten Unterschriftsdatei (.isms-sign-key) unterschreibst du die Antwort beim Herunterladen. Eine vorhandene Datei aus ISMS Studio passt ebenfalls. ${signNote}</p>
 <div class="row"><button id="key-new" class="secondary" type="button" disabled>Unterschriftspaar erstellen</button><button id="key-check" class="secondary" type="button" disabled>Unterschriftsdatei prüfen</button></div>
 <div id="keys" hidden><p>Fingerabdruck zum Vergleich über einen zweiten Weg<br><code id="keyprint"></code></p>
 <div class="row"><a id="sign-key">Private Datei laden</a><a id="sign-pub">Öffentliche Datei laden</a></div>
 <p>Die private Datei bleibt bei dir. Die öffentliche Datei gibst du an die fragende Stelle. „Unterschriftsdatei prüfen“ zeigt Fingerabdruck und öffentliche Datei später erneut.</p></div></div>`
const signInputs = `
 <fieldset id="signfields"><legend>Unterschreiben (freiwillig)</legend><label>Private Unterschriftsdatei<input type="file" id="signfile" accept=".isms-sign-key"></label>
 <label>Passphrase der Unterschriftsdatei<input type="password" id="signpass" autocomplete="off" maxlength="256"></label></fieldset>`
const signStyle = `
 #sign-key,#sign-pub{flex:1 1 190px;display:flex;align-items:center;justify-content:center;min-height:44px;padding:9px;border-radius:10px;font-weight:600;text-decoration:none;color:var(--violet);background:var(--tint)}#keyprint{font-size:1.05rem;color:var(--ink)}
 .foreign{padding:8px 12px;border:1px dashed #79859d;border-radius:10px}.foreign small{display:block}`
const licenses = () => `
 <details><summary>Lizenzen der enthaltenen Pakete</summary><pre>${RESPONSE_NOTICES}</pre></details>`
export function formFile(q) {
  const data = JSON.stringify({ id: q.id, items: q.items })
    .replaceAll('<', '\\u003c')
    .replaceAll('>', '\\u003e')
    .replaceAll('&', '\\u0026')
  return `<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'sha256-${q.sign ? SIGNING_HASH : RESPONSE_HASH}'; style-src 'unsafe-inline'; form-action 'none'; base-uri 'none'"><meta name="referrer" content="no-referrer">
 <title>Prüffragen · ${e(q.id.slice(0, 8))}</title>
 <style>
 :root{color-scheme: light dark; --bg:#f4f6fd;--card:#fff;--ink:#192138;--body:#4a5672;--line:#d6daea;--tint:#e9ecff;--violet:#4031b3;--accent:#483ac2;--bad:#9d1727}
 @media(prefers-color-scheme:dark){:root{--bg:#10101c;--card:#1c1e30;--ink:#fff;--body:#c3cbe3;--line:#42475e;--tint:#31305a;--violet:#d6ceff;--accent:#5748cd;--bad:#ffafb5}}
 [hidden]{display:none!important}*{box-sizing:border-box}html{background:var(--bg);color:var(--ink);font:17px/1.49 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;scroll-padding-top:86px}
 body{max-width:760px;margin:auto;padding:28px 20px 60px}h1{font-size:2rem;letter-spacing:-.04em;margin:8px 0}h2{font-size:1.26rem;margin:0}p{margin:8px 0 16px}
 fieldset,.panel,dialog{margin:22px 0;border:1px solid var(--line);padding:20px;background:var(--card);color:var(--ink);border-radius:16px;min-width:0}
 fieldset{margin-top:32px;padding-top:6px}legend,label{font-weight:600}legend{border-radius:8px;background:var(--tint);color:var(--violet);padding:5px 9px;max-width:100%}
 label{font-size:.955rem;display:block;margin-top:12px}input,textarea,select,button{display:block;width:100%;margin:5px 0 0;font:inherit;font-weight:400;color:inherit;background:var(--card);min-height:44px;padding:9px;border-radius:10px;border:1px solid #79859d}
 input[type=date]{-webkit-appearance:none;text-align:left;min-width:0}
 select{appearance:none;-webkit-appearance:none;padding-right:2.6rem;background-image:linear-gradient(45deg,transparent 50%,currentColor 50%),linear-gradient(135deg,currentColor 50%,transparent 50%);background-size:6px 6px;background-position:calc(100% - 19px) center,calc(100% - 13px) center;background-repeat:no-repeat}
 input[type=file]{padding:4px}input[type=file]::file-selector-button{min-height:44px;font:inherit;border:0;border-radius:6px;background:var(--tint);color:var(--violet);padding:4px 10px}
 @media(forced-colors:active){select{appearance:auto}}
 button{background:var(--accent);border:0;color:white;font-weight:600;cursor:pointer;margin:0}button.secondary{color:var(--violet);background:var(--tint)}button.bare{background:transparent;color:var(--violet)}
 button:hover:not(:disabled){box-shadow:inset 0 0 0 2px currentColor}button:active{opacity:.82}
 button:disabled{opacity:.55;cursor:default}#error{color:var(--bad)}
 p,legend,h1,h2,button,small,label{overflow-wrap:anywhere;white-space:pre-wrap}small,p{color:var(--body)}fieldset p{color:var(--ink)}
 small{font-weight:580;font-size:.86rem}*:focus-visible{outline:3px solid var(--violet);outline-offset:3px}#label:focus{outline:0}
 .row{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}.row button{flex:1 1 190px}
 #progress{position:sticky;top:0;display:flex;align-items:center;gap:14px;padding-block:12px;background:var(--bg);z-index:1;font-size:.92rem;font-weight:600;color:var(--violet)}
 progress{height:11px;width:100%;flex:1;min-width:40px;accent-color:var(--accent)}
 dialog{margin:auto;max-height:92dvh;width:min(450px,94vw);padding:22px}dialog::backdrop{background:#01041e70}body:has(dialog[open]){overflow:hidden}
 #status{font-weight:550;color:var(--violet)}
 @media(max-width:480px){body{padding:18px 12px 40px}fieldset,.panel,dialog{padding:14px}fieldset{padding-top:2px}.row{display:grid}.row button{min-width:0}}
 @media(max-height:460px){#progress{position:static}}${q.sign ? signStyle : ''}
 </style></head>
 <body><main>
 <small>ISMS Studio · ${e(q.id.slice(0, 8))} · Bis ${deDate(q.due)}</small><h1>Prüffragen</h1>
 <p>Bitte beantworte jede Frage und gib die JSON-Datei bis zum <b>${deDate(q.due)}</b> über den vereinbarten Weg zurück. Gib keine Zugangsdaten ein.</p>
 <p>Diese Seite sendet und speichert keine Eingaben automatisch. Sichere deinen Zwischenstand vor dem Schließen als verschlüsselte Datei.</p>
 <noscript>Für die Antwortdatei bitte JavaScript aktivieren.</noscript>
 <div class="row"><button id="draft-open" class="secondary" disabled>Zwischenstand öffnen</button><button id="draft-save" class="secondary" disabled>Zwischenstand sichern</button></div>
 <p id="unavailable" hidden>Web Crypto fehlt. Öffne diesen Fragebogen für geschützte Dateien in einem aktuellen Browser auf dem eigenen Gerät.</p>
 <div id="progress"><span id="count" role="status"></span><progress id="bar" aria-label="Beantwortete Fragen"></progress></div>
 <form id="survey" autocomplete="off"><div class="panel"><h2>Deine Angaben</h2>
 <label>Deine Zuständigkeit oder dein Name<input id="by" required maxlength="90"></label>
 <label>Stand der Angaben<input type="date" id="date" required></label></div>
 <div id="items"></div>${q.sign ? signPanel() : ''}
 <div class="panel"><h2>Antwortdatei</h2><p>Für eine geschützte Rückgabe eine eigene Passphrase verwenden und getrennt vereinbaren. Unverschlüsselte Dateien sind für jeden mit Dateizugriff lesbar.</p>
 <button id="save" type="submit" disabled>Geschützt herunterladen</button>
 <div class="row"><button id="resume-later" class="secondary" type="button" disabled>Zwischenstand sichern</button><button id="plain" class="bare" type="submit" disabled>Ohne Schutz …</button></div></div>
 </form><p id="status" role="status" tabindex="-1"></p>${q.sign ? licenses() : ''}
 </main>
 <dialog id="prompt" aria-labelledby="label"><form id="details" autocomplete="off">
 <h2 id="label" tabindex="-1"></h2><p id="explain"></p>
 <div id="entry"><label id="filefield">Datei mit Zwischenstand<input type="file" id="file" accept=".json"></label>
 <label id="passfield">Passphrase<input type="password" id="pass" autocomplete="off" maxlength="256"></label>
 <label id="repeatfield">Passphrase wiederholen<input type="password" id="repeat" autocomplete="new-password" maxlength="256"></label>${q.sign ? signInputs : ''}</div>
 <p id="error" role="alert"></p>
 <div class="row"><button type="button" id="cancel" class="secondary">Abbrechen</button><button type="submit" id="proceed">Bestätigen</button></div>
 </form></dialog>
 <script type="application/json" id="questions">${data}</script><script>${q.sign ? SIGNING_SCRIPT : RESPONSE_SCRIPT}</script></body></html>`
}
