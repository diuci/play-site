<script setup lang="ts">
import { computed } from 'vue'
import SiteHeader from '../../vendor/diuci-core/components/SiteHeader.vue'
import SiteFooter from '../../vendor/diuci-core/components/SiteFooter.vue'
import MobileTabBar from '../../vendor/diuci-core/components/MobileTabBar.vue'
import PlayGame from './PlayGame.vue'
import FeihuaGame from './FeihuaGame.vue'
import manifest from '../data/games/manifest.json'

type GameId = 'feihua' | 'chengyu' | 'xiehouyu' | 'duilian' | 'chaizi' | 'jieju' | 'cuozi' | 'pianpang'
const props = defineProps<{ game: GameId }>()

const meta: Record<GameId, { kicker: string; title: string; seal: string; lead: string; rules: string[]; used: string; links: { label: string; href: string }[]; tone: string }> = {
  feihua: {
    kicker: '飞花令 · 诗词接令',
    title: '飞花令',
    seal: '令',
    lead: '今日令字一出，满座寻诗。六十秒内默写含令字的诗句，须出自站内诗库，同一句不能重复。',
    rules: ['每日令字按日期轮换，同一天全站相同；', '60 秒内输入含令字的诗句，按 Enter 提交，标点可省略；', '答对 +10 分，连击每级再 +2（最高 +20），写错不扣分；', '可点「给个提示」看题头与出处；成绩只存在本机浏览器。'],
    used: '学语文 800 篇古诗文（课内必背 + 课外名篇）',
    links: [{ label: '学语文 · 800 篇古诗文', href: 'https://k12.diuci.com/' }, { label: '名句主题', href: 'https://k12.diuci.com/mingju' }, { label: '修辞卡片', href: 'https://k12.diuci.com/rhetoric/' }, { label: '积累馆 · 故事馆', href: 'https://ciju.diuci.com/gushi/' }],
    tone: 'peach',
  },
  chengyu: {
    kicker: '成语接龙 · 首尾相衔',
    title: '成语接龙',
    seal: '龙',
    lead: '上一成语的尾字，接下一成语的首字；同字优先，同音（不计声调）也算接上。八步连成一条龙。',
    rules: ['每局 8 步，从一条有后续的成语出发；', '四个选项里只有一个能接上，接法分「同字」与「同音」；', '每题都附出处与用法，错了也能顺手记一个成语；', '键盘按 1–4 作答，Enter 下一题。'],
    used: '积累馆 1000 个成语典故（含释义、出处与用法）与故事馆',
    links: [{ label: `积累馆 · 成语典故 ${manifest.counts.chengyu}`, href: 'https://ciju.diuci.com/chengyu/' }, { label: '积累馆 · 故事馆', href: 'https://ciju.diuci.com/gushi/' }, { label: '学语文 · 字词辨析', href: 'https://k12.diuci.com/zibian/' }, { label: '名言警句', href: 'https://ciju.diuci.com/mingyan/' }],
    tone: 'celadon',
  },
  xiehouyu: {
    kicker: '歇后语配对 · 前句配后句',
    title: '歇后语配对',
    seal: '歇',
    lead: '前半句是引子，后半句才是真意。四选一，把「泰山顶上散步」配上「没奔头」。',
    rules: ['每局 8 题，每题给出前半句与四个后半句；', '选出正确搭配，立刻看整句与用法提示；', '答对 +10 分，连击加成，答题用时越短越从容；', '键盘按 1–4 作答，Enter 下一题。'],
    used: '积累馆 1500 条歇后语',
    links: [{ label: '积累馆 · 歇后语大全', href: 'https://ciju.diuci.com/xiehouyu/' }, { label: '名言警句', href: 'https://ciju.diuci.com/mingyan/' }, { label: '对联库', href: 'https://ciju.diuci.com/duilian/' }],
    tone: 'gold',
  },
  duilian: {
    kicker: '对联拼配 · 上联配下联',
    title: '对联拼配',
    seal: '联',
    lead: '上联已挂，下联待配。看字数、看对仗、看意境，从四副下联里挑出原配。',
    rules: ['每局 8 题，四个干扰项尽量与正确下联字数相近；', '选出下联后，展示出处与对仗提示；', '答对 +10 分，连击加成；', '键盘按 1–4 作答，Enter 下一题。'],
    used: '积累馆 500 副对联 + 学语文声律启蒙',
    links: [{ label: '积累馆 · 对联库', href: 'https://ciju.diuci.com/duilian/' }, { label: '学语文 · 声律启蒙', href: 'https://k12.diuci.com/shenglv/' }, { label: '名句主题', href: 'https://k12.diuci.com/mingju' }],
    tone: 'ink',
  },
  chaizi: {
    kicker: '拆字合体 · 字谜四选一',
    title: '拆字合体',
    seal: '字',
    lead: '一条字谜，四个候选字。看拆字、增损与会意，把谜面和谜底对上号。',
    rules: ['每局 8 题，谜面取自猜字谜真源库；', '四个选项里只有一个正确谜底，答后看谜种与出处；', '答对 +10 分，连击加成；支持每日挑战与练习模式；', '键盘按 1–4 作答，Enter 下一题，Esc / P 暂停。'],
    used: '猜字谜 1000 篇字谜 + 画甲骨 261 个甲骨字',
    links: [{ label: '猜字谜 · 字谜工坊', href: 'https://zimi.diuci.com/' }, { label: '猜字谜 · 字谜清单', href: 'https://zimi.diuci.com/book/list' }, { label: '画甲骨 · 看看字形', href: 'https://jiagu.diuci.com/' }],
    tone: 'gold',
  },
  jieju: {
    kicker: '诗词接句 · 上句接下句',
    title: '诗词接句',
    seal: '句',
    lead: '上句已出，下句待续。从四句诗里挑出同一首诗的原配下句，句句有出处。',
    rules: ['每局 8 题，给出上句，四个选项里只有一个原配下句；', '干扰项尽量与正确下句字数相近，逼你看意境与平仄，而不是数长短；', '答对 +10 分，连击加成；答后显示作者、篇名与原句；', '键盘按 1–4 作答，Enter 下一题，Esc / P 暂停。'],
    used: '学语文 800 篇古诗文 + 故事馆诗文典故',
    links: [{ label: '学语文 · 800 篇古诗文', href: 'https://k12.diuci.com/' }, { label: '名句主题', href: 'https://k12.diuci.com/mingju' }, { label: '文章里的故事 · 故事馆', href: 'https://ciju.diuci.com/gushi/' }],
    tone: 'peach',
  },
  cuozi: {
    kicker: '成语找错字 · 易错字辨析',
    title: '成语找错字',
    seal: '正',
    lead: '四个成语，只有一个写法完全正确。三个干扰项各藏着一个常见错别字，找出它。',
    rules: ['每局 8 题，从学语文 20 条易错字表里出题；', '每题四个成语，三个错字选项分别来自其他易错成语；', '选出正确写法后，显示易错字口诀与出处；', '答对 +10 分，连击加成；键盘按 1–4 作答，Enter 下一题。'],
    used: '学语文 20 条易错字表 + 积累馆成语典故',
    links: [{ label: '学语文 · 字词辨析', href: 'https://k12.diuci.com/zibian/' }, { label: '积累馆 · 成语典故', href: 'https://ciju.diuci.com/chengyu/' }, { label: '汉兜 · 形近字卡', href: 'https://handle.diuci.com/cards/' }, { label: '积累馆 · 故事馆', href: 'https://ciju.diuci.com/gushi/' }],
    tone: 'gold',
  },
  pianpang: {
    kicker: '偏旁拼字 · 部件合体',
    title: '偏旁拼字',
    seal: '拼',
    lead: '看清部件，再合整字。日与月相合是「明」，木与木并立是「林」，从四个候选字里挑出拼对的那个。',
    rules: ['每局 8 题，题面给出两个或三个常用部件；', '四个候选字里只有一个正好由这些部件组成；', '选出后显示整字结构、部件写法与一句记忆提示；', '答对 +10 分，连击加成；键盘按 1–4 作答，Enter 下一题。'],
    used: '常用字部件表 + 猜字谜字谜库',
    links: [{ label: '猜字谜 · 字谜工坊', href: 'https://zimi.diuci.com/' }, { label: '画甲骨 · 看看字形', href: 'https://jiagu.diuci.com/' }, { label: '学语文 · 字词辨析', href: 'https://k12.diuci.com/zibian/' }],
    tone: 'celadon',
  },
}
const m = computed(() => meta[props.game])
</script>

