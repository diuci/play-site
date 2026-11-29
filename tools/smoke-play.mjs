import fs from 'node:fs'
import puppeteer from 'puppeteer-core'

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
try {
  for (const width of [1180, 820, 390, 375]) {
    const page = await browser.newPage()
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.setViewport({ width, height: 900 })
    await page.goto(base + '/', { waitUntil: 'networkidle0' })
    const home = await page.evaluate(() => ({
      title: document.title,
      nav: [...document.querySelectorAll('.dc-nav')].filter(e => getComputedStyle(e).display !== 'none').length,
      foot: [...document.querySelectorAll('.dc-foot')].filter(e => getComputedStyle(e).display !== 'none').length,
      tabs: [...document.querySelectorAll('.dc-tab')].filter(e => getComputedStyle(e).display !== 'none').length,
      overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      play: [...document.querySelectorAll('a')].some(a => a.href === 'https://play.diuci.com/')
    }))
    if (home.nav !== 1 || home.foot !== 1 || !home.play || home.overflow) problems.push(`${width}px 游戏大厅外壳失败 ${JSON.stringify(home)}`)
    if (width <= 768 && home.tabs !== 8) problems.push(`${width}px 底栏不是八项`)
    await page.goto(base + '/lost-moon/', { waitUntil: 'networkidle0' })
    const frame = page.frames().find(item => item.url().includes('/games/lost-moon/game.html'))
    if (!frame) { problems.push(`${width}px 游戏 iframe 未加载`); await page.close(); continue }
    await frame.waitForSelector('#btn-start')
    await frame.evaluate(() => document.querySelector('#btn-start').click())
    await new Promise(resolve => setTimeout(resolve, 500))
    const box = await frame.$eval('#game', el => el.getBoundingClientRect().toJSON())
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.mouse.down()
    await new Promise(resolve => setTimeout(resolve, 350))
    await page.mouse.up()
    const game = await frame.evaluate(() => ({ state: G.state, glyphs: G.bullets.filter(b => b.team === 'player' && b.glyph).length }))
    if (game.state !== 'playing' || game.glyphs < 1) problems.push(`${width}px 游戏未进入甲骨字弹战斗 ${JSON.stringify(game)}`)
    if (errors.length) problems.push(`${width}px 页面错误 ${errors.join(';')}`)
    await page.close()
  }
} finally {
  await browser.close()
}
if (problems.length) { console.error(problems.join('\n')); process.exit(1) }
console.log('[play] 浏览器 smoke 通过：大厅与游戏页 1180 / 820 / 390 / 375px，八站外壳与甲骨字弹正常')
