<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue'
import SiteHeader from '../vendor/diuci-core/components/SiteHeader.vue'
import SiteFooter from '../vendor/diuci-core/components/SiteFooter.vue'
import MobileTabBar from '../vendor/diuci-core/components/MobileTabBar.vue'
import manifest from './data/games/manifest.json'

const counts = manifest.counts
const fmt = (n: number) => n.toLocaleString('en-US')

const isGame = location.pathname.includes('/lost-moon/')
const frame = ref<HTMLIFrameElement | null>(null)
const shell = ref<HTMLDivElement | null>(null)
const gameUrl = '/games/lost-moon/game.html'
const playing = ref(false)
const muted = ref(false)
const isFullscreen = ref(false)

function sendGame(cmd: string) {
  try {
    frame.value?.contentWindow?.postMessage({ type: 'lost-moon:cmd', cmd }, '*')
  } catch (e) {}
}

function togglePause() {
  sendGame(playing.value ? 'pause' : 'resume')
}

function toggleMute() {
  sendGame('toggle-mute')
}

function onGameMessage(event: MessageEvent) {
  const data = event.data
  if (!data || data.type !== 'lost-moon:state') return
  playing.value = data.playing === true
  muted.value = data.muted === true
}

function syncFullscreen() {
  isFullscreen.value = document.fullscreenElement === shell.value
}

async function fullscreen() {
  const target = shell.value
  if (!target) return
  if (document.fullscreenElement) await document.exitFullscreen()
  else await target.requestFullscreen()
}

onMounted(() => {
  window.addEventListener('message', onGameMessage)
  document.addEventListener('fullscreenchange', syncFullscreen)
})
onBeforeUnmount(() => {
  window.removeEventListener('message', onGameMessage)
  document.removeEventListener('fullscreenchange', syncFullscreen)
})

const gameTags = ['甲骨字弹', '像素庭院', '笔画进阶', '键盘 / 触屏']
const facts = [
  { value: '261', label: '个甲骨字形' },
  { value: '4', label: '档笔画难度' },
  { value: '12', label: '种字源强化' }
]
const miniGames = [
  { href: '/feihua/', seal: '令', label: '每日一令 · 限时 60 秒', title: '飞花令', desc: '今日令字一出，满座寻诗。六十秒内写出含令字的诗句，须出自站内诗库，同一句不能重复。', tags: ['每日令字', '落笔挑战', '60 秒一局'], tone: 'peach' },
  { href: '/chengyu/', seal: '龙', label: `首尾相衔 · ${fmt(counts.chengyu)} 成语`, title: '成语接龙', desc: '尾字接首字，同字优先、同音也算。八步连成一条龙，每一步都有出处与用法。', tags: ['同字 / 同音', '成语典故', '8 步一局'], tone: 'celadon' },
  { href: '/xiehouyu/', seal: '歇', label: `前句配后句 · ${fmt(counts.xiehouyu)} 组`, title: '歇后语配对', desc: '前半句是引子，后半句才是真意。四选一，把「泰山顶上散步」配上「没奔头」。', tags: ['四选一', '俗语积累', '8 题一局'], tone: 'gold' },
  { href: '/duilian/', seal: '联', label: `上联配下联 · ${fmt(counts.duilian)} 副`, title: '对联拼配', desc: '看字数、看对仗、看意境，从四副字数相近的下联里挑出原配，附出处与对仗提示。', tags: ['对仗语感', '名联典故', '8 题一局'], tone: 'ink' },
  { href: '/chaizi/', seal: '字', label: '拆字合体 · 字谜四选一', title: '拆字合体', desc: '一条字谜，四个候选字。看拆字、增损与会意，把谜面和谜底对上号，支持每日挑战与练习模式。', tags: ['拆字增损', '字谜真源', '8 题一局'], tone: 'celadon' },
  { href: '/jieju/', seal: '句', label: `上句接下句 · ${fmt(counts.jieju)} 对`, title: '诗词接句', desc: '给出上句，从四个下句里挑出同一首诗的原配。干扰项字数相近，考的是意境与语感。', tags: ['名句接龙', '出处提示', '8 题一局'], tone: 'peach' },
  { href: '/cuozi/', seal: '正', label: '成语找错字 · 易错字专项', title: '成语找错字', desc: '四个成语只有一个没有错别字。干扰项全部来自学语文自产易错字表，答后看辨析口诀。', tags: ['错别字辨析', '易错字表', '8 题一局'], tone: 'gold' },
  { href: '/pianpang/', seal: '拼', label: `部件合体 · ${fmt(counts.pianpang)} 字`, title: '偏旁拼字', desc: '看部件，猜整字。日加月是「明」，木并木是「林」，四选一，答后看结构与记忆提示。', tags: ['偏旁部件', '常用字辨析', '8 题一局'], tone: 'celadon' }
]

