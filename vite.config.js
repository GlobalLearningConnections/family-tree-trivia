import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Served from GitHub Pages at /family-tree-trivia/
export default defineConfig({
  base: '/family-tree-trivia/',
  plugins: [react()],
})
