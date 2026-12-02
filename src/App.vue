<script setup lang="ts">
import { computed, ref } from 'vue'
import SiteHeader from '../vendor/diuci-core/components/SiteHeader.vue'
import SiteFooter from '../vendor/diuci-core/components/SiteFooter.vue'
import MobileTabBar from '../vendor/diuci-core/components/MobileTabBar.vue'

const isGame = location.pathname.includes('/lost-moon/')
const frame = ref<HTMLIFrameElement | null>(null)
const shell = ref<HTMLDivElement | null>(null)
const gameUrl = '/games/lost-moon/game.html'

const gameTags = ['甲骨字弹', '像素庭院', '笔画进阶', '键盘 / 触屏']
const facts = [
  { value: '261', label: '个甲骨字形' },
  { value: '4', label: '档笔画难度' },
  { value: '12', label: '种字源强化' }
]

async function fullscreen() {
  const target = shell.value
  if (!target) return
  if (document.fullscreenElement) await document.exitFullscreen()
  else await target.requestFullscreen()
}
</script>

<template>
  <div class="play-shell" :class="{ 'on-game': isGame }">
    <SiteHeader current-site="play" />
    <main class="dc-page-in play-main">
      <section v-if="!isGame" class="play-hero dc-container">
        <div class="hero-copy">
          <span class="play-kicker">中文游戏乐园</span>
          <h1>玩中文，也玩得认真</h1>
          <p>把汉字、诗词和文字游戏做成能反复玩的小乐园。第一个游戏，从一枚甲骨字弹开始。</p>
          <div class="hero-actions">
            <a class="dc-button" href="/lost-moon/">开始游戏</a>
            <a class="dc-chip" href="#first-game">看看玩法</a>
          </div>
        </div>
        <div class="hero-orbit" aria-hidden="true"><span>甲</span><i></i><b>字</b></div>
      </section>

      <section v-else class="game-heading dc-container">
        <div>
          <nav class="crumb"><a href="/">游戏乐园</a><span>›</span><span>遗失月冕</span></nav>
          <h1>遗失月冕 <small>甲骨突围</small></h1>
          <p>发射甲骨字弹，守住月冕庭院。字越复杂，火力越强。</p>
        </div>
        <button class="dc-button game-fullscreen" type="button" @click="fullscreen">全屏游玩</button>
      </section>

      <section id="first-game" class="game-card dc-container" :class="{ 'is-playing': isGame }">
        <div v-if="!isGame" class="game-cover">
          <img src="/images/lost-moon-cover.png" alt="遗失月冕甲骨突围游戏画面" width="1200" height="630">
          <span class="cover-badge">首个上线游戏</span>
        </div>
        <div v-else ref="shell" class="game-frame-wrap">
          <iframe
            ref="frame"
            class="game-frame"
            :src="gameUrl"
            title="遗失月冕：甲骨突围"
            allow="fullscreen; autoplay"
            allowfullscreen
          ></iframe>
        </div>
        <div class="game-info">
          <div class="game-title-row">
            <div>
              <span class="game-label">生存射击 · 文字进阶</span>
              <h2>遗失月冕：甲骨突围</h2>
            </div>
            <a v-if="!isGame" class="dc-button" href="/lost-moon/">进入游戏</a>
          </div>
          <p>从少笔画的启字，打到复杂古篆。Boss 击破后可选择字义穿透、甲骨回响、铭文速写等强化。</p>
          <div class="game-tags"><span v-for="tag in gameTags" :key="tag" class="dc-chip">{{ tag }}</span></div>
          <div class="game-facts"><div v-for="fact in facts" :key="fact.label"><b>{{ fact.value }}</b><span>{{ fact.label }}</span></div></div>
        </div>
      </section>
    </main>
    <SiteFooter />
    <MobileTabBar current-site="play" />
  </div>
</template>

