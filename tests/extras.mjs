import { execFileSync } from 'node:child_process'
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

import {
  begin,
  file,
  http,
  open,
  launch,
  server,
  exercise,
  contextOptions,
  nav,
  sheet,
  panel,
  submit,
  click,
  fill,
  close,
  heading,
  ask,
  load,
  artifact,
  hash
} from './driver.mjs'
import { sections } from '../src/report.js'

import assert from 'node:assert/strict'
const pass = 'FIKTIVE-Testeingabe-KEINE-NUTZERDATEN'
async function webmcp(p, c, note, url) {
  await open(p, url)
  const tools = async () =>
    await p.evaluate(async () => (await document.modelContext.getTools()).map((t) => t.name))
  const call = async () =>
    p.evaluate(async () => {
      const api = document.modelContext
      const tool = (await api.getTools()).find((t) => t.name === 'isms_overview')
      const result = await api.executeTool(tool, {})
      return { readOnly: tool.annotations.readOnlyHint, data: JSON.parse(result) }
    })
  assert.deepEqual(await tools(), [])
  await click(p, 'browser')
  await panel(p, 'mcp')
  await ask(p, 'deny')
  assert.deepEqual(await tools(), [])
  await panel(p, 'mcp')
  await ask(p)
  await p.locator('[data-act=mcp]').filter({ hasText: 'beenden' }).waitFor()
  const first = await call()
  assert.equal(first.readOnly, true)
  assert.deepEqual(JSON.parse(first.data.content[0].text), {
    risiken: 8,
    offeneMassnahmen: 7,
    anwendbareKontrollen: 47,
    wirksameKontrollen: 29
  })
  assert(!JSON.stringify(first).includes('Digitaler Betrieb'))
  note(
    'WebMCP freiwillig, nach Abbruch kein Tool, nach Freigabe ausschließlich vier Zahlen aus der Demo',
    first
  )
  await panel(p, 'mcp')
  await p.locator('[data-act=mcp]').filter({ hasText: 'freigeben' }).waitFor()
  assert.deepEqual(await tools(), [])
  await panel(p, 'mcp')
  await ask(p)
  await p.locator('[data-act=mcp]').filter({ hasText: 'beenden' }).waitFor()
  await close(p)
  await click(p, 'create-area')
  await fill(p, {
    title: 'Fiktives QA-Team',
    owner: 'Fiktive Leitung',
    scope: 'Testsystem',
    pass,
    repeat: pass
  })
  await load(p, () => submit(p))
  assert.deepEqual(await tools(), [])
  await click(p, 'browser')
  await panel(p, 'mcp')
  await ask(p)
  await p.locator('[data-act=mcp]').filter({ hasText: 'beenden' }).waitFor()
  const result = await call()
  assert.deepEqual(JSON.parse(result.data.content[0].text), {
    risiken: 0,
    offeneMassnahmen: 0,
    anwendbareKontrollen: 0,
    wirksameKontrollen: 0
  })
  await close(p)
  await click(p, 'lock')
  assert.deepEqual(await tools(), [])
  note('Abschalten, Wechsel und Sperren beenden die Freigabe', result)
}
async function pdf(p, c, note) {
  await open(p, file)
  await nav(p, 'reports')
  // Druckinhalt am Übergang zum Systemdialog abnehmen, anschließend von Chromium setzen lassen.
  await p.evaluate(() => {
    window.print = () => (window.forPrint = document.getElementById('printout').innerHTML)
  })
  for (const [code, [title]] of Object.entries(sections)) {
    await click(p, 'preview', code)
    await heading(p, title)
    const doc = await load(p, () => panel(p, 'save-report'))
    const savedPath = join(artifact, code + '-report.html')
    await writeFile(savedPath, doc.data)
    const child = await c.newPage()
    await child.goto(pathToFileURL(savedPath).href)
    assert.equal(await child.locator('h1').innerText(), title)
    const count = await child.locator('article').count()
    await child.close()
    await p.evaluate(() => delete window.forPrint)
    await panel(p, 'print')
    await p.waitForFunction(() => window.forPrint)
    await p.evaluate(() => {
      document.getElementById('printout').innerHTML = window.forPrint
    })
    const path = join(artifact, code + '.pdf')
    const data = await p.pdf({ path, format: 'A4', printBackground: true, preferCSSPageSize: true })
    const text = execFileSync('pdftotext', ['-layout', path, '-'], { encoding: 'utf8' })
    const list = text.split('\f').filter((t) => t.trim())
    assert(text.replace(/\s+/g, ' ').includes(title))
    assert(text.includes('Digitaler Betrieb'))
    assert(text.includes('Lokale Arbeitsfassung'))
    assert(
      !text.includes('HTML speichern') &&
        !text.includes('Eigener Bereich') &&
        !text.includes('Schließen') &&
        !text.includes('Drucken / PDF')
    )
    if (code === 'soa') {
      assert.equal(count, 93)
      assert.equal([...text.matchAll(/^\s*A\.[5678]\.\d+ · /gm)].length, 93)
      assert(text.includes('A.8.34'))
    }
    if (code === 'treatment') assert.equal(count, 8)
    if (code === 'audits') assert(text.includes('Zwei Konten'))
    note(title, {
      html: doc.name,
      articles: count,
      pages: list.length,
      pdf: hash(data),
      chars: text.length
    })
    await p.evaluate(() => document.getElementById('printout').replaceChildren())
    await close(p)
  }
}
async function mobile(p, c, note) {
  await open(p, file)
  const tap = async (sel, context = p) =>
    context
      .locator(sel + ':visible')
      .first()
      .tap()
  await tap('button.cell')
  await p.locator('.data-row').first().waitFor()
  await tap('.filter-toggle')
  await p.locator('[data-filter=which]').selectOption('high')
  assert.equal(await p.locator('.data-row').count(), 3)
  await tap('[data-act=reset]')
  await tap('.data-row')
  await tap('#sheet [data-act=edit]')
  await fill(p, { note: 'Berührung QA' })
  await tap('#sheet [type=submit]')
  await p.locator('.facts').filter({ hasText: 'Berührung QA' }).waitFor()
  await tap('#sheet [data-act=cancel]')
  await tap('.bottom [data-id=task]')
  await tap('[data-id=board]')
  const ticket = p.locator('.ticket').filter({ hasText: 'Schulung aktualisieren' })
  await ticket.locator('select').selectOption('In Arbeit')
  await p.locator('[data-lane="1"] .ticket').filter({ hasText: 'Schulung aktualisieren' }).waitFor()
  await tap('.bottom [data-act=more]')
  await tap('#sheet [data-id=reports]')
  await tap('[data-act=preview][data-id=soa]')
  const doc = await load(p, () => tap('#sheet [data-act=save-report]'))
  assert(doc.text().includes('A.8.34'))
  await tap('#sheet [data-act=cancel]')
  await tap('.bottom [data-id=risk]')
  await tap('.filter-toggle')
  const csv = await load(p, () => tap('[data-act=csv]'))
  assert(csv.text().includes('Berührung QA'))
  await p.reload()
  await tap('.bottom [data-id=risk]')
  await tap('.data-row')
  await p.locator('.facts').filter({ hasText: 'Berührung QA' }).waitFor()
  note('Touch, Matrix, Filter, geändertes Risiko, Board, SoA-HTML, CSV und Neuladen', doc.name)
}
async function drag(p, c, note) {
  await open(p, http)
  await nav(p, 'task')
  await click(p, 'switch', 'board')
  const scene = () =>
    p.evaluate(() =>
      Object.fromEntries(
        Array.from(document.querySelectorAll('.ticket')).map((t) => [
          t.querySelector('.fine').textContent,
          t.closest('[data-lane]').dataset.lane
        ])
      )
    )
  const before = await scene()
  await p.evaluate(() => {
    window.dragTrace = []
    for (const k of ['mousedown', 'dragstart', 'drop'])
      document.addEventListener(k, (e) =>
        window.dragTrace.push({
          action: k,
          item: e.target.closest('.ticket')?.querySelector('.fine')?.textContent,
          lane: e.target.closest('[data-lane]')?.dataset.lane,
          y: Math.round(scrollY)
        })
      )
  })
  const item = p.locator('.ticket').filter({ hasText: 'Schulung aktualisieren' })
  await item.dragTo(p.locator('[data-lane="1"]'))
  await p.locator('[data-lane="1"] .ticket').filter({ hasText: 'Schulung aktualisieren' }).waitFor()
  assert.deepEqual(await scene(), { ...before, 'M-006': '1' })
  await item.dragTo(p.locator('[data-lane="3"]'))
  await p.locator('#toast').filter({ hasText: 'Zuerst ein Ergebnis' }).waitFor()
  await p.locator('[data-lane="1"] .ticket').filter({ hasText: 'Schulung aktualisieren' }).waitFor()
  await item.dragTo(p.locator('[data-lane="2"]'))
  await heading(p, 'Maßnahme bearbeiten')
  await fill(p, { result: 'Schulung im Testbetrieb' })
  await submit(p)
  await p.locator('.record-title').filter({ hasText: 'Schulung aktualisieren' }).waitFor()
  await close(p)
  await item.dragTo(p.locator('[data-lane="3"]'))
  await heading(p, 'Abschluss prüfen')
  await fill(p, { actor: 'Stelle QA', text: 'Fiktive Übung' })
  await submit(p)
  await p.locator('.decision').filter({ hasText: 'Erledigt' }).waitFor()
  await close(p)
  assert.equal(await item.count(), 2)
  note('Start und Ziel der echten Eingabefolge', await p.evaluate(() => window.dragTrace))
  await p.reload()
  await nav(p, 'task')
  await click(p, 'switch', 'board')
  const final = await scene()
  assert.deepEqual(final, { ...before, 'M-006': '3', 'M-009': '0' })
  note('Ziehen einschließlich Sperre, Ergebnis, Nachbarkarten und Nachfolger nach Reload', {
    before,
    final
  })
}
async function scrollReports(p, c, note) {
  await open(p, file)
  const narrow = p.viewportSize().width < 500
  const tab = ctxName(p) === 'webkit' ? 'Alt+Tab' : 'Tab'
  await nav(p, 'reports')
  for (const [id, [title]] of Object.entries(sections)) {
    const trigger = p.locator('main [data-act="preview"][data-id="' + id + '"]')
    await trigger.focus()
    await p.keyboard.press('Enter')
    await heading(p, title)
    const sel = '#sheet:modal .scroll'
    const seen = []
    for (let i = 0; i < 5; i++) {
      await p.keyboard.press(tab)
      const focus = await p.evaluate((sel) => {
        const el = document.activeElement
        return {
          ok: el.matches(sel),
          what: el.dataset.act || el.id || el.className,
          outline: getComputedStyle(el).outlineWidth
        }
      }, sel)
      seen.push(focus)
      if (focus.ok) break
    }
    const here = seen.at(-1)
    assert(here.ok && parseFloat(here.outline) >= 2, JSON.stringify(seen))
    const dim = await p
      .locator(sel)
      .evaluate((el) => ({ h: el.scrollHeight, ch: el.clientHeight, x: el.scrollWidth - el.clientWidth }))
    assert(dim.x <= 1, JSON.stringify(dim))
    const max = dim.h - dim.ch
    assert(max > 0 || !narrow, JSON.stringify(dim))
    let page = 0,
      end = 0
    if (max > 0) {
      await p.keyboard.press('PageDown')
      await p.waitForFunction(() => document.querySelector('#sheet .scroll').scrollTop > 0)
      page = await p.locator(sel).evaluate((el) => el.scrollTop)
      await p.keyboard.press('End')
      await p.waitForFunction((max) => document.querySelector('#sheet .scroll').scrollTop >= max - 2, max)
      end = await p.locator(sel).evaluate((el) => el.scrollTop)
      await p.keyboard.press('Home')
      await p.waitForFunction(() => document.querySelector('#sheet .scroll').scrollTop < 1)
      for (const key of ['PageDown', 'PageUp', 'End', 'Home', 'End', 'Home']) {
        await p.keyboard.press(key)
        const n = await p.locator(sel).evaluate((el) => el.scrollTop)
        assert(
          key === 'PageDown' ? n > 0 : key === 'End' ? Math.abs(max - n) < 2 : n < 1,
          title + ' ' + key + ' ' + n
        )
      }
    }
    await p.keyboard.press('Escape')
    await sheet(p).waitFor({ state: 'hidden' })
    assert(await trigger.evaluate((n) => n === document.activeElement))
    note(title + ' · Scrollbereich und Fokusrückkehr', { seen, dim, page, end })
  }
}
const ctxName = (p) => p.context().browser().browserType().name()
async function keyboard(p, c, note) {
  await open(p, file)
  await p.keyboard.press('Control+k')
  await heading(p, 'Durchsuchen')
  await p.keyboard.type('Archiv')
  const tab = ctxName(p) === 'webkit' ? 'Alt+Tab' : 'Tab'
  await p.keyboard.press(tab)
  await p.keyboard.press('Enter')
  await heading(p, 'Asset')
  await p.keyboard.press('Escape')
  await sheet(p).waitFor({ state: 'hidden' })
  await p.locator('.side-nav [data-id=asset]').focus()
  await p.keyboard.press('Enter')
  await p.locator('main [data-act=new]').focus()
  await p.keyboard.press('Space')
  await heading(p, 'Asset anlegen')
  const targets = []
  for (let j = 0; j < 4; j++) {
    await p.keyboard.press(tab)
    const focus = await p.evaluate(() => {
      const a = document.activeElement
      return a.id || a.name || a.dataset.act || a.tagName
    })
    targets.push(focus)
    if (focus === 'input-title') break
  }
  const name = await p.evaluate(() => document.activeElement?.name)
  assert.equal(name, 'title')
  await p.keyboard.type('Tastaturprobe')
  await p.keyboard.press('Enter')
  await p.locator('.record-title').filter({ hasText: 'Tastaturprobe' }).waitFor()
  await p.keyboard.press('Escape')
  await sheet(p).waitFor({ state: 'hidden' })
  assert.equal(await p.evaluate(() => document.activeElement.dataset.act), 'new')
  note('Suche, Navigation, Anlage und Fokusrückkehr per Tastatur', targets)
}
await begin()
const selected = (key, fallback) => (process.env[key] || fallback).split(',')
try {
  for (const name of selected('QA_BROWSERS', 'chromium,webkit,firefox')) {
    const browser = await launch(name)
    try {
      for (const [key, fn] of Object.entries({ pdf, drag, mobile, keyboard, scrollReports })) {
        if (!selected('QA_EXTRA', 'pdf,drag,mobile,keyboard,scrollReports,mcp').includes(key)) continue
        if (key === 'pdf' && name !== 'chromium') continue
        if (key === 'scrollReports') {
          for (const w of [320, 1440])
            await exercise(
              browser,
              name + '-berichte-' + w,
              'Blättern',
              fn,
              contextOptions(w, w === 320 ? 690 : 960, w === 320 ? 'dark' : 'light')
            )
        } else if (key === 'mobile') {
          if (name === 'firefox') continue
          for (const w of [320, 390])
            await exercise(
              browser,
              name + '-touch-' + w,
              'Touch',
              fn,
              contextOptions(w, 800, w === 320 ? 'dark' : 'light', true)
            )
        } else await exercise(browser, name + '-' + key, key, fn)
      }
    } finally {
      await browser.close()
    }
  }
  if (selected('QA_EXTRA', 'mcp').includes('mcp')) {
    const browser = await launch('chromium', { args: ['--enable-features=WebMCP'] })
    try {
      for (const url of [file, http])
        await exercise(
          browser,
          'chromium-mcp-' + (url === file ? 'file' : 'http'),
          'WebMCP-Flag',
          (p, c, n) => webmcp(p, c, n, url)
        )
    } finally {
      await browser.close()
    }
  }
} finally {
  server.closeAllConnections()
  server.close()
}
