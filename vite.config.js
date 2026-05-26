import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3001,
    // ── PROXY PROTOCOL ──
    proxy: {
      // Directs all /api requests to the Spring Boot instance
      '/api': {
        target: 'http://localhost:8081',
        changeOrigin: true,
        secure: false,
      },
      // Directs WebSocket traffic for real-time synchronization
      '/ws': {
        target: 'ws://localhost:8081',
        ws: true,
      },
    },
  },
  define: {
    // Fix SockJS "global is not defined" error in Vite
    global: 'globalThis',
  },
})