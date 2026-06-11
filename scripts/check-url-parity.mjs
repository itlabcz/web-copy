#!/usr/bin/env node
/**
 * Kontrola parity URL: každá URL ze sitemap STARÉHO webu musí na NOVÉM vracet 200.
 *
 * Použití: node scripts/check-url-parity.mjs <staraBase> <novaBase> [--max N]
 * Příklad: node scripts/check-url-parity.mjs https://example.com http://localhost:4322
 *
 * Exit kód 0 = vše 200; 1 = nalezeny chyby (vypsané na stdout).
 */

const [oldBase, newBase] = process.argv.slice(2);
if (!oldBase || !newBase) {
  console.error('Použití: node check-url-parity.mjs <staraBase> <novaBase>');
  process.exit(2);
}

const strip = (u) => u.replace(/\/$/, '');
const OLD = strip(oldBase);
const NEW = strip(newBase);

async function fetchText(url) {
  const r = await fetch(url, { redirect: 'follow' });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r.text();
}

async function collectSitemapUrls() {
  // zkus běžná umístění sitemap + robots.txt
  const candidates = ['/sitemap_index.xml', '/sitemap-index.xml', '/sitemap.xml'];
  try {
    const robots = await fetchText(`${OLD}/robots.txt`);
    for (const m of robots.matchAll(/^sitemap:\s*(\S+)/gim)) {
      candidates.unshift(new URL(m[1]).pathname);
    }
  } catch {}

  const urls = new Set();
  const parseLocs = (xml) => [...xml.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)].map((m) => m[1]);

  for (const path of [...new Set(candidates)]) {
    let xml;
    try {
      xml = await fetchText(OLD + path);
    } catch {
      continue;
    }
    const locs = parseLocs(xml);
    const subSitemaps = locs.filter((l) => l.endsWith('.xml'));
    const pages = locs.filter((l) => !l.endsWith('.xml'));
    pages.forEach((p) => urls.add(p));
    for (const sm of subSitemaps) {
      try {
        parseLocs(await fetchText(sm))
          .filter((l) => !l.endsWith('.xml'))
          .forEach((p) => urls.add(p));
      } catch (e) {
        console.error(`! sub-sitemapa nedostupná: ${sm}`);
      }
    }
    if (urls.size) break; // první funkční sitemapa stačí
  }
  return [...urls];
}

const urls = await collectSitemapUrls();
if (!urls.length) {
  console.error('Nenalezena žádná sitemapa / URL — doplň crawl ručně.');
  process.exit(2);
}

console.log(`Kontroluji ${urls.length} URL proti ${NEW} …`);
let chyby = 0;
for (const u of urls) {
  const path = new URL(u).pathname;
  let status = 'ERR';
  try {
    const r = await fetch(NEW + path, { redirect: 'manual' });
    status = r.status;
  } catch (e) {
    status = `ERR ${e.message}`;
  }
  if (status !== 200) {
    chyby++;
    console.log(`CHYBA ${status}: ${path}`);
  }
  await new Promise((res) => setTimeout(res, 50));
}

console.log(chyby ? `\n${chyby}/${urls.length} URL NEVRACÍ 200` : `\nOK — všech ${urls.length} URL vrací 200`);
process.exit(chyby ? 1 : 0);
