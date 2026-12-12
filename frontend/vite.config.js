import path from 'node:path'
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// backend for `npm run dev`; same paths nginx proxies in Docker
const backend = 'http://localhost:8000'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  base: '/split-bills-app/',
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  server: {
    proxy: {
      '/auth': backend,
      '/health': backend,
      '/api': backend,
      '/groups': backend,
    },
  },
  test: {
    environment: 'jsdom',
  },
})
