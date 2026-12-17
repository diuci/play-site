// tools/sync-game-data.mjs —— 从内容仓生成四款文字游戏的离线数据快照。
// 用法：node tools/sync-game-data.mjs / --check / --selftest
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(HERE, '..')
const WORKSPACE = resolve(ROOT, '..')
const K12 = process.env.K12_CONTENT || resolve(WORKSPACE, 'chinese-language-k12')
const OUT = resolve(ROOT, 'src/data/games')
const EXCLUDED = new Set(['manjianghong-xiaozhujinghua'])
const HAN = /[\u3400-\u9fff]/g
const han = (s) => (String(s || '').match(HAN) || []).join('')
const rj = (p) => JSON.parse(readFileSync(p, 'utf8'))
const SOURCES = {
  poems: resolve(K12, 'data/poems.json'),
  chengyu: resolve(K12, 'data/chengyu.json'),
  xiehouyu: resolve(K12, 'data/xiehouyu.json'),
  duilian: resolve(K12, 'data/duilian.json'),
  zibian: resolve(K12, 'data/zibian.json'),
  riddles: resolve(WORKSPACE, 'chinese-character-riddle/data/riddles.json'),
}

export function buildFeihuaLines() {
  const poems = rj(SOURCES.poems).poems || []
  const out = []
  const seen = new Set()
  for (const p of poems) {
    if (EXCLUDED.has(p.id) || !p.hasFulltext || p.form === '文言') continue
    const paras = Array.isArray(p.linesPunct) ? p.linesPunct : []
    for (const para of paras) {
      // 按句号/问号/感叹号/分号切句，再按逗号分成可单独引用的诗句
      for (const piece of String(para).split(/[。！？；]/)) {
        for (const raw of piece.split(/[，、：：“”‘’（）《》]/)) {
          const text = raw.replace(/\s+/g, '').trim()
          const h = han(text)
          if (h.length < 5 || h.length > 12) continue
          if (h !== text && !/^[\u3400-\u9fff]+$/.test(text)) continue
          if (seen.has(h)) continue
          seen.add(h)
          out.push({ t: text, title: p.title || '', author: p.author || '佚名', dynasty: p.dynasty || '', id: p.id })
        }
      }
    }
  }
  return out
}

export function buildChengyu() {
  const items = rj(SOURCES.chengyu).items || []
  return items.map((x) => ({ id: x.id, word: x.word, pinyin: x.pinyin || '', source: x.source || '', usage: x.usage || '', story: x.story || '' }))
}
export function buildXiehouyu() {
  const items = rj(SOURCES.xiehouyu).items || []
  return items.map((x) => ({ id: x.id, riddle: x.riddle, answer: x.answer, full: x.full || `${x.riddle}——${x.answer}`, category: x.category || '', note: x.note || '' }))
}
export function buildDuilian() {
  const items = rj(SOURCES.duilian).items || []
  return items.map((x) => ({ id: x.id, upper: x.upper, lower: x.lower, source: x.source || '', category: x.category || '', difficulty: x.difficulty || '', note: x.note || '' }))
}