<template>
  <div class="play-shell game-shell" :class="`tone-${m.tone}`">
    <SiteHeader current-site="play" />
    <main class="dc-page-in game-page" id="main-content" tabindex="-1">
      <header class="game-top">
        <div class="dc-container game-top-in">
          <nav class="crumb" aria-label="面包屑"><a href="/">游戏乐园</a><span aria-hidden="true">›</span><span aria-current="page">{{ m.title }}</span></nav>
          <div class="game-title-row">
            <span class="game-seal" aria-hidden="true">{{ m.seal }}</span>
            <div>
              <span class="play-kicker">{{ m.kicker }}</span>
              <h1>{{ m.title }}</h1>
            </div>
          </div>
          <p class="game-lead">{{ m.lead }}</p>
        </div>
      </header>

      <div class="dc-container">
        <FeihuaGame v-if="game === 'feihua'" />
        <PlayGame v-else :game="game" />

        <section class="game-guide" aria-labelledby="guide-title">
          <div class="guide-col">
            <h2 id="guide-title">怎么玩</h2>
            <ol class="guide-list">
              <li v-for="rule in m.rules" :key="rule">{{ rule }}</li>
            </ol>
            <p class="guide-used"><b>这个游戏用到的内容：</b>{{ m.used }}</p>
          </div>
          <div class="guide-col">
            <h2>接着逛</h2>
            <ul class="guide-links">
              <li v-for="l in m.links" :key="l.href"><a :href="l.href">{{ l.label }}</a></li>
              <li><a href="/">全部游戏</a></li>
            </ul>
            <p class="guide-note">不用注册、无下载；成绩只保存在本机浏览器里。</p>
          </div>
        </section>
      </div>
    </main>
    <SiteFooter />
    <MobileTabBar current-site="play" />
  </div>
</template>