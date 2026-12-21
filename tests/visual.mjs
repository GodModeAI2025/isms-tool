import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import {
  begin,
  root,
  file,
  open,
  screen,
  launch,
  server,
  saveJSON,
  exercise,
  contextOptions,
  nav,
  click,
  close,
  heading
} from './driver.mjs'
import { titles, types } from '../src/schema.js'
import assert from 'node:assert/strict'
const axeJS = await readFile(join(root, 'node_modules/axe-core/axe.min.js'), 'utf8')
function inspectLayout() {
  const container = document.querySelector('#sheet[open]') || document.getElementById('root')
  const raw = []
  const shown = (n) =>
    n.offsetWidth &&
    n.offsetHeight &&
    getComputedStyle(n).clipPath === 'none' &&
    getComputedStyle(n).visibility !== 'hidden' &&
    n.getClientRects().length
  const take = (t) => t?.trim().replace(/\s+/g, ' ').slice(0, 40)
  const round = Math.round
  const dims = (r) => [r.x, r.y, r.width, r.height].map(round)
  const buttons = [...container.querySelectorAll('button,a,summary,label,input,select,textarea')].filter(
    shown
  )
  const groups = [
    ...buttons,
    ...container.querySelectorAll(
      'header,.line,.dialog-title,.scroll,.fields,.panel,.card,.table-head,.btn .space-title,.row-title,.picks,.report-preview,.filter-strip,main,.side-nav,footer,.facts,.btn .person,.bottom'
    )
  ]
  for (const el of groups) {
    if (!shown(el)) continue
    const size = el.getBoundingClientRect()
    if (
      el.scrollWidth > el.clientWidth + 3 &&
      el.clientWidth > 5 &&
      !/^(INPUT|TEXTAREA|SELECT|A)$/.test(el.tagName) &&
      !el.closest('.sr')
    )
      raw.push([
        'overflow',
        el.tagName,
        el.className,
        take(el.textContent),
        el.scrollWidth - el.clientWidth
      ])
    if (size.left < -2 || size.right > innerWidth + 2)
      raw.push(['viewport', el.tagName, el.className, take(el.textContent), dims(size)])
  }
  for (const el of buttons.filter((e) => e.tagName === 'BUTTON')) {
    const bounds = el.getBoundingClientRect()
    const t = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
    while (t.nextNode()) {
      const n = t.currentNode
      if (
        !n.nodeValue.trim() ||
        n.parentElement.closest('.sr') ||
        getComputedStyle(n.parentElement).clipPath !== 'none' ||
        n.parentElement.offsetWidth === 0 ||
        getComputedStyle(n.parentElement).textOverflow === 'ellipsis'
      )
        continue
      const r = document.createRange()
      r.selectNodeContents(n)
      for (const rect of r.getClientRects())
        if (
          rect.width > 0 &&
          rect.height > 0 &&
          (rect.left < bounds.left - 2.5 ||
            rect.right > bounds.right + 2.5 ||
            rect.top < bounds.top - 2.5 ||
            rect.bottom > bounds.bottom + 2.5)
        )
          raw.push(['text', el.className, take(n.nodeValue), dims(rect), dims(bounds)])
    }
  }
  const tiny = buttons
    .filter(
      (e) =>
        e.matches('button,a,input:not([type="checkbox"]),select,summary') &&
        e.getBoundingClientRect().width > 0 &&
        (e.getBoundingClientRect().width < 43.8 || e.getBoundingClientRect().height < 43.8)
    )
    .map((e) => [e.className, take(e.textContent), dims(e.getBoundingClientRect()).slice(2)])
  const unlabeled = buttons
    .filter((el) => el.matches('button,a') && !el.getAttribute('aria-label') && !el.textContent.trim())
    .map((el) => el.outerHTML.slice(0, 120))
  const width = Math.max(document.body.scrollWidth, document.documentElement.scrollWidth)
  return { width, issues: raw.slice(0, 20), targets: buttons.length, small: tiny.slice(0, 8), unlabeled }
}
const runAxe = async (p) =>
  await p.evaluate(async () => {
    const options = {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
      resultTypes: ['violations', 'incomplete']
    }
    const r = await axe.run(document, options)
    const describe = (i) => [
      i.id,
      i.impact,
      i.nodes.length,
      i.nodes.slice(0, 3).map((n) => [n.target.join(','), n.failureSummary?.slice(0, 184)])
    ]
    // Die fraglichen Stellen werden mit ihren berechneten CSS-Farben nachgemessen.
    // Hinter der transparenten Fußleiste prüfen wir die beiden extremen Hintergründe.
    const rgb = (s) => s.match(/[\d.]+/g).map(Number)
    const luminance = (rgb) => {
      const [red, green, blue] = rgb
        .map((x) => x / 255)
        .map((t) => (t <= 0.04045 ? t / 12.92 : ((t + 0.055) / 1.055) ** 2.4))
      return red * 0.2126 + green * 0.7152 + blue * 0.0722
    }
    const ratio = (l, h) => (Math.max(l, h) + 0.05) / (Math.min(l, h) + 0.05)
    const vision = (el) => {
      if (!el) return 'Unbekannt'
      const scrolls = []
      for (let x = el.parentElement; x; x = x.parentElement)
        if (x.scrollHeight > x.clientHeight) scrolls.push([x, x.scrollTop])
      el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' })
      const range = document.createRange()
      range.selectNodeContents(el)
      const r = el.matches('select')
        ? el.getBoundingClientRect()
        : [...range.getClientRects()].filter((r) => r.width > 0 && r.height > 0)[0] ||
          el.getBoundingClientRect()
      const top = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2)
      const modal = document.querySelector('dialog:modal')
      const behind = modal && !modal.contains(el)
      const hit = behind
        ? top && modal.contains(top)
          ? 'Durch modalen Dialog gesperrt'
          : 'Durchgriff'
        : el.contains(top) || top?.contains(el)
          ? 'OK'
          : top?.tagName + '.' + top?.className
      for (const [x, y] of scrolls) x.scrollTop = y
      return hit
    }
    const review = r.incomplete
      .filter((i) => i.id === 'color-contrast')
      .flatMap((i) =>
        i.nodes.map((n) => {
          const node = document.querySelector(n.target[0])
          const layers = []
          let el = node
          while (el) {
            const s = getComputedStyle(el)
            if (
              el === node ||
              s.backgroundColor !== 'rgba(0, 0, 0, 0)' ||
              s.opacity !== '1' ||
              s.backgroundImage !== 'none'
            ) {
              layers.push([el.tagName, s.color, s.backgroundColor, s.opacity, s.backgroundImage !== 'none'])
            }
            if (s.backgroundColor.startsWith('rgb(') && s.opacity === '1') break
            el = el.parentElement
          }
          const bg = layers.find((l) => rgb(l[2])[3] !== 0)
          const valid =
            layers.length &&
            bg &&
            layers.every((x) => x[3] === '1' && (!x[4] || x[0] === 'SELECT')) &&
            rgb(layers[0][1]).length === 3
          let min = 0
          if (valid) {
            const c = rgb(bg[2]),
              a = c[3] ?? 1,
              v = luminance(rgb(layers[0][1]))
            const [lo, hi] = [0, 255].map((floor) =>
              luminance(c.slice(0, 3).map((x) => x * a + floor * (1 - a)))
            )
            min = v >= lo && v <= hi ? 1 : Math.min(ratio(v, lo), ratio(v, hi))
          }
          return {
            target: n.target[0],
            reason: n.any[0]?.message || n.failureSummary?.slice(0, 175),
            layers,
            min: Math.floor(min * 1000) / 1000,
            hit: vision(node)
          }
        })
      )
    return {
      review,
      n: r.passes.length,
      violations: r.violations.map(describe),
      incomplete: r.incomplete.map((i) => [i.id, i.nodes.length])
    }
  })
