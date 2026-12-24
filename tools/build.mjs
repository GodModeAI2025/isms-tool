import { build, transform } from 'esbuild'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { readFile, writeFile } from 'node:fs/promises'
import * as icons from '../node_modules/lucide/dist/esm/lucide.mjs'
const root = fileURLToPath(new URL('../', import.meta.url))
const load = (path) => readFile(root + path, 'utf8')
const esc = (t) =>
  String(t)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
const hash = (t) => createHash('sha256').update(t).digest('base64')
const lib = [
  ['lucide', 'Lucide', 'ISC und MIT', 'https://github.com/lucide-icons/lucide'],
  ['@primer/octicons', 'Octicons · GitHub-Zeichen', 'MIT', 'https://github.com/primer/octicons'],
  ['fflate', 'fflate · ZIP-Dateien', 'MIT', 'https://github.com/101arrowz/fflate'],
  [
    '@noble/post-quantum',
    '@noble/post-quantum · ML-KEM-768 und ML-DSA-65',
    'MIT',
    'https://github.com/paulmillr/noble-post-quantum'
  ],
  ['@noble/hashes', '@noble/hashes · Hashfunktionen', 'MIT', 'https://github.com/paulmillr/noble-hashes'],
  ['@noble/curves', '@noble/curves · Ed25519', 'MIT', 'https://github.com/paulmillr/noble-curves'],
  [
    'legal/Peilin-Wu.txt',
    'Apple Design Skill · Gestaltungshilfe',
    'MIT',
    'https://github.com/dickwu/apple-design-skill/tree/eb3fb3a0dccdd957c53a48a28c258cd9163d942b'
  ],
  [
    'legal/Emil-Kowalski.txt',
    'Apple Design · Gestaltungshilfe',
    'MIT',
    'https://github.com/emilkowalski/skills/tree/82d613b20ae1ef6e8c1951232d8f8edabf784f95/skills/apple-design'
  ]
]
const dev = [
  ['esbuild', 'MIT', 'https://github.com/evanw/esbuild'],
  ['prettier', 'MIT', 'https://github.com/prettier/prettier'],
  ['playwright', 'Apache-2.0', 'https://github.com/microsoft/playwright'],
  ['axe-core', 'MPL-2.0', 'https://github.com/dequelabs/axe-core']
]
const sources = [
  ['ISO/IEC 27001:2022', 'https://www.iso.org/standard/27001'],
  ['Zuordnung der Anhang-A-Kennungen', 'https://www.iso-27001.at/iso-270012022-annex-a-alle-93-controls/'],
  ['Einordnung der SoA', 'https://www.sidd.swiss/einblicke/iso-27001-statement-of-applicability/'],
  ['§ 30 BSIG', 'https://www.gesetze-im-internet.de/bsig_2025/__30.html'],
  ['Richtlinie (EU) 2022/2555', 'https://eur-lex.europa.eu/eli/dir/2022/2555/2022-12-27/deu'],
  ['Web Crypto', 'https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/deriveKey'],
  ['FIPS 203 · ML-KEM', 'https://csrc.nist.gov/pubs/fips/203/final'],
  ['NIST SP 800-227 · Schlüsselverkapselung', 'https://csrc.nist.gov/pubs/sp/800/227/final'],
  ['FIPS 204 · ML-DSA', 'https://csrc.nist.gov/pubs/fips/204/final'],
  ['RFC 8032 · Ed25519', 'https://www.rfc-editor.org/rfc/rfc8032'],
  ['eIDAS · Verordnung (EU) Nr. 910/2014', 'https://eur-lex.europa.eu/eli/reg/2014/910/oj/deu'],
  ['HKDF', 'https://www.rfc-editor.org/rfc/rfc5869'],
  ['AES-GCM', 'https://developer.mozilla.org/en-US/docs/Web/API/AesGcmParams'],
  [
    'OWASP · Passwortspeicherung',
    'https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html'
  ],
  ['WebMCP', 'https://developer.chrome.com/docs/ai/webmcp/updates'],
  ['Apple Human Interface Guidelines', 'https://developer.apple.com/design/human-interface-guidelines/'],
  ['Athereon', 'https://www.athereon.de/produkt/isms'],
  ['Intervalid', 'https://intervalid.com/intervalid-isms/'],
  ['Vanta', 'https://www.vanta.com/landing/iso-27001']
]
const info =
  'ISMS Studio ist eine eigenständige Anwendung. Symbol, Beispielszenario, Prüffragen, Zuordnungshilfen und Dokumentvorlagen sind eigene Entwürfe. Die Verweise dienen der Einordnung und dem Funktionsvergleich. Es werden keine Normtexte, Produktgrafiken oder Dienste der Anbieter eingebunden.'
const anchor = (text, url) =>
  '<a href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">' + esc(text) + '</a>'
let legal = '<p>' + info + '</p><p>' + sources.map(([t, l]) => anchor(t, l)).join(' · ') + '</p>'
let notices =
  '# Quellen und Lizenzen\n\n' +
  info +
  '\n\n' +
  sources.map(([t, l]) => '- [' + t + '](' + l + ')').join('\n') +
  '\n'
