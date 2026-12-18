import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import puppeteer from 'puppeteer-core'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const feihuaLines = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/games/feihua.json'), 'utf8'))
const base = (process.argv.find(arg => arg.startsWith('--url=')) || '--url=http://127.0.0.1:4173').slice(6).replace(/\/$/, '')
const chrome = [
  process.env.CHROME_PATH,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/google-chrome-stable',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser'
].filter(Boolean).find(file => fs.existsSync(file))
if (!chrome) throw new Error('找不到 Chrome/Edge')
const browser = await puppeteer.launch({ executablePath: chrome, headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage'] })
const problems = []
const wait = ms => new Promise(resolve => setTimeout(resolve, ms))

async function shellCheck(page, width, label, errors) {
  const shell = await page.evaluate(() => ({
    title: document.title,
    canonical: document.querySelector('link[rel="canonical"]')?.href || '',
    nav: [...document.querySelectorAll('.dc-nav')].filter(e => getComputedStyle(e).display !== 'none').length,
    foot: [...document.querySelectorAll('.dc-foot')].filter(e => getComputedStyle(e).display !== 'none').length,
    tabs: [...document.querySelectorAll('.dc-tab')].filter(e => getComputedStyle(e).display !== 'none').length,
    overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    play: [...document.querySelectorAll('a')].some(a => a.href === 'https://play.diuci.com/')
  }))
  if (shell.nav !== 1 || shell.foot !== 1 || !shell.play || shell.overflow) problems.push(`${width}px ${label} 外壳失败 ${JSON.stringify(shell)}`)
  if (width <= 768 && shell.tabs !== 5) problems.push(`${width}px ${label} 底栏不是五格`)
  if (!shell.canonical.startsWith('https://play.diuci.com/')) problems.push(`${width}px ${label} canonical 缺失`)
  if (errors.length) problems.push(`${width}px ${label} 页面错误 ${errors.join(';')}`)
}

const GAMES = [
  { id: 'chengyu', name: '成语接龙', rounds: 8 },
  { id: 'xiehouyu', name: '歇后语配对', rounds: 8 },
  { id: 'duilian', name: '对联拼配', rounds: 8 },
  { id: 'chaizi', name: '拆字合体', rounds: 8 },
  { id: 'jieju', name: '诗词接句', rounds: 8 },
  { id: 'cuozi', name: '成语找错字', rounds: 8 },
  { id: 'pianpang', name: '偏旁拼字', rounds: 8 }
]

try {
  for (const width of [1180, 820, 390, 375]) {
    const page = await browser.newPage()
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.setViewport({ width, height: 900 })
    await page.goto(base + '/', { waitUntil: 'networkidle0' })
    const home = await page.evaluate(() => ({
      hubLinks: ['/lost-moon/', '/feihua/', '/chengyu/', '/xiehouyu/', '/duilian/', '/chaizi/', '/jieju/', '/cuozi/', '/pianpang/'].filter(href => document.querySelector(`a[href="${href}"]`))
    }))
    if (home.hubLinks.length !== 9) problems.push(`${width}px 游戏大厅缺少入口：${home.hubLinks.join(',')}`)
    await shellCheck(page, width, '游戏大厅', errors)
    await page.goto(base + '/lost-moon/', { waitUntil: 'networkidle0' })
    await shellCheck(page, width, '遗失月冕', errors)
    const frame = page.frames().find(item => item.url().includes('/games/lost-moon/game.html'))
    if (!frame) { problems.push(`${width}px 游戏 iframe 未加载`); await page.close(); continue }
    await frame.waitForSelector('#btn-start')
    await frame.evaluate(() => document.querySelector('#btn-start').click())
    await wait(500)
    const box = await frame.$eval('#game', el => el.getBoundingClientRect().toJSON())
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.mouse.down()
    await wait(350)
    await page.mouse.up()
    const game = await frame.evaluate(() => ({ state: G.state, glyphs: G.bullets.filter(b => b.team === 'player' && b.glyph).length }))
    if (game.state !== 'playing' || game.glyphs < 1) problems.push(`${width}px 游戏未进入甲骨字弹战斗 ${JSON.stringify(game)}`)
    if (errors.length) problems.push(`${width}px 页面错误 ${errors.join(';')}`)
    await page.close()
  }

  for (const width of [1180, 390]) {
    // 飞花令：每日令字默写（输入、Enter 提交、提示、重复拒绝、结算与本地存储）
    {
      const page = await browser.newPage()
      const errors = []
      page.on('pageerror', error => errors.push(error.message))
      await page.setViewport({ width, height: 900 })
      await page.evaluateOnNewDocument(() => localStorage.clear())
      await page.goto(`${base}/feihua/`, { waitUntil: 'networkidle0' })
      await shellCheck(page, width, '飞花令', errors)
      await page.waitForSelector('[data-action="start"]')
      const idle = await page.evaluate(() => ({
        shell: !!document.querySelector('.feihua-board'),
        hero: document.querySelector('.game-top h1')?.textContent?.trim() || '',
        desc: document.querySelector('meta[name="description"]')?.content || '',
        jsonld: [...document.querySelectorAll('script[type="application/ld+json"]')].length,
        text: document.querySelector('.feihua-start')?.textContent || ''
      }))
      if (!idle.shell || !idle.hero || !idle.desc || idle.jsonld < 1 || !/今日令字/.test(idle.text)) problems.push(`${width}px 飞花令 文案/SEO 结构不完整 ${JSON.stringify(idle)}`)
      await page.evaluate(() => document.querySelector('[data-action="start"]').click())
      await page.waitForSelector('[data-feihua-input]')
      const char = await page.$eval('.feihua-board', el => el.getAttribute('data-feihua-char') || '')
      const pool = feihuaLines.filter(l => l.t.includes(char))
      const noChar = feihuaLines.find(l => !l.t.includes(char))
      const chosen = pool.slice(0, 4)
      if (!char || pool.length < 10) problems.push(`${width}px 飞花令 令字或诗库异常 char=${char} pool=${pool.length}`)
      await page.click('[data-action="hint"]')
      const hintOk = await page.evaluate(() => !!document.querySelector('[data-hint]')?.textContent?.includes('提示'))
      if (!hintOk) problems.push(`${width}px 飞花令 提示不可用`)
      await page.type('[data-feihua-input]', noChar.t)
      await page.keyboard.press('Enter')
      await page.waitForSelector('[data-feedback][data-feedback-kind="bad"]', { timeout: 2000 })
      await page.evaluate(() => { const i = document.querySelector('[data-feihua-input]'); i.value = '' })
      await page.type('[data-feihua-input]', chosen[0].t + '。')
      await page.keyboard.press('Enter')
      await page.waitForSelector('[data-feedback][data-feedback-kind="ok"]', { timeout: 2000 })
      const first = await page.evaluate(() => ({
        feedback: document.querySelector('[data-feedback]')?.textContent || '',
        answered: document.querySelectorAll('.feihua-answered li').length,
        score: Number(document.querySelector('[data-hud="score"]')?.textContent || 0),
        input: document.querySelector('[data-feihua-input]')?.value || ''
      }))
      if (first.answered !== 1 || first.score !== 10 || first.input !== '' || !first.feedback.includes(chosen[0].t)) problems.push(`${width}px 飞花令 首次提交异常 ${JSON.stringify(first)}`)
      await page.type('[data-feihua-input]', chosen[0].t)
      await page.keyboard.press('Enter')
      await page.waitForFunction(() => document.querySelector('[data-feedback]')?.getAttribute('data-feedback-kind') === 'bad', { timeout: 2000 })
      const dup = await page.evaluate(() => ({ fb: document.querySelector('[data-feedback]')?.textContent || '', score: Number(document.querySelector('[data-hud="score"]')?.textContent || 0) }))
      if (!dup.fb.includes('已经答过') || dup.score !== 10) problems.push(`${width}px 飞花令 重复判定异常 ${JSON.stringify(dup)}`)
      for (let i = 1; i < 4; i++) {
        await page.evaluate(() => { const el = document.querySelector('[data-feihua-input]'); el.value = ''; el.dispatchEvent(new Event('input', { bubbles: true })) })
        await page.type('[data-feihua-input]', chosen[i].t)
        await page.click('[data-action="submit"]')
        await page.waitForFunction(n => document.querySelectorAll('.feihua-answered li').length === n, { timeout: 2000 }, i + 1)
      }
      const mid = await page.evaluate(() => ({ score: Number(document.querySelector('[data-hud="score"]')?.textContent || 0), overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth }))
      if (mid.score !== 10 + 12 + 14 + 16) problems.push(`${width}px 飞花令 连击计分异常 ${JSON.stringify(mid)}`)
      if (mid.overflow) problems.push(`${width}px 飞花令 游戏中横向溢出`)
      await page.click('[data-action="finish"]')
      await page.waitForSelector('[data-result]', { timeout: 3000 })
      const result = await page.evaluate(() => ({
        score: Number(document.querySelector('[data-result-score]')?.textContent || NaN),
        best: Number(localStorage.getItem('diuci-play:feihua:best')),
        history: JSON.parse(localStorage.getItem('diuci-play:feihua:history') || '[]').length,
        restart: !!document.querySelector('[data-action="restart"]'),
        overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
        listed: document.querySelectorAll('.feihua-result-list li').length
      }))
      if (result.score !== 52 || result.best !== 52 || result.history < 1 || !result.restart || result.overflow || result.listed !== 4) problems.push(`${width}px 飞花令 结算/本地存储异常 ${JSON.stringify(result)}`)
      if (errors.length) problems.push(`${width}px 飞花令 页面错误 ${errors.join(';')}`)
      await page.close()
    }

    for (const g of GAMES) {
      const page = await browser.newPage()
      const errors = []
      page.on('pageerror', error => errors.push(error.message))
      await page.setViewport({ width, height: 900 })
      await page.evaluateOnNewDocument(() => localStorage.clear())
      await page.goto(`${base}/${g.id}/`, { waitUntil: 'networkidle0' })
      await shellCheck(page, width, g.name, errors)
      await page.waitForSelector('[data-action="start"]')
      const idle = await page.evaluate(() => ({
        title: document.title,
        shell: !!document.querySelector('.game-shell'),
        hero: document.querySelector('.game-top h1')?.textContent?.trim() || '',
        desc: document.querySelector('meta[name="description"]')?.content || '',
        jsonld: [...document.querySelectorAll('script[type="application/ld+json"]')].length
      }))
      if (!idle.shell || !idle.hero || !idle.desc || idle.jsonld < 1) problems.push(`${width}px ${g.name} 文案/SEO 结构不完整 ${JSON.stringify(idle)}`)
      await page.evaluate(() => document.querySelector('[data-action="start"]').click())
      await page.waitForSelector('[data-option="0"]')
      for (let r = 0; r < g.rounds; r++) {
        const state = await page.evaluate(() => ({
          options: document.querySelectorAll('[data-option]').length,
          progress: document.querySelector('[data-hud="progress"]')?.textContent?.trim() || '',
          feedbackOpen: !!document.querySelector('[data-feedback]'),
          overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth
        }))
        if (state.options !== 4 || state.feedbackOpen || state.overflow) { problems.push(`${width}px ${g.name} 第 ${r + 1} 题状态异常 ${JSON.stringify(state)}`); break }
        if (!state.progress.includes(`${r + 1} /`)) problems.push(`${width}px ${g.name} 第 ${r + 1} 题进度异常「${state.progress}」`)
        if (width === 1180 && g.id === 'chengyu') {
          await page.keyboard.press(String((r % 4) + 1))
        } else {
          await page.evaluate(i => document.querySelector(`[data-option="${i}"]`).click(), r % 4)
        }
        await page.waitForSelector('[data-feedback]', { timeout: 2000 })
        const fb = await page.evaluate(() => ({
          correct: document.querySelectorAll('.opt.correct').length,
          disabled: document.querySelectorAll('[data-option][disabled]').length,
          text: (document.querySelector('[data-feedback]')?.textContent || '').trim().length,
          next: !!document.querySelector('[data-action="next"]')
        }))
        if (fb.correct !== 1 || fb.disabled !== 4 || fb.text < 4 || !fb.next) problems.push(`${width}px ${g.name} 第 ${r + 1} 题反馈异常 ${JSON.stringify(fb)}`)
        if (width === 1180 && g.id === 'chengyu') {
          await page.keyboard.press('Enter')
        } else {
          await page.evaluate(() => document.querySelector('[data-action="next"]').click())
        }
        if (r < g.rounds - 1) {
          await page.waitForFunction(() => !document.querySelector('[data-feedback]') && document.querySelector('[data-option="0"]'), { timeout: 2000 })
        } else {
          await page.waitForSelector('[data-result]', { timeout: 3000 })
        }
      }
      const result = await page.evaluate(id => {
        const score = Number(document.querySelector('[data-result-score]')?.textContent || NaN)
        const best = localStorage.getItem(`diuci-play:${id}:best`)
        const history = JSON.parse(localStorage.getItem(`diuci-play:${id}:history`) || '[]')
        return {
          score,
          best: Number(best),
          history: Array.isArray(history) ? history.length : -1,
          restart: !!document.querySelector('[data-action="restart"]'),
          overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
          replayLinks: [...document.querySelectorAll('.game-shell a')].length
        }
      }, g.id)
      if (!Number.isFinite(result.score) || result.score < 0 || result.best !== result.score || result.history < 1 || !result.restart || result.overflow) {
        problems.push(`${width}px ${g.name} 结算/本地存储异常 ${JSON.stringify(result)}`)
      }
      if (errors.length) problems.push(`${width}px ${g.name} 页面错误 ${errors.join(';')}`)
      await page.close()
    }
  }
} finally {
  await browser.close()
}
if (problems.length) { console.error(problems.join('\n')); process.exit(1) }
console.log('[play] 浏览器 smoke 通过：大厅、月冕、飞花令（每日令字默写）与七款文字游戏在 1180 / 820 / 390 / 375px 下外壳、玩法、键盘、结算与本地存储正常')
