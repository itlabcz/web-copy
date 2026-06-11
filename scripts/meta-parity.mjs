#!/usr/bin/env node
/**
 * Porovnání SEO meta dat starý × nový web: title, meta description, H1.
 *
 * Použití: node scripts/meta-parity.mjs <staraBase> <novaBase>
 *
 * Hlásí: rozdílný title, chybějící/rozdílnou description, chybějící H1 na novém
 * webu a duplicitní descriptions napříč starým webem (copy-paste anomálie,
 * které se NEMAJÍ přenášet). Rozdíl ≠ vždy chyba — vědomé opravy vysvětli v reportu.
 */

const [oldBase, newBase] = process.argv.slice(2);
if (!oldBase || !newBase) {
  console.error('Použití: node meta-parity.mjs <staraBase> <novaBase>');
  process.exit(2);
}
const strip = (u) => u.replace(/\/$/, '');
const OLD = strip(oldBase);
const NEW = strip(newBase);

const fetchText = async (url) => {
  const r = await fetch(url, { redirect: 'follow' });
  return r.ok ? r.text() : null;
};

const parseLocs = (xml) => [...xml.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)].map((m) => m[1]);

async function sitemapUrls() {
  for (const p of ['/sitemap_index.xml', '/sitemap-index.xml', '/sitemap.xml']) {
    const xml = await fetchText(OLD + p);
    if (!xml) continue;
    const locs = parseLocs(xml);
    const urls = new Set(locs.filter((l) => !l.endsWith('.xml')));
    for (const sm of locs.filter((l) => l.endsWith('.xml'))) {
      const sub = await fetchText(sm);
      if (sub) parseLocs(sub).filter((l) => !l.endsWith('.xml')).forEach((u) => urls.add(u));
    }
    if (urls.size) return [...urls];
  }
  return [];
}

const meta = (html) => ({
  title: html?.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.trim() ?? null,
  desc:
    html?.match(/<meta\s+name=["']description["']\s+content=["']([\s\S]*?)["']/i)?.[1]?.trim() ??
    html?.match(/<meta\s+content=["']([\s\S]*?)["']\s+name=["']description["']/i)?.[1]?.trim() ??
    null,
  h1: [...(html?.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/gi) ?? [])].map((m) =>
    m[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()
  ),
});

const urls = await sitemapUrls();
if (!urls.length) {
  console.error('Sitemapa nenalezena.');
  process.exit(2);
}

console.log(`Porovnávám meta data ${urls.length} URL …\n`);
const oldDescs = new Map(); // description -> [cesty] (detekce duplicit)
let problemy = 0;

for (const u of urls) {
  const path = new URL(u).pathname;
  const [oh, nh] = await Promise.all([fetchText(OLD + path), fetchText(NEW + path)]);
  const o = meta(oh);
  const n = meta(nh);

  if (o.desc) oldDescs.set(o.desc, [...(oldDescs.get(o.desc) ?? []), path]);

  const issues = [];
  if (!nh) issues.push('nová stránka nedostupná');
  else {
    if (o.title && n.title !== o.title) issues.push(`title se liší\n    starý: ${o.title}\n    nový:  ${n.title}`);
    if (o.desc && !n.desc) issues.push('chybí meta description (stará ji měla)');
    else if (o.desc && n.desc !== o.desc) issues.push(`description se liší\n    stará: ${o.desc.slice(0, 90)}…\n    nová:  ${(n.desc ?? '').slice(0, 90)}…`);
    if (n.h1.length === 0) issues.push('CHYBÍ H1');
    if (n.h1.length > 1) issues.push(`více H1 (${n.h1.length}): ${n.h1.join(' | ').slice(0, 120)}`);
  }
  if (issues.length) {
    problemy += issues.length;
    console.log(`▶ ${path}`);
    issues.forEach((i) => console.log(`  - ${i}`));
  }
  await new Promise((r) => setTimeout(r, 100));
}

const dup = [...oldDescs.entries()].filter(([, paths]) => paths.length > 1);
if (dup.length) {
  console.log('\n⚠ DUPLICITNÍ descriptions na STARÉM webu (nepřenášet, napsat vlastní):');
  dup.forEach(([d, paths]) => console.log(`  "${d.slice(0, 70)}…" → ${paths.join(', ')}`));
}

console.log(problemy ? `\n${problemy} nálezů — projdi a vysvětli/oprav.` : '\nOK — meta data v paritě.');
process.exit(problemy ? 1 : 0);
