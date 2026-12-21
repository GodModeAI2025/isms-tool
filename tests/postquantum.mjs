import assert from 'node:assert/strict'
import {
  begin,
  server,
  file,
  http,
  contextOptions,
  exercise,
  launch,
  open,
  click,
  panel,
  submit,
  heading,
  ask,
  fill,
  setFile,
  sheet,
  close,
  load,
  nav,
  screen
} from './driver.mjs'
import { databaseName, openPostQuantum } from '../src/vault.js'
import { makeKeys, publicFromPrivate } from '../src/pq.js'
import { randomUUID } from 'node:crypto'

const error = (p, text) => sheet(p).locator('.error:visible').filter({ hasText: text }).waitFor()
const visible = (p, text) => p.locator('.space:visible').filter({ hasText: text }).first().waitFor()
const keysIn = async (p, keys) => {
  await setFile(p, 'Privat.isms-key', keys.privateFile, 'privateFile')
  await fill(p, { pass: keys.pass })
}
const unlock = async (p, id, keys) => {
  await click(p, 'select-area', id)
  await keysIn(p, keys)
  await submit(p)
}
async function inspectStore(p, markers) {
  const stats = await p.evaluate(
    async ({ markers, name }) => {
      const get = (r) =>
        new Promise((resolve, reject) => {
          r.onsuccess = () => resolve(r.result)
          r.onerror = () => reject(r.error)
        })
      const db = await get(indexedDB.open(name))
      const list = Object.fromEntries(
        await Promise.all(
          [...db.objectStoreNames].map(async (k) => [
            k,
            await get(db.transaction(k).objectStore(k).getAll())
          ])
        )
      )
      db.close()
      const raw =
        JSON.stringify(list, (k, v) => (v instanceof Uint8Array ? new TextDecoder().decode(v) : v)) +
        JSON.stringify(localStorage) +
        JSON.stringify(sessionStorage)
      return {
        markers: markers.filter((m) => raw.includes(m)).length,
        drafts: list.drafts.length,
        stores: Object.keys(list).length
      }
    },
    { markers, name: databaseName }
  )
  assert.equal(stats.markers, 0)
  return stats
}
const back = async (p) => {
  await click(p, 'areas')
  await panel(p, 'pq')
}
const keyIdIn = async (p, id, selector = '#sheet') => {
  const text = await p
    .locator(selector + ' .pq-fingerprint code')
    .first()
    .textContent()
  assert.equal(text.replace(/\s+/g, '').toLowerCase(), id)
}
async function verify(p, ctx, note, url, name) {
  p.setDefaultTimeout(7500)
  const pass = randomUUID()
  const marker = 'INTERN-Q-PROBE'
  await open(p, url)
  await back(p)
  await heading(p, 'Post-Quanten-Schutz')
  await screen(p, name + '-zugang')
  await panel(p, 'pq-keys')
  await fill(p, { pass, repeat: pass })
  await submit(p)
  await heading(p, 'Schlüssel sichern')
  const priv = await load(p, () => panel(p, 'pq-download', 'private'))
  const pub = await load(p, () => panel(p, 'pq-download', 'public'))
  assert(priv.name.endsWith('.isms-key') && pub.name.endsWith('.isms-pub'))
  const keys = {
    pass,
    privateFile: priv.text(),
    publicFile: pub.text(),
    keyId: JSON.parse(pub.text()).keyId
  }
  assert.equal((await publicFromPrivate(keys.privateFile, pass)).publicFile, keys.publicFile)
  await keyIdIn(p, keys.keyId)
  assert.deepEqual((await inspectStore(p, [priv.text(), pass, JSON.parse(priv.text()).cipher])).markers, 0)
  note('Beide Schlüsseldateien heruntergeladen. Fingerabdruck und Zuordnung bestätigt.')
  await panel(p, 'pq')
  await panel(p, 'pq-check')
  await keysIn(p, { ...keys, pass: 'Probe-falsch' })
  await submit(p)
  await error(p, 'Passphrase')
  await fill(p, { pass })
  await submit(p)
  await heading(p, 'Schlüssel geprüft')
  const same = await load(p, () => panel(p, 'pq-download', 'public'))
  assert.deepEqual(same.data, pub.data)
  assert.equal(await sheet(p).locator('[data-id="private"]').count(), 0)
  note('Falsche Passphrase abgewiesen, öffentliche Datei aus der privaten bytegleich wiederhergestellt.')
  await panel(p, 'pq')
  await panel(p, 'pq-new')
  await fill(p, { title: marker, owner: 'Leitung', scope: 'Testsystem' })
  await keysIn(p, keys)
  const initial = await load(p, () => submit(p))
  assert(initial.name.endsWith('.isms-pq'))
  const id = JSON.parse(initial.text()).id
  const decoded = await openPostQuantum(initial.text(), pass, priv.text())
  assert.equal(decoded.db.scope.title, marker)
  assert.equal(decoded.db.rows.length, 110)
  await visible(p, 'ML-KEM-768')
  note('Neuer Bereich mit 110 Prüffragen und erster verschlüsselter Sicherung.')
  await nav(p, 'scope')
  await click(p, 'edit', 'scope')
  await fill(p, { title: marker + '-Entwurf' })
  await p.locator('#draft-state').filter({ hasText: 'Entwurf gespeichert' }).waitFor()
  const stats = await inspectStore(p, [pass, marker, JSON.parse(priv.text()).cipher])
  assert.equal(stats.drafts, 1)
  await p.reload()
  await click(p, 'select-area', id)
  await keyIdIn(p, keys.keyId)
  const otherPass = randomUUID()
  const other = { ...(await makeKeys(otherPass, otherPass)), pass: otherPass }
  await keysIn(p, other)
  await submit(p)
  await error(p, 'anderen Schlüsselpaar')
  await keysIn(p, keys)
  await submit(p)
  await heading(p, 'Entwürfe')
  await panel(p, 'resume')
  assert.equal(await sheet(p).locator('[name="title"]').inputValue(), marker + '-Entwurf')
  await submit(p)
  await visible(p, marker + '-Entwurf')
  if (await sheet(p).isVisible()) await close(p)
  note(
    'Kein Klartextmarker im Speicher. Entwurf nach Neuladen und Fehlversuch mit anderer Schlüsseldatei übernommen.',
    stats
  )
  const second = await ctx.newPage()
  second.setDefaultTimeout(7500)
  await second.goto(url)
  await unlock(second, id, keys)
  await visible(second, marker + '-Entwurf')
  await click(second, 'areas')
  await nav(p, 'scope')
  await click(p, 'edit', 'scope')
  await fill(p, { title: marker + '-Fenster' })
  await submit(p)
  await visible(p, marker + '-Fenster')
  if (await sheet(p).isVisible()) await close(p)
  const saved = await load(second, () => panel(second, 'backup'))
  assert(saved.name.endsWith('.isms-pq'))
  assert.equal((await openPostQuantum(saved.text(), pass, priv.text())).db.scope.title, marker + '-Fenster')
  await close(second)
  await nav(second, 'scope')
  await click(second, 'edit', 'scope')
  await fill(second, { title: marker + '-Zurück' })
  await submit(second)
  await visible(second, marker + '-Zurück')
  await click(p, 'areas')
  const backAgain = await load(p, () => panel(p, 'backup'))
  assert.equal(
    (await openPostQuantum(backAgain.text(), pass, priv.text())).db.scope.title,
    marker + '-Zurück'
  )
  await second.close()
  note('Gerade geöffneter Sicherungsdialog und Gegenrichtung in zwei Tabs liefern den letzten Titel.')
  await panel(p, 'pq')
  await panel(p, 'pq-export')
  await setFile(p, 'Falsch.isms-key', priv.data, 'publicFile')
  await submit(p)
  await error(p, 'öffentlichen')
  await setFile(p, 'Andere.isms-pub', other.publicFile, 'publicFile')
  const downloads = []
  const watch = (x) => downloads.push(x.suggestedFilename())
  p.on('download', watch)
  await submit(p)
  await keyIdIn(p, other.keyId, '#ask')
  await screen(p, name + '-abgleich')
  await ask(p, 'deny')
  await p.locator('#ask').waitFor({ state: 'hidden' })
  assert.deepEqual(downloads, [])
  await submit(p)
  const sent = await load(p, () => ask(p))
  p.off('download', watch)
  assert.equal(downloads.length, 1)
  assert.equal(JSON.parse(sent.text()).pq.keyId, other.keyId)
  assert(!sent.text().includes(marker))
  await assert.rejects(openPostQuantum(sent.text(), pass, priv.text()))
  assert.equal(
    (await openPostQuantum(sent.text(), otherPass, other.privateFile)).db.scope.title,
    marker + '-Zurück'
  )
  note(
    'Empfängerauswahl mit privater Datei abgewiesen, nach Abbruch kein Download, nach Bestätigung ausschließlich für den anderen Schlüssel lesbar.'
  )
  await click(p, 'lock')
  await click(p, 'pq')
  await panel(p, 'pq-open')
  await setFile(p, sent.name, sent.data)
  await keysIn(p, other)
  await submit(p)
  await visible(p, marker + '-Zurück')
  await click(p, 'areas')
  const restored = await load(p, () => panel(p, 'backup'))
  const newer = JSON.parse(restored.text())
  assert(newer.id !== id && newer.id !== JSON.parse(sent.text()).id)
  assert.equal(newer.pq.keyId, other.keyId)
  assert.equal(
    (await openPostQuantum(restored.text(), otherPass, other.privateFile)).db.scope.title,
    marker + '-Zurück'
  )
  assert.equal(await sheet(p).locator('[data-act=select-area]').count(), 3)
  note('Wiederherstellung mit neuer Bereichskennung. Ursprung und Demo vorhanden.')
  await panel(p, 'pq')
  await panel(p, 'pq-copy')
  await keysIn(p, keys)
  const copy = await load(p, () => submit(p))
  const copied = JSON.parse(copy.text())
  assert(copied.id !== id && copied.id !== newer.id)
  assert.equal(copied.pq.keyId, keys.keyId)
  assert.equal((await openPostQuantum(copy.text(), pass, priv.text())).db.scope.title, marker + '-Zurück')
  await click(p, 'areas')
  await heading(p, 'Arbeitsbereiche')
  assert.equal(await sheet(p).locator('[data-act=select-area]').count(), 4)
  await panel(p, 'remove-area')
  await fill(p, { name: 'Bereich ' + copied.id.slice(0, 6).toUpperCase() })
  await keysIn(p, other)
  await submit(p)
  await error(p, 'anderen Schlüsselpaar')
  await keysIn(p, keys)
  await submit(p)
  await p.locator('.locked').waitFor()
  assert.equal(await p.locator('.locked [data-act=select-area]').count(), 3)
  await unlock(p, id, keys)
  await visible(p, marker + '-Zurück')
  await click(p, 'lock')
  await p.locator('.locked').waitFor()
  assert(!(await p.content()).includes(marker))
  note(
    'Kopie mit neuem Empfänger. Nur die bestätigte Kopie entfernt, Ausgangsbereich erneut geöffnet und gesperrt.'
  )
}
await begin()
try {
  for (const engine of (process.env.QA_ENGINES || 'chromium,webkit,firefox').split(',')) {
    const browser = await launch(engine)
    try {
      for (const origin of (process.env.QA_ORIGINS || 'file,http').split(',')) {
        const name = engine + '-' + origin + '-pq'
        await exercise(
          browser,
          name,
          'Schlüssel',
          (p, c, n) => verify(p, c, n, origin === 'file' ? file : http, name),
          origin === 'file'
            ? contextOptions()
            : contextOptions(engine === 'webkit' ? 320 : 390, 830, 'dark', true)
        )
      }
    } finally {
      await browser.close()
    }
  }
} finally {
  server.close()
}
