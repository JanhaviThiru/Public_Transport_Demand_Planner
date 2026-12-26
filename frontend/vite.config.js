import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Build goes to ../static, which Flask (src/app.py) serves at "/".
// In dev, /api calls are proxied to the Flask server on port 5000.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: { outDir: '../static', emptyOutDir: true },
  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: true,
    proxy: { '/api': 'http://127.0.0.1:5000' },
  },
})
