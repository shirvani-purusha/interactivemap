import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Minimal Vite config. No backend, no proxy, no env — this is a single-session
// client-only prototype.
export default defineConfig({
  plugins: [react()],
})
