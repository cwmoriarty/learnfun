import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { cloudflare } from '@cloudflare/vite-plugin';

const isIosBundle = process.env.LEARNFUN_IOS_BUNDLE === '1';

export default defineConfig({
  plugins: [
    react(),
    ...(isIosBundle
      ? []
      : [
          cloudflare(),
          VitePWA({
            registerType: 'autoUpdate',
            includeAssets: ['icon.svg', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png'],
            manifest: false,
            workbox: {
              globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
              navigateFallbackDenylist: [
                /^\/api\//,
                /^\/privacy/,
                /^\/support/,
                /^\/robots\.txt$/,
                /^\/sitemap\.xml$/,
                /^\/llms\.txt$/,
              ],
            },
          }),
        ]),
  ],
  build: {
    target: 'es2022',
  },
});
