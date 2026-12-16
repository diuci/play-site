<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import {
  buildChengyuRounds, buildXiehouyuRounds, buildDuilianRounds,
  scoreGain, bestKey, historyKey,
} from './logic.mjs'
import chengyuData from '../data/games/chengyu.json'
import xiehouyuData from '../data/games/xiehouyu.json'
import duilianData from '../data/games/duilian.json'

type GameId = 'feihua' | 'chengyu' | 'xiehouyu' | 'duilian'
const props = defineProps<{ game: GameId }>()

const LIMIT_SECONDS = 60
const ROUNDS = 8
const gameLabels: Record<GameId, string> = { feihua: '飞花令', chengyu: '成语接龙', xiehouyu: '歇后语配对', duilian: '对联拼配' }
const wrongLabels: Record<GameId, string> = { feihua: '这句里没有令字', chengyu: '这题没接上', xiehouyu: '没配对上', duilian: '没对上原配' }

const phase = ref<'idle' | 'playing' | 'done'>('idle')
const rounds = ref<any[]>([])
const idx = ref(0)
const answers = ref<any[]>([])
const revealed = ref(false)
const chosen = ref<number | null>(null)
const lastGain = ref(0)
const score = ref(0)
const streak = ref(0)
const bestStreak = ref(0)
const best = ref(0)
const history = ref<any[]>([])
const nowTick = ref(Date.now())
const startedAt = ref(0)
const finishedAt = ref(0)
let timer: ReturnType<typeof setInterval> | null = null
let saved = false

const round = computed(() => rounds.value[idx.value] || null)
const options = computed<any[]>(() => round.value?.options || [])
const total = computed(() => rounds.value.length)
const answeredCount = computed(() => answers.value.length)
const elapsed = computed(() => {
  if (phase.value === 'idle') return 0
  const end = phase.value === 'done' ? finishedAt.value : nowTick.value
  return Math.max(0, Math.floor((end - startedAt.value) / 1000))
})
const remaining = computed(() => Math.max(0, LIMIT_SECONDS - elapsed.value))
const timeText = computed(() => {
  if (props.game === 'feihua') return `剩余 ${String(remaining.value).padStart(2, '0')}s`
  return `用时 ${elapsed.value}s`
})
const progressText = computed(() => `第 ${Math.min(idx.value + 1, Math.max(total.value, 1))} / ${total.value || ROUNDS} 题`)
const chainWords = computed(() => rounds.value.slice(0, idx.value).map((r) => r.options[r.answer].word))
const currentWordChars = computed(() => Array.from(String(round.value?.current?.word || '')))
const lastChar = computed(() => String(round.value?.current?.word || '').slice(-1))
const lastSyl = computed(() => String(round.value?.current?.pinyin || '').trim().split(/\s+/).pop() || '')
const liveText = ref('')
const currentOption = computed(() => (chosen.value === null || !round.value ? null : round.value.options[chosen.value]))

function loadStore() {
  try {
    best.value = Number(localStorage.getItem(bestKey(props.game)) || 0) || 0
    const raw = JSON.parse(localStorage.getItem(historyKey(props.game)) || '[]')
    history.value = Array.isArray(raw) ? raw.slice(0, 5) : []
  } catch { best.value = 0; history.value = [] }
}
function saveStore(rec: any) {
  try {
    if (score.value > best.value) { best.value = score.value; localStorage.setItem(bestKey(props.game), String(best.value)) }
    history.value = [rec, ...history.value].slice(0, 5)
    localStorage.setItem(historyKey(props.game), JSON.stringify(history.value))
  } catch { /* 无痕模式：不阻断游戏 */ }
}

