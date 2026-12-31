import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  buildChengyuRounds, buildXiehouyuRounds, buildDuilianRounds,
  buildJiejuRounds, buildCuoziRounds, buildPianpangRounds,
  linkKind, chengyuMeta, scoreGain, summarize,
  DAILY_CHARS, toCjk, dailyKey, dailyFeihuaChar, feihuaPool, judgeFeihua, feihuaHint,
} from '../src/games/logic.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const rj = (name) => JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/games', name), 'utf8'))
const feihua = rj('feihua.json'), chengyu = rj('chengyu.json'), xiehouyu = rj('xiehouyu.json'), duilian = rj('duilian.json')
const jieju = rj('jieju.json'), cuozi = rj('cuozi.json'), pianpang = rj('pianpang.json')
const manifest = rj('manifest.json')
// 可复现的伪随机数：LCG
const seeded = (seed = 1234567) => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296)

test('快照数量与 manifest 一致', () => {
  assert.equal(feihua.length, manifest.counts.feihua)
  assert.equal(chengyu.length, manifest.counts.chengyu)
  assert.equal(xiehouyu.length, manifest.counts.xiehouyu)
  assert.equal(duilian.length, manifest.counts.duilian)
  assert.ok(feihua.length >= 1500)
  assert.ok(chengyu.length >= 150)
  assert.ok(xiehouyu.length >= 1200)
  assert.ok(duilian.length >= 120)
  assert.equal(jieju.length, manifest.counts.jieju)
  assert.equal(cuozi.length, manifest.counts.cuozi)
  assert.ok(jieju.length >= 300)
  assert.ok(cuozi.length >= 20)
  assert.ok(feihua.every((x) => x.t && x.title && x.author))
  assert.ok(jieju.every((x) => x.upper && x.lower && x.title && x.author && x.upper !== x.lower))
  assert.ok(cuozi.every((x) => x.word !== x.wrong && x.word.length === 4 && x.wrong.length === 4 && x.tip))
  assert.equal(pianpang.length, manifest.counts.pianpang)
  assert.ok(pianpang.length >= 60)
  assert.equal(new Set(pianpang.map((x) => x.answer)).size, pianpang.length)
  assert.ok(pianpang.every((x) => x.parts.length >= 2 && Array.from(x.answer).length === 1 && x.hint && x.kind))
})

test('飞花令每日令字：按日期种子轮换，诗库每个令字都有充足诗句', () => {
  assert.equal(dailyKey(new Date('2026-12-16T15:59:00Z')), '2026-12-16')
  assert.equal(dailyKey(new Date('2026-12-16T16:01:00Z')), '2026-12-17')
  assert.equal(dailyFeihuaChar('2026-12-16'), dailyFeihuaChar('2026-12-16'))
  const seen = new Set()
  for (let d = 1; d <= 28; d++) {
    const day = `2026-01-${String(d).padStart(2, '0')}`
    const ch = dailyFeihuaChar(day)
    assert.ok(DAILY_CHARS.includes(ch), day)
    seen.add(ch)
    assert.ok(feihuaPool(feihua, ch).length >= 20, `${ch} 诗句不足`)
  }
  assert.ok(seen.size >= 6, '连续日期应覆盖多个令字')
})

test('飞花令默写判定：忽略标点空格、须含令字、在诗库中、防重复', () => {
  assert.equal(toCjk(' 明，月——松间照！ '), '明月松间照')
  const char = '月', used = new Set(['明月松间照'])
  const ok = judgeFeihua('海上生明月', char, feihua, used)
  assert.equal(ok.ok, true)
  assert.equal(ok.line.t, '海上生明月')
  assert.equal(judgeFeihua('海上生明月。', char, feihua).ok, true)
  assert.equal(judgeFeihua('', char, feihua).reason, 'empty')
  assert.equal(judgeFeihua('行到水穷处', char, feihua).reason, 'no-char')
  assert.equal(judgeFeihua('海上生名月', char, feihua).reason, 'not-found')
  assert.equal(judgeFeihua('明月松间照', char, feihua, used).reason, 'used')
  const hint = feihuaHint(feihua, char, used, seeded(5))
  assert.ok(hint && hint.head.length === 2 && hint.author && hint.title)
  assert.notEqual(hint.head + (hint.title || ''), '')
})

