import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const DIST = path.join(ROOT, 'dist')
const problems = []
for (const rel of ['index.html', 'lost-moon/index.html', 'CNAME', 'favicon.svg', 'robots.txt', 'sitemap.xml', 'games/lost-moon/game.html', 'games/lost-moon/js/pixel.js', 'games/lost-moon/js/scene.js', 'games/lost-moon/js/oracle-glyphs.js', 'images/lost-moon-cover.png']) {
  if (!fs.existsSync(path.join(DIST, rel))) problems.push('缺少 dist/' + rel)
}
for (const rel of ['index.html', 'lost-moon/index.html']) {
  const html = fs.readFileSync(path.join(DIST, rel), 'utf8')
  const tabs = [...html.matchAll(/class="([^"]*)"/g)].filter(match => match[1].split(/\s+/).includes('dc-tab')).length
  if (tabs !== 8) problems.push(rel + ' 移动底栏不是八项')
  if (!html.includes('https://play.diuci.com/')) problems.push(rel + ' 未标记 Play 本站')
}
if (fs.existsSync(path.join(DIST, 'CNAME')) && fs.readFileSync(path.join(DIST, 'CNAME'), 'utf8').trim() !== 'play.diuci.com') problems.push('CNAME 不是 play.diuci.com')
if (problems.length) throw new Error(problems.join('\n'))
console.log('[ok] Play 产物体检：双页面、八站外壳、游戏资源与域名文件齐备')