function genRounds(): any[] {
  if (props.game === 'chengyu') return buildChengyuRounds(chengyuData as any, Math.random, ROUNDS)
  if (props.game === 'xiehouyu') return buildXiehouyuRounds(xiehouyuData as any, Math.random, ROUNDS)
  return buildDuilianRounds(duilianData as any, Math.random, ROUNDS)
}
function stopTimer() { if (timer) { clearInterval(timer); timer = null } }
function startTimer() {
  stopTimer()
  startedAt.value = Date.now(); nowTick.value = Date.now()
  timer = setInterval(() => {
    nowTick.value = Date.now()
    if (phase.value === 'playing' && props.game === 'feihua' && LIMIT_SECONDS - Math.floor((nowTick.value - startedAt.value) / 1000) <= 0) finish()
  }, 200)
}
function start() {
  const list = genRounds()
  rounds.value = list
  idx.value = 0; answers.value = []; score.value = 0; streak.value = 0; bestStreak.value = 0
  revealed.value = false; chosen.value = null; lastGain.value = 0; saved = false; liveText.value = ''
  if (!list.length) return
  phase.value = 'playing'
  startTimer()
  liveText.value = `第 1 题，共 ${list.length} 题`
}
function choose(i: number) {
  if (phase.value !== 'playing' || revealed.value || chosen.value !== null) return
  const r = round.value
  if (!r || i < 0 || i >= r.options.length) return
  chosen.value = i; revealed.value = true
  const ok = i === r.answer
  if (ok) {
    lastGain.value = scoreGain(streak.value)
    score.value += lastGain.value
    streak.value += 1
    if (streak.value > bestStreak.value) bestStreak.value = streak.value
    liveText.value = `回答正确，加 ${lastGain.value} 分。${explain(r, r.options[i])}`
  } else {
    lastGain.value = 0; streak.value = 0
    liveText.value = `回答错误。正确答案：${optionText(r, r.options[r.answer])}。${explain(r, r.options[r.answer])}`
  }
  answers.value.push({ choice: i, answer: r.answer, ok, gain: lastGain.value, roundIdx: idx.value })
}
function next() {
  if (phase.value !== 'playing' || !revealed.value) return
  if (idx.value + 1 >= total.value) { finish(); return }
  idx.value += 1; chosen.value = null; revealed.value = false; lastGain.value = 0
  liveText.value = `第 ${idx.value + 1} 题，共 ${total.value} 题`
}
function finish() {
  if (phase.value !== 'playing') return
  stopTimer(); finishedAt.value = Date.now(); phase.value = 'done'
  if (!saved) {
    saved = true
    saveStore({ date: new Date().toISOString().slice(0, 10), score: score.value, correct: answers.value.filter((a) => a.ok).length, total: total.value, bestStreak: bestStreak.value, seconds: Math.max(0, Math.floor((finishedAt.value - startedAt.value) / 1000)) })
  }
  liveText.value = `本局结束，得分 ${score.value}`
}
function reset() { stopTimer(); phase.value = 'idle'; rounds.value = []; idx.value = 0; answers.value = []; revealed.value = false; chosen.value = null; lastGain.value = 0; score.value = 0; streak.value = 0; bestStreak.value = 0 }

function optionText(r: any, o: any) {
  if (props.game === 'feihua') return o.t
  if (props.game === 'chengyu') return o.word
  return o.text
}
function explain(r: any, o: any) {
  if (props.game === 'feihua') return `出自${o.dynasty ? o.dynasty + '·' : ''}${o.author}《${o.title}》。`
  if (props.game === 'chengyu') {
    if (!o.correct) return `「${o.word}」首字是「${o.word[0]}」，既不是「${lastChar.value}」，也不同音。`
    const rule = o.kind === 'same-char' ? `尾字「${lastChar.value}」与首字「${o.word[0]}」同字相接。` : `尾字读「${lastSyl.value}」，与首字「${o.word[0]}」同音相接（不计声调）。`
    return `${rule}出处：${o.source}${o.usage ? '；' + o.usage : ''}`
  }
  if (props.game === 'xiehouyu') {
    if (!o.correct) return `「${o.text}」接不上「${r.item.riddle}」；正确搭配是「${r.item.full}」。`
    return `「${r.item.full}」${r.item.note ? '——' + r.item.note : ''}`
  }
  if (!o.correct) return `「${o.text}」不是原配下联；原配是「${r.options[r.answer].text}」。`
  return `${r.item.source ? '出处：' + r.item.source + '。' : ''}${r.item.note || ''}`
}
function optionMeta(o: any) {
  if (props.game === 'chengyu') return o.pinyin
  if (props.game === 'feihua') return revealed.value ? `${o.dynasty ? o.dynasty + '·' : ''}${o.author}《${o.title}》` : ''
  if (props.game === 'xiehouyu') return ''
  return ''
}
const review = computed(() => answers.value.filter((a) => !a.ok).map((a) => {
  const r = rounds.value[a.roundIdx]
  const right = r.options[r.answer]
  const picked = r.options[a.choice]
  return { roundIdx: a.roundIdx, r, picked, right, explain: explain(r, right) }
}))

function onKey(e: KeyboardEvent) {
  if (e.metaKey || e.ctrlKey || e.altKey) return
  const tag = (e.target as HTMLElement | null)?.tagName
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
  if (phase.value === 'idle' && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); start(); return }
  if (phase.value === 'playing') {
    if (!revealed.value && ['1', '2', '3', '4'].includes(e.key)) {
      const i = Number(e.key) - 1
      if (round.value && i < round.value.options.length) { e.preventDefault(); choose(i) }
    } else if (revealed.value && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); next() }
  } else if (phase.value === 'done' && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); start() }
}

