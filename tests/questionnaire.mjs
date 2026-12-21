import assert from 'node:assert/strict'
import { writeFile, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import {
  begin,
  server,
  open,
  file,
  http,
  launch,
  exercise,
  click,
  nav,
  panel,
  submit,
  load,
  setFile,
  sheet,
  close,
  fill,
  heading,
  artifact,
  root,
  screen,
  contextOptions,
  observe,
  hash
} from './driver.mjs'
import { openReturn, answerType, draftType } from '../src/returns.js'
import { openBackup } from '../src/vault.js'

const pw = 'Zwischenablage TEST 34'
const pw2 = 'Rückgabe TEST 41'
const verify = 'Eigene Sicherung QA 5514'
const marker = 'Vertraulicher Prüfpunkt 8576\nmit zweiter Zeile'
const author = 'QA Ausfüllstelle 1'
const axeJS = await readFile(join(root, 'node_modules/axe-core/axe.min.js'), 'utf8')
const opened = (p) => p.locator('#prompt[open]').waitFor()
const closed = (p) => p.locator('#prompt').waitFor({ state: 'hidden' })
const warning = (l, t) => l.filter({ hasText: t }).waitFor()
async function password(p, value, rep) {
  await p.locator('#pass').fill(value)
  if (rep != null) await p.locator('#repeat').fill(rep)
}
async function audit(p, step, key, note) {
  await screen(p, key + '-' + step)
  const result = await p.evaluate(async () => {
    const violations =
      typeof axe === 'undefined'
        ? null
        : (
            await axe.run(document, {
              runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
              resultTypes: ['violations']
            })
          ).violations.map((v) => [v.id, v.nodes.map((n) => n.target[0]).slice(0, 3)])
    const target = [...document.querySelectorAll('button,input,textarea,select')]
      .filter((el) => el.offsetWidth > 0)
      .map((el) => {
        const r = el.getBoundingClientRect()
        return [el.id, Math.round(r.width), Math.round(r.height), r.left >= -1 && r.right <= innerWidth + 1]
      })
    return {
      violations,
      overflow: document.documentElement.scrollWidth - innerWidth,
      targets: target.length,
      tiny: target.filter(([, w, h, t]) => w < 44 || h < 44 || !t)
    }
  })
  note(step, result)
  assert.deepEqual(result.violations ?? [], [])
  assert.deepEqual(result.tiny, [])
  assert(result.overflow <= 1)
}
async function go(p, c, note, url, key, partners = [c, c]) {
  await open(p, url)
  await nav(p, 'requests')
  await click(p, 'issue')
  const receiver = 'Nur im Hauptfenster 81'
  await fill(p, { to: receiver })
  for (const ref of ['A.8.13', 'A.8.14']) {
    await p.locator('#link-search').fill(ref)
    await panel(p, 'link')
  }
  const questions = await load(p, () => submit(p))
  assert(!questions.text().includes(receiver))
  assert(!questions.text().includes('Geschäftsbetrieb aufrechterhalten'))
  const path = join(artifact, key + '-Formular.html')
  await writeFile(path, questions.data)
  const qurl = pathToFileURL(path).href
  const newForm = async (width = 390) => {
    const partner = partners[width === 320 ? 0 : 1]
    const page = await partner.newPage()
    await page.setViewportSize({ width, height: 810 })
    await page.emulateMedia({ colorScheme: width === 320 ? 'dark' : 'light' })
    await page.goto(qurl)
    await page.locator('#items fieldset').last().waitFor()
    if (partner.browser().browserType().name() === 'chromium') await page.evaluate(axeJS)
    return page
  }
  const a = await newForm(320)
  assert.equal(await a.locator('fieldset').count(), 2)
  await audit(a, 'start', key, note)
  await a.locator('#by').fill(author)
  await a.locator('#items select').first().selectOption('Ja')
  await a.locator('#items textarea').first().fill(marker)
  await a.locator('#save').click()
  assert.equal(await a.locator('#prompt[open]').count(), 0)
  assert.equal(await a.locator('#count').innerText(), '1 von 2 beantwortet')
  await a.locator('#draft-save').click()
  await opened(a)
  await audit(a, 'passphrase', key, note)
  await password(a, pw, 'abweichend')
  await a.locator('#proceed').click()
  await warning(a.locator('#error'), 'stimmen nicht')
  await password(a, pw, pw)
  const first = await load(a, () => a.locator('#proceed').click())
  await closed(a)
  assert(
    !first.text().includes(author) && !first.text().includes('Prüfpunkt') && !first.text().includes(pw)
  )
  const half = await openReturn(JSON.parse(first.text()), draftType, pw)
  assert.equal(half.answers[0].text, marker)
  assert.equal(half.answers[1].reply, '')
  await a.close()
  note(
    'Halber Fragebogen, unvollständige Rückgabe verhindert, abweichende Wiederholung und geschützter Zwischenstand geprüft',
    { sha: hash(first.data) }
  )
  const b = await newForm()
  const file = async () => {
    await b.locator('#draft-open').click()
    await opened(b)
    const [chooser] = await Promise.all([b.waitForEvent('filechooser'), b.locator('#file').click()])
    await chooser.setFiles({ name: first.name, mimeType: 'application/json', buffer: first.data })
  }
  await b.locator('#by').fill('Entwurf bleibt')
  await file()
  await password(b, 'falsche Testpassphrase')
  await b.locator('#proceed').click()
  await warning(b.locator('#error'), 'passt nicht')
  assert.equal(await b.locator('#by').inputValue(), 'Entwurf bleibt')
  await b.locator('#cancel').click()
  await file()
  await password(b, pw)
  await b.locator('#proceed').click()
  await closed(b)
  assert.equal(await b.locator('#by').inputValue(), author)
  assert.equal(await b.locator('textarea').first().inputValue(), marker)
  assert.equal(await b.locator('select').first().inputValue(), 'Ja')
  assert.equal(await b.locator('select').last().inputValue(), '')
  assert.equal(await b.locator('#pass').inputValue(), '')
  await b.locator('select').last().selectOption('Nein')
  await b.locator('textarea').last().fill('Abweichung ZZ 715')
  assert.equal(await b.locator('#count').innerText(), '2 von 2 beantwortet')
  await b.locator('#resume-later').click()
  await opened(b)
  await b.keyboard.press('Escape')
  await closed(b)
  await b.locator('#plain').click()
  await b.locator('#cancel').click()
  await b.locator('#save').click()
  await opened(b)
  await audit(b, 'rueckgabe', key, note)
  await password(b, pw2, pw2)
  const answer = await load(b, () => b.locator('#proceed').click())
  await closed(b)
  assert(![author, 'Prüfpunkt', 'Abweichung', pw, pw2].some((t) => answer.text().includes(t)))
  const decoded = await openReturn(JSON.parse(answer.text()), answerType, pw2)
  assert.equal(decoded.by, author)
  assert.deepEqual(
    decoded.answers.map((r) => r.reply),
    ['Ja', 'Nein']
  )
  assert.deepEqual(
    decoded.answers.map((r) => r.text),
    [marker, 'Abweichung ZZ 715']
  )
  await b.close()
  note(
    'Leere neue Seite, Fehlversuch ohne Verlust, beide Antworten verschlüsselt, bewusster Abbruch bei ungeschützter Ausgabe',
    { sha: hash(answer.data) }
  )
  await p.locator('main [data-act="questionnaire"]').filter({ hasText: receiver }).click()
  await panel(p, 'receive')
  await setFile(p, first.name, first.data)
  await submit(p)
  await warning(sheet(p).locator('.error'), 'Zwischenstand')
  await setFile(p, answer.name, answer.data)
  await submit(p)
  await warning(sheet(p).locator('.error'), 'Passphrase eingeben')
  await fill(p, { transport: pw })
  await submit(p)
  await warning(sheet(p).locator('.error'), 'passt nicht')
  await fill(p, { transport: pw2 })
  await submit(p)
  await heading(p, 'Antwort vergleichen')
  await warning(sheet(p).locator('.facts'), 'Verschlüsselt')
  assert((await sheet(p).innerText()).includes(marker))
  await close(p)
  await click(p, 'receive')
  await setFile(p, answer.name, answer.data)
  await fill(p, { transport: pw2 })
  await submit(p)
  await heading(p, 'Antwort vergleichen')
  await submit(p)
  await warning(sheet(p), 'Eingegangen')
  await close(p)
  await p.reload()
  await p.locator('.metric').first().waitFor()
  await click(p, 'backup')
  await fill(p, { pass: verify, repeat: verify })
  const copy = await load(p, () => submit(p))
  const db = await openBackup(copy.text(), verify)
  const req = db.requests.find((q) => q.to === receiver)
  assert.equal(req.state, 'Eingegangen')
  const proofs = req.sources.map((id) => db.rows.find((e) => e.id === id))
  assert.deepEqual(
    proofs.map((r) => r.result),
    ['Positiv', 'Abweichung']
  )
  assert(proofs.every((r, i) => !r.decision && r.links.includes(req.items[i].id)))
  assert(proofs[0].note.includes(marker))
  assert(proofs[1].note.includes('ZZ 715'))
  assert(![pw, pw2, verify].some((t) => JSON.stringify(db).includes(t)))
  note(
    'Zwischenstand abgewiesen. Fehlende, falsche und richtige Passphrase, Abbruch, Übernahme, Reload und separater Export. Zwei ungeprüfte Nachweise, keine gespeicherten Passphrasen.',
    proofs.map((e) => e.code)
  )
}
async function relay() {
  const names = ['chromium', 'webkit', 'firefox']
  const all = []
  try {
    for (const n of names) all.push(await launch(n))
    for (const [j, main] of all.entries()) {
      for (const ix of [1, 2]) {
        const first = all[(j + ix) % 3],
          last = all[(j + 3 - ix) % 3]
        const key = 'weitergabe-' + [main, first, last].map((b) => b.browserType().name()).join('-')
        await exercise(main, key, 'Browserwechsel im Fragebogen', async (p, c, note) => {
          const sub = [],
            logs = []
          try {
            for (const b of [first, last]) {
              const ctx = await b.newContext(contextOptions())
              const log = {
                engine: b.browserType().name(),
                version: b.version(),
                actions: [],
                unexpected: [],
                errors: []
              }
              logs.push(log)
              sub.push(ctx)
              await observe(ctx, log)
            }
            await go(p, c, note, ix === 1 ? file : http, key, sub)
          } finally {
            for (const ctx of sub) await ctx.close()
            note('Getrennte Browser für Entwurf und Rückgabe', logs)
          }
          for (const log of logs) {
            assert(log.actions.length > 0)
            assert.deepEqual(log.unexpected, [])
            assert.deepEqual(log.errors, [])
          }
        })
      }
    }
  } finally {
    for (const b of all) await b.close()
  }
}
await begin()
try {
  if (process.argv.includes('--wechsel')) await relay()
  else
    for (const name of (process.env.QA_BROWSERS || 'chromium,webkit,firefox').split(',')) {
      const browser = await launch(name)
      try {
        for (const origin of (process.env.QA_ORIGINS || 'file,http').split(',')) {
          const key = name + '-' + origin + '-forms'
          await exercise(browser, key, 'Geschützte Rückgabe', (p, c, n) =>
            go(p, c, n, origin === 'http' ? http : file, key)
          )
        }
      } finally {
        await browser.close()
      }
    }
} finally {
  server.closeAllConnections()
  server.close()
}
