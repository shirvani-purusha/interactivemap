import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Minimal Vite config. No backend, no proxy, no env — this is a single-session
// client-only prototype.
//
// `base` is set only for the production build so the app works when served from
// the GitHub Pages sub-path (https://<user>.github.io/interactivemap/). Local
// `npm run dev` stays at the root path.
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/interactivemap/' : '/',
  plugins: [react()],
}))