onMounted(() => { loadStore(); window.addEventListener('keydown', onKey) })
onUnmounted(() => { stopTimer(); window.removeEventListener('keydown', onKey) })
watch(() => props.game, () => { reset(); loadStore() })
</script>

<template>
  <section class="game-board" aria-label="游戏区">
    <div class="hud" aria-label="战绩">
      <div class="hud-cell"><span class="hud-k">得分</span><b class="hud-v" data-hud="score">{{ score }}</b></div>
      <div class="hud-cell"><span class="hud-k">连击</span><b class="hud-v">{{ streak }}</b></div>
      <div class="hud-cell"><span class="hud-k">进度</span><b class="hud-v" data-hud="progress">{{ phase === 'idle' ? `0 / ${ROUNDS}` : progressText }}</b></div>
      <div class="hud-cell"><span class="hud-k">{{ game === 'feihua' ? '时限' : '计时' }}</span><b class="hud-v" :class="{ warn: game === 'feihua' && phase === 'playing' && remaining <= 10 }" data-hud="time">{{ phase === 'idle' ? (game === 'feihua' ? '60s' : '0s') : timeText }}</b></div>
      <div class="hud-cell hud-best"><span class="hud-k">最佳</span><b class="hud-v">{{ best }}</b></div>
    </div>

    <!-- 开始界面 -->
    <div v-if="phase === 'idle'" class="board-start">
      <div class="start-mark" aria-hidden="true">{{ game === 'feihua' ? '月' : game === 'chengyu' ? '成' : game === 'xiehouyu' ? '歇' : '对' }}</div>
      <h2>{{ gameLabels[game] }} · 准备开始</h2>
      <p>{{ game === 'feihua' ? '60 秒内完成 8 道寻诗题，看看你能认出多少句含令字的诗。' : game === 'chengyu' ? '用同字或同音把八个成语首尾接成一条龙。' : game === 'xiehouyu' ? '八组歇后语，前句配后句，选出最准的那个意思。' : '八副对联，看对仗、看字数、看意境，为上联找原配下联。' }}</p>
      <button type="button" class="btn-main" data-action="start" @click="start">开始一局 <span aria-hidden="true">→</span></button>
      <p class="key-tip">键盘：Enter 开始 · 1–4 选答案 · Enter 下一题</p>
      <div v-if="best > 0 || history.length" class="record-box">
        <div class="record-row"><span>本机最佳</span><b>{{ best }} 分</b></div>
        <ul v-if="history.length" class="record-list">
          <li v-for="(h, i) in history" :key="i"><span>{{ h.date }}</span><span>{{ h.correct }}/{{ h.total }} 题</span><b>{{ h.score }} 分</b></li>
        </ul>
      </div>
    </div>

    <!-- 答题界面 -->
    <div v-else-if="phase === 'playing' && round" class="board-play">
      <div class="progress-bar" aria-hidden="true">
        <i v-for="(_, i) in rounds" :key="i" :class="{ done: i < idx, now: i === idx, ok: answers[i]?.ok, bad: answers[i] && !answers[i].ok }"></i>
      </div>

      <!-- 飞花令 -->
      <div v-if="game === 'feihua'" class="prompt prompt-feihua">
        <div class="ling-seal" aria-hidden="true">{{ round.char }}</div>
        <div>
          <p class="prompt-q">哪一句诗里有「{{ round.char }}」？</p>
          <p class="prompt-sub">从四句里挑出含令字的一句</p>
        </div>
      </div>

      <!-- 成语接龙 -->
      <div v-else-if="game === 'chengyu'" class="prompt prompt-chengyu">
        <p class="prompt-q">接住这个成语</p>
        <div class="chain" aria-label="已接成的成语链">
          <span v-if="!chainWords.length" class="chain-empty">从这一句开始</span>
          <span v-for="(w, i) in chainWords" :key="i">{{ w }}</span>
        </div>
        <div class="cur-word" :aria-label="`当前成语：${round.current.word}`">
          <span v-for="(c, i) in currentWordChars" :key="i" :class="{ tail: i === currentWordChars.length - 1 }">{{ c }}</span>
        </div>
        <p class="prompt-sub">{{ round.current.pinyin }} · 尾字「{{ lastChar }}」（{{ lastSyl }}）可同字或同音接龙</p>
      </div>

      <!-- 歇后语配对 -->
      <div v-else-if="game === 'xiehouyu'" class="prompt prompt-xiehouyu">
        <span class="prompt-chip">{{ round.item.category }} · 歇后语</span>
        <p class="riddle-line">{{ round.item.riddle }}<em>——？</em></p>
        <p class="prompt-sub">选出恰当地的后半句</p>
      </div>

      <!-- 对联拼配 -->
      <div v-else class="prompt prompt-duilian">
        <div class="duilian-meta"><span class="prompt-chip">{{ round.item.category }}</span><span class="prompt-chip ghost">难度 {{ round.item.difficulty }}</span></div>
        <div class="scroll-pair">
          <span class="scroll-label">上联</span>
          <p class="upper-line">{{ round.item.upper }}</p>
        </div>
        <p class="prompt-sub">从四副下联里挑出原配</p>
      </div>

      <div class="options" :class="{ tight: game === 'chengyu' }">
        <button
          v-for="(o, i) in options"
          :key="i"
          type="button"
          class="opt"
          :class="{
            correct: revealed && o.correct,
            wrong: revealed && chosen === i && !o.correct,
            chosen: chosen === i,
            decoy: revealed && !o.correct && chosen !== i,
          }"
          :disabled="revealed"
          :aria-label="`选项 ${i + 1}：${optionText(round, o)}${revealed && o.correct ? '，正确答案' : ''}`"
          :data-option="i"
          @click="choose(i)"
        >
          <span class="opt-no" aria-hidden="true">{{ i + 1 }}</span>
          <span class="opt-body">
            <b class="opt-text">{{ optionText(round, o) }}</b>
            <small v-if="optionMeta(o)" class="opt-meta">{{ optionMeta(o) }}</small>
          </span>
          <span v-if="revealed && o.correct" class="opt-mark ok" aria-hidden="true">✓</span>
          <span v-else-if="revealed && chosen === i && !o.correct" class="opt-mark bad" aria-hidden="true">✕</span>
        </button>
      </div>

      <div v-if="revealed" class="feedback" :class="currentOption?.correct ? 'ok' : 'bad'" role="status" data-feedback>
        <div class="fb-head">
          <b>{{ currentOption?.correct ? `答对了！+${lastGain} 分` : wrongLabels[game] }}</b>
          <span v-if="currentOption?.correct && streak >= 2" class="fb-streak">连击 ×{{ streak }}</span>
        </div>
        <p v-if="!currentOption?.correct" class="fb-right">正确答案：<strong>{{ optionText(round, round.options[round.answer]) }}</strong></p>
        <p class="fb-exp">{{ explain(round, round.options[round.answer]) }}</p>
        <button type="button" class="btn-main next-btn" data-action="next" @click="next">{{ idx + 1 >= total ? '查看本局成绩' : '下一题' }} <span aria-hidden="true">→</span></button>
      </div>
      <p class="sr-live" aria-live="polite">{{ liveText }}</p>
    </div>

    <!-- 结算界面 -->
    <div v-else-if="phase === 'done'" class="board-done" data-result>
      <div class="result-head">
        <span class="result-badge">{{ score >= 100 ? '诗兴大发' : score >= 70 ? '对答如流' : score >= 40 ? '渐入佳境' : '再接再厉' }}</span>
        <p class="result-label">{{ gameLabels[game] }} · 本局得分</p>
        <p class="result-score" data-result-score>{{ score }}</p>
        <p class="result-sub">答对 {{ answers.filter(a => a.ok).length }} / {{ total }} 题 · 最高连击 {{ bestStreak }} · 用时 {{ elapsed }} 秒<span v-if="score >= best && score > 0"> · 刷新本机最佳！</span></p>
        <div class="result-actions">
          <button type="button" class="btn-main" data-action="restart" @click="start">再来一局</button>
          <a class="btn-ghost" href="/">换一款游戏</a>
        </div>
      </div>

      <div v-if="review.length" class="review-box">
        <h3>错题回看（{{ review.length }}）</h3>
        <ul class="review-list">
          <li v-for="it in review" :key="it.roundIdx">
            <p class="rev-q">{{ it.roundIdx + 1 }}. <template v-if="game === 'feihua'">令字「{{ it.r.char }}」</template><template v-else-if="game === 'chengyu'">{{ it.r.current.word }} → ？</template><template v-else-if="game === 'xiehouyu'">{{ it.r.item.riddle }}——？</template><template v-else>{{ it.r.item.upper }} → ？</template></p>
            <p class="rev-a"><span class="bad">你选：{{ optionText(it.r, it.picked) }}</span><span class="ok">正确：{{ optionText(it.r, it.right) }}</span></p>
            <p class="rev-exp">{{ it.explain }}</p>
          </li>
        </ul>
      </div>
      <p v-else class="all-right">全对！这一局没有错题。</p>
    </div>

    <p v-else class="empty-tip">题目准备中，请点「开始一局」。</p>
  </section>
</template>