let noble = ''
for (const [pkg, name, license, url] of lib) {
  const local = pkg.startsWith('legal/')
  const version = local ? '' : ' ' + JSON.parse(await load('node_modules/' + pkg + '/package.json')).version
  const text = (await load(local ? pkg : 'node_modules/' + pkg + '/LICENSE'))
    .replaceAll('\r\n', '\n')
    .trimEnd()
  const heading = name + version + ' · ' + license
  if (pkg.startsWith('@noble/')) noble += heading + '\n' + url + '\n\n' + text + '\n\n'
  notices += '\n## [' + heading + '](' + url + ')\n\n~~~text\n' + text + '\n~~~\n'
  legal +=
    '<details><summary>' +
    esc(heading) +
    '</summary>' +
    anchor('Quelle öffnen', url) +
    '<pre>' +
    esc(text) +
    '</pre></details>'
}
notices +=
  '\n## Lokale Entwicklungswerkzeuge\n\nDiese Werkzeuge gehören zum Build oder zur Prüfung und sind nicht Bestandteil der ausgelieferten Anwendung. Die Lizenzen liegen in den jeweils verlinkten Projekten und den installierten Paketen. Die aufgelösten Versionen aller Abhängigkeiten stehen in package-lock.json.\n\n'
for (const [name, license, url] of dev) {
  const version = JSON.parse(await load('node_modules/' + name + '/package.json')).version
  notices += '- [' + name + ' ' + version + '](' + url + ') · ' + license + '\n'
}
const all = {}
for (const name of (await load('src/icons.txt')).trim().split(/\s+/)) {
  const icon = icons[name.replace(/(^|-)(\w)/g, (_, s, l) => l.toUpperCase())]
  if (!Array.isArray(icon)) throw Error('Symbol fehlt · ' + name)
  all[name] = icon
    .map(
      ([tag, props]) =>
        '<' +
        tag +
        ' ' +
        Object.entries(props)
          .map(([k, v]) => k + '="' + esc(v) + '"')
          .join(' ') +
        '/>'
    )
    .join('')
}
all.github = JSON.parse(await load('node_modules/@primer/octicons/build/data.json'))[
  'mark-github'
].heights[16].path
const logo = 'data:image/svg+xml;base64,' + Buffer.from(await load('src/logo.svg')).toString('base64')
const opts = {
  absWorkingDir: root,
  write: false,
  logLevel: 'error',
  bundle: true,
  format: 'iife',
  platform: 'browser',
  charset: 'utf8',
  minify: true,
  legalComments: 'none',
  target: 'es2022',
  supported: { 'inline-script': true }
}
const pack = async (name, vars = {}) =>
  (
    await build({
      ...opts,
      entryPoints: ['src/' + name + '.js'],
      define: Object.fromEntries(Object.entries(vars).map(([k, v]) => [k, JSON.stringify(v)]))
    })
  ).outputFiles[0].text.trim()
const worker = await pack('worker')
const response = await pack('questionnaire', { SIGN: false })
const signing = await pack('questionnaire', { SIGN: true })
const version = JSON.parse(await load('package.json')).version
const js = await pack('app', {
  ICON_SET: all,
  LOGO: logo,
  NOTICES: legal,
  APP_VERSION: version,
  ZIP_WORKER: worker,
  RESPONSE_HASH: hash(response),
  RESPONSE_SCRIPT: response,
  SIGNING_HASH: hash(signing),
  SIGNING_SCRIPT: signing,
  RESPONSE_NOTICES: esc(noble.trim())
})
const css = (
  await transform(await load('src/style.css'), {
    minify: true,
    charset: 'utf8',
    loader: 'css',
    legalComments: 'none'
  })
).code.trim()
if (/<\/script/i.test(js + response + signing) || /<\/style/i.test(css))
  throw new Error('Nicht maskierte Endmarke.')
const csp = `default-src 'none'; script-src 'sha256-${hash(js)}'; style-src 'unsafe-inline'; img-src data:; connect-src 'none'; worker-src blob:; frame-src 'none'; form-action 'none'; base-uri 'none'`
const html = `<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="${csp}">
<meta name="description" content="ISMS Studio · Risiken, Maßnahmen, Kontrollen und Audits lokal verwalten.">
<title>ISMS Studio</title>
<link rel="icon" href="${logo}">
<style>${css}</style>
</head>
<body>
<div id="root"><main class="opening"><div><strong>ISMS Studio</strong><p>Lokalen Bereich öffnen …</p><noscript>Diese Anwendung benötigt JavaScript.</noscript></div></main></div>
<dialog id="sheet" aria-labelledby="sheet-title"></dialog>
<dialog id="ask" aria-labelledby="confirm-title"></dialog>
<div id="toast" role="status" aria-live="polite"></div><div id="printout"></div>
<script>${js}</script>
</body></html>
`
for (const [path, data] of [
  ['index.html', html],
  ['THIRD_PARTY_NOTICES.md', notices]
]) {
  if (process.argv.includes('--check')) {
    if ((await load(path)) !== data)
      throw Error(path + ' weicht vom Quellstand ab. npm run build ausführen.')
  } else await writeFile(root + path, data)
  console.log(path, Buffer.byteLength(data), 'Bytes')
}
