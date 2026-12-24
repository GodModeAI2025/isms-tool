// Eigenständiges Antwortblatt. Keine Abhängigkeit vom Datenspeicher der Hauptanwendung.
import { ensure, plain, reveal, safeString } from './input.js'
import { secure } from './codec.js'
import { draftType, answerType, protectReturn, openReturn, fileSize } from './returns.js'
import { digest, groups, makeSigner, openSigner, signBox, signedType, signLimit } from './signing.js'
// SIGN setzt der Build. Ohne diese Fassung enthält das Antwortblatt keinen Code zum Unterschreiben.
const $ = (q) => document.querySelector(q)
const f = $('#survey'),
  d = $('#date'),
  dialog = $('#prompt'),
  fields = $('#details'),
  status = $('#status')
const query = JSON.parse($('#questions').textContent)
const today = new Date()
d.max = d.value = [
  today.getFullYear(),
  String(today.getMonth() + 1).padStart(2, '0'),
  String(today.getDate()).padStart(2, '0')
].join('-')
const options = ['', 'Ja', 'Nein', 'Unklar']
function label(el, text) {
  const l = document.createElement('label')
  l.append(text, el)
  return l
}
// Titel und Fragen stammen von der fragenden Stelle. Neben Unterschriften steht das eigens dabei.
function foreign(text, lines) {
  const el = document.createElement('bdi')
  el.textContent = reveal(text, lines)
  return el
}
const controls = query.items.map((q, j) => {
  const fieldset = document.createElement('fieldset')
  const header = document.createElement('legend')
  const title = q.ref + ' · ' + q.title
  const question = document.createElement('p')
  if (SIGN) {
    const from = document.createElement('small')
    from.textContent = 'Wortlaut der fragenden Stelle'
    header.append(j + 1 + ' · ', foreign(title))
    question.className = 'foreign'
    question.append(from, foreign(q.question, true))
  } else {
    header.textContent = j + 1 + ' · ' + title
    question.textContent = q.question
  }
  const choice = document.createElement('select')
  for (const v of options) choice.add(new Option(v || 'Auswählen …', v))
  const area = document.createElement('textarea')
  area.rows = 3
  area.maxLength = 2400
  area.required = choice.required = true
  // Das Attribut am Formular reicht Firefox hier nicht, siehe fieldView in ui.js.
  area.autocomplete = choice.autocomplete = 'off'
  fieldset.append(header, question, label(choice, 'Erfüllt?'), label(area, 'Begründung und Fundstelle'))
  $('#items').append(fieldset)
  return { choice, area }
})
let dirty = false,
  op = '',
  request = 0,
  holding
