<script setup lang="ts">
import SiteHeader from '../vendor/diuci-core/components/SiteHeader.vue'
import SiteFooter from '../vendor/diuci-core/components/SiteFooter.vue'
import MobileTabBar from '../vendor/diuci-core/components/MobileTabBar.vue'
import manifest from './data/games/manifest.json'

const counts = manifest.counts
const fmt = (n: number) => n.toLocaleString('en-US')

const externalGames = [
  {
    href: 'https://moon.diuci.com/',
    seal: '月',
    label: '独立站 · moon.diuci.com',
    title: '遗失月冕：甲骨突围',
    desc: '发射甲骨字弹，守住月冕庭院。字越复杂，火力越强。',
    cover: '/images/lost-moon-cover.png',
    tone: 'moon',
  },
  {
    href: 'https://leitai.diuci.com/',
    seal: '擂',
    label: '独立站 · leitai.diuci.com',
    title: '知识擂台',
    desc: '1,070 道故事馆题，每日五题或十题挑战，答后看解析与原故事。',
    cover: '',
    tone: 'ink',
  },
]

const miniGames = [
  { href: '/feihua/', seal: '令', label: `每日一令 · ${fmt(counts.feihua)} 句诗文`, title: '飞花令', desc: '60 秒内写出含令字的诗句，每日一令。', tone: 'peach' },
  { href: '/chengyu/', seal: '龙', label: `首尾相衔 · ${fmt(counts.chengyu)} 成语`, title: '成语接龙', desc: '同字或同音首尾相衔，八步连成一条龙。', tone: 'celadon' },
  { href: '/xiehouyu/', seal: '歇', label: `前句配后句 · ${fmt(counts.xiehouyu)} 组`, title: '歇后语配对', desc: '四选一，把前半句配上后半句。', tone: 'gold' },
  { href: '/duilian/', seal: '联', label: `上联配下联 · ${fmt(counts.duilian)} 副`, title: '对联拼配', desc: '为上联挑出原配下联，附对仗提示。', tone: 'ink' },
  { href: '/chaizi/', seal: '字', label: '拆字合体 · 字谜四选一', title: '拆字合体', desc: '看拆字增损，四选一猜谜底。', tone: 'celadon' },
  { href: '/jieju/', seal: '句', label: `上句接下句 · ${fmt(counts.jieju)} 对`, title: '诗词接句', desc: '给上句，四选一补出同一首诗的下句。', tone: 'peach' },
  { href: '/cuozi/', seal: '正', label: '成语找错字 · 易错字专项', title: '成语找错字', desc: '四个成语，挑出没有错别字的一个。', tone: 'gold' },
  { href: '/pianpang/', seal: '拼', label: `部件合体 · ${fmt(counts.pianpang)} 字`, title: '偏旁拼字', desc: '看部件，四选一选出正确整字。', tone: 'celadon' },
]
</script>

<template>
  <div class="play-shell">
    <SiteHeader current-site="play" />

    <main class="dc-page-in play-main" id="main-content" tabindex="-1">
      <div class="dc-container play-wrap">
        <header class="hub-head">
          <div>
            <h1>游戏乐园</h1>
            <p>8 款小游戏 + 2 个独立游戏站，点开就玩。不用注册、不用下载，成绩只存在这台设备。</p>
          </div>
          <div class="hub-stats" aria-label="游戏乐园概览">
            <span><b>10</b> 款游戏</span>
            <span><b>{{ fmt(counts.feihua) }}</b> 句诗文</span>
            <span><b>{{ fmt(counts.chengyu + counts.xiehouyu + counts.duilian) }}</b> 条成语俗语</span>
            <span><b>0</b> 注册</span>
          </div>
        </header>

        <section class="ext-grid" aria-label="独立游戏站">
          <a v-for="g in externalGames" :key="g.href" class="ext-card" :class="`tone-${g.tone}`" :href="g.href">
            <div class="ext-thumb">
              <img v-if="g.cover" :src="g.cover" :alt="g.title" width="1200" height="630" loading="lazy">
              <span v-else aria-hidden="true">{{ g.seal }}</span>
            </div>
            <div class="ext-tx">
              <span class="mini-label">{{ g.label }}</span>
              <h2>{{ g.title }}</h2>
              <p>{{ g.desc }}</p>
            </div>
            <span class="ext-go">去玩 <span aria-hidden="true">→</span></span>
          </a>
        </section>

        <section class="hub-games" aria-labelledby="games-title">
          <div class="hub-sec-head">
            <h2 id="games-title">小游戏</h2>
            <span>8 款 · 打开即玩</span>
          </div>
          <div class="mini-grid">
            <a v-for="g in miniGames" :key="g.href" class="mini-card" :class="`tone-${g.tone}`" :href="g.href">
              <div class="mini-top">
                <span class="mini-seal" aria-hidden="true">{{ g.seal }}</span>
                <span class="mini-label">{{ g.label }}</span>
              </div>
              <h3>{{ g.title }}</h3>
              <p>{{ g.desc }}</p>
              <span class="enter-line">开始一局 <span aria-hidden="true">→</span></span>
            </a>
          </div>
        </section>

        <nav class="hub-links" aria-label="原篇入口">
          <span>看原篇</span>
          <a href="https://k12.diuci.com/">学语文</a>
          <a href="https://ciju.diuci.com/">积累馆</a>
          <a href="https://ciju.diuci.com/gushi/">故事馆</a>
          <a href="https://ciju.diuci.com/duilian/">对联库</a>
          <a href="https://ciju.diuci.com/chengyu/">成语典故</a>
          <a href="https://diuci.com/wan/">全部游戏</a>
        </nav>
      </div>
    </main>

    <SiteFooter />
    <MobileTabBar current-site="play" />
  </div>