<style scoped>
.play-shell{min-height:100%;display:flex;flex-direction:column}
.play-main{flex:1;padding-bottom:12px}
.play-hero{display:grid;grid-template-columns:1.3fr .7fr;align-items:center;gap:32px;padding-block:36px 24px}
.play-kicker{display:inline-flex;padding:5px 13px;border-radius:999px;background:var(--wash-1);color:var(--cinnabar);font-family:var(--round);font-size:13px;letter-spacing:.08em}
.play-hero h1,.game-heading h1{font-family:var(--round);font-size:clamp(32px,4.5vw,54px);line-height:1.18;margin:12px 0 10px}
.play-hero p,.game-heading p{color:var(--ink-soft);font-size:16px;line-height:1.8;max-width:52ch}
.hero-actions{display:flex;flex-wrap:wrap;gap:10px;margin-top:20px}
.hero-orbit{position:relative;width:220px;height:220px;justify-self:center;border:2px dashed var(--line);border-radius:50%;display:grid;place-items:center;background:radial-gradient(circle,var(--wash-1),transparent 68%)}
.hero-orbit span{font-family:var(--brush);font-size:76px;color:var(--cinnabar);transform:rotate(-8deg)}
.hero-orbit i{position:absolute;width:26px;height:26px;border-radius:8px;background:var(--gold);right:8px;top:28px;rotate:12deg}
.hero-orbit b{position:absolute;left:4px;bottom:32px;font-family:var(--round);font-size:30px;color:var(--celadon);rotate:9deg}
.game-heading{display:flex;align-items:flex-end;justify-content:space-between;gap:20px;padding-block:24px 14px}
.game-heading h1{font-size:clamp(28px,3.8vw,42px);margin:8px 0 6px}
.game-heading h1 small{font-size:.45em;color:var(--cinnabar);letter-spacing:.08em;margin-left:10px}
.crumb{display:flex;gap:8px;color:var(--ink-faint);font-size:13px}
.crumb a{color:var(--cinnabar)}
.game-card{overflow:hidden;border:1px solid var(--line);border-radius:28px;background:var(--card-grad);box-shadow:0 5px 0 var(--line),var(--shadow)}
.game-cover{position:relative;aspect-ratio:2/1;overflow:hidden;background:#0b0810}
.game-cover img{width:100%;height:100%;object-fit:cover;display:block}
.cover-badge{position:absolute;left:20px;top:20px;padding:6px 13px;border-radius:999px;background:var(--gold);color:#241a08;font-family:var(--round);font-size:13px}
.game-info{padding:22px}
.game-title-row{display:flex;align-items:center;justify-content:space-between;gap:16px}
.game-label{color:var(--cinnabar);font-family:var(--round);font-size:13px;letter-spacing:.08em}
.game-info h2{font-family:var(--round);font-size:26px;margin:5px 0 0}
.game-info>p{color:var(--ink-soft);line-height:1.8;margin:12px 0}
.game-tags{display:flex;flex-wrap:wrap;gap:8px}
.game-facts{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-top:18px;padding-top:16px;border-top:1px dashed var(--line)}
.game-facts div{display:flex;align-items:baseline;gap:8px}
.game-facts b{font-family:var(--round);font-size:26px;color:var(--cinnabar)}
.game-facts span{color:var(--ink-faint);font-size:13px}
.game-frame-wrap{background:#0b0810;padding:10px}
.game-frame{display:block;width:100%;height:calc(100dvh - 210px);min-height:min(520px,calc(100dvh - 120px));border:0;border-radius:20px;background:#0b0810}
.game-frame-wrap:fullscreen{width:100vw;height:100vh;padding:0;background:#0b0810}
.game-frame-wrap:fullscreen .game-frame{width:100%;height:100%;border-radius:0}
.play-shell.on-game .game-info{display:none}
.play-shell.on-game .game-heading{padding-block:12px}
.play-shell.on-game .game-frame{height:calc(100dvh - 168px);min-height:min(560px,calc(100dvh - 120px))}
.is-playing .game-info{padding-top:16px}
@media(max-width:768px){
  .play-hero{grid-template-columns:1fr;padding-block:24px 16px}
  .hero-orbit{width:150px;height:150px}
  .hero-orbit span{font-size:54px}
  .game-heading{align-items:flex-start;flex-direction:column;padding-block:18px 12px}
  .game-fullscreen{align-self:flex-start}
  .game-card{border-radius:22px}
  .game-info{padding:16px}
  .game-title-row{align-items:flex-start;flex-direction:column}
  .game-info h2{font-size:22px}
  .game-facts{gap:8px}
  .game-facts div{flex-direction:column;gap:2px}
  .game-facts b{font-size:23px}
  .game-frame-wrap{padding:6px}
  .game-frame{height:calc(100dvh - 190px);min-height:min(500px,calc(100dvh - 110px));border-radius:16px}
  .play-shell.on-game .game-heading{display:none}
  .play-shell.on-game .game-frame-wrap{position:fixed;inset:0;z-index:10000;padding:0}
  .play-shell.on-game .game-frame{height:100dvh;min-height:0;border-radius:0}
}
@media(max-height:520px){
  .play-shell.on-game .game-heading{display:none}
  .play-shell.on-game .game-frame-wrap{position:fixed;inset:0;z-index:10000;padding:0}
  .play-shell.on-game .game-frame{height:100dvh;min-height:0;border-radius:0}
}
</style>
