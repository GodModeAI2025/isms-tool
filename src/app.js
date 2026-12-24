import {
  titles,
  types,
  symbols,
  showName,
  signLabels,
  mustLink,
  schema,
  workspaceFields,
  singular
} from './schema.js'
import { templates } from './catalog.js'
import { inspect, done, day, days, deDate, deTime, goalMet, now } from './rules.js'
import {
  ensure,
  uid,
  createData,
  current,
  requireCurrent,
  save,
  saveScope,
  archive,
  restore,
  restoreVersion,
  examine,
  decide,
  event,
  blockers,
  plain,
  equal
} from './model.js'
import {
  saveDraft,
  removeDraft,
  DraftConflict,
  drafts,
  checkPassword,
  secure,
  persistent,
  changed,
  seal,
  writeSlot,
  startStore,
  metas,
  getSlot,
  removeArea,
  decryptSlot,
  commit,
  fresh,
  backup,
  openBackup,
  openPostQuantum,
  fileBytes,
  makeFile,
  addFile,
  bytes,
  backupLimit,
  readBackup,
  sha,
  textBytes
} from './vault.js'
import {
  exportRows,
  imports,
  applyCsv,
  csvTemplate,
  prepareCsv,
  proofFromCsv,
  issue,
  checkReturn,
  returnNote,
  takeReturn
} from './exchange.js'
import {
  e,
  i,
  button,
  b,
  ib,
  hr,
  headRow,
  bdi,
  foreign,
  aria,
  notice,
  empty,
  actionRow,
  pill,
  ftext,
  fselect,
  fdate,
  fileInput,
  fieldView,
  checkBox,
  line,
  txtInput,
  pairs,
  describe,
  linkEntry,
  tileIcon,
  hint,
  formError,
  submitBar,
  passFields
} from './ui.js'
import { makeKeys, publicFromPrivate, readPublic, keyLimit } from './pq.js'
import {
  fingerprint,
  privateFields,
  protectionMenu,
  readyKeys,
  readySigner,
  signDetails,
  signFields,
  signMenu,
  signName,
  signPrint,
  signResult,
  signerName
} from './protection.js'
import { keyPrint, makeSigner, openSigner, readSigner, signNote, signedType } from './signing.js'
import {
  addSigner,
  answerNote,
  checkBackup,
  checkBundle,
  nameFromBackup,
  openAnswer,
  removeSigner,
  sigEnding,
  signBackup,
  signDecision,
  signatureMark,
  signatureNote,
  signerClash
} from './signed.js'
import { demoData } from './demo.js'
import { fileSize, draftType, answerType, openReturn } from './returns.js'
import { frame, home, navMobile } from './dashboard.js'
import { filters, filtered, register, monitor, historyView, requests } from './register.js'
import {
  areaName,
  areaMenu,
  lockScreen,
  helpText,
  meaning,
  riskGuide,
  searchResults,
  scopeView,
  browserView,
  toolOn,
  registerTool,
  clearTool
} from './auxiliary.js'
import {
  detail,
  eventView,
  signForm,
  auditForm,
  editor,
  riskValues,
  editDefaults,
  pickLinks,
  workspaceForm
} from './records.js'
import {
  reports,
  sections,
  dataFile,
  reportBody,
  reportPage,
  makeBundle,
  bundleZip,
  openZip
} from './report.js'
import { formFile } from './handout.js'

const $ = (s, el = document) => el.querySelector(s)
const $$ = (s, el = document) => [...el.querySelectorAll(s)]
const root = $('#root'),
  sheet = $('#sheet'),
  ask = $('#ask'),
  toast = $('#toast'),
  printout = $('#printout')
const init = () => ({
  page: 'home',
  matrix: 'after',
  taskView: 'list',
  riskView: 'list',
  thin: false,
  draftCount: 0,
  f: filters()
})
let state = init(),
  session = null,
  ctx,
  known = [],
  epoch = 0,
  lastAction = Date.now(),
  busy = null,
  tasking = false,
  signalled = false
let view = null,
  choice = null,
  backKey = null,
  backElement = null,
  toastTimer,
  writing = Promise.resolve(),
  draftTimer,
  activeDraft = null
let channel,
  sessionStop = new AbortController()
