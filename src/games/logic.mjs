// 四款文字游戏的纯逻辑：不碰 DOM、不读存储，全部可用固定随机数回放测试。

export function shuffle(list, rng = Math.random) {
  const a = list.slice()
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

const pick = (arr, rng) => arr[Math.floor(rng() * arr.length)]

export function baseSyllable(s) {
  return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
}

export function scoreGain(streak) {
  return 10 + Math.min(Math.max(streak, 0), 5) * 2
}

/* ---------------- 飞花令 ---------------- */
export const DAILY_CHARS = ['花', '月', '风', '春', '山', '水', '云', '雪', '江', '酒']

/** 只保留汉字，忽略空格与标点，便于默写比对。 */
export function toCjk(s) {
  return String(s || '').replace(/[^\u4e00-\u9fff]/g, '')
}

/** 以北京时间为准的日期键 YYYY-MM-DD。 */
export function dailyKey(date = new Date()) {
  return new Date(date.getTime() + 8 * 3600 * 1000).toISOString().slice(0, 10)
}

/** 每日令字：按日期种子从十个常用令字里轮换，同一天全站一致。 */
export function dailyFeihuaChar(day) {
  let h = 0
  for (const ch of String(day)) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return DAILY_CHARS[h % DAILY_CHARS.length]
}

export function feihuaPool(lines, char) {
  return lines.filter((l) => String(l.t).includes(char))
}

/** 判定一次默写：必须含令字、在诗库中、且本局未答过。 */
export function judgeFeihua(input, char, lines, used = new Set()) {
  const s = toCjk(input)
  if (!s) return { ok: false, reason: 'empty' }
  if (!s.includes(char)) return { ok: false, reason: 'no-char', text: s }
  const line = lines.find((l) => toCjk(l.t) === s)
  if (!line) return { ok: false, reason: 'not-found', text: s }
  if (used.has(line.t)) return { ok: false, reason: 'used', line }
  return { ok: true, line }
}

/** 按日期取一句尚未答过的提示句。 */
export function feihuaHint(lines, char, used = new Set(), rng = Math.random) {
  const pool = feihuaPool(lines, char).filter((l) => !used.has(l.t))
  if (!pool.length) return null
  const line = pick(pool, rng)
  return { head: Array.from(line.t).slice(0, 2).join(''), author: line.author, title: line.title }
}

/* ---------------- 成语接龙 ---------------- */
export function chengyuMeta(words) {
  const map = new Map()
  for (const w of words) {
    const syl = String(w.pinyin || '').trim().split(/\s+/).filter(Boolean)
    map.set(w.word, {
      firstSyl: syl.length ? baseSyllable(syl[0]) : '',
      lastSyl: syl.length ? baseSyllable(syl[syl.length - 1]) : '',
    })
  }
  return map
}

export function linkKind(prev, next, meta) {
  if (!prev || !next || prev.word === next.word) return null
  if (prev.word[prev.word.length - 1] === next.word[0]) return 'same-char'
  const a = meta.get(prev.word), b = meta.get(next.word)
  if (a && b && a.lastSyl && a.lastSyl === b.firstSyl) return 'same-sound'
  return null
}

export function chengyuSuccessors(words, word, meta = chengyuMeta(words)) {
  return words.filter((w) => linkKind(word, w, meta))
}

function canChain(word, steps, words, meta, memo = new Map()) {
  if (steps <= 0) return true
  const key = word.word + '|' + steps
  if (memo.has(key)) return memo.get(key)
  const nexts = chengyuSuccessors(words, word, meta)
  const ok = nexts.some((w) => canChain(w, steps - 1, words, meta, memo))
  memo.set(key, ok)
  return ok
}

export function buildChengyuRound(words, current, rng = Math.random, minStepsAfter = 0, meta = chengyuMeta(words)) {
  const valid = chengyuSuccessors(words, current, meta)
  if (!valid.length) return null
  const memo = new Map()
  const viable = minStepsAfter > 0 ? valid.filter((w) => canChain(w, minStepsAfter, words, meta, memo)) : valid
  if (!viable.length) return null
  const pool = viable
  const correct = pick(pool, rng)
  const validSet = new Set(valid.map((w) => w.word))
  const invalid = words.filter((w) => !validSet.has(w.word) && w.word !== current.word)
  if (invalid.length < 3) return null
  const options = shuffle([
    { ...correct, correct: true, kind: linkKind(current, correct, meta) },
    ...shuffle(invalid, rng).slice(0, 3).map((w) => ({ ...w, correct: false, kind: null })),
  ], rng)
  return { current, options, answer: options.findIndex((o) => o.correct) }
}

export function buildChengyuRounds(words, rng = Math.random, count = 8) {
  if (words.length < 4) return []
  const meta = chengyuMeta(words)
  const memo = new Map()
  const deepStarters = words.filter((w) => canChain(w, count, words, meta, memo))
  const starters = deepStarters.length ? deepStarters : words.filter((w) => chengyuSuccessors(words, w, meta).length > 0)
  if (!starters.length) return []
  const rounds = []
  let current = pick(starters, rng)
  let guard = 0
  while (rounds.length < count && guard < count * 30) {
    guard++
    const minAfter = count - 1 - rounds.length
    const r = buildChengyuRound(words, current, rng, minAfter, meta)
    if (!r) { current = pick(starters, rng); continue }
    rounds.push(r)
    current = r.options[r.answer]
  }
  return rounds
}

/* ---------------- 歇后语配对 / 对联拼配 ---------------- */
export function buildXiehouyuRound(items, rng = Math.random, used = new Set()) {
  const pool = items.filter((x) => !used.has(x.id))
  if (pool.length < 4) return null
  const item = pick(pool, rng)
  const answers = new Set([item.answer])
  const others = shuffle(items.filter((x) => x.id !== item.id && !answers.has(x.answer)), rng)
  const decoys = []
  for (const o of others) {
    if (answers.has(o.answer)) continue
    answers.add(o.answer)
    decoys.push(o)
    if (decoys.length === 3) break
  }
  if (decoys.length < 3) return null
  const options = shuffle([
    { text: item.answer, correct: true, note: item.note, category: item.category },
    ...decoys.map((d) => ({ text: d.answer, correct: false, note: d.note, category: d.category })),
  ], rng)
  return { item, options, answer: options.findIndex((o) => o.correct) }
}

export function buildXiehouyuRounds(items, rng = Math.random, count = 8) {
  const used = new Set()
  const rounds = []
  let guard = 0
  while (rounds.length < count && guard < count * 20) {
    guard++
    const r = buildXiehouyuRound(items, rng, used)
    if (!r) continue
    used.add(r.item.id)
    rounds.push(r)
  }
  return rounds
}

export function buildDuilianRound(items, rng = Math.random, used = new Set()) {
  const pool = items.filter((x) => !used.has(x.id))
  if (pool.length < 4) return null
  const item = pick(pool, rng)
  const lowers = new Set([item.lower])
  // 尽量让干扰项与正确答案字数相近，逼玩家看对仗而不是数长度
  const len = (s) => String(s).replace(/[^\u4e00-\u9fff]/g, '').length
  const sameLen = shuffle(items.filter((x) => x.id !== item.id && len(x.lower) === len(item.lower)), rng)
  const rest = shuffle(items.filter((x) => x.id !== item.id && len(x.lower) !== len(item.lower)), rng)
  const decoys = []
  for (const o of [...sameLen, ...rest]) {
    if (lowers.has(o.lower)) continue
    lowers.add(o.lower)
    decoys.push(o)
    if (decoys.length === 3) break
  }
  if (decoys.length < 3) return null
  const options = shuffle([
    { text: item.lower, correct: true, source: item.source, note: item.note, category: item.category },
    ...decoys.map((d) => ({ text: d.lower, correct: false, source: d.source, note: d.note, category: d.category })),
  ], rng)
  return { item, options, answer: options.findIndex((o) => o.correct) }
}

export function buildDuilianRounds(items, rng = Math.random, count = 8) {
  const used = new Set()
  const rounds = []
  let guard = 0
  while (rounds.length < count && guard < count * 20) {
    guard++
    const r = buildDuilianRound(items, rng, used)
    if (!r) continue
    used.add(r.item.id)
    rounds.push(r)
  }
  return rounds
}

/* ---------------- 拆字 / 合体字 ---------------- */
export function buildChaiziRound(items, rng = Math.random, used = new Set()) {
  const pool = items.filter((x) => !used.has(x.id))
  if (pool.length < 4) return null
  const item = pick(pool, rng)
  const answers = new Set([item.answer])
  const decoys = []
  for (const o of shuffle(items, rng)) {
    if (o.id === item.id || answers.has(o.answer)) continue
    answers.add(o.answer)
    decoys.push(o)
    if (decoys.length === 3) break
  }
  if (decoys.length < 3) return null
  const options = shuffle([
    { text: item.answer, correct: true, type: item.type, note: item.type },
    ...decoys.map((d) => ({ text: d.answer, correct: false, type: d.type, note: d.type })),
  ], rng)
  return { item, options, answer: options.findIndex((o) => o.correct) }
}

export function buildChaiziRounds(items, rng = Math.random, count = 8) {
  const used = new Set()
  const rounds = []
  let guard = 0
  while (rounds.length < count && guard < count * 20) {
    guard++
    const r = buildChaiziRound(items, rng, used)
    if (!r) continue
    used.add(r.item.id)
    rounds.push(r)
  }
  return rounds
}

/* ---------------- 诗词接句 ---------------- */
const hanLen = (s) => (String(s || '').match(/[\u3400-\u9fff]/g) || []).length

export function buildJiejuRound(items, rng = Math.random, used = new Set()) {
  const pool = items.filter((x) => !used.has(x.id))
  if (pool.length < 4) return null
  const item = pick(pool, rng)
  const lowers = new Set([item.lower])
  const sameLen = shuffle(items.filter((x) => x.id !== item.id && hanLen(x.lower) === hanLen(item.lower)), rng)
  const rest = shuffle(items.filter((x) => x.id !== item.id && hanLen(x.lower) !== hanLen(item.lower)), rng)
  const decoys = []
  for (const o of [...sameLen, ...rest]) {
    if (lowers.has(o.lower)) continue
    lowers.add(o.lower)
    decoys.push(o)
    if (decoys.length === 3) break
  }
  if (decoys.length < 3) return null
  const options = shuffle([
    { text: item.lower, correct: true, author: item.author, title: item.title, dynasty: item.dynasty },
    ...decoys.map((d) => ({ text: d.lower, correct: false, author: d.author, title: d.title, dynasty: d.dynasty })),
  ], rng)
  return { item, options, answer: options.findIndex((o) => o.correct) }
}

export function buildJiejuRounds(items, rng = Math.random, count = 8) {
  const used = new Set()
  const rounds = []
  let guard = 0
  while (rounds.length < count && guard < count * 20) {
    guard++
    const r = buildJiejuRound(items, rng, used)
    if (!r) continue
    used.add(r.item.id)
    rounds.push(r)
  }
  return rounds
}

/* ---------------- 成语找错字 ---------------- */
export function buildCuoziRounds(items, rng = Math.random, count = 8) {
  if (!Array.isArray(items) || items.length < 4) return []
  const order = shuffle(items, rng)
  const rounds = []
  for (let i = 0; i < Math.min(count, order.length); i++) {
    const item = order[i]
    const wrongs = []
    const seen = new Set([item.word])
    for (const other of shuffle(items, rng)) {
      if (other.id === item.id || seen.has(other.wrong)) continue
      seen.add(other.wrong)
      wrongs.push(other)
      if (wrongs.length === 3) break
    }
    if (wrongs.length < 3) continue
    const options = shuffle([
      { text: item.word, correct: true, note: item.tip },
      ...wrongs.map((w) => ({ text: w.wrong, correct: false, note: `「${w.wrongChar}」是错字，正确写法是「${w.word}」` })),
    ], rng)
    rounds.push({ item, options, answer: options.findIndex((o) => o.correct) })
  }
  return rounds
}

/* ---------------- 偏旁拼字 ---------------- */
export function buildPianpangRounds(items, rng = Math.random, count = 8) {
  if (!Array.isArray(items) || items.length < 4) return []
  const order = shuffle(items, rng).slice(0, count)
  const rounds = []
  for (const item of order) {
    const seen = new Set([item.answer])
    const sameLen = shuffle(items.filter((x) => x.id !== item.id && x.parts.length === item.parts.length), rng)
    const rest = shuffle(items.filter((x) => x.id !== item.id && x.parts.length !== item.parts.length), rng)
    const decoys = []
    for (const o of [...sameLen, ...rest]) {
      if (seen.has(o.answer)) continue
      seen.add(o.answer); decoys.push(o)
      if (decoys.length === 3) break
    }
    if (decoys.length < 3) continue
    const options = shuffle([
      { text: item.answer, correct: true },
      ...decoys.map((d) => ({ text: d.answer, correct: false })),
    ], rng)
    rounds.push({ item, options, answer: options.findIndex((o) => o.correct) })
  }
  return rounds
}

/* ---------------- 知识擂台 ---------------- */
export const QUIZ_ZONES = [
  { id: 'all', label: '混合', note: '历史与传统文化一起考' },
  { id: 'mainline', label: '历史长河', note: '成语典故、人物与历史事件' },
  { id: 'traditional', label: '传统文化', note: '节日、诗词、器物与民俗' },
]
export const QUIZ_DAILY_COUNT = 5
export const QUIZ_CHALLENGE_COUNT = 10
export const QUIZ_SECONDS = 20

export function seedFrom(text) {
  let h = 2166136261
  for (let i = 0; i < String(text).length; i++) h = Math.imul(h ^ String(text).charCodeAt(i), 16777619)
  return h >>> 0
}

/** 可回放的种子随机数（Mulberry32）。 */
export function seededRng(seed) {
  let a = typeof seed === 'number' ? seed >>> 0 : seedFrom(seed)
  return () => {
    a = (a + 0x6D2B79F5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function quizPool(bank, zone = 'all') {
  const list = Array.isArray(bank) ? bank : []
  return zone === 'all' ? list : list.filter((q) => q && q.zone === zone)
}

function quizByStory(list, rng, count) {
  const out = []
  const seen = new Set()
  for (const q of list) {
    if (seen.has(q.storySlug)) continue
    seen.add(q.storySlug)
    out.push(q)
    if (out.length >= count) return out
  }
  for (const q of list) {
    if (out.length >= count) break
    if (!out.includes(q)) out.push(q)
  }
  return out
}

/** 每日五题：同一天、同一分区题目与顺序固定，每道题尽量来自不同故事。 */
export function selectDailyQuestions(bank, zone, day, count = QUIZ_DAILY_COUNT) {
  const rng = seededRng(`quiz:${day}:${zone}`)
  return quizByStory(shuffle(quizPool(bank, zone), rng), rng, count)
}

/** 十题挑战：随机抽题，同样优先覆盖不同故事。 */
export function selectChallengeQuestions(bank, zone, count = QUIZ_CHALLENGE_COUNT, rng = Math.random) {
  return quizByStory(shuffle(quizPool(bank, zone), rng), rng, count)
}

export function judgeQuizAnswer(question, choice) {
  return Number.isInteger(choice) && choice === question.answerIndex
}

/** 结算：答对得基础分，连对越长加分越高（与其它文字游戏同一口径）。 */
export function summarizeQuiz(answers, total) {
  let score = 0, streak = 0, bestStreak = 0, correct = 0
  const details = []
  for (const a of answers) {
    const ok = !!a.correct
    let gain = 0
    if (ok) {
      gain = scoreGain(streak)
      score += gain
      streak++
      bestStreak = Math.max(bestStreak, streak)
      correct++
    } else {
      streak = 0
    }
    details.push({ ...a, gain })
  }
  return { score, correct, total, answered: answers.length, bestStreak, details }
}

export function quizVerdict(correct, total) {
  const ratio = total ? correct / total : 0
  if (ratio >= 0.9) return { badge: '擂主', title: '这一擂，你守住了', text: '几乎题题命中，故事里的细节都记得很牢。' }
  if (ratio >= 0.7) return { badge: '高手', title: '台上站稳了', text: '大部分题目都答对，再读两篇原故事就更稳。' }
  if (ratio >= 0.5) return { badge: '登台', title: '已经站上擂台', text: '一半以上的题答对了，错题背后都有故事可读。' }
  if (ratio > 0) return { badge: '新秀', title: '先热身，再登台', text: '答对的先记住，答错的点开原故事看一眼。' }
  return { badge: '初登台', title: '今天先认个门', text: '别急，把每题解析读完，再来一局就不一样了。' }
}

export function bestKey(game) { return `diuci-play:${game}:best` }
export function historyKey(game) { return `diuci-play:${game}:history` }

export function summarize(answers, rounds) {
  let score = 0, streak = 0, bestStreak = 0, correct = 0
  const details = []
  for (let i = 0; i < answers.length; i++) {
    const ok = answers[i] && answers[i].choice === answers[i].answer
    let gain = 0
    if (ok) { gain = scoreGain(streak); score += gain; streak++; bestStreak = Math.max(bestStreak, streak); correct++ }
    else streak = 0
    details.push({ ...answers[i], ok, gain })
  }
  return { score, correct, total: rounds.length, answered: answers.length, bestStreak, details }
}