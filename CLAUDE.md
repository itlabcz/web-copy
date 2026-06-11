# Projekt: replikace webu na moderní stack

Tento projekt replikuje existující web na stack **Astro (SSG) + git-based CMS (Sveltia) + Cloudflare Pages**. Obsah žije jako Markdown v repu, žádná databáze.

## Kdy spustit hlavní skill

Když uživatel napíše „zkopíruj / naklonuj / zreplikuj / duplikuj web <URL>" (nebo `/web-replicate <URL>`), **vždy** invokuj skill `web-replicate` a řiď se jím. Skill orchestruje 6 fází a opravňuje použití Workflow toolu pro fan-out (migrace, audit).

## Tvrdé zásady (platí pro každý krok, bez výjimek)

1. **URL 1:1** — každá URL ze sitemap/crawlu starého webu musí na novém vracet 200 (identický slug, koncová lomítka dle starého webu). Změna URL jen přes 301 v `public/_redirects` se záznamem důvodu.
2. **Brand 1:1** — vizuál se přebírá, ne vylepšuje. Barvy/typografie POUZE přes CSS tokeny ve `src/styles/tokens.css` (vytěžené z reálné kaskády starého webu, ne z výchozích hodnot page builderu). Žádné hardcoded hex mimo tokens.css.
3. **Výkonnostní rozpočty** — HTML < 60 kB, CSS < 50 kB (sdílený soubor), JS < 80 kB bez jQuery, obrázky WebP/AVIF se `srcset`, žádné autoplay video, YouTube jen lite-embed fasádou, fonty self-hosted v subsetech (latin + latin-ext, jen použité řezy).
4. **SEO parity** — title + meta description 1:1 ze starého webu (anomálie typu zkopírovaná description nahlásit, nepřenášet), každá stránka unikátní obsahový H1, OG tagy, sitemap + robots.txt při buildu.
5. **Bezpečnost** — CMS skript self-hosted (žádný CDN bez SRI), admin stránka s `noindex`, ukázkové nasazení s `X-Robots-Tag: noindex` scopovaným na `*.pages.dev`.
6. **Šetrnost ke zdrojovému webu** — stahování sekvenčně se `sleep 0.3` mezi requesty; fotky zmenšovat při migraci (max 1920 px, q75).
7. **Validační brány** — fáze končí až po průchodu checklistu (`.claude/skills/web-replicate/checklisty.md`). Build musí projít po každé fázi, která mění kód/obsah.

## Konvence projektu

- Jeden projekt = frontend (`src/`) + serverless funkce (`functions/`) + admin (`public/admin/`) + obsah (`src/content/`). Žádné oddělené BE/FE repo.
- Komponenty: PascalCase v jazyce obsahu webu, scoped `<style>`, obrázky výhradně přes `astro:assets <Image>` s `widths`/`sizes`.
- Obsahové kolekce se Zod schématy v `src/content.config.ts`; slug souboru = URL.
- Commity: česky/dle jazyka uživatele, věcný popis fáze; commitovat po dokončení fáze, push jen na pokyn.
- Pomocné skripty kitu jsou ve `scripts/` — používej je, nepiš ad-hoc duplikáty.

## Paralelní agenti — pravidla

- Při fan-outu oprav/úprav má každý agent **disjunktní vlastnictví souborů** (explicitní seznam v promptu); sdílené soubory (layout, global.css) vlastní právě jeden agent.
- Paralelní buildy vždy do odděleného adresáře: `npx astro build --outDir /tmp/build-<nazev>`.
- Agenti pracující se zdrojovým webem dodržují zásadu šetrnosti (bod 6).
