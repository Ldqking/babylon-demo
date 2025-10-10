import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src')
    }
  },
  optimizeDeps: {
    include: ['@babylonjs/core', '@babylonjs/gui']
  },
  build: {
    chunkSizeWarningLimit: 1500,
    rollupOptions: {
      output: {
        manualChunks: {
          babylonjs: ['@babylonjs/core'],
          babylonjsGui: ['@babylonjs/gui']
        }
      }
    }
  }
})
