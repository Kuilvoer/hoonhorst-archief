import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://kuilvoer.github.io',
  base: '/hoonhorst-archief',
  trailingSlash: 'always',
  // Geen inline scripts: dan kan de Content-Security-Policy script-src 'self' blijven.
  vite: { build: { assetsInlineLimit: 0 } },
});