</script>

<template>
  <div class="play-shell" :class="{ 'on-game': isGame }">
    <SiteHeader current-site="play" />

    <main v-if="!isGame" class="dc-page-in play-main" id="main-content" tabindex="-1">
      <section class="hub-hero dc-container">
        <div class="hero-copy">
          <span class="play-kicker">中文游戏乐园 · 九款点开就玩</span>
          <h1>玩中文，<br>也玩得认真。</h1>
          <p>一枚甲骨字弹、一场飞花令、一条成语龙、一副歇后语、一对老对联，还有拆字合体、诗词接句、成语找错字和偏旁拼字。九款小游戏点开就能玩：不用注册、不用下载，成绩只记在自己的浏览器里。</p>
          <div class="hero-actions">
            <a class="dc-button" href="/lost-moon/">开始月冕突围</a>
            <a class="dc-chip" href="/feihua/">先玩飞花令</a>
          </div>
          <div class="hero-stats" aria-label="游戏乐园概览">
            <div><b>9</b><span>款游戏</span></div>
            <div><b>{{ fmt(counts.feihua) }}</b><span>句诗文</span></div>
            <div><b>{{ fmt(counts.chengyu + counts.xiehouyu + counts.duilian) }}</b><span>条成语俗语</span></div>
            <div><b>0</b><span>注册 / 下载</span></div>
          </div>
        </div>
        <div class="hero-orbit" aria-hidden="true"><span>游</span><i></i><b>字</b><em>词</em></div>
      </section>

      <section class="hub-games dc-container" aria-labelledby="games-title">
        <div class="sec-head">
          <div>
            <span class="sec-kicker">游戏大厅</span>
            <h2 id="games-title">挑一款，现在开玩</h2>
          </div>
          <p>每一款都连着站内的诗库、成语库或对联库，玩完顺手点开原篇看全文。</p>
        </div>

        <a class="feature-game" href="/lost-moon/">
          <div class="feature-cover">
            <img src="/images/lost-moon-cover.png" alt="遗失月冕：甲骨突围游戏画面" width="1200" height="630">
            <span class="cover-badge">旗舰 · 生存射击</span>
          </div>
          <div class="feature-info">
            <span class="game-label">遗失月冕：甲骨突围</span>
            <h3>发射甲骨字弹，守住月冕庭院</h3>
            <p>从少笔画的启字打到复杂古篆。Boss 击破后可选择字义穿透、甲骨回响、铭文速写等强化，字越复杂，火力越强。</p>
            <div class="game-tags"><span v-for="tag in gameTags" :key="tag" class="dc-chip">{{ tag }}</span></div>
            <div class="game-facts"><div v-for="fact in facts" :key="fact.label"><b>{{ fact.value }}</b><span>{{ fact.label }}</span></div></div>
            <span class="enter-line">进入游戏 <span aria-hidden="true">→</span></span>
          </div>
        </a>

        <div class="mini-grid">
          <a v-for="g in miniGames" :key="g.href" class="mini-card" :class="`tone-${g.tone}`" :href="g.href">
            <div class="mini-top">
              <span class="mini-seal" aria-hidden="true">{{ g.seal }}</span>
              <span class="mini-label">{{ g.label }}</span>
            </div>
            <h3>{{ g.title }}</h3>
            <p>{{ g.desc }}</p>
            <div class="mini-tags"><span v-for="t in g.tags" :key="t">{{ t }}</span></div>
            <span class="enter-line">开始一局 <span aria-hidden="true">→</span></span>
          </a>
        </div>
      </section>

      <section class="hub-more dc-container">
        <div class="more-card">
          <h2>玩之前，先读一点</h2>
          <p>游戏里的每一句诗、每一个成语、每一副对联，都能回到内容页看原文、出处和讲解。</p>
          <div class="more-links">
            <a href="https://k12.diuci.com/">学语文 · 800 篇古诗文</a>
            <a href="https://ciju.diuci.com/">积累馆 · 词句成语歇后语</a>
            <a href="https://ciju.diuci.com/duilian/">对联库 · {{ counts.duilian }} 副</a>
            <a href="https://ciju.diuci.com/chengyu/">成语典故 · {{ counts.chengyu }} 个</a>
          </div>
        </div>
      </section>
    </main>

    <template v-else>
      <section class="game-heading dc-container">
        <div>
          <nav class="crumb"><a href="/">游戏乐园</a><span>›</span><span>遗失月冕</span></nav>
          <h1>遗失月冕 <small>甲骨突围</small></h1>
          <p>发射甲骨字弹，守住月冕庭院。字越复杂，火力越强。</p>
        </div>
        <button class="dc-button game-fullscreen" type="button" @click="fullscreen">{{ isFullscreen ? '退出全屏' : '全屏游玩' }}</button>
      </section>

      <section class="game-card dc-container is-playing">
        <div ref="shell" class="game-frame-wrap">
          <iframe
            ref="frame"
            class="game-frame"
            :src="gameUrl"
            title="遗失月冕：甲骨突围"
            allow="fullscreen; autoplay"
            allowfullscreen
          ></iframe>
          <div class="game-float" role="group" aria-label="游戏快捷控制">
            <button type="button" class="game-float-btn" :aria-pressed="playing" @click="togglePause">{{ playing ? '暂停' : '继续' }}</button>
            <button type="button" class="game-float-btn" :aria-pressed="muted" @click="toggleMute">{{ muted ? '取消静音' : '静音' }}</button>
            <a class="game-float-btn" href="/">返回乐园</a>
          </div>
        </div>
      </section>
    </template>

    <SiteFooter />
    <MobileTabBar current-site="play" />
  </div>