export function buildChaizi() {
  const riddles = rj(SOURCES.riddles).riddles || []
  const seen = new Set()
  const out = []
  for (const x of riddles) {
    if (!x.answer || Array.from(String(x.answer)).length !== 1) continue
    if (!['拆字', '增损', '会意', '离合'].includes(x.type)) continue
    if (x.subtype && !['拆合', '合数', '左右', '上下', '叠字', '增补', '减损', '离合'].some(t => String(x.subtype).includes(t))) continue
    const key = `${x.title}|${x.answer}`
    if (seen.has(key)) continue
    seen.add(key)
    const route = String(x.path || '').replace(/^riddles\//, '').replace(/\.md$/, '')
    out.push({
      id: x.id, riddle: x.title, answer: x.answer, type: x.type, subtype: x.subtype || '',
      difficulty: x.difficulty || 1, author: x.author || '佚名', era: x.era || '',
      url: `https://zimi.diuci.com/book/riddles/${route}`,
    })
  }
  return out
}

/** 诗词接句：从有全文的诗篇里取「上句 / 下句」对，供四选一补下句。 */
export function buildJieju() {
  const poems = rj(SOURCES.poems).poems || []
  const seen = new Set()
  const out = []
  for (const p of poems) {
    if (EXCLUDED.has(p.id) || !p.hasFulltext || p.form === '文言') continue
    const paras = Array.isArray(p.linesPunct) ? p.linesPunct : []
    for (const para of paras) {
      const raw = String(para).replace(/[“”‘’"]/g, '')
      for (const sent of raw.split(/[。！？；]/)) {
        const parts = sent.split(/[，、：]/).map((s) => s.replace(/\s+/g, '').trim()).filter(Boolean)
        if (parts.length < 2) continue
        for (let i = 0; i + 1 < parts.length; i += 2) {
          const upper = parts[i], lower = parts[i + 1]
          const hu = han(upper), hl = han(lower)
          if (hu !== upper || hl !== lower) continue
          if (hu.length < 4 || hu.length > 8 || hl.length < 4 || hl.length > 9) continue
          const key = upper + '|' + lower
          if (seen.has(key)) continue
          seen.add(key)
          out.push({ id: `${p.id || 'p'}-${out.length}`, upper, lower, title: p.title || '', author: p.author || '佚名', dynasty: p.dynasty || '', poemId: p.id || '' })
          if (out.length >= 1500) return out
        }
      }
    }
  }
  return out
}

/** 成语找错字：从学语文「易错字」20 条自产表拆出正确写法与易误写法。 */
export function buildCuozi() {
  const items = rj(SOURCES.zibian).items || []
  const out = []
  for (const x of items) {
    if (x.category !== '易错字') continue
    const word = String(x.title || '').trim()
    if (!/^[\u4e00-\u9fff]{4}$/.test(word)) continue
    const cm = String(x.forms || '').match(/（(.)）/)
    const wm = String(x.distinction || '').match(/易误写作「(.)」/)
    if (!cm || !wm) continue
    const correctChar = cm[1], wrongChar = wm[1]
    if (word[word.indexOf(correctChar)] !== correctChar) continue
    const wrongWord = word.replace(correctChar, wrongChar)
    if (wrongWord === word) continue
    out.push({ id: x.id, word, wrong: wrongWord, correctChar, wrongChar, pinyin: x.pinyin || '', tip: x.tip || '', distinction: x.distinction || '', examples: x.examples || [], license: x.license || 'cc-by-4.0' })
  }
  return out
}

export function buildSnapshots() {
  const feihua = buildFeihuaLines()
  const chengyu = buildChengyu()
  const xiehouyu = buildXiehouyu()
  const duilian = buildDuilian()
  const chaizi = buildChaizi()
  const jieju = buildJieju()
  const cuozi = buildCuozi()
  const manifest = {
    version: 2,
    poemsExcluded: [...EXCLUDED],
    counts: { feihua: feihua.length, chengyu: chengyu.length, xiehouyu: xiehouyu.length, duilian: duilian.length, chaizi: chaizi.length, jieju: jieju.length, cuozi: cuozi.length },
    sha256: Object.fromEntries([['feihua', feihua], ['chengyu', chengyu], ['xiehouyu', xiehouyu], ['duilian', duilian], ['chaizi', chaizi], ['jieju', jieju], ['cuozi', cuozi]].map(([k, v]) => [k, createHash('sha256').update(JSON.stringify(v)).digest('hex')])),
  }
  return { feihua, chengyu, xiehouyu, duilian, chaizi, jieju, cuozi, manifest }
}

function problemsOf(snap) {
  const p = []
  if (snap.feihua.length < 300) p.push('飞花令诗句不足 300 句：' + snap.feihua.length)
  if (new Set(snap.feihua.map((x) => han(x.t))).size !== snap.feihua.length) p.push('飞花令诗句有重复')
  if (snap.feihua.some((x) => han(x.t).replace(x.t, '') !== '')) p.push('飞花令诗句含非汉字')
  if (snap.chengyu.length < 500) p.push('成语不足 500 条：' + snap.chengyu.length)
  if (snap.chengyu.some((x) => !/^[\u4e00-\u9fff]{4,8}$/.test(x.word))) p.push('成语条目不是 4–8 字汉字')
  if (snap.xiehouyu.length < 500) p.push('歇后语不足 500 条：' + snap.xiehouyu.length)
  if (new Set(snap.xiehouyu.map((x) => x.full)).size !== snap.xiehouyu.length) p.push('歇后语有重复')
  if (snap.duilian.length < 120) p.push('对联不足 120 副：' + snap.duilian.length)
  if (new Set(snap.duilian.map((x) => x.id)).size !== snap.duilian.length) p.push('对联 id 重复')
  if (snap.duilian.some((x) => han(x.upper).length < 4 || han(x.lower).length < 4)) p.push('对联上下联过短')
  if (!Array.isArray(snap.chaizi) || snap.chaizi.length < 80) p.push('拆字题库不足 80 条：' + (snap.chaizi?.length || 0))
  if (snap.chaizi && new Set(snap.chaizi.map((x) => x.answer)).size < 40) p.push('拆字答案种类过少')
  if (!Array.isArray(snap.jieju) || snap.jieju.length < 300) p.push('诗词接句不足 300 对：' + (snap.jieju?.length || 0))
  if (snap.jieju && new Set(snap.jieju.map((x) => x.upper + x.lower)).size !== snap.jieju.length) p.push('诗词接句有重复')
  if (!Array.isArray(snap.cuozi) || snap.cuozi.length < 20) p.push('成语找错字不足 20 条：' + (snap.cuozi?.length || 0))
  if (snap.cuozi && snap.cuozi.some((x) => x.word === x.wrong || !/^[\u4e00-\u9fff]{4}$/.test(x.word) || !/^[\u4e00-\u9fff]{4}$/.test(x.wrong))) p.push('成语找错字条目格式异常')
  return p
}

function write() {
  const snap = buildSnapshots()
  const probs = problemsOf(snap)
  if (probs.length) throw new Error(probs.join('；'))
  mkdirSync(OUT, { recursive: true })
  writeFileSync(resolve(OUT, 'feihua.json'), JSON.stringify(snap.feihua) + '\n')
  writeFileSync(resolve(OUT, 'chengyu.json'), JSON.stringify(snap.chengyu) + '\n')
  writeFileSync(resolve(OUT, 'xiehouyu.json'), JSON.stringify(snap.xiehouyu) + '\n')
  writeFileSync(resolve(OUT, 'duilian.json'), JSON.stringify(snap.duilian) + '\n')
  writeFileSync(resolve(OUT, 'chaizi.json'), JSON.stringify(snap.chaizi) + '\n')
  writeFileSync(resolve(OUT, 'jieju.json'), JSON.stringify(snap.jieju) + '\n')
  writeFileSync(resolve(OUT, 'cuozi.json'), JSON.stringify(snap.cuozi) + '\n')
  writeFileSync(resolve(OUT, 'manifest.json'), JSON.stringify(snap.manifest, null, 2) + '\n')
  console.log(`[ok] 游戏数据快照：飞花令诗句 ${snap.feihua.length} · 成语 ${snap.chengyu.length} · 歇后语 ${snap.xiehouyu.length} · 对联 ${snap.duilian.length} · 拆字 ${snap.chaizi.length} · 接句 ${snap.jieju.length} · 找错字 ${snap.cuozi.length}`)
}

function loadSnap() {
  return {
    feihua: rj(resolve(OUT, 'feihua.json')),
    chengyu: rj(resolve(OUT, 'chengyu.json')),
    xiehouyu: rj(resolve(OUT, 'xiehouyu.json')),
    duilian: rj(resolve(OUT, 'duilian.json')),
    chaizi: rj(resolve(OUT, 'chaizi.json')),
    jieju: rj(resolve(OUT, 'jieju.json')),
    cuozi: rj(resolve(OUT, 'cuozi.json')),
    manifest: rj(resolve(OUT, 'manifest.json')),
  }
}

function check() {
  if (!existsSync(resolve(OUT, 'manifest.json'))) { console.error('[!!] 缺游戏数据快照：先跑 node tools/sync-game-data.mjs'); return 1 }
  const snap = loadSnap()
  const problems = problemsOf(snap)
  if (existsSync(SOURCES.poems) && existsSync(SOURCES.chengyu) && existsSync(SOURCES.xiehouyu) && existsSync(SOURCES.duilian)) {
    const fresh = buildSnapshots()
    for (const k of ['feihua', 'chengyu', 'xiehouyu', 'duilian', 'chaizi', 'jieju', 'cuozi']) if (JSON.stringify(fresh[k]) !== JSON.stringify(snap[k])) problems.push(`${k} 快照与内容仓不一致`)
    if (JSON.stringify(fresh.manifest) !== JSON.stringify(snap.manifest)) problems.push('manifest 与内容仓不一致')
  }
  for (const p of problems) console.error('[!!] ' + p)
  if (problems.length) return 1
  console.log(`[ok] 游戏数据快照自洽：${snap.manifest.counts.feihua} 句诗 · ${snap.manifest.counts.chengyu} 成语 · ${snap.manifest.counts.xiehouyu} 歇后语 · ${snap.manifest.counts.duilian} 副对联 · ${snap.manifest.counts.chaizi} 拆字 · ${snap.manifest.counts.jieju} 接句 · ${snap.manifest.counts.cuozi} 找错字`)
  return 0
}

function selftest() {
  const fixtures = [
    { name: '诗歌切句与去重', run: () => {
      const a = '白日依山尽，黄河入海流。欲穷千里目，更上一层楼。'
      const got = a.split(/[。！？；]/).flatMap((s) => s.split(/[，、：]/)).map((s) => s.trim()).filter((s) => /^[\u4e00-\u9fff]{5,12}$/.test(s))
      return got.length === 4 && nodeEq(got[0], '白日依山尽')
    } },
    { name: '快照完整性护栏', run: () => {
      const bad = { feihua: [{ t: '白日依山尽' }], chengyu: [], xiehouyu: [], duilian: [] }
      return problemsOf(bad).length >= 3
    } },
  ]
  let failed = 0
  for (const f of fixtures) if (!f.run()) { console.error('[!!] selftest 失败：' + f.name); failed++ }
  if (failed) return 1
  console.log('[ok] sync-game-data --selftest 通过')
  return 0
}
function nodeEq(a, b) { return a === b }

if (process.argv.includes('--selftest')) process.exitCode = selftest()
else if (process.argv.includes('--check')) process.exitCode = check()
else write()