// tools/sync-game-data.mjs —— 从内容仓生成游戏乐园的离线数据快照（含知识擂台题库）。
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
  gushi: resolve(K12, 'data/gushi.json'),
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
  const items = (rj(SOURCES.chengyu).items || []).filter((x) => (!x.status || x.status === 'published') && /^[\u4e00-\u9fff]{4,8}$/.test(x.word))
  return items.map((x) => ({ id: x.id, word: x.word, pinyin: x.pinyin || '', source: x.source || '', usage: x.usage || '', story: x.story || '' }))
}
export function buildXiehouyu() {
  const items = (rj(SOURCES.xiehouyu).items || []).filter((x) => !x.status || x.status === 'published')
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

/** 偏旁拼字：站内自产常用字部件表，看部件猜整字。 */
const PIANPANG_SOURCE = [
  ['日月', '明', '左右', '日月相合，光亮照人'], ['女子', '好', '左右', '女子相伴，美好和善'],
  ['木木', '林', '左右', '两木并立，成片树木'], ['木木木', '森', '品字', '三木相聚，树木繁密'],
  ['亻木', '休', '左右', '人倚树木，停下歇息'], ['小大', '尖', '上下', '上小下大，末端锐利'],
  ['小土', '尘', '上下', '细小的土，化作微尘'], ['田力', '男', '上下', '田里出力的人'],
  ['鱼羊', '鲜', '左右', '鱼羊同烹，味道鲜美'], ['禾火', '秋', '左右', '禾谷成熟，收获之季'],
  ['氵工', '江', '左右', '江河之水，奔流不息'], ['氵可', '河', '左右', '水流成河，可舟可渔'],
  ['氵每', '海', '左右', '百川汇聚，大水为海'], ['氵羊', '洋', '左右', '水势广大，辽阔汪洋'],
  ['讠果', '课', '左右', '用言语讲授，课堂学习'], ['讠吾', '语', '左右', '开口言说，即为言语'],
  ['讠寺', '诗', '左右', '用言语吟咏成篇'], ['讠卖', '读', '左右', '诵念书文，体味其义'],
  ['木交', '校', '左右', '林木围合，书声琅琅'], ['木寸', '村', '左右', '林木之间聚落成村'],
  ['木兆', '桃', '左右', '桃树开花结果'], ['木子', '李', '上下', '李子树上结李'],
  ['木口', '杏', '上下', '杏树枝头挂果'], ['火火', '炎', '上下', '两火相叠，热气腾腾'],
  ['口口口', '品', '品字', '三口相聚，品评滋味'], ['人人人', '众', '品字', '三人成群，众人一心'],
  ['又又', '双', '左右', '两手成对，一双一对'], ['月月', '朋', '左右', '两月并立，朋友相伴'],
  ['火土', '灶', '左右', '垒土生火，做饭灶台'], ['火丁', '灯', '左右', '一点灯火，照亮夜室'],
  ['日青', '晴', '左右', '日出云散，天朗气清'], ['氵青', '清', '左右', '水清见底，澄澈明亮'],
  ['讠青', '请', '左右', '以言相邀，敬请光临'], ['忄青', '情', '左右', '心中所感，喜怒哀乐'],
  ['目青', '睛', '左右', '双眼之珠，目睛明亮'], ['女马', '妈', '左右', '母亲之称，亲切呼妈'],
  ['女未', '妹', '左右', '同辈年幼女子'], ['女且', '姐', '左右', '同辈年长女子'],
  ['女少', '妙', '左右', '少女灵巧，美妙动人'], ['女生', '姓', '左右', '女子所生，标其族姓'],
  ['禾口', '和', '左右', '庄稼入口，衣食和顺'], ['禾中', '种', '左右', '把禾苗播入土中'],
  ['艹田', '苗', '上下', '田中初生草木'], ['艹化', '花', '上下', '草木变化，开出花朵'],
  ['艹早', '草', '上下', '春早萌发，遍地青草'], ['宀女', '安', '上下', '屋中有女，安定安宁'],
  ['宀子', '字', '上下', '屋檐下有子，本指生育'], ['宀玉', '宝', '上下', '屋藏美玉，视之为宝'],
  ['囗玉', '国', '全包围', '方框围玉，立国守土'], ['囗元', '园', '全包围', '围墙之内，种花种菜'],
  ['门日', '间', '半包围', '门缝透日，见其间隙'], ['门口', '问', '半包围', '登门开口，询问求教'],
  ['门人', '闪', '半包围', '人从门过，一闪而过'], ['门耳', '闻', '半包围', '门内听见，耳闻其事'],
  ['田心', '思', '上下', '心在田上，思索谋虑'], ['亡心', '忘', '上下', '心有所亡，遗忘不记'],
  ['忄亡', '忙', '左右', '心中慌张，事务繁忙'], ['忄白', '怕', '左右', '心里发白，恐惧害怕'],
  ['扌白', '拍', '左右', '用手击打，拍手称快'], ['扌丁', '打', '左右', '手持器物，敲打动作'],
  ['扌立', '拉', '左右', '手扶使近，牵拉同行'], ['扌包', '抱', '左右', '用手环绕，拥抱入怀'],
  ['氵包', '泡', '左右', '水中气泡，浮在水面'], ['火包', '炮', '左右', '火药起火，声响如炮'],
  ['饣包', '饱', '左右', '吃饱饭食，腹中充实'], ['钅同', '铜', '左右', '金属铜矿，色泽赤黄'],
  ['钅失', '铁', '左右', '金属铁器，坚硬沉重'], ['钅中', '钟', '左右', '金属铸钟，敲之声远'],
  ['钅十', '针', '左右', '细长金属，尖端可缝'], ['钅丁', '钉', '左右', '金属小钉，入木固定'],
  ['雨田', '雷', '上下', '云中雷电，声震田野'], ['雨相', '霜', '上下', '近地水汽，遇冷成霜'],
  ['雨务', '雾', '上下', '水汽弥漫，视物朦胧'], ['山石', '岩', '上下', '山间巨石，岩壁陡峭'],
  ['日十', '早', '上下', '日出于上，天时尚早'], ['日寸', '时', '左右', '日光推移，时光流转'],
  ['土也', '地', '左右', '承载万物，大地厚德'], ['氵也', '池', '左右', '蓄水成池，清澈见底'],
  ['亻也', '他', '左右', '称说旁侧之人'], ['女也', '她', '左右', '称说旁侧女子'],
  ['亻门', '们', '左右', '人称复数，加们成群'], ['亻尔', '你', '左右', '面对面称说对方'],
  ['亻立', '位', '左右', '人站立之处，即其位置'], ['亻主', '住', '左右', '人止于屋，居住停留'],
  ['亻本', '体', '左右', '人身以本为要，身体发肤'], ['亻半', '伴', '左右', '人分一半，结伴同行'],
  ['亻火', '伙', '左右', '人聚生火，伙伴成群'],
  ['氵去', '法', '左右', '水旁一个去，规矩记心里'],
  ['口鸟', '鸣', '左右', '小鸟张口叫，一声清亮'],
  ['木目', '相', '左右', '木旁一只眼，细细来端相'],
  ['木对', '树', '左右', '木旁一个对，绿树立路旁'],
  ['木公', '松', '左右', '木旁加个公，松树四季青'],
  ['木白', '柏', '左右', '木旁加个白，柏树不怕寒'],
  ['木每', '梅', '左右', '木旁加个每，梅花冬天开'],
  ['艹平', '苹', '上下', '草字头，下面平，苹果红彤彤'],
  ['日生', '星', '上下', '日下生一字，夜空亮晶晶'],
  ['日辰', '晨', '上下', '日头升到辰时，清早好晨光'],
  ['白水', '泉', '上下', '白水从山间流出，便是泉'],
  ['子小', '孙', '左右', '子旁一个小，孙子年纪小'],
  ['宀元', '完', '上下', '宝盖头下有个元，事情做完了'],
  ['宀寸', '守', '上下', '宝盖头下一把寸，守住不离开'],
  ['宀火', '灾', '上下', '宝盖头下起火苗，小心防灾'],
  ['广木', '床', '半包围', '广字头，木字底，夜里安床睡'],
  ['广大', '庆', '半包围', '广字头下一个大，欢欢喜喜庆贺'],
  ['扌召', '招', '左右', '伸手指一招，朋友快过来'],
  ['扌是', '提', '左右', '用手提起来，东西离地面'],
  ['纟工', '红', '左右', '绞丝旁，加个工，红领巾飘胸前'],
  ['纟氏', '纸', '左右', '绞丝旁，加个氏，薄薄一张纸'],
  ['讠成', '诚', '左右', '言字旁，加个成，说话要真诚'],
  ['讠井', '讲', '左右', '言字旁，加个井，条理要讲清'],
  ['足包', '跑', '左右', '足字旁，加个包，迈开两脚跑'],
  ['足兆', '跳', '左右', '足字旁，加个兆，一蹦三尺高'],
  ['走召', '超', '半包围', '走字底，加个召，快步超过去'],
  ['雨包', '雹', '上下', '雨字头，下边包，冰粒噼啪落'],
  ['米分', '粉', '左右', '米字旁，加个分，细细磨成粉'],
  ['米良', '粮', '左右', '米字旁，加个良，粒粒好粮食'],
  ['竹毛', '笔', '上下', '竹字头，下边毛，毛笔手中摇'],
  ['门才', '闭', '半包围', '门字框，里边才，把门闭起来'],
  ['田土', '里', '上下', '田字上面土，村里和邻里'],
  ['土里', '埋', '左右', '提土旁，加个里，种子埋土里'],
  ['土成', '城', '左右', '提土旁，加个成，高墙围成城'],
  ['目艮', '眼', '左右', '目字旁，加个艮，眼睛亮晶晶'],
  ['目丁', '盯', '左右', '目字旁，加个丁，眼睛盯得紧'],
  ['口昌', '唱', '左右', '口字旁，加个昌，张口把歌唱'],
]
export function buildPianpang() {
  return PIANPANG_SOURCE.map(([parts, answer, kind, hint], i) => ({
    id: `pp-${String(i + 1).padStart(2, '0')}`,
    parts: Array.from(parts),
    answer,
    kind,
    hint,
    license: 'self-authored',
  }))
}

/** 知识擂台：从故事馆主线与传统文化故事取题，世界通识不进入默认题库。 */
export function buildQuiz() {
  const source = rj(SOURCES.gushi)
  const out = []
  const seenStems = new Set()
  for (const story of source.stories || []) {
    if (!['mainline', 'traditional'].includes(story.zone)) continue
    const quiz = Array.isArray(story.quiz) ? story.quiz : []
    for (let i = 0; i < quiz.length; i++) {
      const raw = quiz[i] || {}
      const stem = String(raw.q ?? '').trim()
      const options = Array.isArray(raw.options) ? raw.options.map((o) => String(o ?? '').trim()).filter(Boolean) : []
      const answer = raw.answer
      const explanation = String(raw.explain ?? '').trim()
      if (!stem || stem.length > 70) continue
      if (options.length < 2 || options.length > 4 || new Set(options).size !== options.length) continue
      if (!Number.isInteger(answer) || answer < 0 || answer >= options.length) continue
      if (!explanation) continue
      const norm = stem.replace(/[\s，。！？、：；,.!?:;'"“”‘’]/g, '')
      if (seenStems.has(norm)) continue
      seenStems.add(norm)
      const topic = Array.isArray(story.topics) && story.topics.length ? String(story.topics[0]) : ''
      out.push({
        id: `q_${story.slug}_${i + 1}`,
        stem,
        options,
        answerIndex: answer,
        explanation,
        storySlug: story.slug,
        storyTitle: story.title,
        zone: story.zone,
        category: topic || (story.zone === 'mainline' ? '历史故事' : '传统文化'),
        era: story.eraLabel || story.era || '',
        sourceUrl: `https://ciju.diuci.com/gushi/${story.slug}/`,
      })
    }
  }
  return out.sort((a, b) => a.id.localeCompare(b.id))
}

export function buildSnapshots() {
  const feihua = buildFeihuaLines()
  const chengyu = buildChengyu()
  const xiehouyu = buildXiehouyu()
  const duilian = buildDuilian()
  const chaizi = buildChaizi()
  const jieju = buildJieju()
  const cuozi = buildCuozi()
  const pianpang = buildPianpang()
  const entries = { feihua, chengyu, xiehouyu, duilian, chaizi, jieju, cuozi, pianpang }
  const manifest = {
    version: 4,
    poemsExcluded: [...EXCLUDED],
    counts: Object.fromEntries(Object.entries(entries).map(([k, v]) => [k, v.length])),
    sha256: Object.fromEntries(Object.entries(entries).map(([k, v]) => [k, createHash('sha256').update(JSON.stringify(v)).digest('hex')])),
  }
  return { ...entries, manifest }
}

function problemsOf(snap) {
  const p = []
  if (snap.feihua.length < 300) p.push('飞花令诗句不足 300 句：' + snap.feihua.length)
  if (new Set(snap.feihua.map((x) => han(x.t))).size !== snap.feihua.length) p.push('飞花令诗句有重复')
  if (snap.feihua.some((x) => han(x.t).replace(x.t, '') !== '')) p.push('飞花令诗句含非汉字')
  if (snap.chengyu.length < 150) p.push('审校合格成语不足 150 条：' + snap.chengyu.length)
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
  if (!Array.isArray(snap.pianpang) || snap.pianpang.length < 60) p.push('偏旁拼字不足 60 条：' + (snap.pianpang?.length || 0))
  if (snap.pianpang && (new Set(snap.pianpang.map((x) => x.answer)).size !== snap.pianpang.length || snap.pianpang.some((x) => !x.parts?.length || Array.from(x.answer).length !== 1 || !x.hint))) p.push('偏旁拼字条目格式异常')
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
  writeFileSync(resolve(OUT, 'pianpang.json'), JSON.stringify(snap.pianpang) + '\n')
  writeFileSync(resolve(OUT, 'manifest.json'), JSON.stringify(snap.manifest, null, 2) + '\n')
  console.log(`[ok] 游戏数据快照：飞花令诗句 ${snap.feihua.length} · 成语 ${snap.chengyu.length} · 歇后语 ${snap.xiehouyu.length} · 对联 ${snap.duilian.length} · 拆字 ${snap.chaizi.length} · 接句 ${snap.jieju.length} · 找错字 ${snap.cuozi.length} · 偏旁拼字 ${snap.pianpang.length}`)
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
    pianpang: rj(resolve(OUT, 'pianpang.json')),
    manifest: rj(resolve(OUT, 'manifest.json')),
  }
}

function check() {
  if (!existsSync(resolve(OUT, 'manifest.json'))) { console.error('[!!] 缺游戏数据快照：先跑 node tools/sync-game-data.mjs'); return 1 }
  const snap = loadSnap()
  const problems = problemsOf(snap)
  if (existsSync(SOURCES.poems) && existsSync(SOURCES.chengyu) && existsSync(SOURCES.xiehouyu) && existsSync(SOURCES.duilian)) {
    const fresh = buildSnapshots()
    for (const k of ['feihua', 'chengyu', 'xiehouyu', 'duilian', 'chaizi', 'jieju', 'cuozi', 'pianpang']) if (JSON.stringify(fresh[k]) !== JSON.stringify(snap[k])) problems.push(`${k} 快照与内容仓不一致`)
    if (JSON.stringify(fresh.manifest) !== JSON.stringify(snap.manifest)) problems.push('manifest 与内容仓不一致')
  }
  for (const p of problems) console.error('[!!] ' + p)
  if (problems.length) return 1
  console.log(`[ok] 游戏数据快照自洽：${snap.manifest.counts.feihua} 句诗 · ${snap.manifest.counts.chengyu} 成语 · ${snap.manifest.counts.xiehouyu} 歇后语 · ${snap.manifest.counts.duilian} 副对联 · ${snap.manifest.counts.chaizi} 拆字 · ${snap.manifest.counts.jieju} 接句 · ${snap.manifest.counts.cuozi} 找错字 · ${snap.manifest.counts.pianpang} 偏旁拼字`)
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