</template>

<style scoped>
.play-shell{min-height:100%;display:flex;flex-direction:column}
.play-main{flex:1;padding-bottom:12px}
.hub-hero{display:grid;grid-template-columns:1.25fr .75fr;align-items:center;gap:32px;padding-block:38px 26px}
.play-kicker{display:inline-flex;padding:5px 13px;border-radius:999px;background:var(--wash-1);color:var(--cinnabar);font-family:var(--round);font-size:13px;letter-spacing:.08em}
.hub-hero h1,.game-heading h1{font-family:var(--round);font-size:clamp(36px,5vw,60px);line-height:1.18;margin:12px 0 12px}
.hub-hero p,.game-heading p{color:var(--ink-soft);font-size:16px;line-height:1.85;max-width:56ch}
.hero-actions{display:flex;flex-wrap:wrap;gap:10px;margin-top:20px}
.hero-stats{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-top:24px;padding-top:18px;border-top:1px dashed var(--line);max-width:560px}
.hero-stats div{display:flex;flex-direction:column}
.hero-stats b{font-family:var(--round);font-size:24px;color:var(--cinnabar);line-height:1.2}
.hero-stats span{font-size:13px;color:var(--ink-faint)}
.hero-orbit{position:relative;width:220px;height:220px;justify-self:center;border:2px dashed var(--line);border-radius:50%;display:grid;place-items:center;background:radial-gradient(circle,var(--wash-1),transparent 68%)}
.hero-orbit span{font-family:var(--brush);font-size:78px;color:var(--cinnabar);transform:rotate(-8deg)}
.hero-orbit i{position:absolute;width:26px;height:26px;border-radius:var(--radius-sm);background:var(--gold);right:8px;top:28px;rotate:12deg}
.hero-orbit b{position:absolute;left:4px;bottom:32px;font-family:var(--round);font-size:30px;color:var(--celadon);rotate:9deg}
.hero-orbit em{position:absolute;right:18px;bottom:20px;font-style:normal;font-family:var(--round);font-size:22px;color:var(--gold);rotate:-8deg}
.sec-head{display:flex;align-items:flex-end;justify-content:space-between;gap:20px;margin:18px 0 16px}
.sec-kicker{color:var(--cinnabar);font-family:var(--round);font-size:13px;letter-spacing:.1em}
.sec-head h2{font-family:var(--round);font-size:var(--dc-fs-h2);margin:4px 0 0}
.sec-head p{color:var(--ink-faint);font-size:14px;max-width:40ch;margin:0;line-height:1.7}
.feature-game{display:grid;grid-template-columns:1.05fr .95fr;overflow:hidden;border:1px solid var(--line);border-radius:var(--dc-card-radius);background:var(--card-grad);box-shadow:0 5px 0 var(--line),var(--shadow);text-decoration:none;color:inherit;transition:transform .16s ease}
.feature-game:hover{transform:translateY(-2px)}
.feature-cover{position:relative;min-height:100%;background:#0b0810}
.feature-cover img{width:100%;height:100%;object-fit:cover;display:block}
.cover-badge{position:absolute;left:18px;top:18px;padding:6px 13px;border-radius:999px;background:var(--gold);color:var(--on-accent);font-family:var(--round);font-size:13px}
.feature-info{padding:26px}
.game-label{color:var(--cinnabar);font-family:var(--round);font-size:13px;letter-spacing:.08em}
.feature-info h3{font-family:var(--round);font-size:var(--dc-fs-h3);margin:6px 0 0;line-height:1.35}
.feature-info>p{color:var(--ink-soft);line-height:1.8;margin:12px 0}
.game-tags{display:flex;flex-wrap:wrap;gap:8px}
.game-facts{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:16px;padding-top:14px;border-top:1px dashed var(--line)}
.game-facts div{display:flex;flex-direction:column}
.game-facts b{font-family:var(--round);font-size:24px;color:var(--cinnabar);line-height:1.2}
.game-facts span{color:var(--ink-faint);font-size:13px}
.enter-line{display:inline-flex;align-items:center;gap:6px;margin-top:18px;color:var(--cinnabar);font-family:var(--round);font-size:15px}
.mini-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:14px;margin-top:16px}
.mini-card{display:flex;flex-direction:column;padding:18px;border:1px solid var(--line);border-radius:var(--dc-card-radius);background:var(--card-grad);box-shadow:0 4px 0 var(--line);text-decoration:none;color:inherit;transition:transform .16s ease,border-color .16s ease}
.mini-card:hover{transform:translateY(-3px);border-color:var(--cinnabar)}
.mini-top{display:flex;align-items:center;gap:10px;margin-bottom:10px}
.mini-seal{flex:none;width:42px;height:42px;display:grid;place-items:center;border-radius:var(--radius-sm);background:var(--cinnabar);color:var(--on-accent);font-family:var(--brush);font-size:26px;line-height:1}
.mini-card.tone-celadon .mini-seal{background:var(--celadon)}
.mini-card.tone-gold .mini-seal{background:var(--gold);color:var(--on-accent)}
.mini-card.tone-ink .mini-seal{background:var(--ink)}
.mini-label{font-size:13px;color:var(--ink-faint);line-height:1.4}
.mini-card h3{font-family:var(--round);font-size:var(--dc-fs-h3);margin:0 0 4px}
.mini-card p{color:var(--ink-soft);font-size:15px;line-height:1.8;margin:0;flex:1}
.mini-tags{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px}
.mini-tags span{padding:3px 10px;border-radius:999px;border:1px solid var(--line);font-size:13px;color:var(--ink-faint)}
.mini-card .enter-line{margin-top:14px;font-size:14px}
.hub-more{margin-top:18px}
.more-card{border:1px solid var(--line);border-radius:var(--dc-card-radius);padding:22px 24px;background:color-mix(in srgb,var(--paper) 55%,transparent)}
.more-card h2{font-family:var(--round);font-size:var(--dc-fs-h2);margin:0 0 6px}
.more-card p{color:var(--ink-soft);font-size:15px;margin:0 0 12px}
.more-links{display:flex;flex-wrap:wrap;gap:8px 16px;font-size:14px}
.more-links a{display:inline-flex;align-items:center;min-height:44px;color:var(--cinnabar);text-decoration:none}
.more-links a:hover{text-decoration:underline}
.game-heading{display:flex;align-items:flex-end;justify-content:space-between;gap:20px;padding-block:24px 14px}
.game-heading h1{font-size:var(--dc-fs-h1);margin:8px 0 6px}
.game-heading h1 small{font-size:.45em;color:var(--cinnabar);letter-spacing:.08em;margin-left:10px}
.crumb{display:flex;gap:8px;color:var(--ink-faint);font-size:13px}
.crumb a{color:var(--cinnabar)}
.game-card{overflow:hidden;border:1px solid var(--line);border-radius:var(--dc-card-radius);background:var(--card-grad);box-shadow:0 5px 0 var(--line),var(--shadow)}
.game-frame-wrap{background:#0b0810;padding:10px;position:relative}
.game-frame{display:block;width:100%;height:calc(100dvh - 210px);min-height:min(520px,calc(100dvh - 120px));border:0;border-radius:var(--dc-card-radius);background:#0b0810}
.game-float{display:none;position:absolute;top:calc(10px + env(safe-area-inset-top,0px));left:50%;transform:translateX(-50%);z-index:20;gap:8px;align-items:center;justify-content:center;padding:5px;border-radius:999px;background:rgba(10,8,18,.82);border:1px solid rgba(255,209,102,.45);backdrop-filter:blur(6px);box-shadow:0 4px 18px rgba(0,0,0,.35)}
.game-float-btn{min-height:44px;display:inline-flex;align-items:center;justify-content:center;padding:6px 14px;border:1px solid rgba(255,209,102,.5);border-radius:999px;background:rgba(28,20,44,.86);color:#ffe6a8;font:inherit;font-size:13px;font-weight:600;line-height:1.2;text-decoration:none;cursor:pointer;white-space:nowrap;touch-action:manipulation}
.game-float-btn[aria-pressed="true"]{background:rgba(255,209,102,.26);color:#fff6d8}
.game-float-btn:hover,.game-float-btn:focus-visible{border-color:#ffd166;color:#fff}
.game-frame-wrap:fullscreen .game-float{display:flex}
.game-frame-wrap:fullscreen{width:100vw;height:100vh;padding:0;background:#0b0810}
.game-frame-wrap:fullscreen .game-frame{width:100%;height:100%;border-radius:0}
.play-shell.on-game .game-heading{padding-block:12px}
.play-shell.on-game .game-frame{height:calc(100dvh - 168px);min-height:min(560px,calc(100dvh - 120px))}
@media(max-width:960px){
  .mini-grid{grid-template-columns:repeat(2,1fr)}
  .feature-game{grid-template-columns:1fr}
  .feature-cover{aspect-ratio:2/1}
}
@media(max-width:768px){
  .hub-hero{grid-template-columns:1fr;padding-block:24px 16px}
  .hero-orbit{width:150px;height:150px}
  .hero-orbit span{font-size:56px}
  .hero-stats{grid-template-columns:repeat(2,1fr)}
  .sec-head{flex-direction:column;align-items:flex-start;gap:6px}
  .game-heading{align-items:flex-start;flex-direction:column;padding-block:18px 12px}
  .game-fullscreen{align-self:flex-start}
  .game-card{border-radius:var(--dc-card-radius)}
  .game-frame-wrap{padding:6px}
  .game-frame{height:calc(100dvh - 190px);min-height:min(500px,calc(100dvh - 110px));border-radius:var(--radius)}
  .game-float{display:flex;top:calc(12px + env(safe-area-inset-top,0px))}
  .play-shell.on-game .game-heading{display:none}
  .play-shell.on-game .game-frame-wrap{position:fixed;inset:0;z-index:10000;padding:0}
  .play-shell.on-game .game-frame{height:100dvh;min-height:0;border-radius:0}
  .mini-grid{grid-template-columns:1fr}
}
@media(max-width:420px){
  .mini-grid{grid-template-columns:1fr}
  .feature-info{padding:18px}
}
@media(max-height:520px){
  .play-shell.on-game .game-heading{display:none}
  .play-shell.on-game .game-frame-wrap{position:fixed;inset:0;z-index:10000;padding:0}
  .play-shell.on-game .game-frame{height:100dvh;min-height:0;border-radius:0}
  .game-float{display:flex}
}
@media(prefers-reduced-motion:reduce){
  .play-shell *{transition:none!important}
}
</style>