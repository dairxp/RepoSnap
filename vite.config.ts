import { fileURLToPath, URL } from 'node:url'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

// Configuracion de Vite para despliegue en GitHub Pages bajo /RepoSnap/
export default defineConfig({
  base: '/RepoSnap/',
  plugins: [vue()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