function reset(s) {
  session = s
  ctx = s ? inspect(s.db) : undefined
}
function announce(t, bad = false) {
  clearTimeout(toastTimer)
  toast.textContent = t
  toast.className = bad ? 'show failure' : 'show'
  toastTimer = setTimeout(
    () => {
      toast.className = ''
      toast.textContent = ''
    },
    bad ? 8000 : 3850
  )
}
function handleError(err) {
  let t =
    err?.name === 'QuotaExceededError'
      ? 'Der Browserspeicher ist voll. Nicht gespeichert. Eine Sicherung erstellen und Speicherplatz prüfen.'
      : err?.message || 'Vorgang abgebrochen.'
  if (!sheet.open) {
    announce(t, true)
    return
  }
  const out = $('.error', sheet)
  if (!out) {
    announce(t, true)
    return
  }
  out.textContent = t
  out.hidden = false
  const field = err?.field
  const input =
    field === 'links' ? $('#link-search') : field ? $('#fields')?.elements.namedItem(field) : null
  if (input?.focus) {
    input.focus()
    input.setAttribute('aria-invalid', 'true')
  } else {
    out.tabIndex = -1
    out.focus()
  }
  out.scrollIntoView({ block: 'nearest' })
}
async function run(work, stoppable = false) {
  if (busy) return
  const marker = epoch,
    own = (busy = { stoppable })
  document.body.setAttribute('aria-busy', 'true')
  try {
    await work()
  } catch (e) {
    if (epoch === marker && !e?.silent) handleError(e)
  } finally {
    if (busy === own) idle()
  }
}
function idle() {
  document.body.removeAttribute('aria-busy')
  busy = null
}
// Während der Berechnung bleiben nur „Schließen“ und „Abbrechen“ frei.
function freeze(form, on) {
  $('.scroll', form).inert = on
  $('[type=submit]', form).disabled = on
  // In WebKit erreicht die Tabulatortaste „Schließen“ sonst nicht mehr.
  if (on) $('#sheet-title').focus({ preventScroll: true })
}
// Schließen beendet auch eine laufende Berechnung, sie endet dann an ihrer nächsten Prüfung mit alive.
function dismiss() {
  if (busy) {
    if (!busy.stoppable) return
    ++epoch
    idle()
    freeze($('#fields'), false)
  }
  run(cancelSheet)
}
// Unmittelbar vor dem Schreiben. Ab hier lässt sich ein Vorgang nicht mehr abbrechen.
function writable(marker) {
  if (marker !== epoch) return false
  if (busy) busy.stoppable = false
  return true
}
function keyFor(el, where = root) {
  if (!el || !where.contains(el)) return null
  const attr = ['data-act', 'data-id', 'data-x', 'data-filter', 'data-task-state', 'id']
    .filter((k) => el.hasAttribute(k))
    .map((k) => '[' + k + '="' + CSS.escape(el.getAttribute(k)) + '"]')
    .join('')
  return attr ? [attr, $$(attr, where).indexOf(el)] : null
}
function focusAt(key, where = root) {
  if (!key) return false
  const el = $$(key[0], where)[key[1]]
  if (!el || el.disabled) return false
  el.focus({ preventScroll: true })
  return true
}
function firstFocus() {
  const el = $('main h1') || $('main')
  el?.focus({ preventScroll: true })
}
function render(jump = false) {
  const el = document.activeElement,
    key = keyFor(el)
  const pos = el?.type === 'search' ? [el.selectionStart, el.selectionEnd] : null
  const top = $('.side-nav')?.scrollTop || 0
  if (!session) {
    root.innerHTML = lockScreen(known)
    return
  }
  const p = state.page,
    db = session.db
  let body
  if (p === 'home') body = home(state, ctx, db)
  else if (types.includes(p)) body = register(state, ctx)
  else if (p === 'scope') body = scopeView(ctx, db, session.meta)
  else if (p === 'checks') body = monitor(state, ctx)
  else if (p === 'bin' || p === 'history') body = historyView(state, ctx, db, p === 'bin')
  else if (p === 'requests') body = requests(state, ctx, db)
  else body = reports(state, ctx, db)
  root.innerHTML = frame(state, ctx, db, body, persistent(), !!session.meta.pq)
  const nav = $('.side-nav')
  nav.scrollTop = top
  if (sheet.open) return
  if (jump) {
    window.scrollTo({ top: 0, behavior: 'instant' })
    firstFocus()
    const target = $('[aria-current]', nav)
    if (target) {
      const n = nav.getBoundingClientRect(),
        t = target.getBoundingClientRect()
      if (t.bottom > n.bottom || t.top < n.top) nav.scrollTop += t.top - n.top - 36
    }
  } else if (key) {
    if (!focusAt(key)) firstFocus()
    else if (pos) document.activeElement.setSelectionRange(...pos)
  }
}
function go(k, which = '') {
  ensure(Object.hasOwn(titles, k), 'Unbekannte Ansicht.')
  closeSheet()
  state.page = k
  state.filterOpen = false
  state.f = filters()
  if (which.startsWith('src:')) state.f.source = which.slice(4)
  else if (which && which !== 'soa') state.f.which = which
  if (k === 'risk' && which.startsWith('grid:')) state.riskView = 'list'
  render(true)
}
function selectFilter(k, v) {
  if (k === 'source') state.f = { ...filters(), source: v }
  else if (['matrix', 'taskView', 'riskView'].includes(k)) state[k] = v
  else {
    state.f[k] = v
    state.f.p = 0
  }
  render()
}
function closeSheet(focus = true) {
  clearTimeout(draftTimer)
  view = null
  activeDraft = null
  if (sheet.open) sheet.close()
  sheet.replaceChildren()
  if (focus) {
    if (backElement?.isConnected) backElement.focus({ preventScroll: true })
    else if (backKey && !focusAt(backKey)) firstFocus()
  }
  backKey = backElement = null
}
function popup(title, body, config = {}) {
  if (!sheet.open) {
    backElement = document.activeElement
    backKey = keyFor(backElement)
  }
  clearTimeout(draftTimer)
  activeDraft = null
  view = { ...config, title }
  const { wide, submitText, submitIcon, footer, top, left, large } = view
  sheet.className = large ? 'large' : wide ? 'wide-sheet' : ''
  sheet.innerHTML = `<form id="fields" method="dialog" autocomplete="off">
  <header class="dialog-title">${top || ''}<h2 tabindex="-1" id="sheet-title">${e(title)}</h2>${ib('cancel', 'Schließen', 'x')}</header>
  <div class="scroll"><div id="change-warning" hidden></div>${formError}${body}</div>
  ${submitText ? submitBar(submitText, submitIcon, left || '') : footer || ''}</form>`
  if (session?.meta.demo && submitText && !$('input[name="pass"],input[name="confirm"]', sheet)) {
    $('.error', sheet).insertAdjacentHTML(
      'afterend',
      notice(
        'Unverschlüsselte Demo. Für vertrauliche Daten einen eigenen Bereich anlegen.',
        'amber',
        'info'
      )
    )
  }
  const scroll = $('.scroll', sheet)
  if (view.kind === 'report' || !scroll.querySelector('input,button,select,textarea,summary,a[href]')) {
    scroll.tabIndex = 0
    scroll.setAttribute('role', 'region')
    scroll.setAttribute('aria-labelledby', 'sheet-title')
  }
  if (view.kind === 'report') {
    // Kurze Folgen wie Bild ab, Ende, Pos1 dürfen auch während eines
    // laufenden Browser-Bildlaufs keinen Sprung verschlucken.
    scroll.addEventListener('keydown', (ev) => {
      if (
        ev.target !== scroll ||
        ev.defaultPrevented ||
        ev.altKey ||
        ev.metaKey ||
        ev.shiftKey ||
        ev.ctrlKey
      )
        return
      const step = Math.max(1, scroll.clientHeight - 36)
      const stops = {
        Home: 0,
        End: scroll.scrollHeight,
        PageDown: scroll.scrollTop + step,
        PageUp: scroll.scrollTop - step
      }
      if (!Object.hasOwn(stops, ev.key)) return
      ev.preventDefault()
      scroll.scrollTo({ top: stops[ev.key], behavior: 'instant' })
    })
  }
  if (config.hold) hold($$('[type=submit]', sheet))
  if (!sheet.open) sheet.showModal()
  scroll.scrollTop = 0
  const target = $(config.focus || '#sheet-title', sheet)
  target?.focus({ preventScroll: true })
}
// Ein Doppeltipp auf die öffnende Taste bestätigt sonst, was noch niemand lesen konnte.
function hold(buttons) {
  for (const el of buttons) el.disabled = true
  setTimeout(() => {
    for (const el of buttons) el.disabled = false
  }, 500)
}
function confirmBox(title, body, accept = 'Bestätigen', danger = false, additional = null) {
  return new Promise((resolve) => {
    ensure(!choice, 'Eine Rückfrage ist noch offen.')
    ask.innerHTML = `<div class="ask-content"><h2 tabindex="-1" id="confirm-title">${e(title)}</h2>${body}<div class="actions">${b('deny', 'Abbrechen', '', '', 'soft')}${additional ? b('extra', additional) : ''}${b('accept', accept, '', '', danger ? 'destructive' : 'primary')}</div></div>`
    choice = (result) => {
      choice = null
      ask.close()
      ask.replaceChildren()
      resolve(result)
    }
    hold($$('.actions button:not([data-act=deny])', ask))
    ask.showModal()
    // „Abbrechen“ steht am Ende. Passt der Inhalt nicht ins Bild, zöge der Fokus dort die Warnung hinaus,
    // in WebKit auch mit preventScroll.
    const tall = ask.scrollHeight > ask.clientHeight
    $(tall ? '#confirm-title' : 'button', ask).focus()
  })
}
ask.addEventListener('cancel', (e) => {
  e.preventDefault()
  choice?.(false)
})
ask.addEventListener('click', (event) => {
  const act = event.target.closest('button:enabled')?.dataset.act
  if (act) choice?.(act === 'extra' ? 'extra' : act === 'accept')
})
sheet.addEventListener('cancel', (ev) => {
  // Auch eine abgebrochene Dateiauswahl meldet cancel, und das Ereignis steigt bis hierher auf.
  if (ev.target !== sheet) return
  ev.preventDefault()
  dismiss()
})
function download(name, data, type = 'application/octet-stream') {
  const url = URL.createObjectURL(new Blob([data], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60000)
}
const csvDownload = (name, s) => download(name + '-' + day() + '.csv', s, 'text/csv;charset=utf-8')
const backupName = (m) =>
  'ISMS-' + m.id.slice(0, 6).toUpperCase() + '-' + day() + (m.pq ? '.isms-pq' : '.isms')
function showBackup(s) {
  download(backupName(s.meta), backup(s))
  announce('Download der verschlüsselten Sicherung angefordert.')
}
function ping() {
  try {
    channel?.postMessage({ area: session?.meta.id })
  } catch {}
}
async function getDraftCount(s = session) {
  if (!s) return
  const list = await drafts(s)
  if (session?.meta.id === s.meta.id) state.draftCount = list.length
}
async function activate(s) {
  endSensitive()
  reset(s)
  lastAction = Date.now()
  known = await metas()
  await getDraftCount()
  render(true)
  if (state.draftCount) showDraftList()
}
function endSensitive() {
  dragging = ''
  pressOrigin = null
  ++epoch
  choice?.(false)
  sessionStop.abort()
  sessionStop = new AbortController()
  clearTool()
  closeSheet(false)
  clearTimeout(toastTimer)
  toast.textContent = ''
  toast.className = ''
  printout.replaceChildren()
  state = init()
  reset(null)
  root.replaceChildren()
}
function lock(why = '') {
  if (!session) return
  if (activeDraft && view?.dirty) queueDraft()
  endSensitive()
  root.innerHTML = lockScreen(known, why)
  firstFocus()
}
function alive(marker) {
  if (epoch !== marker) throw Object.assign(new Error('Bereich gesperrt.'), { silent: true })
}
async function refresh(force = false) {
  if (!session) return
  const source = session,
    marker = epoch
  const change = await changed(source)
  if (session !== source || marker !== epoch) return
  if (change === 'gone') {
    known = await metas()
    alive(marker)
    lock('Dieser Bereich wurde in einem anderen Fenster entfernt.')
    return
  }
  const next = change === 'changed' ? await fresh(source) : source
  if (marker !== epoch || session !== source) return
  if (source === next && !force && ctx.date === day()) return
  reset(next)
  await getDraftCount(next)
  if (epoch !== marker || session !== next) return
  render()
  if (view?.kind === 'details') openDetail(view.id, false)
  else if (sheet.open && source !== next) {
    const alert = $('#change-warning')
    alert.hidden = false
    alert.innerHTML = notice(
      'In einem anderen Fenster wurde gespeichert. Deine Eingaben bleiben hier. Beim Speichern wird der Stand verglichen.',
      'amber',
      'refresh-cw'
    )
  }
}
async function sync() {
  if (busy || tasking || document.hidden) return
  tasking = true
  try {
    if (session) await refresh()
    else if (!sheet.open) {
      const list = await metas()
      if (!session && !sheet.open && !equal(list, known)) {
        known = list
        render()
      }
    }
  } catch (err) {
    if (!signalled) {
      announce('Lokaler Abgleich fehlgeschlagen. ' + err.message, true)
      signalled = true
    }
  } finally {
    tasking = false
  }
}
async function update(edit, draft = null) {
  const previous = session,
    marker = epoch
  const { next, value } = await commit(previous, edit, draft, () => writable(marker))
  alive(marker)
  reset(next)
  known = known.map((x) => (x.id === next.meta.id ? next.meta : x))
  ping()
  await getDraftCount()
  alive(marker)
  render()
  return value
}
async function writeNew(db, passphrase, publicFile = null) {
  const marker = epoch
  if (!db.demo)
    ensure(
      persistent(),
      'Eigene Bereiche benötigen funktionierenden lokalen Speicher. Im Browser-Test nachsehen.'
    )
  const n = await seal(db, passphrase, publicFile)
  alive(marker)
  writable(marker)
  await writeSlot(n)
  alive(marker)
  await activate(n)
  ping()
}
async function createDemo() {
  const other = (await metas()).find((x) => x.demo)
  if (other) {
    await selectArea(other.id)
    return
  }
  await writeNew(demoData(), '')
}
async function selectArea(id) {
  if (id === session?.meta.id) {
    closeSheet()
    return
  }
  const slot = await getSlot(id)
  ensure(slot, 'Dieser Bereich ist nicht mehr verfügbar.')
  if (session) lock()
  if (slot.meta.demo) {
    await activate(await decryptSlot(slot, ''))
    return
  }
  popup(
    areaName(slot.meta),
    ' ' +
      hint('Erstellt am ' + deTime(slot.meta.created)) +
      (slot.meta.pq ? privateFields(slot.meta.pq.keyId) : passFields(false)),
    {
      submitText: 'Entsperren',
      submitIcon: 'lock-keyhole-open',
      focus: slot.meta.pq ? '[name="privateFile"]' : '#input-pass',
      kind: 'protection',
      onSubmit: async (data) => {
        const marker = epoch
        const s = await getSlot(id)
        ensure(s, 'Der Arbeitsbereich wurde entfernt.')
        const next = await decryptSlot(s, data.pass, s.meta.pq ? await keyText(data.privateFile) : null)
        alive(marker)
        await activate(next)
      }
    }
  )
}
async function areas() {
  const old = session
  const list = await metas()
  if (!old || session !== old) return
  known = list
  popup('Arbeitsbereiche', areaMenu(list, old))
}
async function keyText(file, field = 'privateFile') {
  ensure(
    file?.size > 0 && file.size <= keyLimit,
    'Bitte eine gültige Schlüsseldatei bis 16 KB wählen.',
    field
  )
  return file.text()
}
function keyPanel(keys) {
  popup(keys.privateFile ? 'Schlüssel sichern' : 'Schlüssel geprüft', readyKeys(keys), {
    kind: 'protection',
    keys
  })
}
function snapshot(s) {
  const db = structuredClone(s.db)
  if (db.demo) db.scope.title = ('Beispiel · ' + db.scope.title).slice(0, 86)
  db.demo = false
  return db
}
function withoutCrypto(title) {
  if (secure()) return false
  popup(
    title,
    notice(
      'Für Schlüsseldateien und verschlüsselte Bereiche ist Web Crypto erforderlich. Öffne die lokale HTML-Datei in einem aktuellen Browser.',
      'amber'
    ) + b('browser', 'Browser testen', 'monitor-check')
  )
  return true
}
function protect(act, id) {
  if (withoutCrypto('Post-Quanten-Schutz')) return
  const kind = 'protection'
  if (act === 'pq') {
    popup('Post-Quanten-Schutz', protectionMenu(session?.meta), { kind })
  } else if (act === 'pq-keys') {
    popup(
      'Schlüsselpaar erstellen',
      notice(
        'Wähle eine lange, einzigartige Passphrase für die private Datei. Bewahre beides getrennt auf. Die App hat keinen Ersatzschlüssel.'
      ) + passFields(),
      {
        kind,
        submitText: 'Schlüsselpaar erstellen',
        submitIcon: 'key-round',
        guard: true,
        focus: '#input-pass',
        onSubmit: async (data) => {
          const marker = epoch
          const keys = await makeKeys(data.pass, data.repeat)
          alive(marker)
          keyPanel(keys)
        }
      }
    )
  } else if (act === 'pq-check') {
    popup('Schlüsseldatei prüfen', privateFields(), {
      kind,
      submitText: 'Datei prüfen',
      submitIcon: 'file-check',
      onSubmit: async (data) => {
        const marker = epoch
        const keys = await publicFromPrivate(await keyText(data.privateFile), data.pass)
        alive(marker)
        keyPanel(keys)
      }
    })
  } else if (act === 'pq-download') {
    const keys = view?.keys
    const secret = id === 'private'
    const text = secret ? keys?.privateFile : keys?.publicFile
    ensure(view?.kind === kind && text && (secret || id === 'public'), 'Bitte den Schlüssel erneut öffnen.')
    download('ISMS-' + keys.keyId.slice(0, 12) + (secret ? '.isms-key' : '.isms-pub'), text)
    announce(
      secret
        ? 'Download der privaten Datei angefordert. Sicherungskopie getrennt ablegen.'
        : 'Download der öffentlichen Datei angefordert.'
    )
  } else if (act === 'pq-new') {
    newWorkspace(true)
  } else if (act === 'pq-open') {
    importWorkspace(true)
  } else if (act === 'pq-copy' && session) {
    popup(
      'Geschützte Kopie anlegen',
      notice(
        'Diese Kopie enthält den gespeicherten Stand mit Anhängen, Verlauf und Papierkorb. Offene Eingaben vorher speichern. Das Original bleibt mit seinem bisherigen Schutz erhalten.'
      ) + privateFields(),
      {
        kind,
        submitText: 'Kopie anlegen',
        submitIcon: 'copy',
        onSubmit: async (data) => {
          const marker = epoch
          const keys = await publicFromPrivate(await keyText(data.privateFile), data.pass)
          alive(marker)
          await refresh()
          alive(marker)
          const db = snapshot(session)
          event(db, db.scope, 'Kopie mit ML-KEM-768 erstellt')
          await writeNew(db, null, keys.publicFile)
          showBackup(session)
        }
      }
    )
  } else if (act === 'pq-export' && session) {
    popup(
      'Für Empfänger sichern',
      notice(
        'Der Empfänger benötigt seine private Schlüsseldatei und deren Passphrase, um die Sicherung zu öffnen. Verwende hier nur die öffentliche Datei des Empfängers.'
      ) + fileInput('Öffentlicher Schlüssel', '.isms-pub', 'publicFile'),
      {
        kind,
        submitText: 'Empfänger prüfen',
        submitIcon: 'fingerprint',
        onSubmit: async (data) => {
          const marker = epoch
          const raw = await keyText(data.publicFile, 'publicFile')
          const { keyId } = await readPublic(raw)
          alive(marker)
          const confirmed = await confirmBox(
            'Fingerabdruck abgleichen',
            hint(
              'Vergleiche alle Gruppen mit dem Empfänger über einen zweiten, vertrauten Weg. Bestätige nur bei vollständiger Übereinstimmung.'
            ) +
              fingerprint(keyId) +
              notice(
                'Die Sicherung enthält alle gespeicherten Daten einschließlich Anhängen, Verlauf und Papierkorb. Entwürfe bleiben lokal. Die Datei enthält keine Absendersignatur.',
                'amber'
              ),
            'Verschlüsselt sichern'
          )
          if (!confirmed) return
          alive(marker)
          await refresh()
          alive(marker)
          const db = snapshot(session)
          const out = await seal(db, null, raw)
          alive(marker)
          showBackup(out)
          closeSheet()
        }
      }
    )
  }
}
// Datei und Passphrase gelten für genau eine Unterschrift. Ohne Datei bleibt alles ohne Unterschrift.
async function takeSigner(data) {
  if (!data.signFile?.size) {
    ensure(
      !data.signPass && !data.signName?.trim(),
      'Zum Unterschreiben die private Unterschriftsdatei auswählen.',
      'signFile'
    )
    return null
  }
  return openSigner(await keyText(data.signFile, 'signFile'), data.signPass)
}
async function confirmSigner(label, name, key) {
  const marker = epoch
  const clash = signerClash(session.db.signers, name, keyPrint(key))
  const confirmed = await confirmBox(
    'Fingerabdruck abgleichen',
    signResult(clash, 'triangle-alert') +
      foreign(label, name) +
      hint(
        'Vergleiche alle Gruppen mit der Person oder Stelle dieses Namens über einen zweiten, vertrauten Weg. Bestätige nur bei vollständiger Übereinstimmung. Unterschriften mit diesem Schlüssel erscheinen danach unter diesem Namen.'
      ) +
      signPrint(keyPrint(key)),
    'Schlüssel hinterlegen'
  )
  if (!confirmed) return
  alive(marker)
  await update((db) => {
    addSigner(db, name, key)
    event(db, db.scope, 'Unterschriftsschlüssel hinterlegt · ' + name)
  })
  await signatures('sign')
  announce('Unterschriftsschlüssel hinterlegt.')
}
const fileList = (title, names) =>
  names.length
    ? '<h3>' +
      title +
      ' · ' +
      names.length +
      '</h3><ul class="foreign">' +
      names.map((name) => '<li>' + bdi(name) + '</li>').join('') +
      '</ul>'
    : ''
async function signatures(act, id) {
  if (withoutCrypto('Unterschriften')) return
  const kind = 'protection'
  if (act === 'sign') {
    if (!(await expendable())) return
    popup('Unterschriften', signMenu(session?.db), { kind })
  } else if (act === 'sign-keys') {
    popup(
      'Unterschriftspaar erstellen',
      notice(
        'Wähle eine lange, einzigartige Passphrase für die private Datei. Bewahre beides getrennt auf. Die App hat keinen Ersatzschlüssel.'
      ) +
        hint(signNote) +
        passFields(),
      {
        kind,
        submitText: 'Unterschriftspaar erstellen',
        submitIcon: 'key-round',
        guard: true,
        focus: '#input-pass',
        onSubmit: async (data) => {
          const marker = epoch
          const keys = await makeSigner(data.pass, data.repeat)
          alive(marker)
          popup('Unterschriftspaar sichern', readySigner(keys), { kind, keys, guard: true, dirty: true })
        }
      }
    )
  } else if (act === 'sign-check') {
    popup(
      'Unterschriftsdatei prüfen',
      hint('Private Datei auswählen und mit ihrer Passphrase öffnen. Die App speichert die Datei nicht.') +
        signFields(true),
      {
        kind,
        submitText: 'Datei prüfen',
        submitIcon: 'file-check',
        onSubmit: async (data) => {
          const marker = epoch
          const { keyId, publicFile } = await takeSigner(data)
          alive(marker)
          popup('Unterschriftsdatei geprüft', readySigner({ keyId, publicFile }), {
            kind,
            keys: { keyId, publicFile }
          })
        }
      }
    )
  } else if (act === 'sign-download') {
    const keys = view?.keys
    const secret = id === 'private'
    const text = secret ? keys?.privateFile : keys?.publicFile
    ensure(view?.kind === kind && text && (secret || id === 'public'), 'Bitte den Schlüssel erneut öffnen.')
    download(
      'ISMS-Unterschrift-' + keys.keyId.slice(0, 12) + (secret ? '.isms-sign-key' : '.isms-sign-pub'),
      text
    )
    if (secret) view.dirty = false
    announce(
      secret
        ? 'Download der privaten Unterschriftsdatei angefordert. Sicherungskopie getrennt ablegen.'
        : 'Download der öffentlichen Unterschriftsdatei angefordert.'
    )
  } else if (act === 'sign-add' && session) {
    popup(
      'Öffentlichen Schlüssel hinterlegen',
      hint('Der Name gilt nur in diesem Bereich. Namen aus fremden Dateien werden nicht übernommen.') +
        ftext('name', 'Name für diesen Schlüssel') +
        fileInput('Öffentlicher Unterschriftsschlüssel', '.isms-sign-pub', 'publicFile'),
      {
        kind,
        submitText: 'Fingerabdruck prüfen',
        submitIcon: 'fingerprint',
        onSubmit: async (data) => {
          const marker = epoch
          const { key } = await readSigner(await keyText(data.publicFile, 'publicFile'))
          alive(marker)
          await confirmSigner('Name für diesen Schlüssel', data.name.trim(), key)
        }
      }
    )
  } else if (act === 'sign-confirm' && session) {
    const signer = session.db.signers?.find((s) => s.id === id)
    ensure(signer, 'Dieser Schlüssel ist nicht mehr hinterlegt.')
    await confirmSigner(nameFromBackup, signer.name, signer.key)
  } else if (act === 'sign-remove' && session) {
    const signer = session.db.signers?.find((s) => s.id === id)
    ensure(signer, 'Dieser Schlüssel ist nicht mehr hinterlegt.')
    const marker = epoch
    if (
      !(await confirmBox(
        'Schlüssel entfernen?',
        signerName(signer) +
          hint(
            'Vorhandene Unterschriften mit diesem Schlüssel bleiben erhalten und erscheinen danach mit nicht bestätigtem Schlüssel.'
          ),
        'Entfernen',
        true
      ))
    )
      return
    alive(marker)
    await update((db) => {
      ensure(
        db.signers?.some((s) => s.id === id),
        'Dieser Schlüssel ist nicht mehr hinterlegt.'
      )
      removeSigner(db, id)
      event(db, db.scope, 'Unterschriftsschlüssel entfernt · ' + signer.name)
    })
    await signatures('sign')
  } else if (act === 'sign-backup') {
    popup(
      'Sicherung unterschreiben',
      hint(
        'Die Sicherung bleibt unverändert. Es entsteht eine zusätzliche Datei mit der Endung .isms-sig. Beide Dateien zusammen aufbewahren oder weitergeben.'
      ) +
        fileInput('ISMS-Sicherung', '.isms,.isms-pq') +
        signName(true) +
        signFields(true) +
        hint(signNote),
      {
        kind,
        submitText: 'Unterschrift erstellen',
        submitIcon: 'stamp',
        onSubmit: async (data) => {
          ensure(data.file.size <= backupLimit, 'Sicherung ist zu groß.')
          const marker = epoch
          const raw = new Uint8Array(await data.file.arrayBuffer())
          const env = readBackup(new TextDecoder().decode(raw))
          const signer = await takeSigner(data)
          const text = await signBackup(env, raw, signer, data.signName)
          alive(marker)
          download(data.file.name + sigEnding, text)
          closeSheet()
          announce('Download der Unterschriftsdatei angefordert.')
        }
      }
    )
  } else if (act === 'sign-bundle') {
    popup(
      'Prüfpaket prüfen',
      hint(
        'Verglichen werden alle Dateien der ZIP-Datei mit ihrem Verzeichnis SHA256SUMS. Der Inhalt wird nicht übernommen.'
      ) + fileInput('Prüfpaket', '.zip'),
      {
        kind,
        submitText: 'Paket prüfen',
        submitIcon: 'file-check',
        onSubmit: async (data) => {
          ensure(data.file.size <= backupLimit, 'Das Prüfpaket ist zu groß.')
          const marker = epoch
          const list = await openZip(new Uint8Array(await data.file.arrayBuffer()), sessionStop.signal)
          alive(marker)
          const result = await checkBundle(list, session?.db.signers)
          alive(marker)
          const { found, missing, extra, changed, count } = result
          const same = !missing.length && !extra.length && !changed.length
          popup(
            'Ergebnis der Prüfung',
            signResult(signatureNote(session?.db.signers, found, found.value?.name)) +
              (found.value
                ? pairs([
                    ['Unterschrieben am', deTime(found.value.zeitpunkt)],
                    ['Bereich', bdi(String(found.value.bereich).slice(0, 8))]
                  ])
                : hint(
                    'Ohne gültige Unterschrift kann auch das Verzeichnis ausgetauscht sein. Der Vergleich belegt dann nur, dass Dateien und Verzeichnis zusammenpassen.'
                  )) +
              notice(
                same
                  ? 'Alle ' + count + ' Dateien stimmen mit dem Verzeichnis überein.'
                  : 'Das Paket weicht vom Verzeichnis ab.',
                same ? 'green' : 'danger',
                same ? 'circle-check' : 'triangle-alert'
              ) +
              fileList('Fehlende Dateien', missing) +
              fileList('Zusätzliche Dateien', extra) +
              fileList('Geänderte Dateien', changed) +
              hint(signNote) +
              actionRow(b('sign', 'Zurück zur Übersicht', 'arrow-left', '', 'flat text')),
            { kind }
          )
        }
      }
    )
  }
}
function newWorkspace(pq = false) {
  if (!persistent() || !secure()) {
    popup(
      'Eigener Bereich nicht verfügbar',
      notice(
        'Für eigene Bereiche sind IndexedDB und Web Crypto erforderlich. Bitte im aktuellen Browser den lokalen Speicher erlauben und die Datei erneut öffnen.',
        'amber'
      ) + b('browser', 'Browser testen', 'monitor-check', '', 'primary')
    )
    return
  }
  const v = editDefaults(null, 'scope')
  popup(
    pq ? 'Neuer Bereich mit ML-KEM-768' : 'Geschützter Arbeitsbereich',
    hint(
      'Jeder Bereich hat einen eigenen Geltungsbereich und 110 unbeantwortete Prüffragen. Alle Felder sind erforderlich.'
    ) +
      workspaceForm(v, 'input-', true) +
      (pq ? privateFields() : passFields()) +
      notice(
        'Eine erste verschlüsselte Sicherungsdatei wird zum Download angeboten. Den Speicherort getrennt von der Passphrase wählen.'
      ),
    {
      kind: 'protection',
      submitText: 'Bereich erstellen',
      submitIcon: 'lock-keyhole',
      guard: true,
      onSubmit: async (data) => {
        const marker = epoch
        if (!pq) checkPassword(data.pass, data.repeat)
        const keys = pq ? await publicFromPrivate(await keyText(data.privateFile), data.pass) : null
        alive(marker)
        const db = createData({ ...v, ...data })
        await writeNew(db, pq ? null : data.pass, keys?.publicFile ?? null)
        showBackup(session)
      }
    }
  )
}
function importWorkspace(pq = false) {
  popup(
    pq ? 'Post-Quanten-Sicherung öffnen' : 'Sicherung wiederherstellen',
    notice(
      pq
        ? 'Die Kopie erhält eine neue Kennung und bleibt mit derselben Schlüsseldatei geschützt. Bestehende Bereiche bleiben erhalten.'
        : 'Die Sicherung öffnet sich als zusätzlicher Bereich mit einer neuen Kennung und derselben Passphrase. Bestehende Daten bleiben unverändert.'
    ) +
      (pq ? '' : actionRow(b('pq-open', 'Post-Quanten-Sicherung öffnen', 'key-round'))) +
      fileInput('ISMS-Sicherung', pq ? '.isms-pq' : '.isms') +
      (pq ? privateFields() : passFields(false)) +
      `<details><summary>Unterschrift der Sicherung prüfen</summary>${hint('Freiwillig. Ohne Unterschriftsdatei bleibt offen, von wem die Sicherung stammt.')}${fileInput('Unterschriftsdatei', sigEnding, 'signatureFile', false)}${hint(signNote)}</details>`,
    {
      kind: 'protection',
      submitText: 'Kopie wiederherstellen',
      submitIcon: 'folder-open',
      onSubmit: async (data) => {
        ensure(data.file.size <= backupLimit, 'Sicherung ist zu groß.')
        const marker = epoch
        const file = new Uint8Array(await data.file.arrayBuffer())
        let origin = ''
        if (data.signatureFile?.size) {
          const found = await checkBackup(
            await keyText(data.signatureFile, 'signatureFile'),
            file,
            session?.db.signers
          )
          alive(marker)
          const confirmed = await confirmBox(
            'Unterschrift der Sicherung',
            signResult(signatureNote(session?.db.signers, found, found.value.name)) +
              pairs([['Unterschrieben am', deTime(found.value.zeitpunkt)]]) +
              (found.state === 'known'
                ? ''
                : hint(
                    'Vergleiche den Fingerabdruck über einen zweiten, vertrauten Weg. Bestätige nur bei vollständiger Übereinstimmung.'
                  ) + signPrint(found.keyId)),
            'Kopie wiederherstellen'
          )
          if (!confirmed) return
          alive(marker)
          origin = signatureMark(found)
        }
        const raw = new TextDecoder().decode(file)
        const { db, publicFile } = pq
          ? await openPostQuantum(raw, data.pass, await keyText(data.privateFile))
          : { db: await openBackup(raw, data.pass), publicFile: null }
        alive(marker)
        event(db, db.scope, 'Sicherung wiederhergestellt' + origin)
        // Die Liste stammt aus der Datei. Jeder Schlüssel wird in dieser Kopie neu verglichen.
        for (const s of db.signers || []) delete s.at
        const signing = origin || db.signers || session?.db.signers
        await writeNew(db, pq ? null : data.pass, publicFile)
        announce(
          'Sicherung als neue Kopie geöffnet.' +
            (origin ? ' Unterschrift geprüft.' : signing ? ' Unterschrift nicht geprüft.' : '')
        )
      }
    }
  )
}
async function cloneArea(onlyExport) {
  await refresh()
  if (!session) return
  popup(
    onlyExport ? 'Demo sichern' : session.meta.pq ? 'Kopie nur mit Passphrase' : 'Geschützte Kopie',
    notice(
      (session.meta.pq ? 'Diese Kopie hat keinen Post-Quanten-Schutz. ' : '') +
        'Der aktuelle Stand einschließlich Anhängen und Verlauf wird mit einer neuen Passphrase verschlüsselt. Der ursprüngliche Bereich und dessen Schutz bleiben bestehen. Offene Eingaben vorher speichern.'
    ) + passFields(),
    {
      submitText: onlyExport ? 'Sicherung erstellen' : 'Kopie erstellen',
      submitIcon: 'file-lock',
      onSubmit: async (data) => {
        const marker = epoch
        checkPassword(data.pass, data.repeat)
        await refresh()
        alive(marker)
        const db = snapshot(session)
        event(db, db.scope, 'Geschützte Kopie erstellt')
        if (onlyExport) {
          const s = await seal(db, data.pass)
          alive(marker)
          showBackup(s)
          closeSheet()
        } else {
          await writeNew(db, data.pass)
          showBackup(session)
        }
      }
    }
  )
}
async function removeCurrent() {
  const s = session,
    marker = epoch
  if (s.meta.demo) {
    const canRemove = known.some((a) => !a.demo)
    const result = await confirmBox(
      'Demo zurücksetzen?',
      hint(
        'Alle Änderungen und Entwürfe der Demo gehen verloren. Beim Zurücksetzen erscheinen wieder die ursprünglichen Beispieldaten.' +
          (canRemove
            ? ' Alternativ kannst du die Demo ganz entfernen. Eigene Bereiche bleiben erhalten.'
            : '')
      ),
      'Demo zurücksetzen',
      true,
      canRemove ? 'Demo entfernen' : null
    )
    if (!result) return
    if (result === 'extra') {
      await removeArea(s.meta)
      known = await metas()
      alive(marker)
      lock('Die Demo wurde entfernt.')
      ping()
      return
    }
    const next = await seal(demoData(), '')
    alive(marker)
    await writeSlot(next)
    try {
      await removeArea(s.meta)
    } catch (e) {
      await removeArea(next.meta)
      throw e
    }
    await activate(next)
    ping()
    return
  }
  const name = areaName(s.meta)
  popup(
    'Bereich löschen',
    notice(
      'Der gesamte lokale Bereich mit Papierkorb, Entwürfen und Anhängen wird dauerhaft entfernt. Vorher eine getrennte Sicherung prüfen.',
      'danger',
      'triangle-alert'
    ) +
      ftext('name', 'Zur Bestätigung „' + name + '“ eingeben') +
      (s.meta.pq ? privateFields(s.meta.pq.keyId) : passFields(false)),
    {
      submitText: 'Dauerhaft löschen',
      submitIcon: 'trash-2',
      onSubmit: async (data) => {
        ensure(data.name === name, 'Kennung stimmt nicht.', 'name')
        await decryptSlot(s, data.pass, s.meta.pq ? await keyText(data.privateFile) : null)
        alive(marker)
        writable(marker)
        await removeArea(s.meta)
        known = await metas()
        alive(marker)
        lock('Der lokale Bereich wurde entfernt.')
        ping()
      }
    }
  )
}

function readEditor() {
  const r = activeDraft
  const fd = new FormData($('#fields'))
  const fields = r.k === 'scope' ? workspaceFields : schema[r.k]
  const raw = Object.fromEntries(fields.map((f) => [f.id, String(fd.get(f.id) ?? '')]))
  raw.links = [...r.links]
  return {
    k: r.k,
    id: r.id,
    v: r.v,
    values: raw,
    at: now(),
    batch: r.batch || '',
    hadFile: !!fd.get('attachment')?.size || (r.missingFile && !fd.has('noFile')),
    noFile: fd.has('noFile'),
    snapshot: fd.has('snapshot')
  }
}
function draftHint(text) {
  const target = $('#draft-state')
  if (target) target.textContent = text
}
function queueDraft() {
  clearTimeout(draftTimer)
  if (!activeDraft || !session) return writing
  const record = readEditor(),
    source = session,
    r = activeDraft,
    serial = r.serial
  writing = writing
    .then(async () => {
      if (r.durable === serial) return true
      try {
        r.ref = await saveDraft(source, r.ref.token, record, r.ref.rev)
      } catch (e) {
        if (!(e instanceof DraftConflict)) throw e
        // Dieselbe Ausgangsfassung wurde im anderen Fenster weiterbearbeitet oder abgeschlossen.
        // Ab hier gehört diese unabhängige Fassung ausschließlich zum eigenen Formular.
        r.ref = await saveDraft(source, uid(), record)
        r.separate = true
      }
      r.durable = serial
      if (activeDraft === r && serial === r.serial)
        draftHint(
          persistent()
            ? r.separate
              ? 'Entwurf getrennt gespeichert'
              : 'Entwurf gespeichert'
            : 'Nur im Speicher'
        )
      return true
    })
    .catch(() => {
      if (activeDraft === r && serial === r.serial) draftHint('Entwurf nicht gespeichert')
      return false
    })
  return writing
}
function touchDraft() {
  if (!view) return
  view.dirty = true
  if (!activeDraft) return
  activeDraft.serial++
  draftHint('Entwurf …')
  clearTimeout(draftTimer)
  draftTimer = setTimeout(queueDraft, 180)
}
// Auch ein neues Unterschriftspaar ist erst nach dem Laden der privaten Datei gesichert.
async function expendable() {
  if (!view?.guard || !view.dirty) return true
  return confirmBox(
    view.keys ? 'Unterschriftspaar verwerfen?' : 'Eingaben verwerfen?',
    hint(
      view.keys
        ? 'Die private Datei wurde noch nicht geladen. Danach lässt sie sich nicht wiederherstellen.'
        : 'Diese Eingaben sind noch nicht gespeichert.'
    ),
    'Verwerfen',
    true
  )
}
async function cancelSheet() {
  if (!sheet.open) return
  const marker = epoch,
    r = activeDraft
  if (view?.dirty && r) {
    const res = await confirmBox(
      'Bearbeitung schließen?',
      hint(
        'Mit „Entwurf behalten“ bleiben die eingegebenen Felder für später erhalten. Ausgewählte Dateien müssen erneut gewählt werden.'
      ),
      'Entwurf behalten',
      false,
      'Entwurf verwerfen'
    )
    alive(marker)
    if (!res) return
    clearTimeout(draftTimer)
    if (res === true)
      ensure(await queueDraft(), 'Entwurf konnte nicht gespeichert werden. Bitte Eingaben sichern.')
    else {
      await writing
      alive(marker)
      if (r.ref.rev) {
        try {
          await removeDraft(session, r.ref)
        } catch (e) {
          if (!(e instanceof DraftConflict)) throw e
          // Verwerfen betrifft nur die angezeigte Fassung. Die Bearbeitung im anderen Tab bleibt erhalten.
          alive(marker)
          closeSheet()
          await showDraftList()
          handleError(
            new Error(
              'Deine Ansicht wurde geschlossen. Eine zwischenzeitlich geänderte Fassung wurde nicht entfernt.'
            )
          )
          return
        }
      }
    }
    await getDraftCount()
    alive(marker)
  } else if (!(await expendable())) return
  const back = view?.back
  closeSheet()
  render()
  if (back && current(session.db, back)) openDetail(back)
}
async function showDraftList() {
  const marker = epoch
  await writing
  const list = await drafts(session)
  alive(marker)
  state.draftCount = list.length
  render()
  popup(
    'Entwürfe',
    hint(
      'Eingaben aus unterbrochenen Bearbeitungen. Unterschiedliche Bearbeitungen in zwei Fenstern bleiben getrennt. Vor dem Speichern die gewünschte Fassung prüfen.'
    ) +
      '<div class="lines">' +
      (list
        .map(
          ({ token, rev, data }) =>
            `<div class="draft-line">${data ? button('resume', i('notebook-pen') + '<span class="line-main"><strong>' + e(data.values?.title || titles[data.k]) + '</strong><small>' + e(titles[data.k]) + ' · ' + e(deTime(data.at)) + ' · ' + token.slice(0, 6).toUpperCase() + '</small></span>', token, 'line', '', rev) : 'Unlesbarer Entwurf'}${ib('discard', 'Entwurf verwerfen · ' + (data?.values?.title || 'Entwurf') + ' · ' + token.slice(0, 6).toUpperCase(), 'trash-2', token, 'flat red', '', rev)}</div>`
        )
        .join('') || empty('Keine Entwürfe', '')) +
      '</div>'
  )
}
async function resume(token, rev) {
  const marker = epoch
  const row = (await drafts(session)).find((r) => r.token === token)
  alive(marker)
  if (row?.rev !== rev) throw new DraftConflict()
  const d = row.data
  ensure(
    d && plain(d.values) && (types.includes(d.k) || d.k === 'scope'),
    'Entwurf fehlt oder wurde bereits gespeichert.'
  )
  if (d.id && d.k !== 'scope')
    ensure(
      ctx.by.get(d.id) && !ctx.by.get(d.id).deleted,
      'Vor der Bearbeitung den ursprünglichen Eintrag aus dem Papierkorb wiederherstellen.'
    )
  showEditor(d.k, d.id, d.values, {
    token,
    rev,
    v: d.v,
    batch: d.batch,
    hadFile: d.hadFile,
    noFile: d.noFile,
    snapshot: d.snapshot,
    restore: true
  })
}
function openDetail(id, newView = true) {
  if (id === 'scope') {
    go('scope')
    return
  }
  const r = ctx.by.get(id)
  ensure(r, 'Eintrag nicht mehr verfügbar.')
  const old = view,
    top = $('.scroll', sheet)?.scrollTop || 0
  const history = newView
    ? old?.kind === 'details' && old.id !== id
      ? [...(old.history || []), old.id].slice(-30)
      : []
    : old?.history || []
  const focused = keyFor(document.activeElement, sheet)
  popup(singular(r.type), detail(ctx, session.db, r), {
    kind: 'details',
    id,
    v: r.v,
    history,
    wide: true,
    top: history.length ? ib('return-detail', 'Zurück', 'arrow-left', history.at(-1)) : ''
  })
  if (!newView) {
    $('.scroll', sheet).scrollTop = top
    focusAt(focused, sheet)
  }
}
function openEvent(id) {
  const db = session.db,
    ev = db.log.find((x) => x.id === id)
  ensure(ev, 'Der Verlauf hat sich geändert. Bitte nochmals öffnen.')
  popup('Verlauf', eventView(ev, ctx, db), { wide: true, back: view?.kind === 'details' ? view.id : '' })
}
function reselectLinks() {
  const r = activeDraft || view
  const q = $('#link-search')?.value || '',
    group = $('#link-kind')?.value || ''
  const focused = document.activeElement,
    wasSearch = focused.id === 'link-search'
  const pos = wasSearch ? [focused.selectionStart, focused.selectionEnd] : null
  const select = focused.id === 'link-kind'
  const scroll = $('.picks', sheet)?.scrollTop || 0
  $('#link-list').outerHTML = pickLinks(
    ctx,
    r.k,
    r.links,
    r.id,
    q,
    group,
    r === activeDraft ? 'link' : 'issue'
  )
  const field = $(select ? '#link-kind' : '#link-search')
  field.focus({ preventScroll: true })
  if (wasSearch) field.setSelectionRange(...pos)
  if (!wasSearch && !select) $('.picks', sheet).scrollTop = scroll
}
function selectLink(id, add) {
  const r = activeDraft || view
  if (add && !r.links.includes(id)) r.links.push(id)
  else if (!add) r.links = r.links.filter((a) => a !== id)
  reselectLinks()
  touchDraft()
}
function liveEditor() {
  if (!activeDraft) return
  const raw = Object.fromEntries(new FormData($('#fields')))
  if (activeDraft.k === 'risk') $('#risk-values').innerHTML = riskValues(raw, ctx)
  if (activeDraft.k === 'objective') {
    const v = { ...raw, actual: raw.actual.replace(',', '.'), target: raw.target.replace(',', '.') }
    $('#objective-status').textContent =
      v.actual && v.target && Number.isFinite(+v.actual) && Number.isFinite(+v.target)
        ? goalMet(v)
          ? 'Ziel erreicht'
          : 'Ziel noch offen'
        : ''
  }
  if (activeDraft.k === 'control') {
    const f = $('#fields').elements
    f.namedItem('owner').required = f.namedItem('due').required = raw.applies === 'Ja'
    f.namedItem('note').required = raw.applies !== 'Offen'
    f.namedItem('process').required = raw.applies === 'Ja' && raw.status === 'Umgesetzt'
    for (const name of ['status', 'process']) $('[data-field=' + name + ']').hidden = raw.applies !== 'Ja'
  }
}
function showEditor(k, id = '', initial = {}, opts = {}) {
  ensure(k === 'scope' || types.includes(k), 'Unbekanntes Register.')
  const current = id === 'scope' ? session.db.scope : ctx.by.get(id)
  if (id) ensure(current && !current.deleted, 'Eintrag nicht mehr vorhanden.')
  const label = k === 'scope' ? 'Geltungsbereich' : singular(k)
  const v = editDefaults(session.db, k, { ...current, ...initial })
  const restored = opts.restore
  const opening = restored
    ? notice(
        'Gespeicherten Entwurf übernommen.' + (opts.hadFile ? ' Den Anhang bitte erneut auswählen.' : ''),
        'blue',
        'history'
      )
    : ''
  const feedback =
    '<span id="draft-state" class="fine" role="status">' + (restored ? 'Entwurf geöffnet' : '') + '</span>'
  popup(label + (id ? ' bearbeiten' : ' anlegen'), opening + editor(k, ctx, session.db, v, id), {
    submitText: 'Speichern',
    submitIcon: 'check',
    left: feedback,
    wide: true,
    kind: 'edit',
    back: id === 'scope' ? '' : id,
    dirty: restored || !!opts.dirty,
    onSubmit: saveEditor
  })
  activeDraft = {
    k,
    id,
    ref: { token: opts.token || uid(), rev: opts.rev || '' },
    serial: 0,
    durable: opts.rev ? 0 : -1,
    missingFile: !!opts.hadFile,
    v: opts.v || current?.v || '',
    batch: opts.batch || '',
    links: [...v.links]
  }
  if (opts.noFile && $('[name=noFile]')) $('[name=noFile]').checked = true
  if (opts.snapshot && $('[name=snapshot]')) $('[name=snapshot]').checked = true
  liveEditor()
  if (opts.dirty) touchDraft()
}

async function saveEditor(form) {
  const marker = epoch,
    r = activeDraft
  clearTimeout(draftTimer)
  if (view.dirty) await queueDraft()
  else await writing
  alive(marker)
  const draft = readEditor()
  const { k, id, values: raw } = draft
  const attachment = form.attachment?.size ? await makeFile(form.attachment) : null
  alive(marker)
  if (r.missingFile && !attachment && !form.noFile) {
    const continueSaving = await confirmBox(
      'Ohne die ausgewählte Datei speichern?',
      hint(
        'Der Entwurf enthält die Felder, aber keine neu ausgewählte Datei. Ein bereits gespeicherter Anhang bleibt erhalten. Bei Bedarf abbrechen und die Datei erneut auswählen.'
      ),
      'Ohne neue Datei speichern'
    )
    alive(marker)
    if (!continueSaving) return
  }
  if (attachment && form.noFile)
    throw new Error('Entweder die neue Datei auswählen oder die bisherige entfernen.')
  await refresh()
  alive(marker)
  const source = id === 'scope' ? session.db.scope : ctx.by.get(id)
  let v = r.v
  if (id && source?.v !== v) {
    ensure(
      source && !source.deleted,
      'Der Eintrag liegt im Papierkorb. Bitte als Entwurf behalten und zuerst wiederherstellen.'
    )
    const diffs = (k === 'scope' ? workspaceFields : schema[k])
      .filter((f) => raw[f.id] !== source[f.id])
      .map((f) => [
        f.label,
        foreign('Gespeichert', describe(source, f), true) + foreign('Dein Entwurf', describe(raw, f), true),
        true
      ])
    if (!equal(raw.links, source.links || []))
      diffs.push([
        'Verknüpfungen',
        foreign('Gespeichert', source.links.map((i) => showName(ctx.by.get(i))).join('\n'), true) +
          foreign('Dein Entwurf', raw.links.map((i) => showName(ctx.by.get(i))).join('\n'), true),
        true
      ])
    if (source.decision)
      diffs.push([
        'Prüfvermerk',
        foreign('Prüfende Person', source.decision.actor) +
          foreign('Begründung', source.decision.text, true),
        true
      ])
    if (source.attachment)
      diffs.push(['Aktueller Anhang', foreign('Dateiname', session.db.files[source.attachment].name), true])
    const result = await confirmBox(
      'Abweichender Stand',
      notice(
        'Ein anderes Fenster hat gespeichert. Deinen Entwurf vollständig übernehmen oder abbrechen und die Felder abgleichen. Eine abweichende Fassung bleibt im Verlauf.',
        'amber'
      ) + pairs(diffs),
      'Entwurf übernehmen',
      true
    )
    alive(marker)
    if (!result) return
    v = source.v
  }
  const next = await update(
    (db) => {
      if (id) requireCurrent(db, id, v)
      if (k === 'scope') {
        saveScope(db, raw)
        return db.scope
      }
      if (r.batch)
        ensure(!db.rows.some((x) => x.batch === r.batch), 'Diese Prüfung wurde bereits eingelesen.')
      const opts = {
        snapshot: draft.snapshot,
        attachment: attachment ? addFile(db, attachment) : form.noFile ? null : undefined,
        batch: r.batch
      }
      return save(db, k, raw, id, opts)
    },
    r.ref.rev ? r.ref : null
  )
  closeSheet()
  if (k === 'scope') go('scope')
  else openDetail(next.id)
  announce(persistent() ? 'Gespeichert.' : 'Nur im Arbeitsspeicher gespeichert.')
}
function decisionForm(id) {
  const r = ctx.by.get(id)
  popup(signLabels[r.type], signForm(r, ctx, !!session.db.signers), {
    back: id,
    guard: true,
    submitText: 'Entscheidung speichern',
    submitIcon: 'stamp',
    onSubmit: async (data) => {
      const marker = epoch
      const signer = await takeSigner(data)
      alive(marker)
      const updated = await update((db) => {
        requireCurrent(db, id, r.v)
        if (r.type === 'control')
          ensure(
            equal(
              inspect(db)
                .proofs(r)
                .map((e) => e.v),
              ctxAtOpen
            ),
            'Belege wurden geändert. Bitte die Prüfung neu öffnen.'
          )
        const next = decide(db, id, data.answer === 'yes', data.actor, data.text, data.escalation)
        if (signer) signDecision(db, next, signer)
        return next
      })
      openDetail(updated.id)
      announce(signer ? 'Entscheidung unterschrieben.' : 'Entscheidung dokumentiert.')
    }
  })
  const ctxAtOpen = ctx.proofs(r).map((e) => e.v)
}
function examination(id, cid) {
  const a = ctx.by.get(id),
    c = ctx.by.get(cid)
  popup('Prüfpunkt', auditForm(a, c), {
    back: id,
    guard: true,
    submitText: 'Befund speichern',
    onSubmit: async (data) => {
      const next = await update((db) => {
        requireCurrent(db, id, a.v)
        requireCurrent(db, cid, c.v)
        return examine(db, id, cid, data.result, data.actor, data.text)
      })
      openDetail(next.id)
      announce('Befund gespeichert.')
    }
  })
}
async function archiveRow(id) {
  const r = ctx.by.get(id),
    list = blockers(session.db, r)
  const involving = session.db.requests.some((q) => q.state === 'Offen' && q.items.some((a) => a.id === id))
  if (involving) {
    popup(
      'Fragebogen noch offen',
      hint('Zu dieser Kontrolle ist ein Fragebogen offen. Zuerst abschließen oder zurückziehen.') +
        b('nav', 'Fragebögen öffnen', 'send', 'requests'),
      { back: id }
    )
    return
  }
  if (list.length) {
    popup(
      'Verknüpfungen bestehen',
      hint(
        'Folgende Einträge verwenden diesen Datensatz. Bezüge zuerst an der Quelle lösen, damit die Einträge nachvollziehbar bleiben.'
      ) +
        '<div class="lines">' +
        list.map((x) => line(ctx, x)).join('') +
        '</div>',
      { back: id }
    )
    return
  }
  if (
    !(await confirmBox(
      'In den Papierkorb legen?',
      hint(showName(r)) +
        hint('Eine Wiederherstellung ist möglich. Vorherige Freigaben müssen dann erneut geprüft werden.'),
      'In den Papierkorb',
      true
    ))
  )
    return
  await update((db) => {
    requireCurrent(db, id, r.v)
    archive(db, id)
  })
  closeSheet()
  announce('Im Papierkorb.')
}
async function takeVersion(id) {
  const log = session.db.log.find((x) => x.id === id)
  ensure(log?.before, 'Ältere Fassung ist nicht mehr verfügbar.')
  const old = log.type === 'scope' ? session.db.scope : ctx.by.get(log.subject)
  if (
    !(await confirmBox(
      'Frühere Felder übernehmen?',
      hint(
        'Der aktuelle Stand wandert in den Verlauf. Eine inhaltliche Änderung erfordert eine neue Freigabe.'
      ),
      'Übernehmen'
    ))
  )
    return
  await update((db) => {
    requireCurrent(db, log.subject, old.v)
    restoreVersion(db, id)
  })
  openDetail(log.subject)
  announce('Frühere Felder übernommen.')
}
async function taskMove(id, to) {
  const r = ctx.by.get(id)
  if (!r || done(r) || r.status === to) return
  ensure(['Offen', 'In Arbeit', 'Zur Prüfung', 'Erledigt'].includes(to), 'Unbekannte Spalte.')
  if (to === 'Erledigt') {
    if (r.status !== 'Zur Prüfung' || !r.result)
      throw new Error('Zuerst ein Ergebnis eintragen und die Maßnahme zur Prüfung geben.')
    decisionForm(id)
    return
  }
  if (to === 'Zur Prüfung' && !r.result) {
    showEditor('task', id, { status: to }, { dirty: true })
    const el = $('[name=result]', sheet)
    el.focus()
    return
  }
  await update((db) => {
    const x = requireCurrent(db, id, r.v)
    save(db, 'task', { ...x, status: to }, id)
  })
  announce(r.code + ' · ' + to)
}
async function reuse(id, cid) {
  const c = ctx.by.get(cid),
    proof = ctx.by.get(id)
  if (
    !(await confirmBox(
      'Beleg zusätzlich verknüpfen?',
      hint(showName(proof) + ' → ' + showName(c)) +
        hint(
          'Die inhaltliche Prüfung der neuen Kontrolle bleibt offen. Der bestehende Nachweis behält seinen Prüfvermerk.'
        ),
      'Verknüpfen'
    ))
  )
    return
  await update((db) => {
    const y = requireCurrent(db, cid, c.v)
    requireCurrent(db, id, proof.v)
    ensure(
      !inspect(db)
        .related(y)
        .some((x) => x.id === id),
      'Verknüpfung bereits vorhanden.'
    )
    save(db, 'control', { ...y, links: [...y.links, id] }, cid)
  })
  openDetail(cid)
}
async function getAttachment(id, old = false) {
  const db = session.db
  const r = old ? db.log.find((x) => x.id === id)?.before : ctx.by.get(id)
  const f = db.files[r?.attachment]
  ensure(f, 'Der Anhang ist nicht mehr verfügbar.')
  const marker = epoch
  if (
    !(await confirmBox(
      'Anhang herunterladen?',
      foreign('Dateiname', f.name) +
        hint(bytes(f.size)) +
        hint(
          'Die Datei wird unverschlüsselt heruntergeladen. Die Prüfsumme bestätigt die Übereinstimmung mit dem gespeicherten Stand. Vor dem Öffnen die Herkunft prüfen.'
        ),
      'Herunterladen'
    ))
  )
    return
  const data = await fileBytes(f)
  alive(marker)
  download(f.name, data)
}
async function insertTemplate() {
  const note = $('[name=note]', sheet)
  const select = fselect('template', 'Richtlinie', Object.keys(templates))
  const result = await new Promise((resolve) => {
    confirmBox(
      'Vorlage einsetzen',
      select + hint('Ersetzt den aktuellen Inhalt dieses Textfelds. Bitte alle Platzhalter anpassen.'),
      'Einsetzen'
    ).then((ok) => resolve(ok ? chosen : null))
    let chosen = $('select', ask).value
    $('select', ask).onchange = (e) => {
      chosen = e.target.value
    }
  })
  if (!result) return
  note.value = templates[result]
  note.focus()
  touchDraft()
}
function chooseNew() {
  popup(
    'Neu anlegen',
    '<div class="choices">' +
      types
        .map((k) =>
          button(
            'new',
            tileIcon(symbols[k]) +
              e(k === 'control' ? 'Eigene Kontrolle' : singular(k)) +
              i('chevron-right', 16),
            k,
            'flat',
            aria((k === 'control' ? 'Eigene Kontrolle' : singular(k)) + ' anlegen')
          )
        )
        .join('') +
      '</div>'
  )
}
function importCsv(k) {
  const kinds = Object.keys(imports).filter((o) => (k === 'evidence' ? imports[o].ref : o === k))
  const opt = kinds.map((id) => [id, imports[id].title])
  popup(
    k === 'evidence' ? 'Prüfliste auswerten' : 'CSV importieren',
    notice(
      k === 'evidence'
        ? 'Die lokale Auswertung übernimmt Summen und Prüfsumme als einzelnen Nachweis. Die Rohdaten der Zeilen werden beim Schließen des Dialogs verworfen.'
        : 'Einträge werden in einem Schritt hinzugefügt. Doppelte Kennungen oder Fehler stoppen den gesamten Import.'
    ) +
      fselect('kind', 'Vorlage', opt) +
      b('template-csv', 'Beispiel-CSV herunterladen', 'download', '', 'flat text') +
      hint(
        'UTF-8 · Spalten wie in der Vorlage, Datum im Format JJJJ-MM-TT. Bis 2 MB. Bei Prüfungen Ja oder Nein verwenden.'
      ) +
      fileInput('CSV-Datei', '.csv,.tsv'),
    {
      submitText: 'Vorschau',
      submitIcon: 'arrow-right',
      onSubmit: async (data) => {
        const marker = epoch
        ensure(
          kinds.includes(data.kind) && data.file.size <= 2_000_000,
          'Datei oder Format nicht unterstützt.'
        )
        const raw = new Uint8Array(await data.file.arrayBuffer())
        let text
        try {
          text = textBytes(raw)
        } catch {
          throw new Error('Bitte die CSV als UTF-8 speichern.')
        }
        alive(marker)
        const stats = prepareCsv(session.db, data.kind, text)
        if (k === 'evidence') {
          const hash = await sha(raw)
          alive(marker)
          const result = proofFromCsv(session.db, stats, hash)
          showEditor('evidence', '', result, { batch: result.batch, dirty: true })
        } else {
          popup(
            'Import prüfen',
            hint(
              (stats.count === 1 ? 'Ein neuer Eintrag.' : stats.count + ' neue Einträge.') +
                ' Vorhandene Daten bleiben unverändert.'
            ) +
              '<div class="lines">' +
              stats.processed
                .map(
                  (v) =>
                    '<div class="checkrow"><strong>' +
                    e(v.title) +
                    '</strong>' +
                    hint([v.owner, v.ref, v.group, v.due].filter(Boolean).join(' · ')) +
                    '</div>'
                )
                .join('') +
              '</div>',
            {
              submitText: 'Einträge übernehmen',
              hold: true,
              onSubmit: async () => {
                const ids = await update((db) => applyCsv(db, k, text))
                go(k, k === 'control' ? 'src:own' : '')
                announce(
                  ids.length === 1 ? 'Ein Eintrag übernommen.' : ids.length + ' Einträge übernommen.'
                )
              }
            }
          )
        }
      }
    }
  )
}

function askQuestions() {
  const candidates =
    state.page === 'control'
      ? filtered(state, ctx)
          .filter((r) => r.applies !== 'Nein')
          .map((r) => r.id)
      : []
  const chosen = candidates.length <= 20 ? candidates : []
  const message = chosen.length
    ? 'Die aktuelle Filterauswahl ist vorbelegt. Fragen und Empfänger vor der Ausgabe kontrollieren.'
    : 'Bis zu 100 aktive Fragen auswählen. Über die Suche lassen sich Gruppen oder Kennungen filtern.'
  const scopeAtOpen = ctx
  popup(
    'Fragebogen erstellen',
    notice(
      'Unverschlüsselte HTML-Datei mit den ausgewählten Titeln, Prüffragen, Kennungen und dem Termin. Die empfangende Stelle wird nur im Arbeitsbereich gespeichert.',
      'amber',
      'file-text'
    ) +
      ftext('to', 'Empfangende Stelle') +
      fdate('due', 'Rückgabe bis', days(14)) +
      hint(message) +
      checkBox('sign', 'Antwort kann unterschrieben werden · HTML-Datei etwa 70 KB größer') +
      pickLinks(ctx, '', chosen, '', '', '', 'issue'),
    {
      submitText: 'Datei erstellen',
      submitIcon: 'file-down',
      kind: 'issue',
      guard: true,
      links: chosen,
      onSubmit: async (data) => {
        const ids = view.links
        const q = await update((db) => {
          for (const id of ids) requireCurrent(db, id, scopeAtOpen.by.get(id)?.v || ctx.by.get(id).v)
          return issue(db, ids, data.to, data.due, !!data.sign)
        })
        deliverQuestion(q)
        go('requests')
      }
    }
  )
}
function deliverQuestion(q) {
  download('Prueffragen-' + q.id.slice(0, 8) + '.html', formFile(q), 'text/html;charset=utf-8')
  announce('Fragebogen zum Download angefordert.')
}
function detailsQuestion(id) {
  const q = session.db.requests.find((x) => x.id === id)
  ensure(q, 'Fragebogen nicht mehr verfügbar.')
  const open = q.state === 'Offen'
  popup(
    'Fragebogen · ' + q.id.slice(0, 8),
    headRow(foreign('Gesendet an', q.to), pill(q.state)) +
      hint(
        'Rückgabe bis ' + deDate(q.due) + (q.sign ? ' · Für eine unterschriebene Rückgabe vorbereitet' : '')
      ) +
      signResult(returnNote(session.db, q)) +
      (open
        ? notice(
            'Die HTML-Datei enthält Kennungen, Titel, Fragen und Termin im Klartext. Um eine geschützte JSON-Antwort bitten. Die Passphrase für die Rückgabe getrennt austauschen.'
          ) +
          actionRow(
            b('handout', 'HTML erneut laden', 'file-down', id),
            b('receive', 'Antwort einlesen', 'file-up', id, 'primary'),
            b('withdraw', 'Zurückziehen', 'undo-2', id, 'flat red')
          )
        : '') +
      q.items
        .map(
          (c, j) =>
            '<div class="checkrow"><strong>' +
            e(c.ref + ' · ' + c.title) +
            '</strong>' +
            hint(c.question) +
            (q.sources ? linkEntry(ctx.by.get(q.sources[j])) : '') +
            '</div>'
        )
        .join('')
  )
}
async function withdraw(id) {
  if (
    !(await confirmBox(
      'Fragebogen zurückziehen?',
      hint(
        'Der Rücklauf wird in diesem Bereich nicht mehr angenommen. Bereits verteilte Dateien bleiben bei ihren Empfängern.'
      ),
      'Zurückziehen',
      true
    ))
  )
    return
  await update((db) => {
    const q = db.requests.find((x) => x.id === id)
    ensure(q?.state === 'Offen', 'Fragebogen ist nicht mehr offen.')
    q.state = 'Zurückgezogen'
    event(db, db.scope, 'Fragebogen zurückgezogen · ' + q.to)
  })
  closeSheet()
}
function answerImport(target) {
  const signing = session.db.signers || session.db.requests.some((q) => q.sign)
  popup(
    'Antwort einlesen',
    hint(
      'Bitte nur die Antwortdatei aus einem bekannten Rückkanal auswählen. ' +
        (signing
          ? 'Ohne Unterschrift werden Absender und Inhalte nicht authentifiziert.'
          : 'Absender und Inhalte werden nicht authentifiziert.')
    ) +
      fileInput('Antwortdatei', '.json') +
      fieldView({ id: 'transport', label: 'Passphrase der Rückgabe', type: 'password', max: 256 }, '', {
        extra: ' autocomplete="off"',
        after: hint(
          'Nur für eine verschlüsselte Antwort erforderlich. Die Passphrase des Arbeitsbereichs bleibt privat.'
        )
      }),
    {
      submitText: 'Vergleichen',
      submitIcon: 'arrow-right',
      onSubmit: async (data) => {
        const marker = epoch
        ensure(data.file.size < fileSize, 'Datei zu groß.')
        let p
        try {
          p = JSON.parse(await data.file.text())
        } catch {
          throw new Error('Diese Antwortdatei ist nicht lesbar.')
        }
        alive(marker)
        ensure(
          p?.format !== draftType,
          'Die Datei ist ein Zwischenstand. Bitte die fertige Antwortdatei anfordern.'
        )
        const encrypted = p?.format === answerType
        if (encrypted) {
          p = await openReturn(p, answerType, data.transport)
          alive(marker)
        } else
          ensure(
            !data.transport || !['isms-antwort-1', signedType].includes(p?.format),
            'Diese Antwort liegt unverschlüsselt vor. Die Passphrase entfernen und erneut vergleichen.',
            'transport'
          )
        const signed = openAnswer(session.db, p)
        p = signed.p
        const rows = checkReturn(session.db, p)
        if (target) ensure(target === p.id, 'Diese Datei gehört zu einem anderen Fragebogen.')
        const q = session.db.requests.find((x) => x.id === p.id)
        popup(
          'Antwort vergleichen',
          notice(
            'Die Angaben werden als ungeprüfte Nachweise übernommen. Geänderte Kontrollen erhalten das Ergebnis „Ungeklärt“. Aktuelle Abweichungen setzen die Wirksamkeit aus.',
            'amber'
          ) +
            signResult(answerNote(session.db, q, signed.found, p.by)) +
            pairs([
              ['Schutz der Datei', encrypted ? 'Verschlüsselt' : 'Unverschlüsselt'],
              ['Gesendet an', foreign('', q.to)],
              ['Angabe aus der Datei', foreign('', p.by)],
              ['Stand', deDate(p.date)],
              ['Anzahl', String(rows.length)]
            ]) +
            rows
              .map(
                ({ r, question, reply, text, changed }) =>
                  `<section class="checkrow">${hr(showName(r), pill(reply, reply === 'Ja' ? 'good' : 'warn'))}${hint(question)}${changed ? notice('Seit Ausgabe geändert. Heutige Prüffrage · ' + e(r.question), 'amber') : ''}${foreign('Text aus der Antwortdatei', text, true)}</section>`
              )
              .join('') +
            fdate('due', 'Nachweise gültig bis', days(30)),
          {
            submitText: 'Ungeprüft übernehmen',
            hold: true,
            onSubmit: async (form) => {
              await update((db) => {
                for (const row of rows) requireCurrent(db, row.r.id, row.r.v)
                return takeReturn(db, p, form.due, signed.box)
              })
              go('requests')
              detailsQuestion(q.id)
              announce('Rückmeldungen als Nachweise erfasst.')
            }
          }
        )
      }
    }
  )
}
function preview(id) {
  const db = session.db
  const date = ctx.date,
    rev = session.meta.rev
  const markup = reportBody(id, ctx, db),
    html = reportPage(id, ctx, db)
  popup(
    sections[id][0],
    '<div class="print-note">' +
      hint('Unverschlüsselte Ausgabe · Vor der Weitergabe Inhalte prüfen.') +
      '</div><div class="report-preview">' +
      markup +
      '</div>',
    {
      large: true,
      kind: 'report',
      rev,
      id,
      markup,
      html,
      date,
      footer:
        '<footer class="buttons">' +
        b('save-report', 'HTML speichern', 'download') +
        b('print', 'Drucken / PDF', 'printer', '', 'primary') +
        '</footer>'
    }
  )
}
function exportReport(print) {
  const v = view
  if (!v || v.kind !== 'report') return
  if (v.rev !== session.meta.rev || v.date !== day()) {
    preview(v.id)
    announce(
      'Der Stand hat sich geändert. Bitte die aktualisierte Vorschau prüfen und erneut ausgeben.',
      true
    )
    return
  }
  if (!print) {
    download(sections[v.id][0] + '-' + v.date + '.html', v.html, 'text/html;charset=utf-8')
    return
  }
  printout.innerHTML = v.markup
  document.body.classList.add('printing')
  try {
    window.print()
  } finally {
    document.body.classList.remove('printing')
    printout.replaceChildren()
  }
}
function exportBundle() {
  const rev = session.meta.rev
  popup(
    'Prüfpaket erstellen',
    notice(
      'Die ZIP-Datei ist unverschlüsselt. Sie enthält alle aktiven Register mit Notizen, Berichten, Prüfsummen, Fristen und dem Ereignisverzeichnis einschließlich der Titel gelöschter Einträge. Keine früheren Fassungen oder Entwürfe.',
      'amber',
      'triangle-alert'
    ) +
      checkBox('include', 'Originalanhänge aktiver Einträge zusätzlich aufnehmen') +
      checkBox('confirm', 'Ich habe den Inhalt geprüft und wähle eine geeignete Ablage.') +
      (session.db.signers ? signDetails('Prüfpaket unterschreiben', signName()) : '') +
      hint('Für eine Wiederherstellung stattdessen „Sicherung“ verwenden.'),
    {
      submitText: 'ZIP erstellen',
      submitIcon: 'file-archive',
      onSubmit: async (data) => {
        ensure(data.confirm, 'Bitte die unverschlüsselte Ausgabe bestätigen.', 'confirm')
        const marker = epoch
        await refresh()
        alive(marker)
        ensure(session.meta.rev === rev, 'Der Bereich wurde verändert. Bitte das Prüfpaket erneut öffnen.')
        const signer = await takeSigner(data)
        alive(marker)
        const files = await makeBundle(session.db, data.include, signer, data.signName)
        alive(marker)
        const result = await bundleZip(files, sessionStop.signal)
        alive(marker)
        download('ISMS-Pruefpaket-' + day() + '.zip', result, 'application/zip')
        closeSheet()
        announce(
          'ZIP-Download angefordert · ' +
            bytes(result.length) +
            (signer ? ' · unterschrieben' : session.db.signers ? ' · ohne Unterschrift' : '')
        )
      }
    }
  )
}
async function browser() {
  const marker = epoch,
    body = await browserView(!!session)
  alive(marker)
  popup('Browser testen', body)
}
async function allowMcp() {
  if (toolOn()) clearTool()
  else {
    if (
      !(await confirmBox(
        'Vier Summen freigeben?',
        hint(
          'Ein Browser-Assistent darf die Anzahl der Risiken, offenen Maßnahmen sowie anwendbaren und wirksamen Kontrollen abfragen. Die Zahlen können extern verarbeitet werden. Keine Einzelheiten oder Dateien. Gilt nur für diesen geöffneten Bereich.'
        ),
        'Freigeben'
      ))
    )
      return
    const { signal } = sessionStop
    await registerTool(async () => {
      ensure(!signal.aborted, 'Bereich gesperrt.')
      await refresh()
      ensure(!signal.aborted, 'Bereich gesperrt.')
      return ctx.metrics()
    })
  }
  await browser()
}
function requestedPersist() {
  // Eine Browser-Rückfrage kann beliebig lange offen bleiben. Weder Dialog noch App sperren.
  const button = $('button[data-act=persist]', sheet)
  const feedback = $('#persist-result', sheet)
  if (!button || !feedback || button.disabled) return
  const tell = (text, tone) => {
    feedback.innerHTML = notice(text, tone)
    feedback.hidden = false
    feedback.scrollIntoView({ block: 'nearest' })
  }
  tell(
    'Anfrage für dauerhaften Speicher offen. Bitte ggf. die Browserabfrage beantworten. Du kannst diesen Dialog schließen und weiterarbeiten.',
    'blue'
  )
  button.disabled = true
  const finish = (granted) => {
    if (!feedback.isConnected) return
    button.disabled = false
    if (granted == null) {
      tell(
        'Der Browser hat die Speicheranfrage blockiert. Sicherungen außerhalb des Profils anlegen.',
        'amber'
      )
      return
    }
    const state = $('#persist-state', sheet)
    if (state) state.textContent = granted ? 'Dauerhaft angefordert und gewährt' : 'Vom Browser verwaltet'
    tell(
      granted
        ? 'Der Browser meldet dauerhaften Speicher. Sicherungen bleiben erforderlich.'
        : 'Der Browser hat dauerhaften Speicher nicht zugesagt. Sicherungen außerhalb des Profils anlegen.',
      granted ? 'blue' : 'amber'
    )
  }
  try {
    navigator.storage.persist().then(finish, () => finish(null))
  } catch {
    finish(null)
  }
}
async function handle(act, id = '', x = '') {
  if (act === 'pq' || act.startsWith('pq-')) return protect(act, id)
  if (act === 'sign' || act.startsWith('sign-')) return signatures(act, id)
  if (act === 'help') {
    popup('Hilfe und Datenschutz', helpText(), { wide: true })
    return
  }
  if (act === 'browser') {
    await browser()
    return
  }
  if (act === 'demo') {
    await createDemo()
    return
  }
  if (act === 'select-area') {
    await selectArea(id)
    return
  }
  if (act === 'create-area') {
    newWorkspace()
    return
  }
  if (act === 'import-area') {
    importWorkspace()
    return
  }
  if (!session) return
  if (act === 'lock') {
    lock('Der Bereich ist gesperrt.')
    return
  }
  if (act === 'sidebar') {
    state.thin = !state.thin
    render()
    return
  }
  if (act === 'nav') {
    go(id)
    return
  }
  if (act === 'more') {
    popup('Alle Bereiche', navMobile(state, ctx))
    return
  }
  if (act === 'show-list') {
    go(id, x)
    return
  }
  if (act === 'toggle-filter') {
    state.f.p = 0
    state.f.which = state.f.which === id ? '' : id
    render()
    return
  }
  if (act === 'switch') {
    selectFilter(x, id)
    return
  }
  if (act === 'more-filters') {
    state.filterOpen = !state.filterOpen
    render()
    return
  }
  if (act === 'reset') {
    state.f = { ...filters(), source: state.f.source }
    render()
    return
  }
  if (act === 'page') {
    state.f.p = Number(id)
    render(true)
    return
  }
  if (act === 'search') {
    popup(
      'Durchsuchen',
      txtInput('global', 'Titel, Kennung oder Inhalt') +
        '<div id="search-results">' +
        searchResults('', ctx) +
        '</div>',
      { focus: '[data-filter=global]' }
    )
    return
  }
  if (act === 'areas') {
    await areas()
    return
  }
  if (act === 'copy-area') {
    await cloneArea(false)
    return
  }
  if (act === 'remove-area') {
    await removeCurrent()
    return
  }
  if (act === 'mcp') {
    await allowMcp()
    return
  }
  if (act === 'persist') {
    await requestedPersist()
    return
  }
  if (act === 'drafts') {
    await showDraftList()
    return
  }
  if (act === 'resume') {
    await resume(id, x)
    return
  }
  if (act === 'discard') {
    if (
      await confirmBox(
        'Entwurf verwerfen?',
        hint('Die gespeicherten Eingabefelder des Entwurfs werden gelöscht.'),
        'Verwerfen',
        true
      )
    ) {
      await removeDraft(session, { token: id, rev: x })
      await showDraftList()
    }
    return
  }
  if (act === 'link' || act === 'unlink') {
    selectLink(id, act === 'link')
    return
  }
  if (act === 'pick-visible') {
    const ids = $$('.picks button', sheet).map((b) => b.dataset.id)
    ensure(ids.length + view.links.length <= 100, 'Bis zu 100 Fragen auswählen. Bitte Suche eingrenzen.')
    view.links.push(...ids)
    reselectLinks()
    touchDraft()
    return
  }
  if (act === 'template') {
    await insertTemplate()
    return
  }
  if (act === 'meaning') {
    popup('Anwendbarkeit und Wirksamkeit', meaning())
    return
  }
  if (act === 'risk-guide') {
    popup('Risikobewertung', riskGuide(ctx, session.db))
    return
  }
  if (act === 'choose-new') {
    chooseNew()
    return
  }
  if (act === 'new') {
    if ((id === 'risk' && !ctx.sets.asset.length) || (id === 'finding' && !ctx.sets.audit.length)) {
      const pre = mustLink[id]
      popup(
        'Zuerst ein ' + singular(pre) + ' anlegen',
        hint('Für den gewünschten Eintrag muss bereits ein ' + singular(pre) + ' vorhanden sein.') +
          b('new', singular(pre) + ' anlegen', 'plus', pre, 'primary')
      )
    } else showEditor(id, '', x ? { links: [x] } : {})
    return
  }
  if (act === 'open') {
    openDetail(id)
    return
  }
  if (act === 'return-detail') {
    const prev = view.history.slice(0, -1)
    view.history = prev
    openDetail(id, false)
    return
  }
  if (act === 'edit') {
    showEditor(id === 'scope' ? 'scope' : ctx.by.get(id).type, id)
    return
  }
  if (act === 'prepare') {
    showEditor('task', id, { status: 'Zur Prüfung' }, { dirty: true })
    $('[name=result]', sheet).focus()
    return
  }
  if (act === 'decide') {
    decisionForm(id)
    return
  }
  if (act === 'examine') {
    examination(id, x)
    return
  }
  if (act === 'archive') {
    await archiveRow(id)
    return
  }
  if (act === 'restore') {
    await update((db) => restore(db, id))
    openDetail(id)
    announce('Eintrag wiederhergestellt.')
    return
  }
  if (act === 'event') {
    openEvent(id)
    return
  }
  if (act === 'restore-version') {
    await takeVersion(id)
    return
  }
  if (act === 'reuse') {
    await reuse(id, x)
    return
  }
  if (act === 'import-csv') {
    importCsv(id)
    return
  }
  if (act === 'template-csv') {
    csvDownload('Vorlage', csvTemplate($('[name=kind]', sheet).value))
    return
  }
  if (act === 'issue') {
    askQuestions()
    return
  }
  if (act === 'questionnaire') {
    detailsQuestion(id)
    return
  }
  if (act === 'handout') {
    deliverQuestion(session.db.requests.find((x) => x.id === id))
    return
  }
  if (act === 'withdraw') {
    await withdraw(id)
    return
  }
  if (act === 'receive') {
    answerImport(id)
    return
  }
  const marker = epoch
  await refresh()
  alive(marker)
  const db = session.db
  if (act === 'get-file' || act === 'old-file') {
    await getAttachment(id, act === 'old-file')
    return
  }
  if (act === 'backup') {
    if (session.meta.demo) {
      await cloneArea(true)
      return
    }
    showBackup(session)
    return
  }
  if (act === 'csv') {
    csvDownload(titles[id], exportRows(ctx, db, id, filtered(state, ctx)))
    return
  }
  if (act === 'report-file') {
    const data = dataFile(ctx, db, id)
    if (id === 'ics') download('ISMS-Fristen-' + day() + '.ics', data, 'text/calendar;charset=utf-8')
    else csvDownload({ audit: 'Pruefprogramm', history: 'Verlauf', soa: 'SoA', risk: 'Risiken' }[id], data)
    return
  }
  if (act === 'preview') {
    preview(id)
    return
  }
  if (act === 'save-report' || act === 'print') {
    exportReport(act === 'print')
    return
  }
  if (act === 'zip') {
    exportBundle()
    return
  }
  throw new Error('Diese Aktion ist inzwischen nicht mehr verfügbar.')
}

document.addEventListener('click', (ev) => {
  const btn = ev.target.closest('button[data-act]')
  if (!btn || ask.contains(btn)) return
  const { act, id, x } = btn.dataset
  if (busy && act === 'lock') {
    lock('Der Bereich ist gesperrt.')
    return
  }
  if (act === 'cancel') {
    dismiss()
    return
  }
  run(() => handle(act, id, x))
})
sheet.addEventListener('submit', (ev) => {
  ev.preventDefault()
  if (!view?.onSubmit) return
  run(async () => {
    $('.error', sheet).hidden = true
    // Zwischen dem Einlesen der Felder und dem Schreibabschluss keine späteren Tasten verlieren.
    const form = ev.target
    const values = Object.fromEntries(new FormData(form))
    const focus = document.activeElement,
      own = busy
    freeze(form, true)
    try {
      await view.onSubmit(values)
    } finally {
      // Nach einem Abbruch gehört das Formular schon dem nächsten Vorgang.
      if (busy === own && form.isConnected) {
        freeze(form, false)
        if (!ask.open && form.contains(focus)) focus.focus({ preventScroll: true })
      }
    }
  }, true)
})
sheet.addEventListener('input', (ev) => {
  const el = ev.target
  el.removeAttribute('aria-invalid')
  if (el.dataset.filter === 'global') {
    $('#search-results').innerHTML = searchResults(el.value, ctx)
    return
  }
  if (el.id === 'link-search') return
  touchDraft()
  liveEditor()
})
sheet.addEventListener('input', (ev) => {
  if (ev.target.id === 'link-search') reselectLinks()
})
sheet.addEventListener('change', (ev) => {
  if (ev.target.id === 'link-kind') reselectLinks()
  if (ev.target.type === 'file') touchDraft()
})
root.addEventListener('input', (ev) => {
  const el = ev.target
  if (el.type === 'search' && el.dataset.filter) selectFilter(el.dataset.filter, el.value)
})
root.addEventListener('change', (ev) => {
  const { target: el } = ev
  if (el.tagName !== 'SELECT') return
  if (el.dataset.filter) {
    selectFilter(el.dataset.filter, el.value)
    return
  }
  if (el.dataset.taskState) {
    const to = el.value
    el.value = ctx.by.get(el.dataset.taskState).status
    run(() => taskMove(el.dataset.taskState, to))
  }
})
// Automatischer Bildlauf kann das Element unter der Maus vor dragstart austauschen.
let dragging = '',
  pressOrigin = null
function startPointer(ev) {
  const el = ev.target.closest('[data-task]')
  pressOrigin =
    ev.isPrimary !== false && ev.button === 0 && el?.draggable && !ev.target.closest('select') ? el : null
}
root.addEventListener('pointerdown', startPointer)
// WebKit meldet direkt nach einem Drop beim nächsten Zug gelegentlich nur mousedown.
root.addEventListener('mousedown', startPointer)
window.addEventListener('mouseup', () => {
  pressOrigin = null
})
window.addEventListener('pointerup', () => {
  pressOrigin = null
})
window.addEventListener('pointercancel', () => {
  pressOrigin = null
})
root.addEventListener('dragstart', (ev) => {
  const tile = pressOrigin
  pressOrigin = null
  if (!tile?.isConnected || !tile.draggable || !ev.target.closest('[data-task]')) {
    ev.preventDefault()
    return
  }
  dragging = tile.dataset.task
  if (!ev.target.closest('[data-task]').isSameNode(tile)) ev.dataTransfer.setDragImage(tile, 16, 16)
  ev.dataTransfer.setData('application/x-isms-task', dragging)
  ev.dataTransfer.effectAllowed = 'move'
})
function clearDrag() {
  for (const lane of $$('.dragover')) lane.classList.remove('dragover')
}
root.addEventListener('dragover', (ev) => {
  const lane = ev.target.closest('[data-lane]')
  if (!lane || !dragging) return
  ev.preventDefault()
  clearDrag()
  lane.classList.add('dragover')
})
root.addEventListener('dragend', () => {
  clearDrag()
  dragging = ''
})
root.addEventListener('drop', (ev) => {
  const lane = ev.target.closest('[data-lane]')
  if (!lane || !dragging) return
  ev.preventDefault()
  clearDrag()
  const id = dragging
  dragging = ''
  run(() => taskMove(id, ['Offen', 'In Arbeit', 'Zur Prüfung', 'Erledigt'][+lane.dataset.lane]))
})
document.addEventListener('keydown', (ev) => {
  if (!session || sheet.open || ask.open) return
  if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === 'k') {
    ev.preventDefault()
    run(() => handle('search'))
  }
})
function enforceIdle() {
  if (
    session &&
    !session.meta.demo &&
    Date.now() - lastAction >= 60000 * Number(session.db.scope.timeout)
  ) {
    lock('Nach Inaktivität automatisch gesperrt.')
    return true
  }
  return false
}
for (const type of ['pointerdown', 'keydown', 'input', 'wheel', 'touchstart']) {
  document.addEventListener(
    type,
    (ev) => {
      if (ev.isTrusted && !enforceIdle()) lastAction = Date.now()
    },
    { capture: true, passive: true }
  )
}
window.addEventListener('beforeunload', (event) => {
  if (view?.dirty && activeDraft) queueDraft()
  if (
    view?.dirty &&
    (view?.guard ||
      (activeDraft && activeDraft.durable !== activeDraft.serial) ||
      $('input[type=file]', sheet)?.files.length ||
      !persistent())
  ) {
    event.preventDefault()
    event.returnValue = ''
  }
})
// Im Verlassen keine neue Ansicht und keine Bilder laden. Liegt die Seite im
// Zurück-Cache, bleiben weder der letzte Bereich noch sein Dialog sichtbar.
let leftLocked = false
window.addEventListener('pagehide', () => {
  if (view?.dirty && activeDraft) queueDraft()
  if (view?.kind === 'protection' || (session && !session.meta.demo) || (!session && sheet.open)) {
    leftLocked = true
    endSensitive()
  }
})
window.addEventListener('pageshow', () => {
  if (leftLocked && !session) {
    leftLocked = false
    root.innerHTML = lockScreen(known, 'Beim Verlassen gesperrt.')
    firstFocus()
    sync()
  }
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden && activeDraft && view?.dirty) queueDraft()
  else if (!document.hidden && !enforceIdle()) sync()
})
window.addEventListener('focus', () => {
  if (!enforceIdle()) sync()
})
async function boot() {
  await startStore()
  known = await metas()
  if (!known.length) await createDemo()
  else if (known.length === 1 && known[0].demo) await selectArea(known[0].id)
  else render()
  try {
    channel = new BroadcastChannel('ISMS_Studio_changed')
    channel.onmessage = sync
  } catch {}
  setInterval(() => {
    if (!enforceIdle()) sync()
  }, 1650)
}
boot().catch((err) => {
  endSensitive()
  root.innerHTML = lockScreen(known, 'Start war nicht vollständig möglich. ' + err.message)
})
