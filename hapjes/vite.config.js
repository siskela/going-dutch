import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { fileURLToPath } from 'url';

// Served at /<repo>/hapjes/ on GitHub Pages, next to the Going Dutch app.
const base = (process.env.BASE || '/going-dutch/') + 'hapjes/';
const root = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
  root,
  base,
  build: { outDir: fileURLToPath(new URL('../dist/hapjes', import.meta.url)), emptyOutDir: true },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'icon-192.png', 'icon-512.png'],
      manifest: {
        name: 'Eerste Hapjes',
        short_name: 'Hapjes',
        description: "Plan and track baby's first solid foods together.",
        theme_color: '#2f8f6f',
        background_color: '#fff8ec',
        display: 'standalone',
        orientation: 'portrait',
        start_url: base,
        scope: base,
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png}'],
        // Never cache Supabase API traffic: data must always be live.
        navigateFallbackDenylist: [/supabase/]
      }
    })
  ]
});
