// Breite Touchgeräte und Fensterwechsel sind vom bisherigen schmalen Mobilprofil unabhängig.
import assert from 'node:assert/strict'
import {
  begin,
  close,
  contextOptions,
  digest,
  file,
  heading,
  http,
  launch,
  observe,
  open,
  saveJSON,
  screen,
  server,
  sheet
} from './driver.mjs'

// Den gemeldeten Fehler zuerst prüfen, dann die Übergänge der Kopfzeile.
const widths = [1024, 320, 390, 820, 950, 951, 1075, 1076, 1250, 1366, 1440]

function measure(scale) {
  document.documentElement.style.fontSize = scale + '%'
  const button = document.querySelector('.global-search')
  const box = button.getBoundingClientRect()
  const right = document.querySelector('.top-right').getBoundingClientRect()
  const bar = document.querySelector('.top').getBoundingClientRect()
  function parts(node, bounds) {
    const range = document.createRange()
    range.selectNodeContents(node)
    const rects = [...range.getClientRects()].filter((r) => r.width > 0)
    return {
      lines: new Set(rects.map((r) => Math.round(r.y))).size,
      inside: rects.every(
        (r) =>
          r.left >= bounds.left - 1 &&
          r.right <= bounds.right + 1 &&
          r.top >= bounds.top - 1 &&
          r.bottom <= bounds.bottom + 1
      )
    }
  }
  // Die Schrifthöhe kann die Zeilenbox überragen. Entscheidend sind die sichtbaren Kanten
  // der Kopfzeile und der Abstand zur Suche bzw. zur Bereichswahl.
  const mobile = innerWidth <= 950
  const brand = document.querySelector(mobile ? '.top .brand' : '.sidebar .brand')
  const sidebar = document.querySelector('.sidebar').getBoundingClientRect()
  const brandBox = mobile
    ? { left: bar.left, right: box.left, top: bar.top, bottom: bar.bottom }
    : {
        left: sidebar.left,
        right: sidebar.right,
        top: sidebar.top,
        bottom: document.querySelector('.side-head .space').getBoundingClientRect().top
      }
  return {
    width: innerWidth,
    scale,
    touch: matchMedia('(pointer: coarse)').matches,
    size: [box.width, box.height],
    label: parts(button.querySelector('span'), box),
    shortcut: parts(button.querySelector('kbd'), box),
    brand: parts(brand.querySelector('span'), brandBox),
    bar: bar.height,
    spill: button.scrollWidth - button.clientWidth,
    free: right.left - box.right,
    clickable: button.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2))
  }
}

async function probe(browser, touch, url) {
  const name = [
    browser.browserType().name(),
    touch ? 'touch' : 'mouse',
    url === file ? 'file' : 'http'
  ].join('-')
  const log = { name, version: browser.version(), actions: [], errors: [], unexpected: [], samples: [] }
  const ctx = await browser.newContext(contextOptions(1024, 840, url === file ? 'light' : 'dark', touch))
  try {
    await observe(ctx, log)
    const p = await ctx.newPage()
    await open(p, url)
    await p.evaluate(() => document.fonts.ready)
    const search = p.getByRole('button', { name: /^Durchsuchen/ })
    const input = sheet(p).locator('input[data-filter=global]')
    const activate = (el) => (touch ? el.tap() : el.click())
    for (const width of widths) {
      await p.setViewportSize({ width, height: width < 600 ? 760 : 880 })
      for (const scale of [100, 135, 200]) {
        const d = await p.evaluate(measure, scale)
        log.samples.push(d)
        const where = name + ' ' + JSON.stringify(d)
        assert.equal(d.touch, touch, where)
        assert.ok(d.label.lines <= 1 && d.shortcut.lines <= d.label.lines, where)
        assert.ok(d.brand.inside && d.brand.lines >= 1 && d.brand.lines <= 2, where)
        assert.ok(d.label.inside && d.shortcut.inside && d.spill <= 1 && d.free >= -1 && d.clickable, where)
        assert.ok(d.size[1] <= 56 && d.bar <= 90, where)
        if (touch)
          assert.ok(
            d.size.every((n) => n >= 44),
            where
          )
        if (width <= 950) assert.equal(d.label.lines, 0, where)
        if (width > 950 && scale === 100) {
          assert.equal(d.label.lines, 1, where)
          assert.equal(d.shortcut.lines, 1, where)
          assert.ok(d.bar <= 64, where)
        }
      }
    }
    await p.evaluate(() => document.documentElement.style.removeProperty('font-size'))
    for (const [width, height] of [
      [820, 1180],
      [1024, 768],
      [951, 810]
    ]) {
      await p.setViewportSize({ width, height })
      if (touch && url === file && width === 1024)
        await screen(p, 'Suche-' + name, { clip: { x: 0, y: 0, width, height: 320 } })
      await activate(search)
      await heading(p, 'Durchsuchen')
      await input.fill('Supporteingang')
      await activate(
        sheet(p).locator('#search-results .line').filter({ hasText: 'Supporteingang' }).first()
      )
      await sheet(p).locator('h2.record-title').filter({ hasText: 'Supporteingang' }).waitFor()
      await close(p)
    }
    for (const key of ['Meta+k', 'Control+k']) {
      await p.keyboard.press(key)
      await heading(p, 'Durchsuchen')
      await p.locator('#sheet input[data-filter=global]:focus').waitFor()
      await p.keyboard.press('Escape')
      await sheet(p).waitFor({ state: 'hidden' })
    }
    await activate(p.locator('.top [data-act=sidebar]'))
    await p.locator('.app.thin').waitFor()
    await activate(search)
    await heading(p, 'Durchsuchen')
    await close(p)
    assert.deepEqual(log.errors, [])
    assert.deepEqual(log.unexpected, [])
    console.log(name, log.samples.length, 'Messungen und Suche bestanden')
    return log
  } finally {
    await ctx.close()
  }
}

await begin()
const runs = []
try {
  for (const name of (process.env.QA_BROWSERS || 'chromium,webkit,firefox').split(',')) {
    const browser = await launch(name)
    try {
      for (const url of [file, http])
        for (const touch of [true, false]) runs.push(await probe(browser, touch, url))
    } finally {
      await browser.close()
    }
  }
  await saveJSON('Suche', { html: digest, runs })
} finally {
  server.close()
}
