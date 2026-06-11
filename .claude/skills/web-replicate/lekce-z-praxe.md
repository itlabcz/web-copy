# Lekce z praxe — pasti, do kterých se reálně šláplo (čti před každou fází)

## Analýza a brand

1. **Defaulty page builderů lžou.** Divi má výchozí modrou `#2ea3f2`, která se v CSS vyskytuje stokrát, ale customizer ji o vrstvu níž celou přepisuje (např. na šedou). Tokeny vytěžuj z **konečné kaskády** (co se načítá později, vyhrává), ideálně ověř computed styles v prohlížeči. Jinak zreplikuješ vzhled, který na webu nikdy nebyl.
2. **Detaily entit často žijí na root URL** (`/nazev-nemovitosti/` bez prefixu), protože na WP byly „stránky". File-based routing to umí; kdyby ne, je nutná 301 mapa pro každou entitu — to je rozdíl mezi nulovou a katastrofální SEO migrací.
3. **H1 starých webů bývají rozbité** — např. jediný H1 na celém webu je nadpis kontaktního formuláře z builderu. Parity test H1 dle starého webu NEdělej; nový web má mít **správný** obsahový H1 (název entity/stránky), starý stav jen zdokumentuj.
4. **Meta descriptions mívají copy-paste chyby** (description z jiné entity). Detekuj duplicity descriptions napříč URL; duplicitní nepřenášej, nahlas je.
5. **Stavy entit (Prodáno/Skladem…) bývají jen ručně vložené štítky**, ne data — a bývají neaktuální (badge „novinka", video „PRODÁNO"). Křížově ověř víc signálů a rozpor nahlas uživateli.

## Scaffold

6. **Fontsource subsety:** import jen `latin-ext-*.css` způsobí, že základní latinka spadne do fallback fontu a diakritika ne — text vypadá „slepený ze dvou fontů". Vždy latin **i** latin-ext.
7. **CMS skript ze CDN bez SRI = supply-chain riziko** (admin má write přístup k repu). Sveltia jako npm závislost + kopie při buildu (prebuild skript), gitignore na kopii.
8. **`trailingSlash` nastav hned na startu** podle starého webu — dodatečná změna znamená přegenerovat všechny interní odkazy.
9. **`site` v astro.config = produkční doména starého webu** (kvůli canonical/sitemap/OG), ne pages.dev.

## Migrace obsahu

10. **Šetři hosting zdrojového webu** — bývá to sdílený hosting; fan-out 10 agentů × paralelní stahování ho položí. Sekvenčně, `sleep 0.3`.
11. **Galerie: plné verze obrázků** = URL bez `-680x453` suffixu; vynech loga, ikony, portréty, video postery (`*_play.jpg`). Limit ~25 fotek/entitu (80fotkové galerie nafouknou repo a nikdo je neprojde).
12. **Re-encode může soubor i zvětšit** (zdroj komprimovanější než cílová kvalita) — neřeš, rozdíl je malý; build z toho stejně dělá WebP.
13. **Jeden inzerát může skrývat víc entit** (projekt se 3 jednotkami s různými cenami) — datový model na to nemusí stačit; vyber nejreprezentativnější jednotku a nahlas.
14. **Stránkové datum ber z `lastmod` sitemapy**, ne z HTML (builder ho nikde nemá).
15. **Migrační agenti vrací strukturovaný souhrn** (schema!) — jinak se z 26 výstupů nedá poskládat report a selhání zapadne.

## Audit a opravy

16. **Disjunktní vlastnictví souborů** při paralelních opravách — layout/global.css smí editovat právě jeden agent, jinak si přepisují práci. Sdílené komponenty: jeden vytváří, ostatní jen importují (nebo píší inline).
17. **Paralelní `astro build` se pere o `dist/`** — každý agent builduje do vlastního `--outDir /tmp/build-<nazev>`.
18. **Auditorům řekni, co chybět MÁ** (builder balast, Elfsight/embed widgety, autoplay videa, reCAPTCHA všude) — jinak vrátí desítky falešných nálezů.
19. **Inventář sekcí staré stránky** z auditu je nejcennější artefakt — slouží opravářům jako checklist „postavit shora dolů".
20. **Screenshoty s lazy-loadingem klamou** — prázdná místa pod fold nejsou chybějící obrázky; před závěrem proscrolluj nebo ověř network/DOM.

## Validace a deploy

21. **Mobilní overflow testuj na 320–430 px** (ne jen 375) — dlouhé nezalomitelné URL v textech (GDPR!) přetékají právě na šířkách iPhonů. Fix: `overflow-wrap: break-word` na body + `overflow-x: clip` na html/body jako pojistka; pozor na `&nbsp;` ve velkých nadpisech.
22. **Noindex ukázky scopuj na host** (`https://:project.pages.dev/*` v `_headers`) — produkční doména pak pravidlo nezdědí, nic se nezapomene smazat.
23. **Staré sitemap URL** (Yoast: `/sitemap_index.xml`, podtržítko) ≠ nové (`/sitemap-index.xml`) — bez redirectu Search Console hlásí mrtvou sitemapu.
24. **Dva souběžné `wrangler pages deploy` se nepoškodí** (deploymenty jsou atomické), jen je to zbytečné — produkce ukáže na později dokončený.
25. **PageSpeed API má sdílenou anonymní kvótu** — když dojde, měř lokálně (váhy, počty requestů) a PSI nech na později.

## Proces

26. **Stav průběžně zapisuj do `MIGRACE-STAV.md`** — session se může přerušit; nová session naváže od poslední brány.
27. **Build po každé fázi.** Chyby frontmatteru se hledají snadno po 26 souborech, hrozně po 300.
28. **Všechno měř proti inventáři z fáze 1** — je to jediný úplný seznam pravdy o starém webu.
