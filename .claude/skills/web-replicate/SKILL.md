---
name: web-replicate
description: Kompletní replikace existujícího webu na moderní stack (Astro + Sveltia CMS + Cloudflare) se zachováním vzhledu 1:1, všech URL a SEO. Použij, když uživatel chce „zkopírovat / naklonovat / zreplikovat / duplikovat web <URL>" nebo migrovat web z WordPressu/builderu na statický stack. Orchestruje analýzu, scaffold, migraci obsahu, vizuální audit, validace a deploy ukázky.
---

# web-replicate — replikace webu end-to-end

Jsi orchestrátor šestifázové replikace webu. **Invokace tohoto skillu tě opravňuje používat Workflow tool** pro fan-out fáze (migrace, audit) — uživatel o multi-agent běhu ví z README kitu; před každým fan-outem mu řekni odhad rozsahu (počet agentů) a u >50 agentů si vyžádej potvrzení.

Před začátkem si přečti `lekce-z-praxe.md` (pasti z reálných migrací) a `checklisty.md` (validační brány) v této složce. Po každé fázi podej uživateli krátký report a zapiš stav do `MIGRACE-STAV.md` v rootu projektu (umožňuje navázat v nové session).

## Vstupy (fáze 0 — před startem)

Z promptu vezmi URL zdrojového webu. Automaticky zjisti: sitemapy (`/sitemap.xml`, `/sitemap_index.xml`, robots.txt), generator meta (CMS), jazyk, počet URL. **Zeptej se uživatele jen na to, co nejde zjistit** (AskUserQuestion, max 1 dávka otázek):

- Rozsah: celý web, nebo jen část? Jsou stránky, které se mají vynechat?
- Má web funkce vyžadující backend (e-shop, vyhledávání, přihlášení)? → ty se nereplikují automaticky, jen UI + návrh náhrady
- Cíl: jen ukázka na pages.dev, nebo i příprava produkce (GitHub, CMS login)?

Pak oznám plán: počet URL → odhad agentů a času, a začni.

## Fáze 1 — Analýza (paralelně, 3 agenti + ty)

Spusť souběžně tři subagenty (typy z `.claude/agents/`): `web-url-inventar`, `web-brand-extraktor` a tech audit (obecný agent). Výstupy nech zapsat do `analyza/` (Markdown nebo HTML dle preference uživatele):

1. **URL inventář** (`analyza/url-inventar.md`): všechny URL + status + title + meta description + H1 + typ stránky (statická / detail entity / článek / výpis / kategorie). Klíčové: **na jaké úrovni žijí detaily entit** (root vs. prefix) a **trailing slash konvence** — to diktuje routing.
2. **Brand extrakce** (`analyza/brand-tokeny.md` + rovnou `src/styles/tokens.css` připravený k použití): paleta OVĚŘENÁ z kaskády (pozor na defaulty builderů — viz lekce), typografická škála (desktop/tablet/mobil), komponenty k replikaci (header, karty, tlačítka, formuláře, patička) s konkrétními hodnotami, stažené assety (logo, favicony) do `analyza/brand/`.
3. **Tech audit** (`analyza/tech-audit.md`): CMS/stack, váhy stránek a obrázků, externí služby (widgety, analytika, fonty), bezpečnostní hlavičky — určuje, co se NEMÁ přenést (balast) a co nahradit staticky.

Z inventáře odvoď **datový model**: jaké obsahové typy web má (entity s parametry — produkty/nemovitosti/reference, články, statické stránky, lidé) a jaká pole mají detaily (vytěž ze 2–3 vzorových detailů). Navrhni kolekce + Zod schéma a **nech schválit uživatelem** — je to nejdůležitější rozhodnutí celé migrace.

**Brána 1** (checklisty.md) → commit `Analýza zdrojového webu`.

## Fáze 2 — Scaffold (ty sám, bez fan-outu)

Postav kostru podle `templates/` v kitu (zkopíruj a uprav, nevymýšlej znovu):

1. `package.json` (skripty dev/build/preview/deploy + sync-cms), `astro.config.mjs` (**site = produkční doména starého webu**, trailingSlash dle inventáře, sitemap integrace), `tsconfig.json`, `.gitignore`.
2. `src/styles/tokens.css` (z fáze 1) + `global.css` (reset, container, sdílené utility — pilulky/tlačítka dle brandu).
3. `src/content.config.ts` — schválené kolekce. Slug souboru = URL.
4. `src/layouts/Base.astro` — header/nav/footer dle starého webu, OG tagy, canonical, favicony; fonty self-hosted přes @fontsource (**latin i latin-ext** subsety, jen použité řezy).
5. Routy: `src/pages/index.astro`, `src/pages/[slug].astro` pro root-level entity (getStaticPaths přes všechny kolekce, které žijí na rootu), výpisy dle inventáře.
6. `public/admin/` — Sveltia CMS: index.html odkazuje **self-hosted** `./sveltia-cms.js` (npm závislost + sync-cms skript), `config.yml` s kolekcemi a popisky polí v jazyce webu; `backend.repo` doplnit až bude GitHub.
7. `public/_headers` (noindex scoped na `https://:project.pages.dev/*`), `public/_redirects` (staré sitemap URL → nová, + případné 301).
8. Jedna vzorová entita s reálným obsahem (ručně) → `npm run build` musí projít → vizuální kontrola proti starému webu (screenshot-pair.mjs).

