import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const DIST = path.join(ROOT, 'dist')
const problems = []
for (const rel of ['index.html', 'lost-moon/index.html', 'feihua/index.html', 'chengyu/index.html', 'xiehouyu/index.html', 'duilian/index.html', 'chaizi/index.html', 'jieju/index.html', 'cuozi/index.html', 'pianpang/index.html', 'CNAME', 'favicon.svg', 'robots.txt', 'sitemap.xml', 'games/lost-moon/game.html', 'games/lost-moon/js/pixel.js', 'games/lost-moon/js/scene.js', 'games/lost-moon/js/oracle-glyphs.js', 'images/lost-moon-cover.png']) {
  if (!fs.existsSync(path.join(DIST, rel))) problems.push('缺少 dist/' + rel)
}
for (const rel of ['index.html', 'lost-moon/index.html', 'feihua/index.html', 'chengyu/index.html', 'xiehouyu/index.html', 'duilian/index.html', 'chaizi/index.html', 'jieju/index.html', 'cuozi/index.html', 'pianpang/index.html']) {
  const html = fs.readFileSync(path.join(DIST, rel), 'utf8')
  const tabs = [...html.matchAll(/class="([^"]*)"/g)].filter(match => match[1].split(/\s+/).includes('dc-tab')).length
  if (tabs !== 5) problems.push(rel + ' 移动底栏不是五格')
  if (!html.includes('https://play.diuci.com/')) problems.push(rel + ' 未标记 Play 本站')
}
if (fs.existsSync(path.join(DIST, 'CNAME')) && fs.readFileSync(path.join(DIST, 'CNAME'), 'utf8').trim() !== 'play.diuci.com') problems.push('CNAME 不是 play.diuci.com')
const gameFile = path.join(DIST, 'games/lost-moon/game.html')
if (fs.existsSync(gameFile)) {
  const game = fs.readFileSync(gameFile, 'utf8')
  if (Buffer.byteLength(game) >= 1_000_000) problems.push('游戏 HTML 仍内嵌大体积音频')
  if (/data:audio\/mpeg;base64,/.test(game)) problems.push('游戏 HTML 包含内嵌音频')
  if (fs.existsSync(path.join(DIST, 'games/lost-moon/audio'))) problems.push('遗留外部音频目录 games/lost-moon/audio')
  if (/\.(mp3|wav|ogg|m4a|flac)\b/.test(game)) problems.push('游戏引用外部音频文件')
  if (!game.includes('const BGM_PATTERNS=') || !game.includes('bgmNote(freq,dur,type,vol')) problems.push('游戏缺少 WebAudio 合成配乐')
}
if (problems.length) throw new Error(problems.join('\n'))
console.log('[ok] Play 产物体检：十一页面（大厅 + 月冕 + 八款文字游戏）、五格外壳、游戏资源与域名文件齐备')
