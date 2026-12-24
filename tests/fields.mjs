// Firefox und Chrome sichern Eingaben für die Wiederherstellung lesbar im Profil, auch aus einem verschlüsselten
// Bereich. Bei textarea und select beachtet Firefox nur das Attribut am Feld selbst, bei input genügt das
// Formular. Passwortfelder sichert keiner von beiden.
import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import {
  actions,
  artifact,
  ask,
  begin,
  click,
  close,
  contextOptions,
  digest,
  file,
  fill,
  launch,
  load,
  nav,
  observe,
  open,
  panel,
  saveJSON,
  server,
  sheet,
  submit
} from './driver.mjs'
import { titles, types } from '../src/schema.js'

const pass = 'QA_NUR_FIKTIV_5432'

function inspect() {
  const off = (el) => el?.getAttribute('autocomplete') === 'off'
  // Die Ansicht hinter einem Dialog wird an ihrer eigenen Station geprüft.
  const view = [...document.querySelectorAll('dialog[open]')].pop() || document
  const fields = [...view.querySelectorAll('input,select,textarea')].filter((el) => el.type !== 'password')
  return {
    fields: fields.length,
    loose: fields
      .filter((el) => !off(el) && !(el.tagName === 'INPUT' && off(el.form)))
      .map(
        (el) => el.tagName.toLowerCase() + ' ' + (el.id || el.labels[0]?.firstChild.textContent || el.name)
      )
  }
}

async function probe(browser) {
  const name = 'Felder-' + browser.browserType().name()
  const log = { name, version: browser.version(), actions: [], errors: [], unexpected: [], places: {} }
  const ctx = await browser.newContext(contextOptions())
  // Ohne das erwartete Feld wäre die Ansicht nie erreicht und der Befund wertlos.
  const check = async (p, place, expected) => {
    await p.locator(expected).first().waitFor()
    log.places[place] = await p.evaluate(inspect)
  }
  const dialog = async (p, place, expected) => {
    await check(p, place, '#sheet[open] ' + expected)
    await panel(p, 'cancel')
  }
  try {
    await observe(ctx, log)
    const p = await ctx.newPage()
    await open(p, file)
    for (const k of Object.keys(titles)) {
      if (k !== 'home') await nav(p, k)
      if (['checks', 'history', 'bin'].includes(k)) await check(p, titles[k], 'main select')
      if (!types.includes(k)) continue
      await check(p, titles[k], 'main select')
      await click(p, 'new', k)
      if (k === 'policy') {
        await panel(p, 'template')
        await check(p, 'Vorlage', '#ask[open] select')
        await ask(p, 'deny')
      }
      await dialog(p, titles[k] + ' neu', '#link-kind')
      await p.locator('main .data-row').first().click()
      for (const act of ['edit', 'decide', 'examine']) {
        await sheet(p).locator('h2.record-title').waitFor()
        if (!(await sheet(p).locator(actions(act)).count())) continue
        await panel(p, act)
        await dialog(p, titles[k] + ' ' + act, 'textarea')
      }
      await sheet(p).locator('h2.record-title').waitFor()
      await close(p)
    }
    await nav(p, 'task')
    await click(p, 'switch', 'board')
    await check(p, 'Board', '[data-task-state]')
    await nav(p, 'scope')
    await click(p, 'edit', 'scope')
    await dialog(p, 'Rahmen', 'textarea')
    await click(p, 'search')
    await dialog(p, 'Suche', '[data-filter=global]')
    await nav(p, 'checks')
    await click(p, 'import-csv')
    await dialog(p, 'Prüfliste', 'select')
    await nav(p, 'requests')
    await click(p, 'receive')
    await dialog(p, 'Rücklauf', '[name=file]')
    await click(p, 'issue')
    // Die Fassung zum Unterschreiben enthält alle Felder der einfachen und dazu die eigenen.
    await fill(p, { to: 'Fiktive Stelle', sign: true })
    await p.locator('#link-search').fill('A.8.13')
    await panel(p, 'link')
    await check(p, 'Ausgabe', '#link-search')
    const form = await load(p, () => submit(p))
    const path = join(artifact, name + '-Formular.html')
    await writeFile(path, form.data)
    const q = await ctx.newPage()
    await q.goto(pathToFileURL(path).href)
    await check(q, 'Fragebogen', '#items textarea')
    await q.locator('#draft-open').click()
    await check(q, 'Zwischenstand', '#prompt[open] #file')
    await q.close()
    await click(p, 'areas')
    await panel(p, 'sign')
    await panel(p, 'sign-backup')
    await dialog(p, 'Unterschrift', '[name=signName]')
    await click(p, 'create-area')
    await check(p, 'Eigener Bereich', '#sheet[open] textarea')
    await fill(p, { title: 'Fiktiv', scope: 'Testsystem', owner: 'Leitung QA', pass, repeat: pass })
    await load(p, () => submit(p))
    await click(p, 'areas')
    await panel(p, 'remove-area')
    await check(p, 'Bereich löschen', '#sheet[open] [name=name]')
    // Beide Entscheidungsdialoge hängen vom Beispielbestand ab.
    for (const act of ['decide', 'examine'])
      assert(
        Object.keys(log.places).some((k) => k.endsWith(act)),
        act
      )
    assert.deepEqual(log.errors, [])
    assert.deepEqual(log.unexpected, [])
  } finally {
    await ctx.close()
  }
  const places = Object.entries(log.places)
  const loose = places.flatMap(([place, r]) => r.loose.map((field) => place + ' · ' + field))
  const count = places.reduce((n, [, r]) => n + r.fields, 0)
  console.log(name, places.length, 'Ansichten', count, 'Felder', loose.length, 'ohne Schutz')
  for (const x of loose) console.log('  ' + x)
  if (loose.length) process.exitCode = 1
  return log
}

await begin()
const runs = []
try {
  for (const name of (process.env.QA_BROWSERS || 'chromium,webkit,firefox').split(',')) {
    const browser = await launch(name)
    try {
      runs.push(await probe(browser))
    } finally {
      await browser.close()
    }
  }
  await saveJSON('Felder', { html: digest, runs })
} finally {
  server.closeAllConnections()
  server.close()
}