test('成语接龙每局 8 步：唯一合法、链链相接、不可能是自己', () => {
  const meta = chengyuMeta(chengyu)
  for (const seed of [3, 17, 88, 1234, 99999]) {
    const rounds = buildChengyuRounds(chengyu, seeded(seed), 8)
    assert.equal(rounds.length, 8, `seed ${seed}`)
    for (let i = 0; i < rounds.length; i++) {
      const r = rounds[i]
      assert.equal(r.options.length, 4)
      assert.equal(r.options.filter((o) => o.correct).length, 1)
      const right = r.options[r.answer]
      assert.equal(r.answer, r.options.findIndex((o) => o.correct))
      assert.ok(linkKind(r.current, right, meta), `seed ${seed} round ${i}`)
      assert.ok(right.kind === 'same-char' || right.kind === 'same-sound')
      r.options.forEach((o, j) => {
        assert.notEqual(o.word, r.current.word)
        if (j !== r.answer) assert.equal(linkKind(r.current, o, meta), null)
      })
      assert.equal(new Set(r.options.map((o) => o.word)).size, 4)
      if (i + 1 < rounds.length) assert.equal(rounds[i + 1].current.word, right.word, `seed ${seed} 断链在 ${i}`)
    }
  }
})

test('成语接龙同音判定忽略声调、拒绝乱接', () => {
  const words = [
    { word: '画蛇添足', pinyin: 'huà shé tiān zú' },
    { word: '足智多谋', pinyin: 'zú zhì duō móu' },
    { word: '祖述宪章', pinyin: 'zǔ shù xiàn zhāng' },
    { word: '安步当车', pinyin: 'ān bù dàng chē' },
  ]
  const meta = chengyuMeta(words)
  assert.equal(linkKind(words[0], words[1], meta), 'same-char')
  assert.equal(linkKind(words[0], words[2], meta), 'same-sound')
  assert.equal(linkKind(words[1], words[3], meta), null)
  assert.equal(linkKind(words[1], words[1], meta), null)
})

test('歇后语配对每局 8 题：四选一、答案唯一、题目不重复', () => {
  for (const seed of [5, 19, 77, 512]) {
    const rounds = buildXiehouyuRounds(xiehouyu, seeded(seed), 8)
    assert.equal(rounds.length, 8)
    assert.equal(new Set(rounds.map((r) => r.item.id)).size, 8)
    for (const r of rounds) {
      assert.equal(r.options.length, 4)
      assert.equal(r.options.filter((o) => o.correct).length, 1)
      assert.equal(r.options[r.answer].text, r.item.answer)
      assert.equal(new Set(r.options.map((o) => o.text)).size, 4)
      assert.ok(r.item.riddle && r.item.answer)
    }
  }
})

test('对联拼配每局 8 题：原配唯一，干扰项不重复', () => {
  for (const seed of [11, 23, 51, 404]) {
    const rounds = buildDuilianRounds(duilian, seeded(seed), 8)
    assert.equal(rounds.length, 8)
    assert.equal(new Set(rounds.map((r) => r.item.id)).size, 8)
    for (const r of rounds) {
      assert.equal(r.options.length, 4)
      assert.equal(r.options.filter((o) => o.correct).length, 1)
      assert.equal(r.options[r.answer].text, r.item.lower)
      assert.equal(new Set(r.options.map((o) => o.text)).size, 4)
      assert.ok(r.item.upper && r.item.lower)
    }
  }
})

test('计分与结算：连击向上封顶，错题清零', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5, 9].map(scoreGain), [10, 12, 14, 16, 18, 20, 20])
  const rounds = [{ a: 1 }, { a: 1 }, { a: 1 }]
  const s = summarize([
    { choice: 1, answer: 1 }, { choice: 0, answer: 1 }, { choice: 1, answer: 1 },
  ], rounds)
  assert.equal(s.score, 10 + 0 + 10)
  assert.equal(s.correct, 2)
  assert.equal(s.bestStreak, 1)
  assert.equal(s.details[0].ok, true)
  assert.equal(s.details[1].ok, false)
})

