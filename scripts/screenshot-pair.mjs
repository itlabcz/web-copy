#!/usr/bin/env node
/**
 * Párové screenshoty starý × nový web pro vizuální porovnání.
 *
 * Použití: node scripts/screenshot-pair.mjs <staraBase> <novaBase> <cesta> [vystupniDir]
 * Příklad: node scripts/screenshot-pair.mjs https://example.com http://localhost:4322 /kontakt/ /tmp/audit
 *
 * Vytvoří 4 PNG (full-page): <klic>-old-desktop, <klic>-new-desktop,
 * <klic>-old-mobile, <klic>-new-mobile. Vyžaduje playwright + chromium.
 */
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const [oldBase, newBase, cesta = '/', outDir = '/tmp/web-audit'] = process.argv.slice(2);
if (!oldBase || !newBase) {
  console.error('Použití: node screenshot-pair.mjs <staraBase> <novaBase> <cesta> [vystupniDir]');
  process.exit(2);
}
mkdirSync(outDir, { recursive: true });

const klic = cesta === '/' ? 'homepage' : cesta.replace(/^\/|\/$/g, '').replace(/\//g, '-').slice(0, 50);
const VIEWPORTY = [
  ['desktop', { width: 1280, height: 900 }],
  ['mobile', { width: 390, height: 844 }],
];
const VERZE = [
  ['old', oldBase.replace(/\/$/, '')],
  ['new', newBase.replace(/\/$/, '')],
];

const browser = await chromium.launch();
for (const [verze, base] of VERZE) {
  for (const [vp, viewport] of VIEWPORTY) {
    const page = await browser.newPage({ viewport, deviceScaleFactor: 2 });
    const file = `${outDir}/${klic}-${verze}-${vp}.png`;
    try {
      await page.goto(base + cesta, { waitUntil: 'networkidle', timeout: 45000 });
      // proscrollovat kvůli lazy-loadingu, pak zpět nahoru
      await page.evaluate(async () => {
        for (let y = 0; y < document.body.scrollHeight; y += 800) {
          window.scrollTo(0, y);
          await new Promise((r) => setTimeout(r, 120));
        }
        window.scrollTo(0, 0);
      });
      await page.waitForTimeout(400);
      await page.screenshot({ path: file, fullPage: true });
      console.log('OK', file);
    } catch (e) {
      console.log(`CHYBA ${verze}/${vp} ${base + cesta}: ${e.message.slice(0, 100)}`);
    }
    await page.close();
  }
}
await browser.close();
