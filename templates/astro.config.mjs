import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// site = PRODUKČNÍ doména starého webu (canonical, sitemap, OG) — ne pages.dev!
// trailingSlash nastav dle konvence starého webu (viz URL inventář) — 'always' | 'never'.
export default defineConfig({
  site: 'https://DOMENA-STAREHO-WEBU.cz',
  trailingSlash: 'always',
  integrations: [sitemap()],
});