test('诗词接句与成语找错字：四选一唯一正确、答案可靠', () => {
  for (const seed of [2, 7, 29, 101]) {
    const rounds = buildJiejuRounds(jieju, seeded(seed), 8)
    assert.equal(rounds.length, 8, `jieju seed ${seed}`)
    for (const r of rounds) {
      assert.equal(r.options.length, 4)
      assert.equal(r.options.filter((o) => o.correct).length, 1)
      assert.equal(r.options[r.answer].text, r.item.lower)
      assert.equal(new Set(r.options.map((o) => o.text)).size, 4)
    }
    const cr = buildCuoziRounds(cuozi, seeded(seed), 8)
    assert.equal(cr.length, 8, `cuozi seed ${seed}`)
    for (const r of cr) {
      assert.equal(r.options.length, 4)
      assert.equal(r.options.filter((o) => o.correct).length, 1)
      assert.equal(r.options[r.answer].text, r.item.word)
      assert.equal(new Set(r.options.map((o) => o.text)).size, 4)
      assert.ok(r.options.filter((o) => !o.correct).every((o) => o.note.includes('错字')))
    }
    const pr = buildPianpangRounds(pianpang, seeded(seed), 8)
    assert.equal(pr.length, 8, `pianpang seed ${seed}`)
    for (const r of pr) {
      assert.equal(r.options.length, 4)
      assert.equal(r.options.filter((o) => o.correct).length, 1)
      assert.equal(r.options[r.answer].text, r.item.answer)
      assert.equal(new Set(r.options.map((o) => o.text)).size, 4)
    }
  }
})

test('前后端入口契约：八个静态页与大厅入口俱全，月冕与擂台指向独立站', () => {
  for (const [id, title] of [['feihua', '飞花令'], ['chengyu', '成语接龙'], ['xiehouyu', '歇后语配对'], ['duilian', '对联拼配'], ['chaizi', '拆字合体'], ['jieju', '诗词接句'], ['cuozi', '成语找错字'], ['pianpang', '偏旁拼字']]) {
    const html = fs.readFileSync(path.join(ROOT, id, 'index.html'), 'utf8')
    assert.ok(html.includes(`data-game="${id}"`), id)
    assert.ok(html.includes('/src/game-main.ts'), id)
    const seo = fs.readFileSync(path.join(ROOT, 'tools/seo.mjs'), 'utf8')
    assert.ok(seo.includes(`rel: '${id}/index.html'`) && seo.includes(`https://play.diuci.com/${id}/`), id)
  }
  const app = fs.readFileSync(path.join(ROOT, 'src/App.vue'), 'utf8')
  for (const href of ['/feihua/', '/chengyu/', '/xiehouyu/', '/duilian/', '/chaizi/', '/jieju/', '/cuozi/', '/pianpang/']) assert.ok(app.includes(`href: '${href}'`), href)
  for (const href of ['https://moon.diuci.com/', 'https://leitai.diuci.com/']) assert.ok(app.includes(`href: '${href}'`), href)
  assert.ok(fs.readFileSync(path.join(ROOT, 'src/games/PlayGame.vue'), 'utf8').includes('localStorage'))
  const feihuaVue = fs.readFileSync(path.join(ROOT, 'src/games/FeihuaGame.vue'), 'utf8')
  assert.ok(feihuaVue.includes('localStorage') && feihuaVue.includes('dailyFeihuaChar') && feihuaVue.includes('data-feihua-input'))
  assert.ok(!fs.existsSync(path.join(ROOT, 'src/games/QuizGame.vue')))
  assert.ok(!fs.existsSync(path.join(ROOT, 'leitai/index.html')))
  for (const [rel, target] of [['lost-moon/index.html', 'https://moon.diuci.com/'], ['leitai/index.html', 'https://leitai.diuci.com/']]) {
    const redirect = fs.readFileSync(path.join(ROOT, 'public', rel), 'utf8')
    assert.ok(redirect.includes(target) && redirect.includes('noindex'), rel)
  }
})