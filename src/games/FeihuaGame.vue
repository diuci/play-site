<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'
import {
  dailyKey, dailyFeihuaChar, feihuaPool, judgeFeihua, feihuaHint,
  scoreGain, bestKey, historyKey,
} from './logic.mjs'
import feihuaData from '../data/games/feihua.json'
import { setGameRecord, getGameRecord, recordRecent } from '../../vendor/diuci-core/runtime/progress.mjs'

const LIMIT_SECONDS = 60
const lines = feihuaData as any[]
const totalLines = lines.length.toLocaleString('en-US')
const day = ref(dailyKey())
const char = ref(dailyFeihuaChar(day.value))
const poolCount = computed(() => feihuaPool(lines, char.value).length)

const phase = ref<'idle' | 'playing' | 'done'>('idle')
const practiceMode = ref(false)
const paused = ref(false)
let pausedAt = 0
const input = ref('')
const composing = ref(false)
const used = ref<string[]>([])
const answered = ref<any[]>([])
const attempts = ref(0)
const score = ref(0)
const streak = ref(0)
const bestStreak = ref(0)
const best = ref(0)
const history = ref<any[]>([])
const startedAt = ref(0)
const finishedAt = ref(0)
const nowTick = ref(Date.now())
const feedback = ref<{ kind: 'ok' | 'bad'; title: string; text?: string; sub: string } | null>(null)
const hint = ref<{ head: string; author: string; title: string } | null>(null)
const liveText = ref('')
const inputEl = ref<HTMLInputElement | null>(null)
let timer: ReturnType<typeof setInterval> | null = null
let saved = false

const elapsed = computed(() => {
  if (phase.value === 'idle') return 0
  const end = phase.value === 'done' ? finishedAt.value : nowTick.value
  return Math.max(0, Math.floor((end - startedAt.value) / 1000))
})
const remaining = computed(() => Math.max(0, LIMIT_SECONDS - elapsed.value))
const timeText = computed(() => practiceMode.value ? '不限时' : `剩余 ${String(remaining.value).padStart(2, '0')}s`)
const progressPct = computed(() => practiceMode.value ? '100%' : `${(remaining.value / LIMIT_SECONDS) * 100}%`)
const warn = computed(() => phase.value === 'playing' && !practiceMode.value && remaining.value <= 10)
const badge = computed(() => {
  if (score.value >= 120) return '诗兴大发'
  if (score.value >= 80) return '出口成章'
  if (score.value >= 50) return '腹有诗书'
  if (score.value >= 20) return '小有诗才'
  return '再接再厉'
})

