import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const app = fs.readFileSync(path.join(ROOT, 'src/App.vue'), 'utf8')

test('Play 外壳使用统一核心组件', () => {
  for (const name of ['SiteHeader', 'SiteFooter', 'MobileTabBar']) assert.ok(app.includes(name))
  assert.ok(app.includes('current-site="play"'))
})

test('游戏乐园只保留八款小游戏，月冕与擂台改为独立站外链', () => {
  for (const id of ['feihua', 'chengyu', 'xiehouyu', 'duilian', 'chaizi', 'jieju', 'cuozi', 'pianpang']) {
    assert.ok(app.includes(`href: '/${id}/'`), id)
  }
  assert.ok(!fs.existsSync(path.join(ROOT, 'src/games/QuizGame.vue')))
  assert.ok(app.includes("href: 'https://moon.diuci.com/'"))
  assert.ok(app.includes("href: 'https://leitai.diuci.com/'"))
  assert.ok(!fs.existsSync(path.join(ROOT, 'public/games/lost-moon')))
  assert.ok(!fs.existsSync(path.join(ROOT, 'leitai')))
  assert.ok(!fs.existsSync(path.join(ROOT, 'lost-moon')))
})

test('旧地址只做无索引跳转，分别指向 moon 与 leitai 独立站', () => {
  for (const [rel, target] of [['public/lost-moon/index.html', 'https://moon.diuci.com/'], ['public/leitai/index.html', 'https://leitai.diuci.com/']]) {
    const html = fs.readFileSync(path.join(ROOT, rel), 'utf8')
    assert.ok(html.includes(`http-equiv="refresh" content="0;url=${target}"`), rel)
    assert.ok(html.includes('noindex'), rel)
    assert.ok(html.includes(`rel="canonical" href="${target}"`), rel)
  }
})
