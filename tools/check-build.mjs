import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const DIST = path.join(ROOT, 'dist')
const problems = []
const pages = ['index.html', 'feihua/index.html', 'chengyu/index.html', 'xiehouyu/index.html', 'duilian/index.html', 'chaizi/index.html', 'jieju/index.html', 'cuozi/index.html', 'pianpang/index.html']
for (const rel of [...pages, 'lost-moon/index.html', 'leitai/index.html', 'CNAME', 'favicon.svg', 'robots.txt', 'sitemap.xml', 'images/lost-moon-cover.png']) {
  if (!fs.existsSync(path.join(DIST, rel))) problems.push('缺少 dist/' + rel)
}
for (const rel of pages) {
  const html = fs.readFileSync(path.join(DIST, rel), 'utf8')
  const tabs = [...html.matchAll(/class="([^"]*)"/g)].filter(match => match[1].split(/\s+/).includes('dc-tab')).length
  if (tabs !== 5) problems.push(rel + ' 移动底栏不是五格')
  if (!html.includes('https://play.diuci.com/')) problems.push(rel + ' 未标记 Play 本站')
}
for (const [rel, target] of [['lost-moon/index.html', 'https://moon.diuci.com/'], ['leitai/index.html', 'https://leitai.diuci.com/']]) {
  const html = fs.existsSync(path.join(DIST, rel)) ? fs.readFileSync(path.join(DIST, rel), 'utf8') : ''
  if (!html.includes(target) || !html.includes('noindex')) problems.push(rel + ' 不是指向独立站的无索引跳转页')
}
if (fs.existsSync(path.join(DIST, 'CNAME')) && fs.readFileSync(path.join(DIST, 'CNAME'), 'utf8').trim() !== 'play.diuci.com') problems.push('CNAME 不是 play.diuci.com')
if (problems.length) throw new Error(problems.join('\n'))
console.log('[ok] Play 产物体检：九页面（大厅 + 八款小游戏）、两条独立站跳转、五格外壳与域名文件齐备')
