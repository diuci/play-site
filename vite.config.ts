import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import Vue from '@vitejs/plugin-vue'

export default defineConfig({
  base: '/',
  plugins: [Vue()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  },
  build: {
    cssTarget: 'chrome106',
    cssMinify: 'esbuild',
    rollupOptions: {
      input: {
        main: fileURLToPath(new URL('./index.html', import.meta.url)),
        game: fileURLToPath(new URL('./lost-moon/index.html', import.meta.url)),
        feihua: fileURLToPath(new URL('./feihua/index.html', import.meta.url)),
        chengyu: fileURLToPath(new URL('./chengyu/index.html', import.meta.url)),
        xiehouyu: fileURLToPath(new URL('./xiehouyu/index.html', import.meta.url)),
        duilian: fileURLToPath(new URL('./duilian/index.html', import.meta.url)),
        chaizi: fileURLToPath(new URL('./chaizi/index.html', import.meta.url)),
        jieju: fileURLToPath(new URL('./jieju/index.html', import.meta.url)),
        cuozi: fileURLToPath(new URL('./cuozi/index.html', import.meta.url)),
        pianpang: fileURLToPath(new URL('./pianpang/index.html', import.meta.url))
      }
    }
  }
})
