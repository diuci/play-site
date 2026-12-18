<script setup lang="ts">
import GameShell from './GameShell.vue'

type GameId = 'feihua' | 'chengyu' | 'xiehouyu' | 'duilian' | 'chaizi' | 'jieju' | 'cuozi' | 'pianpang'
const ids: GameId[] = ['feihua', 'chengyu', 'xiehouyu', 'duilian', 'chaizi', 'jieju', 'cuozi', 'pianpang']
const attr = document.body.dataset.game as GameId | undefined
const fromPath = ids.find((id) => location.pathname.startsWith('/' + id + '/'))
const game: GameId = ids.includes(attr as GameId) ? (attr as GameId) : (fromPath || 'feihua')
</script>

<template>
  <GameShell :game="game" />
</template>