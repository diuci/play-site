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
  '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'
].filter(Boolean).find(file => fs.existsSync(file))
if (!chrome) throw new Error('找不到 Chrome/Edge')
const browser = await puppeteer.launch({ executablePath: chrome, headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage'] })
const problems = []
const wait = ms => new Promise(resolve => setTimeout(resolve, ms))

async function shellCheck(page, width, label, errors) {
  const shell = await page.evaluate(() => ({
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
  { id: 'chengyu', name: '成语接龙' },
  { id: 'xiehouyu', name: '歇后语配对' },
  { id: 'duilian', name: '对联拼配' },
  { id: 'chaizi', name: '拆字合体' },
  { id: 'jieju', name: '诗词接句' },
  { id: 'cuozi', name: '成语找错字' },
  { id: 'pianpang', name: '偏旁拼字' },
]

try {
  for (const width of [1180, 390]) {
    const page = await browser.newPage()
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.setViewport({ width, height: 900 })
    await page.goto(base + '/', { waitUntil: 'networkidle0' })
    const hall = await page.evaluate(() => ({
      local: ['/feihua/', '/chengyu/', '/xiehouyu/', '/duilian/', '/chaizi/', '/jieju/', '/cuozi/', '/pianpang/'].filter(href => document.querySelector(`a[href="${href}"]`)).length,
      external: ['https://moon.diuci.com/', 'https://leitai.diuci.com/'].filter(href => document.querySelector(`a[href="${href}"]`)).length,
      h1: document.querySelector('h1')?.textContent?.trim() || '',
      overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      cards: document.querySelectorAll('.mini-card').length,
    }))
    if (hall.local !== 8 || hall.external !== 2 || hall.cards !== 8 || hall.h1 !== '游戏乐园' || hall.overflow) problems.push(`${width}px 游戏大厅异常 ${JSON.stringify(hall)}`)
    await shellCheck(page, width, '游戏大厅', errors)

    // 飞花令：每日令字开始、错误拒绝、正确得分
    await page.evaluateOnNewDocument(() => localStorage.clear())
    await page.goto(`${base}/feihua/`, { waitUntil: 'networkidle0' })
    await shellCheck(page, width, '飞花令', errors)
    await page.waitForSelector('[data-action="start"]')
    await page.evaluate(() => document.querySelector('[data-action="start"]').click())
    await page.waitForSelector('[data-feihua-input]')
    const char = await page.$eval('.feihua-board', el => el.getAttribute('data-feihua-char') || '')
    const pool = feihuaLines.filter(l => l.t.includes(char))
    const noChar = feihuaLines.find(l => !l.t.includes(char))
    if (!char || pool.length < 10) problems.push(`${width}px 飞花令 令字或诗库异常`)
    await page.type('[data-feihua-input]', noChar.t)
    await page.keyboard.press('Enter')
    await page.waitForSelector('[data-feedback][data-feedback-kind="bad"]', { timeout: 2000 })
    await page.evaluate(() => { const i = document.querySelector('[data-feihua-input]'); i.value = '' })
    await page.type('[data-feihua-input]', pool[0].t + '。')
    await page.keyboard.press('Enter')
    await page.waitForSelector('[data-feedback][data-feedback-kind="ok"]', { timeout: 2000 })
    const score = await page.evaluate(() => Number(document.querySelector('[data-hud="score"]')?.textContent || 0))
    if (score < 10) problems.push(`${width}px 飞花令 计分异常 ${score}`)

    for (const g of GAMES) {
      again: {
        await page.goto(`${base}/${g.id}/`, { waitUntil: 'networkidle0' })
        await shellCheck(page, width, g.name, errors)
        const info = await page.evaluate(() => ({ h1: document.querySelector('h1')?.textContent?.trim() || '', board: !!document.querySelector('.game-board'), start: !!document.querySelector('.board-start, [data-action="start"]') }))
        if (!info.h1 || !info.board) problems.push(`${width}px ${g.name} 棋盘未加载 ${JSON.stringify(info)}`)
      }
    }
    await page.close()
  }
  // 两条旧路径跳转到独立站（检查 meta 跳转与 noindex，不跟随外网）
  for (const [rel, target] of [['/lost-moon/', 'https://moon.diuci.com/'], ['/leitai/', 'https://leitai.diuci.com/']]) {
    const res = await fetch(base + rel)
    const html = await res.text()
    if (!html.includes(target) || !html.includes('noindex')) problems.push(`${rel} 跳转页异常`)
  }
} finally {
  await browser.close()
}
if (problems.length) { console.error(problems.join('\n')); process.exit(1) }
console.log('[play] 浏览器 smoke 通过：大厅（8 小游戏 + 2 独立站外链）、飞花令、七款文字游戏、两条跳转页、多视口无横向溢出')