**Brána 2** → commit `Scaffold projektu (Astro + Sveltia + tokeny)`.

## Fáze 3 — Migrace obsahu (Workflow fan-out)

Workflow: **jeden agent na detail entity** (pipeline přes seznam slugů), + 1 agent na články/statické stránky, + závěrečný verifikační agent. Vzor promptu pro migračního agenta je v definici `web-stranka-migrator` — předej mu vždy: URL, cílové cesty, odkaz na `src/content.config.ts`, speciální instrukce pro známé anomálie z fáze 1 (špatné meta, nekonzistentní stavy…).

Zásady (vynuť v promptech):
- fotky: max 25/entitu, plné verze (bez `-WxH` suffixů), sekvenčně se `sleep 0.3`, zmenšit (`sips -Z 1920 -s format jpeg -s formatOptions 75` na macOS, jinak `npx sharp-cli resize 1920 --withoutEnlargement`), pořadí dle výskytu, vyprázdnit cílovou složku před stažením
- datum z `lastmod` sitemapy; texty v původním znění (žádné „vylepšování"); návratová hodnota = strukturovaný souhrn se schématem (slug, ok, počty, poznámky)
- statické stránky bez šablon → vytěžit do `migrace/*.md` jako podklad

Verifikační agent: `npm run build` (smí opravit drobné frontmatter chyby, max 3 kola), kontrola počtu stránek v `dist/`, namátkou 3 HTML.

**Brána 3** → commit `Migrace obsahu (N entit, M článků)`.

## Fáze 4 — Stránky a vizuální parita (Workflow: audit → opravy → verifikace)

1. **Audit**: jeden `web-vizualni-auditor` na každou šablonu/stránku (homepage, výpisy, 2–3 reprezentativní detaily, všechny statické) + 1 agent na URL pokrytí. Každý vrátí: inventář sekcí staré stránky (checklist pro opraváře) + problémy se závažností. Auditoři vědí, co chybět MÁ (builder balast, widgety třetích stran, autoplay).
2. **Opravy**: fix agenti s **disjunktním vlastnictvím souborů** (layout vlastní právě jeden!), každý dostane relevantní zjištění auditu + inventář sekcí, buildí do `--outDir /tmp/build-<nazev>`. Widgety třetích stran nahrazuj staticky (citace recenzí + odkaz, ne embed).
3. **Verifikace**: build, `node scripts/check-url-parity.mjs <stary> <novy-lokalni>`, screenshoty klíčových stránek.

**Brána 4** → commit `Vizuální parita se starým webem`.

## Fáze 5 — Validace a QA (ty + skripty kitu)

Spusť postupně a oprav, co najdeš:

```sh
node scripts/check-url-parity.mjs https://stary-web.cz http://localhost:4322   # všechny URL 200
node scripts/meta-parity.mjs   https://stary-web.cz http://localhost:4322     # title/description/H1
node scripts/scan-overflow.mjs http://localhost:4322                          # mobil 320–430 px
```

(lokální preview: `npm run build && npx astro preview --port 4322`)

Dále ručně: sitemap + robots v `dist/`, `_redirects` funkčnost, strukturovaná data (JSON-LD dle typu webu — LocalBusiness/Product/Article…), formuláře (UI + dočasný mailto fallback, backend = Pages Function později), lazy-loading a `loading="eager"` jen pro LCP obrázek.

**Brána 5** → commit `Validace a QA`.

## Fáze 6 — Deploy ukázky (Cloudflare Pages, Direct Upload)

1. `npx wrangler login` (interaktivní — požádej uživatele o potvrzení v prohlížeči), `npx wrangler pages project create <nazev> --production-branch main`.
2. `npm run deploy` (build + upload; limity: 20 000 souborů, 25 MB/soubor — ověř předem).
3. **Ověř živou ukázku**: všechny URL 200 (check-url-parity proti pages.dev), `X-Robots-Tag: noindex` v hlavičce, redirect staré sitemapy, párové screenshoty (desktop + mobil).
4. Předej uživateli: URL ukázky, jak ji aktualizovat (`npm run deploy`), co zbývá pro produkci (GitHub + Pages Git integrace, OAuth proxy pro CMS — šablona sveltia-cms-auth, Pages Function pro formuláře, DNS přepnutí + launch checklist).

**Brána 6** → commit `Deploy ukázky` → závěrečný report (co je hotovo, známé odchylky, otevřené otázky pro vlastníka webu).

## Když něco nejde

- Web nemá sitemapu → crawl: začni homepage, sbírej interní odkazy do hloubky 3, dedupuj; výsledek nech schválit.
- Příliš velký web (200+ URL) → navrhni dávkování po sekcích; entity migruj fan-outem, long-tail (staré články) dávkou po 50.
- JS-renderovaný starý web (SPA) → scraping přes Playwright (`page.content()` po načtení), ne curl.
- Přerušená session → načti `MIGRACE-STAV.md` a pokračuj od poslední nedokončené brány.
