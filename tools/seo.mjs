import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { renderMeta, renderRobots, renderSitemap } from '../vendor/diuci-core/render/seo.mjs'
import { renderFooter, renderHeader, renderTabBar } from '../vendor/diuci-core/render/static.mjs'
import { THEME_BOOTSTRAP } from '../vendor/diuci-core/runtime/theme.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const pages = [
  {
    rel: 'index.html', title: '游戏乐园 · 玩中文，也玩得认真 | 丢词夺理',
    description: '丢词夺理游戏乐园：首个上线游戏遗失月冕，以甲骨字弹突围，把汉字、诗词和文字游戏做成能反复玩的小乐园。',
    canonical: 'https://play.diuci.com/', schemaType: 'WebPage',
    body: '<main class="dc-page-in"><section class="seo-shell"><h1>游戏乐园</h1><p>玩中文，也玩得认真。首个上线游戏是遗失月冕：甲骨突围。</p><section><h2>遗失月冕：甲骨突围</h2><p>从少笔画启字打到复杂古篆，Boss 击破后可选择字义穿透、甲骨回响、铭文速写等强化。</p><a href="/lost-moon/">开始游戏</a></section></section></main>'
  },
  {
    rel: 'lost-moon/index.html', title: '遗失月冕：甲骨突围 | 丢词夺理游戏乐园',
    description: '发射甲骨字弹，守住月冕庭院。字弹随战局从少笔画字进阶为复杂甲骨文，并可选择字形、字义相关的永久强化。',
    canonical: 'https://play.diuci.com/lost-moon/', schemaType: 'Game',
    body: '<style>.moon-embed{padding:0!important}.moon-embed .seo-shell{padding:0!important}.moon-embed .seo-shell>h1,.moon-embed .seo-shell>p,.moon-embed .seo-shell>section{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}.moon-embed iframe{display:block;width:100vw;height:calc(100dvh - 96px);min-height:min(560px,calc(100dvh - 96px));border:0;border-radius:0;background:#0b0810}@media(max-width:768px),(max-height:520px){.moon-embed iframe{position:fixed;inset:0;width:100vw;height:100dvh;min-height:0;z-index:10000}}</style><main class="dc-page-in moon-embed"><section class="seo-shell"><h1>遗失月冕：甲骨突围</h1><p>发射甲骨字弹，守住月冕庭院。字越复杂，火力越强。</p><section><h2>玩法</h2><p>鼠标移动、左键发射、右键闪现、空格释放雷纹炸弹；移动端可使用虚拟摇杆与字弹按钮。</p></section><iframe src="/games/lost-moon/game.html" title="遗失月冕：甲骨突围"></iframe></section></main>'
  }
]
function replaceBlock(html, start, end, value) {
  const a = html.indexOf(start), b = html.indexOf(end, a + start.length)
  return a >= 0 && b >= 0 ? html.slice(0, a) + value + html.slice(b + end.length) : html
}
export function renderHtml(html, page) {
  const jsonLd = [
    { '@context': 'https://schema.org', '@type': 'WebSite', name: '丢词夺理游戏乐园', url: 'https://play.diuci.com/' },
    { '@context': 'https://schema.org', '@type': page.schemaType, name: page.title.split(' · ')[0], description: page.description, url: page.canonical, applicationCategory: 'Game', operatingSystem: 'Any', offers: { '@type': 'Offer', price: '0', priceCurrency: 'CNY' } }
  ]
  const meta = `<!-- DIUCI_META_START -->\n<meta name="theme-color" content="#f4ede0" id="metaTheme">\n${renderMeta({ title: page.title, description: page.description, canonical: page.canonical, type: 'website', jsonLd })}\n<script>${THEME_BOOTSTRAP}</script>\n<!-- DIUCI_META_END -->`
  const body = `<!-- DIUCI_BODY_START -->\n${renderHeader({ currentSite: 'play' })}\n${page.body}\n${renderFooter()}\n${renderTabBar({ currentSite: 'play' })}\n<!-- DIUCI_BODY_END -->`.replace(/[ \t]+$/gm, '')
  html = replaceBlock(html, '<!-- DIUCI_META_START -->', '<!-- DIUCI_META_END -->', meta)
  html = replaceBlock(html, '<!-- DIUCI_BODY_START -->', '<!-- DIUCI_BODY_END -->', body)
  return html.replace('<!-- DIUCI_META -->', meta).replace('<!-- DIUCI_BODY -->', body)
}
function write() {
  for (const page of pages) fs.writeFileSync(path.join(ROOT, page.rel), renderHtml(fs.readFileSync(path.join(ROOT, page.rel), 'utf8'), page))
  fs.writeFileSync(path.join(ROOT, 'public/robots.txt'), renderRobots({ origin: 'https://play.diuci.com' }))
  fs.writeFileSync(path.join(ROOT, 'public/sitemap.xml'), renderSitemap(pages.map(page => ({ loc: page.canonical }))))
  console.log('[ok] Play SEO 静态模板、robots、sitemap 已生成')
}
function check() {
  const problems = []
  for (const page of pages) {
    for (const base of [ROOT, path.join(ROOT, 'dist')]) {
      const html = fs.readFileSync(path.join(base, page.rel), 'utf8')
      for (const needle of [`<title>${page.title}</title>`, `rel="canonical" href="${page.canonical}"`, 'property="og:title"', 'application/ld+json', 'dc-nav-links', 'dc-foot', 'dc-tabbar']) if (!html.includes(needle)) problems.push(`${base}/${page.rel} 缺少 ${needle}`)
      if (/https:\/\/(moon|ink)\.diuci\.com/.test(html)) problems.push(`${base}/${page.rel} 仍引用旧站`)
    }
  }
  for (const rel of ['robots.txt', 'sitemap.xml']) {
    const source = path.join(ROOT, 'public', rel), built = path.join(ROOT, 'dist', rel)
    if (!fs.existsSync(source) || !fs.existsSync(built)) problems.push('缺少 ' + rel)
    else if (fs.readFileSync(source, 'utf8') !== fs.readFileSync(built, 'utf8')) problems.push(rel + ' 源码与产物不一致')
  }
  if (problems.length) throw new Error(problems.join('\n'))
  console.log('[ok] Play SEO：首页、游戏页、meta/JSON-LD、robots、sitemap 全部通过')
}
if (process.argv.includes('--check')) {
  try { check() } catch (error) { console.error('[check-seo] ' + error.message); process.exitCode = 1 }
} else write()