function palette() {
  function pixel(c) {
    const rgb = c
      .match(/[\d.]+/g)
      .slice(0, 3)
      .map(Number)
    const [r, g, b] = rgb
      .map((t) => t / 255)
      .map((t) => (t <= 0.04045 ? t / 12.92 : ((t + 0.055) / 1.055) ** 2.4))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  function color(v) {
    const el = document.createElement('span')
    el.style.color = 'var(--' + v + ')'
    document.body.append(el)
    const result = getComputedStyle(el).color
    el.remove()
    return result
  }
  const pairs = []
  for (const key of ['ink', 'body', 'muted', 'faint', 'ink-brand', 'red', 'success'])
    for (const back of ['card', 'paper', 'wash', 'nav']) pairs.push([key, back])
  pairs.push(
    ['ink-brand', 'active'],
    ['ink-brand', 'tint'],
    ['blue', 'blue-bg'],
    ['amber', 'amber-bg'],
    ['red', 'red-bg'],
    ['success', 'success-bg'],
    ['g1', 'grid-low'],
    ['g2', 'grid-mid'],
    ['g3', 'grid-high'],
    ['g4', 'grid-critical'],
    ['white', 'brand'],
    ['white', 'accent-hover'],
    ['white', 'danger']
  )
  return pairs.map(([key, back]) => {
    const a = key === 'white' ? 'rgb(255,255,255)' : color(key),
      b = color(back)
    const min = Math.min(pixel(a), pixel(b)),
      max = Math.max(pixel(a), pixel(b))
    return { key, back, a, b, contrast: +((max + 0.05) / (min + 0.05)).toFixed(3) }
  })
}
const viewports = (process.env.QA_WIDTHS || '320,390,768,820,1024,1440,390z,1440d').split(',')
await begin()
try {
  for (const name of (process.env.QA_BROWSERS || 'chromium,webkit').split(',')) {
    const browser = await launch(name)
    try {
      for (const setup of viewports) {
        const w = parseInt(setup),
          touch = w <= 820,
          h = w === 320 ? 690 : w <= 390 ? 844 : w <= 820 ? 995 : 1000,
          scheme = setup.includes('d') || w === 320 || w === 820 ? 'dark' : 'light'
        const key = name + '-' + setup
        const axe = name === 'chromium' && ['320', '1440'].includes(setup) && !process.env.QA_NOAXE
        await exercise(
          browser,
          key,
          'Layout',
          async (p, c, note) => {
            await open(p, file)
            if (setup.endsWith('z'))
              await p.evaluate(() => (document.documentElement.style.fontSize = '135%'))
            if (axe) await p.evaluate(axeJS)
            const problems = [],
              violations = [],
              tiny = []
            async function check(what, photo = false, full = false) {
              // Ansicht erst nach kompletter Umschaltung und im richtigen Vordergrund messen.
              const popup = /^(new-|details-|preview$|search$|areas$|help$|browser$)/.test(what)
              await p.locator('#sheet:modal').waitFor({ state: popup ? 'visible' : 'hidden' })
              await p.locator('body[aria-busy=true]').waitFor({ state: 'hidden' })
              if (Object.hasOwn(titles, what)) {
                assert.equal(await p.locator('.sidebar [aria-current=page]').getAttribute('data-id'), what)
                assert.equal(await p.locator('main h1').innerText(), titles[what])
              }
              if (what === 'heat') await p.locator('.matrix-pair').waitFor()
              if (what === 'board') await p.locator('.board').waitFor()
              if (what.startsWith('details-')) await p.locator('#sheet h2.record-title').waitFor()
              const l = await p.evaluate(inspectLayout)
              l.view = await p.locator(popup ? '#sheet-title' : 'main h1').innerText()
              if (l.width > w + 1 || l.issues.length || l.unlabeled.length)
                problems.push([what, l.width, l.issues.slice(0, 4), l.unlabeled])
              if (touch && l.small.length) tiny.push([what, l.small])
              if (photo) await screen(p, key + '-' + what, { fullPage: full })
              const a = axe ? await runAxe(p) : null
              if (a?.violations.length) violations.push([what, a.violations])
              for (const x of a?.review || [])
                if (x.min < 4.5 || !['OK', 'Durch modalen Dialog gesperrt'].includes(x.hit))
                  violations.push([what, [[x.target, x.min, x.hit]]])
              note(what, { ...l, axe: a })
            }
            await check('home', true, true)
            const contrast = await p.evaluate(palette)
            await saveJSON(key + '-colors', contrast)
            for (const k of Object.keys(titles).filter((k) => k !== 'home')) {
              await nav(p, k)
              await check(k, ['risk', 'control'].includes(k))
              if (k === 'risk') {
                await click(p, 'switch', 'grid')
                await check('heat')
                await click(p, 'switch', 'list')
              }
              if (k === 'task') {
                await click(p, 'switch', 'board')
                await check('board', true)
                await click(p, 'switch', 'list')
              }
              if (types.includes(k)) {
                await click(p, 'new', k)
                await check('new-' + k, k === 'risk')
                await close(p)
                await p.locator('.data-row').first().click()
                await check('details-' + k, k === 'control')
                await close(p)
              }
              if (k === 'reports') {
                await click(p, 'preview', 'summary')
                await heading(p, 'Lagebericht')
                const cover = await p.evaluate(() => {
                  const modal = document.querySelector('#sheet:modal')
                  const back = [...document.querySelectorAll('.bottom button, .sidebar button')].filter(
                    (n) => {
                      const r = n.getBoundingClientRect()
                      return (
                        r.width > 0 &&
                        r.height > 0 &&
                        r.y + r.height / 2 < innerHeight &&
                        r.y + r.height / 2 > 0 &&
                        r.x + r.width / 2 > 0 &&
                        r.x + r.width / 2 < innerWidth
                      )
                    }
                  )
                  return {
                    count: back.length,
                    blocked: back.filter((n) => {
                      const r = n.getBoundingClientRect()
                      const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)
                      n.focus({ preventScroll: true })
                      return hit && modal?.contains(hit) && document.activeElement !== n
                    }).length
                  }
                })
                assert(cover.count > 0 && cover.count === cover.blocked, JSON.stringify(cover))
                await p.keyboard.press(name === 'webkit' ? 'Alt+Tab' : 'Tab')
                assert(
                  await p.evaluate(() =>
                    document.querySelector('#sheet:modal').contains(document.activeElement)
                  )
                )
                await check('preview')
                await saveJSON(key + '-modal', cover)
                await close(p)
              }
            }
            await click(p, 'search')
            await check('search')
            await close(p)
            await click(p, 'areas')
            await heading(p, 'Arbeitsbereiche')
            await check('areas')
            await close(p)
            await click(p, 'help')
            await check('help')
            await close(p)
            await click(p, 'browser')
            await heading(p, 'Browser testen')
            await check('browser')
            await close(p)
            await saveJSON(key + '-summary', {
              problems,
              tiny,
              violations,
              contrast: contrast.filter((x) => x.contrast < 4.5)
            })
            assert.deepEqual(problems, [])
            assert.deepEqual(violations, [])
            assert.deepEqual(
              contrast.filter((x) => x.contrast < 4.5),
              []
            )
            if (touch) assert.deepEqual(tiny, [])
          },
          contextOptions(w, h, scheme, touch)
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
