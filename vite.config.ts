import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  // Relative asset paths, so the app works on any static host or subfolder.
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      // Ask before updating, so a half-filled reading is never lost to a reload.
      registerType: 'prompt',
      includeAssets: ['favicon.svg', 'icons/apple-touch-icon.png'],
      // rates.json is left out on purpose: the app keeps its own offline copy.
      workbox: { globPatterns: ['**/*.{js,css,html}'] },
      manifest: {
        id: './',
        name: 'Submeter',
        short_name: 'Submeter',
        description: 'Compute ng kuryente gamit ang submeter reading.',
        lang: 'fil',
        start_url: './',
        scope: './',
        display: 'standalone',
        background_color: '#f4f6f5',
        theme_color: '#0f4c45',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'icons/maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
    }),
  ],
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
  },
})