function loadStore() {
  try {
    best.value = Number(localStorage.getItem(bestKey('feihua')) || 0) || 0
    const raw = JSON.parse(localStorage.getItem(historyKey('feihua')) || '[]')
    history.value = Array.isArray(raw) ? raw.slice(0, 5) : []
  } catch { best.value = 0; history.value = [] }
}
function saveStore(rec: any) {
  try {
    if (score.value > best.value) { best.value = score.value; localStorage.setItem(bestKey('feihua'), String(best.value)) }
    history.value = [rec, ...history.value].slice(0, 5)
    localStorage.setItem(historyKey('feihua'), JSON.stringify(history.value))
  } catch { /* 无痕模式：不阻断游戏 */ }
  try {
    const prev = getGameRecord('play', 'feihua') || {}
    setGameRecord('play', 'feihua', { best: Math.max(Number(prev.best) || 0, score.value), lastScore: score.value, plays: (Number(prev.plays) || 0) + 1, lastAt: Date.now() })
    recordRecent('play', { type: 'game', id: 'feihua', title: '飞花令', url: '/feihua/', sub: '游戏战绩' })
  } catch { /* 存储不可用时静默降级 */ }
}
function stopTimer() { if (timer) { clearInterval(timer); timer = null } }
function startTimer() {
  stopTimer()
  startedAt.value = Date.now(); nowTick.value = Date.now()
  timer = setInterval(() => {
    nowTick.value = Date.now()
    if (phase.value === 'playing' && !practiceMode.value && LIMIT_SECONDS - Math.floor((nowTick.value - startedAt.value) / 1000) <= 0) finish()
  }, 100)
}
function focusInput() { nextTick(() => { try { inputEl.value?.focus() } catch { /* 忽略 */ } }) }
function togglePause() {
  if (phase.value !== 'playing') return
  if (paused.value) {
    paused.value = false
    if (pausedAt) { startedAt.value += Date.now() - pausedAt; pausedAt = 0 }
    startTimer(); focusInput(); liveText.value = '已继续。'
  } else {
    paused.value = true; pausedAt = Date.now(); stopTimer(); liveText.value = '已暂停。'
  }
}
function start() {
  stopTimer()
  paused.value = false; pausedAt = 0
  day.value = dailyKey(); char.value = dailyFeihuaChar(day.value)
  input.value = ''; used.value = []; answered.value = []; attempts.value = 0
  score.value = 0; streak.value = 0; bestStreak.value = 0
  feedback.value = null; hint.value = null; saved = false
  liveText.value = practiceMode.value ? `今日令字「${char.value}」，练习模式不限时` : `今日令字「${char.value}」，六十秒计时开始`
  phase.value = 'playing'
  startTimer()
  focusInput()
}
function finish() {
  if (phase.value !== 'playing') return
  stopTimer(); finishedAt.value = Date.now(); phase.value = 'done'
  if (!saved) {
    saved = true
    saveStore({
      date: day.value, char: char.value, score: score.value,
      correct: answered.value.length, tries: attempts.value,
      bestStreak: bestStreak.value, seconds: Math.floor((finishedAt.value - startedAt.value) / 1000),
      practice: practiceMode.value,
    })
  }
  liveText.value = `本局结束，得分 ${score.value} 分，共默写 ${answered.value.length} 句`
}
function onEnter(e: KeyboardEvent) {
  e.preventDefault()
  if (e.isComposing || composing.value) return
  submit()
}
function onCompositionEnd(e: CompositionEvent) {
  composing.value = false
  input.value = (e.target as HTMLInputElement).value
}
function submit() {
  if (phase.value !== 'playing' || composing.value) return
  const raw = input.value
  const r = judgeFeihua(raw, char.value, lines, new Set(used.value))
  if (r.reason === 'empty') { feedback.value = null; focusInput(); return }
  attempts.value += 1
  if (r.ok) {
    const gain = scoreGain(streak.value)
    score.value += gain
    streak.value += 1
    if (streak.value > bestStreak.value) bestStreak.value = streak.value
    used.value.push(r.line.t)
    answered.value.push({ line: r.line, gain })
    feedback.value = {
      kind: 'ok', title: `答对了！+${gain} 分`, text: r.line.t,
      sub: `出自${r.line.dynasty ? r.line.dynasty + '·' : ''}${r.line.author}《${r.line.title}》。`,
    }
    liveText.value = `答对了，加 ${gain} 分。${r.line.t}，出自${r.line.author}《${r.line.title}》`
    input.value = ''; hint.value = null
  } else if (r.reason === 'no-char') {
    feedback.value = { kind: 'bad', title: '这句里没有令字', sub: `「${r.text}」不含「${char.value}」字，换一句含「${char.value}」的诗句。` }
    liveText.value = `回答不对：这句里没有${char.value}字`
  } else if (r.reason === 'used') {
    feedback.value = { kind: 'bad', title: '这句已经答过了', sub: `「${r.line.t}」已经记在成绩里，换一句没答过的。` }
    liveText.value = '这句已经答过了，换一句'
  } else {
    feedback.value = { kind: 'bad', title: '诗库中没有找到这句', sub: `请检查有没有写错字。须是站内诗库里的原句，含「${char.value}」字，标点可省略。` }
    liveText.value = '诗库中没有找到这句，请检查错别字'
  }
  focusInput()
}
function useHint() {
  if (phase.value !== 'playing') return
  const h = feihuaHint(lines, char.value, new Set(used.value))
  if (h) hint.value = h
  focusInput()
}
function reset() {
  stopTimer(); phase.value = 'idle'; paused.value = false; pausedAt = 0; input.value = ''; used.value = []; answered.value = []
  attempts.value = 0; score.value = 0; streak.value = 0; bestStreak.value = 0
  feedback.value = null; hint.value = null
}
onMounted(loadStore)
onUnmounted(stopTimer)
</script>

