import { defineConfig } from 'vite'

export default defineConfig({
  // relative asset URLs so the build works from any sub-path or Railway domain
  base: './',
  preview: {
    host: true,
    allowedHosts: true,
  },
  build: {
    chunkSizeWarningLimit: 1200, // three.js + the procedural city ship as one ~930 kB chunk on purpose
  },
})
