import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { renderFooter, renderHeader, renderTabBar } from '../vendor/diuci-core/render/static.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const IDS = ['home', 'k12', 'ciju', 'jiagu', 'lian', 'zimi', 'handle', 'play']
const sha256 = file => {
  let buf = fs.readFileSync(file)
  // 文本按 LF 规范化后哈希：Windows 工作区 CRLF 与 Linux CI / Git 远端 LF 必须得到同一摘要
  if (!buf.includes(0)) {
    const text = buf.toString('utf8')
    if (text.includes('\r\n')) buf = Buffer.from(text.replace(/\r\n/g, '\n'), 'utf8')
  }
  return crypto.createHash('sha256').update(buf).digest('hex')
}
function walk(dir) {
  if (!fs.existsSync(dir)) return []
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const full = path.join(dir, entry.name)
    return entry.isDirectory() ? walk(full) : [full]
  })
}
const lock = JSON.parse(fs.readFileSync(path.join(ROOT, 'diuci-core.lock.json'), 'utf8'))
const vendor = path.join(ROOT, 'vendor/diuci-core')
const files = Object.fromEntries(walk(vendor).map(file => [path.relative(vendor, file).split(path.sep).join('/'), sha256(file)]))
const problems = []
for (const [rel, hash] of Object.entries(lock.files || {})) {
  if (!(rel in files)) problems.push('缺少 vendor/diuci-core/' + rel)
  else if (files[rel] !== hash) problems.push('vendor/diuci-core/' + rel + ' 哈希不一致')
}
for (const rel of Object.keys(files)) if (!(rel in (lock.files || {}))) problems.push('vendor/diuci-core/' + rel + ' 是多余文件')
const sites = JSON.parse(fs.readFileSync(path.join(vendor, 'config/sites.json'), 'utf8')).sites
if (JSON.stringify(sites.map(site => site.id)) !== JSON.stringify(IDS)) problems.push('统一核心必须恰好包含按序排列的八站')
if (/moon|inkwave|月冕|大作战/i.test(JSON.stringify(sites))) problems.push('统一核心包含已下线站点')
for (const render of [renderHeader, renderFooter, renderTabBar]) {
  const html = render({ currentSite: 'play' })
  if (render === renderTabBar) { if (!html.includes('aria-current="page"')) problems.push('移动底栏未标记当前支柱') }
  else if (!html.includes('https://play.diuci.com/')) problems.push('核心组件未标记 Play 本站')
  const tabs = [...html.matchAll(/class="([^"]*)"/g)].filter(match => match[1].split(/\s+/).includes('dc-tab')).length
  if (render === renderTabBar && tabs !== 5) problems.push('移动底栏必须为五项')
}
const source = fs.readFileSync(path.join(ROOT, 'src/App.vue'), 'utf8')
for (const name of ['SiteHeader', 'SiteFooter', 'MobileTabBar']) if (!source.includes(name)) problems.push('缺少核心组件 ' + name)
for (const rel of ['index.html', 'lost-moon/index.html']) {
  const html = fs.readFileSync(path.join(ROOT, rel), 'utf8')
  // 结构契约而非逐字比对：源 HTML 内联的引导脚本是手抄副本，核心升级后可能短暂过期；
  // 只要六要素齐全（IIFE、cookie 域、主题键、系统偏好、secure、data-theme）即合规。
  // 副本刷新用 diuci-core/tools/sync-bootstrap.mjs。
  if (!html.includes('(function ()')) problems.push(rel + ' 主题引导缺少 IIFE 结构')
  if (!html.includes('domain=.diuci.com')) problems.push(rel + ' 主题 cookie 域必须是 .diuci.com')
  if (!html.includes("'dc-theme'")) problems.push(rel + ' 主题键必须是 dc-theme')
  if (!html.includes('matchMedia')) problems.push(rel + ' 主题引导缺少系统偏好判定（暗色用户会闪白）')
  if (!html.includes(';secure')) problems.push(rel + ' 主题 cookie 缺少 secure 标志')
  if (!html.includes('data-theme')) problems.push(rel + ' 主题引导缺少 data-theme 挂载')
}
if (problems.length) throw new Error(problems.join('\n'))
console.log(`[ok] check-core：${lock.version} vendor 哈希一致，八站/组件/主题契约通过`)