<template>
  <section class="game-board feihua-board" aria-label="飞花令游戏区" :data-feihua-char="char">
    <div class="hud" aria-label="战绩">
      <div class="hud-cell"><span class="hud-k">得分</span><b class="hud-v" data-hud="score">{{ score }}</b></div>
      <div class="hud-cell"><span class="hud-k">连击</span><b class="hud-v" data-hud="streak">{{ streak }}</b></div>
      <div class="hud-cell"><span class="hud-k">已答</span><b class="hud-v" data-hud="progress">{{ answered.length }} 句</b></div>
      <div class="hud-cell"><span class="hud-k">时限</span><b class="hud-v" :class="{ warn }" data-hud="time">{{ phase === 'idle' ? (practiceMode ? '不限时' : '60s') : timeText }}</b></div>
      <div class="hud-cell hud-best"><span class="hud-k">最佳</span><b class="hud-v">{{ best }}</b></div>
      <button v-if="phase === 'playing'" type="button" class="btn-ghost pause-btn" data-action="pause" :aria-pressed="paused" @click="togglePause">{{ paused ? '继续' : '暂停' }}</button>
    </div>
    <div class="time-bar" aria-hidden="true"><span :class="{ warn }" :style="{ width: phase === 'idle' ? '100%' : progressPct }"></span></div>

    <div v-if="phase === 'idle'" class="board-start feihua-start">
      <div class="start-mark feihua-mark" aria-hidden="true">{{ char }}</div>
      <p class="feihua-day">今日令字 · {{ day }}</p>
      <h2>六十秒，默写含「{{ char }}」的诗句</h2>
      <p>从站内 {{ totalLines }} 句诗文里默写原句，含令字即可，同一句不能重复。答对 +10 分，连击每级再 +2（最高 +20）。</p>
      <p class="feihua-pool">今日诗库共 <b>{{ poolCount }}</b> 句可选 · 诗库取自公版古诗文语料</p>
      <button type="button" class="btn-main" data-action="start" @click="start">开始今日飞花令 <span aria-hidden="true">→</span></button>
      <label class="mode-check"><input v-model="practiceMode" type="checkbox"> 练习模式（关闭倒计时）</label>
      <p class="key-tip">输入后按 Enter 提交，手机上用输入法直接打整句；想不起来可点「给个提示」。</p>
      <div v-if="best > 0 || history.length" class="record-box feihua-record">
        <div class="record-row"><span>本机最佳</span><b>{{ best }} 分</b></div>
        <div class="record-row"><span>最近一局</span><span>{{ history[0].date }} · 令字「{{ history[0].char }}」 · {{ history[0].score }} 分</span></div>
      </div>
    </div>

    <div v-if="paused && phase === 'playing'" class="board-pause" role="dialog" aria-modal="true" aria-label="已暂停">
      <span class="start-mark" aria-hidden="true">{{ char }}</span>
      <h2>已暂停</h2>
      <p>计时已停，准备好的时候继续默写。</p>
      <button type="button" class="btn-main" data-action="resume" @click="togglePause">继续答题 <span aria-hidden="true">→</span></button>
    </div>
    <div v-else-if="phase === 'playing'" class="board-play feihua-play">
      <div class="prompt prompt-feihua">
        <span class="ling-seal" aria-hidden="true">{{ char }}</span>
        <div>
          <p class="prompt-q">写出一句含「{{ char }}」的诗词</p>
          <p class="prompt-sub">须出自站内诗库 · 同一句不能重复 · 标点可省略</p>
        </div>
      </div>

      <form class="feihua-form" @submit.prevent="submit">
        <input
          id="feihua-input" ref="inputEl" v-model="input" class="feihua-input"
          data-feihua-input type="text" inputmode="text" enterkeyhint="done"
          autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"
          maxlength="28" :placeholder="`输入含「${char}」的诗句…`"
          aria-label="输入含令字的诗句"
          @keydown.enter="onEnter" @compositionstart="composing = true" @compositionend="onCompositionEnd"
        />
        <button type="submit" class="btn-main feihua-submit" data-action="submit">提交</button>
      </form>
      <div class="feihua-tools">
        <button type="button" class="btn-ghost feihua-hint-btn" data-action="hint" @click="useHint">给个提示</button>
        <button type="button" class="btn-ghost feihua-finish-btn" data-action="finish" @click="finish">提前结束</button>
        <span class="feihua-count">诗库 {{ poolCount }} 句 · 已答 {{ answered.length }} 句</span>
      </div>
      <p v-if="hint" class="feihua-hint" data-hint>提示：以「{{ hint.head }}」开头——{{ hint.author }}《{{ hint.title }}》</p>

      <div v-if="feedback" class="feedback feihua-feedback" :class="feedback.kind" role="status" data-feedback :data-feedback-kind="feedback.kind">
        <div class="fb-head">
          <b>{{ feedback.title }}</b>
          <span v-if="feedback.kind === 'ok' && streak >= 2" class="fb-streak">连击 ×{{ streak }}</span>
        </div>
        <p v-if="feedback.kind === 'ok'" class="fb-right"><strong>{{ feedback.text }}</strong></p>
        <p class="fb-exp">{{ feedback.sub }}</p>
      </div>

      <div v-if="answered.length" class="feihua-answered">
        <h3>已答诗句 <span>{{ answered.length }}</span></h3>
        <ul>
          <li v-for="a in answered.slice().reverse()" :key="a.line.t">
            <span class="ans-line">{{ a.line.t }}</span>
            <span class="ans-src">{{ a.line.dynasty ? a.line.dynasty + '·' : '' }}{{ a.line.author }}《{{ a.line.title }}》</span>
            <b class="ans-gain">+{{ a.gain }}</b>
          </li>
        </ul>
      </div>
      <p class="sr-live" aria-live="polite">{{ liveText }}</p>
    </div>

    <div v-else class="board-done" data-result>
      <div class="result-head">
        <span class="result-badge">{{ badge }}</span>
        <p class="result-label">飞花令 · 今日令字「{{ char }}」 · 本局得分</p>
        <p class="result-score" data-result-score>{{ score }}</p>
        <p class="result-sub">默写 {{ answered.length }} 句 · 尝试 {{ attempts }} 次 · 最高连击 {{ bestStreak }} · 用时 {{ elapsed }} 秒<span v-if="score >= best && score > 0"> · 刷新本机最佳！</span></p>
        <div class="result-actions">
          <button type="button" class="btn-main" data-action="restart" @click="start">再来一局</button>
          <a class="btn-ghost" href="/">换一款游戏</a>
        </div>
      </div>
      <div v-if="answered.length" class="review-box">
        <h3>本局默写的诗句（{{ answered.length }}）</h3>
        <ul class="review-list feihua-result-list">
          <li v-for="(a, i) in answered" :key="a.line.t">
            <p class="rev-q">{{ i + 1 }}. {{ a.line.t }} <b class="ans-gain">+{{ a.gain }}</b></p>
            <p class="rev-exp">出自{{ a.line.dynasty ? a.line.dynasty + '·' : '' }}{{ a.line.author }}《{{ a.line.title }}》。</p>
          </li>
        </ul>
      </div>
      <p v-else class="empty-tip">这一局还没写出诗句。今日令字「{{ char }}」，诗库里有 {{ poolCount }} 句等着你。</p>
    </div>
  </section>
</template>