</template>

<style scoped>
.play-shell{min-height:100%;display:flex;flex-direction:column}
.play-main{flex:1;padding:12px 0 16px}
.play-wrap{max-width:1120px!important}
.hub-head{display:flex;align-items:flex-end;justify-content:space-between;gap:12px 24px;flex-wrap:wrap;padding-bottom:10px;border-bottom:1px solid var(--line);margin-bottom:12px}
.hub-head h1{font-family:var(--round);font-size:var(--dc-fs-h1);line-height:1.1;margin:0}
.hub-head p{margin:4px 0 0;color:var(--ink-soft);font-size:14px!important;line-height:1.55!important;max-width:62ch}
.hub-stats{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:12px;color:var(--ink-faint)}
.hub-stats span{white-space:nowrap}
.hub-stats b{color:var(--cinnabar);font-family:var(--round);font-size:15px;margin-right:2px}
.ext-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.ext-card{display:flex;align-items:center;gap:12px;padding:10px 12px;border:1px solid var(--line);border-radius:var(--dc-card-radius);background:var(--card-grad);box-shadow:0 3px 0 var(--line);text-decoration:none;color:inherit;transition:transform .16s ease,border-color .16s ease}
.ext-card:hover{transform:translateY(-2px);border-color:var(--cinnabar)}
.ext-thumb{width:88px;height:66px;flex:none;border-radius:12px;overflow:hidden;display:grid;place-items:center;background:var(--ink);color:var(--on-accent);font-family:var(--brush);font-size:40px;line-height:1}
.ext-thumb img{width:100%;height:100%;object-fit:cover;display:block}
.ext-tx{min-width:0;flex:1}
.mini-label{display:block;font-size:12px;color:var(--ink-faint);line-height:1.4}
.ext-tx h2{font-family:var(--round);font-size:19px;line-height:1.25;margin:2px 0 2px}
.ext-tx p{font-size:13px!important;line-height:1.5!important;color:var(--ink-soft);margin:0}
.ext-go{flex:none;color:var(--cinnabar);font-family:var(--round);font-size:14px;white-space:nowrap}
.hub-games{margin-top:14px}
.hub-sec-head{display:flex;align-items:baseline;gap:10px;margin-bottom:8px}
.hub-sec-head h2{font-family:var(--round);font-size:21px;margin:0}
.hub-sec-head span{font-size:13px;color:var(--ink-faint)}
.mini-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
.mini-card{display:flex;flex-direction:column;padding:12px 13px 10px;border:1px solid var(--line);border-radius:var(--dc-card-radius);background:var(--card-grad);box-shadow:0 3px 0 var(--line);text-decoration:none;color:inherit;transition:transform .16s ease,border-color .16s ease}
.mini-card:hover{transform:translateY(-2px);border-color:var(--cinnabar)}
.mini-top{display:flex;align-items:center;gap:8px;margin-bottom:4px}
.mini-seal{flex:none;width:34px;height:34px;display:grid;place-items:center;border-radius:9px;background:var(--cinnabar);color:var(--on-accent);font-family:var(--brush);font-size:21px;line-height:1}
.mini-card.tone-celadon .mini-seal{background:var(--celadon)}
.mini-card.tone-gold .mini-seal{background:var(--gold);color:var(--on-accent)}
.mini-card.tone-ink .mini-seal{background:var(--ink)}
.mini-card h3{font-family:var(--round);font-size:18px;line-height:1.25;margin:0 0 2px}
.mini-card p{color:var(--ink-soft);font-size:13px;line-height:1.55;margin:0;flex:1}
.enter-line{display:inline-flex;align-items:center;gap:4px;margin-top:8px;color:var(--cinnabar);font-family:var(--round);font-size:13px}
.hub-links{display:flex;flex-wrap:wrap;align-items:center;gap:4px 14px;margin-top:14px;padding-top:10px;border-top:1px dashed var(--line);font-size:13px;color:var(--ink-faint)}
.hub-links a{color:var(--ink-soft);text-decoration:none;min-height:36px;display:inline-flex;align-items:center}
.hub-links a:hover{color:var(--cinnabar);text-decoration:underline}
@media(max-width:960px){
  .mini-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
}
@media(max-width:640px){
  .ext-grid{grid-template-columns:1fr}
  .ext-thumb{width:74px;height:58px;font-size:34px}
  .hub-stats{font-size:12px}
  .mini-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
  .mini-card{padding:10px 10px 8px}
  .mini-card h3{font-size:17px}
  .mini-card p{font-size:12.5px}
  .mini-seal{width:30px;height:30px;font-size:19px}
  .mini-label{font-size:11px}
}
@media(max-width:350px){
  .mini-grid{grid-template-columns:1fr}
}
@media(prefers-reduced-motion:reduce){
  .play-shell *{transition:none!important}
}
</style>
