#!/usr/bin/env node
/**
 * Mobilní horizontální přetoky: projde stránky webu na šířkách iPhonů
 * (320–430 px) a vypíše elementy přetékající viewport.
 *
 * Použití: node scripts/scan-overflow.mjs <base> [cesta ...]
 *   - bez cest: vezme všechny cesty ze sitemapy <base>/sitemap-index.xml
 *     (fallback sitemap.xml), max 30 stránek
 *
 * Vyžaduje: npm i playwright (+ npx playwright install chromium)
 * Exit kód 0 = čisté; 1 = nalezeny přetoky.
 */
import { chromium } from 'playwright';

const [base, ...cliPaths] = process.argv.slice(2);
if (!base) {
  console.error('Použití: node scan-overflow.mjs <base> [cesta ...]');
  process.exit(2);
}
const BASE = base.replace(/\/$/, '');
const WIDTHS = [320, 360, 375, 390, 414, 430];

async function sitemapPaths() {
  const parseLocs = (xml) => [...xml.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)].map((m) => m[1]);
  for (const p of ['/sitemap-index.xml', '/sitemap_index.xml', '/sitemap.xml']) {
    try {
      const r = await fetch(BASE + p);
      if (!r.ok) continue;
      const locs = parseLocs(await r.text());
      const pages = new Set(locs.filter((l) => !l.endsWith('.xml')).map((l) => new URL(l).pathname));
      for (const sm of locs.filter((l) => l.endsWith('.xml'))) {
        try {
          const sub = await (await fetch(sm.replace(/^https?:\/\/[^/]+/, BASE))).text();
          parseLocs(sub).filter((l) => !l.endsWith('.xml')).forEach((l) => pages.add(new URL(l).pathname));
        } catch {}
      }
      if (pages.size) return [...pages].slice(0, 30);
    } catch {}
  }
  return ['/'];
}

const paths = cliPaths.length ? cliPaths : await sitemapPaths();
console.log(`Skenuji ${paths.length} stránek × ${WIDTHS.length} šířek …`);

const browser = await chromium.launch();
const issues = [];
for (const path of paths) {
  for (const width of WIDTHS) {
    const page = await browser.newPage({
      viewport: { width, height: 850 },
      deviceScaleFactor: 2,
      isMobile: true,
      hasTouch: true,
    });
    try {
      await page.goto(BASE + path, { waitUntil: 'load', timeout: 30000 });
      const r = await page.evaluate(() => {
        const vw = document.documentElement.clientWidth;
        const sw = Math.max(document.documentElement.scrollWidth, document.body.scrollWidth);
        const culprits = [];
        if (sw > vw) {
          document.querySelectorAll('body *').forEach((el) => {
            const b = el.getBoundingClientRect();
            if (b.right > vw + 1 || b.left < -1) {
              const cls = typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : '';
              culprits.push(`${el.tagName.toLowerCase()}${cls} [${Math.round(b.left)}..${Math.round(b.right)}] w=${Math.round(b.width)}`);
            }
          });
        }
        return { vw, sw, culprits: culprits.slice(0, 8) };
      });
      if (r.sw > r.vw) issues.push({ path, width, overflow: r.sw - r.vw, culprits: r.culprits });
    } catch (e) {
      issues.push({ path, width, overflow: 0, culprits: [`NELZE NAČÍST: ${e.message.slice(0, 80)}`] });
    }
    await page.close();
  }
}
await browser.close();

if (!issues.length) {
  console.log('OK — žádný horizontální přetok (320–430 px).');
  process.exit(0);
}
for (const i of issues) {
  console.log(`\n=== ${i.path} @ ${i.width}px — overflow ${i.overflow}px ===`);
  i.culprits.forEach((c) => console.log('  ', c));
}
process.exit(1);