// Ein neues Paar ist erst nach dem Laden der privaten Datei sicher. Andere Aktionen ändern daran nichts.
let unsaved = false
function update() {
  const n = controls.filter((c) => c.choice.value && c.area.value.trim()).length
  $('#count').textContent = n + ' von ' + query.items.length + ' beantwortet'
  $('#bar').max = controls.length
  $('#bar').value = n
}
function snapshot(draft) {
  return {
    format: draft ? 'isms-zwischenstand-1' : 'isms-antwort-1',
    id: query.id,
    date: d.value,
    by: draft ? $('#by').value : $('#by').value.trim(),
    answers: query.items.map(({ id, v }, index) => ({
      id,
      v,
      reply: controls[index].choice.value,
      text: draft ? controls[index].area.value : controls[index].area.value.trim()
    }))
  }
}
function check(data) {
  const shadow = d.cloneNode(false)
  shadow.value = data.date
  ensure(
    data.format === 'isms-zwischenstand-1' &&
      data.id === query.id &&
      Array.isArray(data.answers) &&
      data.answers.length === controls.length,
    'Der Zwischenstand gehört zu einem anderen Fragebogen.'
  )
  ensure(
    safeString(data.by, 90) && !/[\r\n]/.test(data.by) && shadow.value === data.date,
    'Der Kopf des Zwischenstands ist ungültig.'
  )
  ensure(
    data.answers.every(
      (a, k) =>
        plain(a) &&
        a.id === query.items[k].id &&
        a.v === query.items[k].v &&
        options.includes(a.reply) &&
        safeString(a.text, 2400)
    ),
    'Der Zwischenstand passt nicht zur Fassung der Fragen.'
  )
}
function restore(data) {
  check(data)
  d.value = data.date
  $('#by').value = data.by
  data.answers.forEach((v, j) => {
    controls[j].choice.value = v.reply
    controls[j].area.value = v.text
  })
  for (const el of f.elements) el.setCustomValidity('')
  update()
}
function download(name, data) {
  const a = document.createElement('a')
  a.download = name + '-' + query.id.slice(0, 8) + '.json'
  const body = new Blob([JSON.stringify(data)], { type: 'application/json' })
  ensure(body.size < fileSize, 'Die Antwortdatei ist zu groß.')
  const url = URL.createObjectURL(body)
  a.href = url
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60000)
}
async function takeSigner() {
  const file = $('#signfile').files[0],
    pass = $('#signpass').value
  if (!file) {
    ensure(!pass, 'Zum Unterschreiben die private Unterschriftsdatei auswählen.')
    return null
  }
  ensure(file.size <= signLimit, 'Bitte eine gültige Unterschriftsdatei bis 16 KB wählen.')
  return openSigner(await file.text(), pass)
}
// Unterschrieben wird genau die Rückgabe samt Prüfsumme der gestellten Fragen, danach erst verschlüsselt.
const signed = (signer, content) => ({
  format: signedType,
  id: content.id,
  ...signBox(signer, 'antwort', {
    ...content,
    fragen: digest(JSON.stringify(query.items)),
    zeitpunkt: new Date().toISOString()
  })
})
// Ohne private Datei stehen hier Fingerabdruck und öffentliche Datei eines vorhandenen Paares.
function offerKeys(keys) {
  if (unsaved && !keys.privateFile) return
  $('#keyprint').textContent = groups(keys.keyId)
  for (const [id, text] of [
    ['key', keys.privateFile],
    ['pub', keys.publicFile]
  ]) {
    const link = $('#sign-' + id)
    link.hidden = !text
    link.download = 'ISMS-Unterschrift-' + keys.keyId.slice(0, 12) + '.isms-sign-' + id
    if (text) link.href = URL.createObjectURL(new Blob([text]))
    else link.removeAttribute('href')
  }
  $('#keys').hidden = false
  $('#key-new').disabled = $('#key-check').disabled = unsaved = !!keys.privateFile
}
const help = {
  open: [
    'Zwischenstand öffnen',
    'Eine geschützte Datei zu genau diesem Fragebogen wählen. Die aktuellen Eingaben im Formular werden nach erfolgreichem Lesen ersetzt.',
    'Öffnen'
  ],
  draft: [
    'Zwischenstand sichern',
    'Eine persönliche Passphrase mit mindestens 12 Zeichen wählen. Nur für die eigene Weiterarbeit. Diese Datei ist kein vollständiger Rücklauf.',
    'Sichern'
  ],
  answer: [
    'Antwort verschlüsseln',
    'Eine eigene Passphrase mit mindestens 12 Zeichen wählen. Getrennt von der Antwortdatei an die zuständige Stelle weitergeben.',
    'Verschlüsseln'
  ],
  plain: [
    'Ungeschützte Antwort?',
    'Die JSON-Datei enthält deine Angaben im Klartext. Nur über einen geeigneten Weg weitergeben.',
    'Unverschlüsselt laden'
  ]
}
if (SIGN) {
  help.key = [
    'Unterschriftspaar erstellen',
    'Eine lange, einzigartige Passphrase für die private Datei wählen. Beides getrennt aufbewahren. Es gibt keinen Ersatzschlüssel.',
    'Erstellen'
  ]
  help.check = [
    'Unterschriftsdatei prüfen',
    'Zeigt den Fingerabdruck und die öffentliche Datei zu einer vorhandenen privaten Datei.',
    'Datei prüfen'
  ]
}
function freeze(on) {
  $('#entry').inert = $('#proceed').disabled = on
  // In WebKit erreicht die Tabulatortaste „Abbrechen“ sonst nicht mehr.
  if (on) $('#label').focus()
}
function ask(k) {
  op = k
  fields.reset()
  $('#error').textContent = status.textContent = ''
  const [title, text, action] = help[k]
  $('#label').textContent = title
  $('#explain').textContent = text
  $('#proceed').textContent = action
  for (const [id, show] of [
    ['file', k === 'open'],
    ['pass', k !== 'plain' && k !== 'check'],
    ['repeat', (SIGN && k === 'key') || k === 'draft' || k === 'answer']
  ]) {
    const input = $('#' + id)
    input.required = show
    input.disabled = !show
    $('#' + id + 'field').hidden = !show
  }
  if (SIGN) {
    const only = k === 'check'
    $('#signfields').hidden = $('#signfields').disabled = !only && k !== 'answer' && k !== 'plain'
    $('#signfile').required = only
    $('#signfields legend').textContent = only ? 'Unterschriftsdatei' : 'Unterschreiben (freiwillig)'
  }
  $('#pass').autocomplete = k === 'open' ? 'off' : 'new-password'
  // Der zweite Tipp auf die öffnende Taste darf hier nichts bestätigen.
  $('#proceed').disabled = true
  clearTimeout(holding)
  holding = setTimeout(() => ($('#proceed').disabled = false), 500)
  dialog.showModal()
  // Die Warnung vor einer ungeschützten Antwort muss auch auf niedrigen Bildschirmen zuerst zu sehen sein.
  const plain = dialog.scrollHeight > dialog.clientHeight ? '#label' : '#cancel'
  $(k === 'open' ? '#file' : k === 'plain' ? plain : k === 'check' ? '#signfile' : '#pass').focus()
}
function cancel() {
  ++request
  fields.reset()
  freeze(false)
  dialog.close()
}
$('#cancel').onclick = cancel
dialog.oncancel = (ev) => {
  // Auch eine abgebrochene Dateiauswahl meldet cancel, und das Ereignis steigt bis hierher auf.
  if (ev.target !== dialog) return
  ev.preventDefault()
  cancel()
}
fields.onsubmit = async (ev) => {
  ev.preventDefault()
  const marker = ++request,
    type = op
  const pass = $('#pass').value
  const repeat = $('#repeat').value
  freeze(true)
  let msg = ''
  try {
    if (type === 'open') {
      const file = $('#file').files[0]
      ensure(file && file.size < fileSize, 'Bitte einen Zwischenstand unter 2 MB auswählen.')
      let data
      try {
        data = JSON.parse(await file.text())
      } catch {
        throw new Error('Diese Datei ist nicht lesbar.')
      }
      ensure(
        data?.format === draftType && data.id === query.id,
        'Bitte einen Zwischenstand zu diesem Fragebogen wählen.'
      )
      const answer = await openReturn(data, draftType, pass)
      if (request !== marker || !dialog.open) return
      restore(answer)
      msg = 'Zwischenstand übernommen. Du kannst jetzt weiterarbeiten.'
    } else if (SIGN && type === 'key') {
      const keys = await makeSigner(pass, repeat)
      if (request !== marker || !dialog.open) return
      offerKeys(keys)
      msg =
        'Unterschriftspaar erstellt. Beide Dateien jetzt herunterladen und die private sicher aufbewahren.'
    } else if (SIGN && type === 'check') {
      const signer = await takeSigner()
      if (request !== marker || !dialog.open) return
      offerKeys({ keyId: signer.keyId, publicFile: signer.publicFile })
      msg = 'Unterschriftsdatei und Passphrase stimmen überein. Fingerabdruck ' + groups(signer.keyId) + '.'
    } else {
      const draft = type === 'draft'
      const signer = SIGN && !draft ? await takeSigner() : null
      if (request !== marker || !dialog.open) return
      const content = SIGN && signer ? signed(signer, snapshot(draft)) : snapshot(draft)
      if (draft) check(content)
      const out =
        type === 'plain'
          ? content
          : await protectReturn(content, draft ? draftType : answerType, pass, repeat)
      if (request !== marker || !dialog.open) return
      download(draft ? 'Zwischenstand' : type === 'plain' ? 'Antwort' : 'Antwort-geschuetzt', out)
      msg = draft
        ? 'Download des verschlüsselten Zwischenstands angefordert. Vor dem Schließen prüfen.'
        : 'Download der ' +
          (type === 'plain' ? 'unverschlüsselten' : 'geschützten') +
          ' Antwort angefordert. Bitte die JSON-Datei prüfen und über den vereinbarten Weg zurückgeben.'
      if (SIGN && signer) {
        offerKeys({ keyId: signer.keyId, publicFile: signer.publicFile })
        msg += ' Die Antwort ist unterschrieben. Fingerabdruck ' + groups(signer.keyId) + '.'
      } else if (SIGN && !draft) msg += ' Die Antwort ist nicht unterschrieben.'
    }
    if (!SIGN || !['key', 'check'].includes(type)) dirty = false
    cancel()
    status.textContent = msg
    if (type === 'open') {
      const next = controls.find((c) => !c.choice.value || !c.area.value.trim())
      const where = !$('#by').value ? '#by' : !d.value ? '#date' : ''
      const first = where ? $(where) : !next ? status : !next.choice.value ? next.choice : next.area
      if (first !== status) $('#count').textContent += ' · geladen'
      first.focus()
    } else status.focus()
  } catch (err) {
    if (request !== marker || !dialog.open) return
    freeze(false)
    $('#error').textContent = err.message
    $('#repeat').value = ''
    $('#pass').value = ''
    $(type === 'plain' ? '#cancel' : type === 'check' ? '#signpass' : '#pass').focus()
  }
}
$('#draft-open').onclick = () => ask('open')
if (SIGN) {
  $('#key-new').onclick = () => ask('key')
  $('#key-check').onclick = () => ask('check')
  $('#key-new').disabled = $('#key-check').disabled = !secure()
  $('#sign-key').onclick = () => {
    $('#key-new').disabled = $('#key-check').disabled = unsaved = false
  }
}
$('#draft-save').onclick = $('#resume-later').onclick = () => ask('draft')
for (const id of ['save', 'draft-open', 'draft-save', 'resume-later']) $('#' + id).disabled = !secure()
$('#unavailable').hidden = secure()
$('#plain').disabled = false
f.oninput = (ev) => {
  ev.target.setCustomValidity('')
  status.textContent = ''
  dirty = true
  update()
}
f.onsubmit = (ev) => {
  ev.preventDefault()
  for (const el of [$('#by'), ...controls.map((a) => a.area)]) {
    if (!el.value.trim() || !safeString(el.value, el.maxLength)) {
      el.setCustomValidity(
        el.value.trim() ? 'Bitte die Eingabe auf Steuerzeichen prüfen.' : 'Bitte Inhalt eintragen.'
      )
      el.reportValidity()
      return
    }
  }
  ask(ev.submitter?.id === 'plain' || !secure() ? 'plain' : 'answer')
}
window.addEventListener('beforeunload', (event) => {
  if (dirty || (SIGN && unsaved)) {
    event.preventDefault()
    event.returnValue = ''
  }
})
window.addEventListener('pagehide', () => {
  if (dialog.open) cancel()
})
update()
