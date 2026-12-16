import { createApp } from 'vue'
import '../vendor/diuci-core/styles/tokens.css'
import '../vendor/diuci-core/styles/chrome.css'
import './style.css'
import '../vendor/diuci-core/styles/ui.css'
import './games/games.css'
import GameApp from './games/GameApp.vue'

createApp(GameApp).mount('#app')