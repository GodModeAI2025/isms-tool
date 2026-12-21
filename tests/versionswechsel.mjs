// Optionaler Migrationslauf mit einer nach Hash geprüften Vorgängerversion.
// Nur isolierte Profile. Die privaten Testdateien und Passphrasen bleiben in der Probe.
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { readFile, writeFile, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { pathToFileURL } from 'node:url'
import { join } from 'node:path'
import {
  begin,
  server,
  launch,
  file,
  http,
  hash,
  digest,
  exercise,
  open,
  click,
  submit,
  close,
  panel,
  ask,
  nav,
  heading,
  fill,
  sheet,
  load,
  setFile,
  saveJSON
} from './driver.mjs'
import { openPostQuantum, openBackup } from '../src/vault.js'

const previous = await readFile(process.env.QA_PREVIOUS_HTML)
const signature = '6f7854392585af21ed9f37330487c6fe6d257eb2912cd189272029eff20b758a'
assert.equal(hash(previous), signature)
const now = await readFile(new URL(file))
const dir = await mkdtemp(join(tmpdir(), 'ISMS-Transfer-'))
const engines = ['chromium', 'webkit', 'firefox']
const keys = {},
  classic = {},
  sent = {},
  received = {}
const token = randomUUID()
const attachment = Buffer.from('Probedaten · Büromaterial, Übernahme 1.0\r\n'.repeat(1100))
const marker = (name) => 'Übernahme ' + name
const finger = async (p, id) => {
  const text = await p.locator('#ask[open] .pq-fingerprint code').textContent()
  assert.equal(text.replace(/\s+/g, '').toLowerCase(), id)
}
const select = async (p, id) => {
  await click(p, 'select-area', id)
  await fill(p, { pass: token })
  await submit(p)
}
const once = async (engine, id, task) => {
  const browser = await launch(engine)
  try {
    const result = await exercise(browser, 'wechsel-' + engine + '-' + id, 'Versionswechsel', task)
    assert.equal(result.success, true)
    return { engine, version: result.version, actions: result.actions.length, steps: result.steps }
  } finally {
    await browser.close()
  }
}
await begin()
const checks = []
try {
  for (const name of engines) {
    const filename = join(dir, name + '.html')
    await writeFile(filename, previous)
    checks.push(
      await once(name, 'alt', async (p, c, note) => {
        await open(p, pathToFileURL(filename).href)
        await click(p, 'create-area')
        await fill(p, {
          title: marker(name),
          owner: 'Fiktive Leitung',
          scope: 'Testsystem',
          pass: token,
          repeat: token
        })
        const first = await load(p, () => submit(p))
        const id = JSON.parse(first.text()).id
        await nav(p, 'policy')
        await click(p, 'new', 'policy')
        await setFile(p, 'Interner Testbeleg.txt', attachment, 'attachment')
        await fill(p, { title: 'Probeanweisung', note: 'Übernahme mit Datei', edition: '1' })
        await submit(p)
        await sheet(p).locator('h2.record-title').filter({ hasText: 'Probeanweisung' }).waitFor()
        await close(p)
        await click(p, 'areas')
        classic[name] = await load(p, () => panel(p, 'backup'))
        assert.equal(JSON.parse(classic[name].text()).version, 1)
        note('Sicherung in 1.0.0 erstellt', { sha: hash(classic[name].data) })
        await close(p)
        await click(p, 'lock')
        await p.locator('.locked').waitFor()
        await writeFile(filename, now)
        await p.reload()
        await p.locator('.locked [data-act=pq]').waitFor()
        await select(p, id)
        await click(p, 'areas')
        const after = await load(p, () => panel(p, 'backup'))
        assert.deepEqual(after.data, classic[name].data)
        note('Gleicher Speicherort, identischer klassischer Download nach Versionswechsel', {
          sha: hash(after.data)
        })
        await panel(p, 'pq')
        await panel(p, 'pq-keys')
        const pass = randomUUID()
        await fill(p, { pass, repeat: pass })
        await submit(p)
        await heading(p, 'Schlüssel sichern')
        const priv = await load(p, () => panel(p, 'pq-download', 'private'))
        const pub = await load(p, () => panel(p, 'pq-download', 'public'))
        keys[name] = { priv, pub, pass, id: JSON.parse(pub.text()).keyId }
        note('Eigenes neues Schlüsselpaar pro Engine. Zwei getrennte Downloads ausgeführt.')
      })
    )
  }
  for (const [i, name] of engines.entries()) {
    const target = engines.filter((x) => x !== name)
    checks.push(
      await once(name, 'senden', async (p, c, note) => {
        await open(p, i === 1 ? http : file)
        await click(p, 'areas')
        await panel(p, 'import-area')
        await setFile(p, 'Alt.isms', classic[name].data)
        await fill(p, { pass: token })
        await submit(p)
        await p
          .locator('.space:visible')
          .filter({ hasText: marker(name) })
          .first()
          .waitFor()
        const original = await openBackup(classic[name].text(), token)
        note('Klassische Sicherung als zusätzliche Kopie wiederhergestellt.')
        for (const to of target) {
          const key = keys[to]
          await click(p, 'areas')
          await panel(p, 'pq')
          await panel(p, 'pq-export')
          await setFile(p, 'Ziel.isms-pub', key.pub.data, 'publicFile')
          await submit(p)
          await finger(p, key.id)
          const dl = await load(p, () => ask(p))
          assert(dl.name.endsWith('.isms-pq'))
          const db = (await openPostQuantum(dl.text(), key.pass, key.priv.text())).db
          assert.deepEqual(db.scope, original.scope)
          assert.deepEqual(db.rows, original.rows)
          assert.deepEqual(db.files, original.files)
          sent[name + '-' + to] = dl
          note('Sicherung für ' + to + ' mit identischen Einträgen und Anhängen', { sha: hash(dl.data) })
        }
      })
    )
  }
  for (const [i, name] of engines.entries()) {
    const key = keys[name]
    checks.push(
      await once(name, 'empfangen', async (p, c, note) => {
        await open(p, i === 1 ? file : http)
        for (const from of engines.filter((x) => x !== name)) {
          const inFile = sent[from + '-' + name]
          await click(p, 'areas')
          await panel(p, 'import-area')
          await panel(p, 'pq-open')
          await setFile(p, 'Neu.isms-pq', inFile.data)
          await setFile(p, 'Schlüssel.isms-key', key.priv.data, 'privateFile')
          await fill(p, { pass: key.pass })
          await submit(p)
          await p
            .locator('.space:visible')
            .filter({ hasText: marker(from) })
            .first()
            .waitFor()
          await nav(p, 'policy')
          await p.locator('main .data-row').filter({ hasText: 'Probeanweisung' }).first().click()
          const dl = await load(p, async () => {
            await panel(p, 'get-file')
            await ask(p)
          })
          assert.deepEqual(dl.data, attachment)
          await close(p)
          await click(p, 'areas')
          const next = await load(p, () => panel(p, 'backup'))
          const m = JSON.parse(next.text())
          assert(m.id !== JSON.parse(inFile.text()).id && m.pq.keyId === key.id)
          assert.equal(
            (await openPostQuantum(next.text(), key.pass, key.priv.text())).db.scope.title,
            marker(from)
          )
          await close(p)
          received[from + '-' + name] = {
            sent: hash(inFile.data),
            extracted: hash(dl.data),
            newBackup: hash(next.data)
          }
          note(
            'Von ' + from + ' übernommen, Anhang bytegleich und neue Sicherung erneut geöffnet',
            received[from + '-' + name]
          )
        }
      })
    )
  }
  assert.equal(Object.keys(received).length, 6)
  await saveJSON('Versionswechsel', {
    from: signature,
    to: digest,
    attachment: hash(attachment),
    bytes: attachment.length,
    checks,
    received
  })
  console.log('Sicherungen aus 1.0.0 und sechs Browserpaare vollständig geprüft.')
} finally {
  server.close()
  await rm(dir, { recursive: true, force: true })
}
