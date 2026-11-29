import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const app = fs.readFileSync(path.join(ROOT, 'src/App.vue'), 'utf8')
const game = fs.readFileSync(path.join(ROOT, 'public/games/lost-moon/game.html'), 'utf8')

test('Play 外壳使用统一核心组件', () => {
  for (const name of ['SiteHeader', 'SiteFooter', 'MobileTabBar']) assert.ok(app.includes(name))
  assert.ok(app.includes('current-site="play"'))
})

test('首个游戏是升级版甲骨突围', () => {
  assert.ok(game.includes('遗失月冕：甲骨突围'))
  assert.ok(game.includes('function glyphTier'))
  assert.ok(game.includes('window.MOON_ORACLE_GLYPHS'))
  assert.ok(fs.existsSync(path.join(ROOT, 'public/games/lost-moon/js/oracle-glyphs.js')))
})

test('游戏音乐按需加载且 HTML 保持轻量', () => {
  assert.doesNotMatch(game, /data:audio\/mpeg;base64,/)
  assert.ok(Buffer.byteLength(game) < 1_000_000)
  for (const name of ['title', 'game', 'end']) {
    const file = path.join(ROOT, 'public/games/lost-moon/audio', name + '.mp3')
    assert.ok(game.includes(`./audio/${name}.mp3`))
    assert.ok(fs.existsSync(file))
    assert.ok(fs.statSync(file).size > 100_000)
  }
})

test('旧游戏站不作为运行入口', () => {
  assert.doesNotMatch(app, /moon\.diuci\.com|ink\.diuci\.com/)
  assert.doesNotMatch(game, /https:\/\/(moon|ink)\.diuci\.com/)
})
