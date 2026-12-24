import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { renderMeta, renderRobots, renderSitemap } from '../vendor/diuci-core/render/seo.mjs'
import { renderFooter, renderHeader, renderTabBar } from '../vendor/diuci-core/render/static.mjs'
import { THEME_BOOTSTRAP } from '../vendor/diuci-core/runtime/theme.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const counts = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/games/manifest.json'), 'utf8')).counts
const fmt = n => Number(n).toLocaleString('en-US')
const pages = [
  {
    rel: 'index.html', title: '游戏乐园 · 玩中文，也玩得认真 | 丢词夺理',
    description: '丢词夺理游戏乐园：九款中文小游戏——遗失月冕甲骨突围、飞花令、成语接龙、歇后语配对、对联拼配、拆字合体、诗词接句、成语找错字、偏旁拼字，点开就玩，不用注册。',
    canonical: 'https://play.diuci.com/', schemaType: 'WebPage',
    body: '<main id="main-content" tabindex="-1" class="dc-page-in"><section class="seo-shell"><h1>游戏乐园</h1><p>玩中文，也玩得认真。九款小游戏点开就玩：遗失月冕、飞花令、成语接龙、歇后语配对、对联拼配、拆字合体、诗词接句、成语找错字、偏旁拼字。</p><section><h2>遗失月冕：甲骨突围</h2><p>从少笔画启字打到复杂古篆，Boss 击破后可选择字义穿透、甲骨回响、铭文速写等强化。</p><a href="/lost-moon/">开始游戏</a></section><section><h2>文字小游戏</h2><ul><li><a href="/feihua/">飞花令</a>：每日令字，60 秒写出含令字的诗句。</li><li><a href="/chengyu/">成语接龙</a>：同字或同音首尾相衔。</li><li><a href="/xiehouyu/">歇后语配对</a>：四选一，前句配后句。</li><li><a href="/duilian/">对联拼配</a>：为上联挑出原配下联。</li><li><a href="/chaizi/">拆字合体</a>：看拆字增损，四选一猜谜底。</li><li><a href="/jieju/">诗词接句</a>：给上句，四选一补出原配下句。</li><li><a href="/cuozi/">成语找错字</a>：四选一，挑出没有错别字的成语。</li><li><a href="/pianpang/">偏旁拼字</a>：看部件合体，四选一选出正确整字。</li></ul></section></section></main>'
  },
  {
    rel: 'lost-moon/index.html', title: '遗失月冕：甲骨突围 | 丢词夺理游戏乐园',
    description: '发射甲骨字弹，守住月冕庭院。字弹随战局从少笔画字进阶为复杂甲骨文，并可选择字形、字义相关的永久强化。',
    canonical: 'https://play.diuci.com/lost-moon/', schemaType: 'Game',
    body: '<style>.moon-embed{padding:0!important}.moon-embed .seo-shell{padding:0!important}.moon-embed .seo-shell>h1,.moon-embed .seo-shell>p,.moon-embed .seo-shell>section{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}.moon-embed iframe{display:block;width:100vw;height:calc(100dvh - 96px);min-height:min(560px,calc(100dvh - 96px));border:0;border-radius:0;background:#0b0810}@media(max-width:768px),(max-height:520px){.moon-embed iframe{position:fixed;inset:0;width:100vw;height:100dvh;min-height:0;z-index:10000}}</style><main id="main-content" tabindex="-1" class="dc-page-in moon-embed"><section class="seo-shell"><h1>遗失月冕：甲骨突围</h1><p>发射甲骨字弹，守住月冕庭院。字越复杂，火力越强。</p><section><h2>玩法</h2><p>鼠标移动、左键发射、右键闪现、空格释放雷纹炸弹；移动端可使用虚拟摇杆与字弹按钮。</p></section><iframe src="/games/lost-moon/game.html" title="遗失月冕：甲骨突围"></iframe></section></main>'
  },
  {
    rel: 'feihua/index.html', title: '飞花令 · 限时寻诗 | 丢词夺理游戏乐园',
    description: '飞花令：每日令字轮换，60 秒内写出含令字的诗句，须出自站内诗库，同一句不能重复，答对连击加分并显示出处。',
    canonical: 'https://play.diuci.com/feihua/', schemaType: 'Game',
    body: `<main id="main-content" tabindex="-1" class="dc-page-in"><section class="seo-shell"><h1>飞花令</h1><p>令字一出，满座寻诗。每日令字轮换，六十秒内写出含令字的诗句，须出自站内诗库，同一句不能重复。</p><section><h2>玩法</h2><p>每日令字按日期轮换；60 秒内输入含令字的诗句，按 Enter 提交，标点可省略；同一句不能重复。答对得 10 分，连击每级再 +2，最高 +20；写错不扣分，可点「给个提示」看题头与出处。</p></section><section><h2>诗从哪里来</h2><p>${fmt(counts.feihua)} 句诗文取自学语文公版古诗文语料（已剔除声明不收录的篇目），答题后显示作者与篇名。</p><a href="https://k12.diuci.com/">去学语文读原篇</a></section></section></main>`
  },
  {
    rel: 'chengyu/index.html', title: '成语接龙 · 首尾相衔 | 丢词夺理游戏乐园',
    description: '成语接龙：尾字接首字，同字优先、同音（不计声调）也算，八步连成一条龙，每题附出处与用法。',
    canonical: 'https://play.diuci.com/chengyu/', schemaType: 'Game',
    body: `<main id="main-content" tabindex="-1" class="dc-page-in"><section class="seo-shell"><h1>成语接龙</h1><p>上一成语的尾字，接下一成语的首字；同字优先，同音（不计声调）也算接上。八步连成一条龙。</p><section><h2>玩法</h2><p>每局 8 步，四个选项里只有一个能接上；接法分「同字」与「同音」，每题都附出处与用法。</p></section><section><h2>成语从哪里来</h2><p>${fmt(counts.chengyu)} 个成语取自积累馆成语典故库，可回原页看典故故事与例句。</p><a href="https://ciju.diuci.com/chengyu/">去积累馆看典故</a></section></section></main>`
  },
  {
    rel: 'xiehouyu/index.html', title: '歇后语配对 · 前句配后句 | 丢词夺理游戏乐园',
    description: '歇后语配对：给出前半句与四个后半句，选出正确搭配，附整句与用法提示，8 题一局。',
    canonical: 'https://play.diuci.com/xiehouyu/', schemaType: 'Game',
    body: `<main id="main-content" tabindex="-1" class="dc-page-in"><section class="seo-shell"><h1>歇后语配对</h1><p>前半句是引子，后半句才是真意。四选一，把「泰山顶上散步」配上「没奔头」。</p><section><h2>玩法</h2><p>每局 8 题，每题给出前半句与四个后半句；选出正确搭配，立刻看整句与用法提示。</p></section><section><h2>歇后语从哪里来</h2><p>${fmt(counts.xiehouyu)} 组歇后语取自积累馆歇后语大全，可回原页按类别查看。</p><a href="https://ciju.diuci.com/xiehouyu/">去积累馆看歇后语</a></section></section></main>`
  },
  {
    rel: 'duilian/index.html', title: '对联拼配 · 上联配下联 | 丢词夺理游戏乐园',
    description: '对联拼配：看字数、看对仗、看意境，从四副下联里挑出上联的原配，附出处与对仗提示。',
    canonical: 'https://play.diuci.com/duilian/', schemaType: 'Game',
    body: `<main id="main-content" tabindex="-1" class="dc-page-in"><section class="seo-shell"><h1>对联拼配</h1><p>上联已挂，下联待配。看字数、看对仗、看意境，从四副下联里挑出原配。</p><section><h2>玩法</h2><p>每局 8 题，四个干扰项尽量与正确下联字数相近；选出后展示出处与对仗提示。</p></section><section><h2>对联从哪里来</h2><p>${fmt(counts.duilian)} 副对联取自积累馆对联库，可回原页看上下联与出处。</p><a href="https://ciju.diuci.com/duilian/">去积累馆看对联</a></section></section></main>`
  },
  {
    rel: 'chaizi/index.html', title: '拆字合体 · 字谜四选一 | 丢词夺理游戏乐园',
    description: '拆字合体：一条字谜四个候选字，看拆字、增损与会意选出谜底，答后看谜种与出处，支持每日挑战与练习模式。',
    canonical: 'https://play.diuci.com/chaizi/', schemaType: 'Game',
    body: '<main id="main-content" tabindex="-1" class="dc-page-in"><section class="seo-shell"><h1>拆字合体</h1><p>一条字谜，四个候选字。看拆字、增损与会意，把谜面和谜底对上号。</p><section><h2>玩法</h2><p>每局 8 题，四个选项里只有一个正确谜底；答后展示谜种、谜底与出处。支持每日挑战（同一日期全站一致题面）与练习模式（不计时），Esc / P 暂停。</p></section><section><h2>字谜从哪里来</h2><p>谜面取自猜字谜真源库的拆字、增损、会意、离合类字谜。</p><a href="https://zimi.diuci.com/book/list">去猜字谜看全部字谜</a></section></section></main>'
  },
  {
    rel: 'jieju/index.html', title: '诗词接句 · 上句接下句 | 丢词夺理游戏乐园',
    description: '诗词接句：给出上句，从四个下句里挑出同一首诗的原配下句，干扰项字数相近，答后显示作者、篇名与全句。',
    canonical: 'https://play.diuci.com/jieju/', schemaType: 'Game',
    body: `<main id="main-content" tabindex="-1" class="dc-page-in"><section class="seo-shell"><h1>诗词接句</h1><p>上句已出，下句待续。从四句诗里挑出同一首诗的原配下句，句句有出处。</p><section><h2>玩法</h2><p>每局 8 题，给出上句与四个候选下句，干扰项尽量与正确下句字数相近；答对显示作者、朝代与原诗篇名，答后附完整上下句。</p></section><section><h2>诗句从哪里来</h2><p>${fmt(counts.jieju)} 对上下句取自学语文公版古诗文语料（仅取有全文且非文言篇目），上下句原样摘录、不改写。</p><a href="https://k12.diuci.com/">去学语文读原诗</a></section></section></main>`
  },
  {
    rel: 'cuozi/index.html', title: '成语找错字 · 易错字辨析 | 丢词夺理游戏乐园',
    description: '成语找错字：每题四个成语，只有一个没有错别字；干扰项来自学语文自产易错字表，答后看辨析口诀。',
    canonical: 'https://play.diuci.com/cuozi/', schemaType: 'Game',
    body: `<main id="main-content" tabindex="-1" class="dc-page-in"><section class="seo-shell"><h1>成语找错字</h1><p>四个成语，只有一个写法完全正确。三个干扰项各藏着一个常见错别字，找出它。</p><section><h2>玩法</h2><p>每局 8 题，正确项与三个错字干扰项分别取自学语文易错字表的 ${counts.cuozi} 条成语；答题后展示易错字口诀与正确写法。</p></section><section><h2>成语从哪里来</h2><p>成语选自学语文字辨库与积累馆成语库，错字与辨析均为站内自产内容。</p><a href="https://k12.diuci.com/zibian/">去学语文看字词辨析</a></section></section></main>`
  },
  {
    rel: 'pianpang/index.html', title: '偏旁拼字 · 部件合体 | 丢词夺理游戏乐园',
    description: '偏旁拼字：题面给出两到三个部件，从四个候选字里选出正确整字，答后看字形结构与记忆提示。',
    canonical: 'https://play.diuci.com/pianpang/', schemaType: 'Game',
    body: `<main id="main-content" tabindex="-1" class="dc-page-in"><section class="seo-shell"><h1>偏旁拼字</h1><p>看清部件，再合整字。日与月相合是「明」，木与木并立是「林」，从四个候选字里挑出拼对的那个。</p><section><h2>玩法</h2><p>每局 8 题，题面给出两到三个常用部件，四个候选字里只有一个正好由这些部件组成；答后展示整字结构、部件写法与记忆提示。题库 ${counts.pianpang} 字，取自站内自产常用字部件表。</p></section><section><h2>还能这样学</h2><p>想先看字形与字源，可去画甲骨；想用字谜练拆合，可去猜字谜。</p><a href="https://zimi.diuci.com/">去猜字谜看字谜工坊</a></section></section></main>`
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
  console.log('[ok] Play SEO：首页、月冕与八款游戏页、meta/JSON-LD、robots、sitemap 全部通过')
}
if (process.argv.includes('--check')) {
  try { check() } catch (error) { console.error('[check-seo] ' + error.message); process.exitCode = 1 }
} else write()
