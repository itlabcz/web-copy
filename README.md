# claude-website-skill — replikace libovolného webu na moderní stack

Přenositelný kit pro Claude Code: zkopírujte **obsah** této složky do kořene nového (prázdného) projektu a jedním promptem necháte zreplikovat existující web na moderní serverless stack (Astro + git-based CMS + Cloudflare Pages) — se zachováním vzhledu 1:1, všech URL a SEO.

Postup je destilát reálného projektu: analýza → scaffold → migrace obsahu scrapingem → vizuální audit a opravy → validace → deploy ukázky.

## Použití

```sh
mkdir muj-novy-web && cd muj-novy-web
cp -R /cesta/ke/claude-website-skill/. .   # POZOR: tečka — kopíruje i .claude
git init
claude
```

A pak jediný prompt:

> **zkopíruj web https://example.com**

(funguje i „naklonuj / zreplikuj / udělej duplicitu webu X" — spouští skill `web-replicate`)

Claude se na začátku zeptá jen na to, co nejde zjistit automaticky (rozsah, jazyk, cílový hosting), oznámí odhad rozsahu (počet stránek → počet agentů) a pak jede fázemi samostatně. Každá fáze končí validační bránou — nepokračuje se, dokud neprojde.

## Co kit obsahuje

| Cesta | Účel |
|---|---|
| `CLAUDE.md` | Projektová pravidla pro Claude Code — tvrdé zásady (URL 1:1, brand tokeny, rozpočty výkonu), trigger na skill |
| `.claude/skills/web-replicate/SKILL.md` | **Hlavní orchestrační skill** — detailní postup všech 6 fází vč. workflow vzorů |
| `.claude/skills/web-replicate/checklisty.md` | Validační brány jednotlivých fází (musí projít, jinak se nepokračuje) |
| `.claude/skills/web-replicate/lekce-z-praxe.md` | Pasti a poučení z reálných migrací — Claude je čte před každou fází |
| `.claude/agents/*.md` | Specializovaní subagenti: URL inventář, brand extrakce, migrace stránky, vizuální audit, validátor |
| `scripts/check-url-parity.mjs` | Všechny URL ze staré sitemapy musí na novém webu vracet 200 |
| `scripts/meta-parity.mjs` | Porovnání title / meta description / H1 starý × nový |
| `scripts/scan-overflow.mjs` | Mobilní horizontální přetoky (320–430 px) přes Playwright |
| `scripts/screenshot-pair.mjs` | Párové screenshoty starý × nový (desktop + mobil) pro vizuální porovnání |
| `templates/` | Výchozí kostry: package.json, astro.config, tokens.css, `_headers`, `_redirects`, Sveltia config, content collections |

## Požadavky

- **Claude Code** s povoleným spouštěním `npm`/`node`/`npx` (skill napoví, co povolit)
- **Node 20+**, **Playwright** (`npx playwright install chromium` — skill nainstaluje sám)
- Zmenšování fotek: macOS `sips` (vestavěné) nebo `npx sharp-cli` (ostatní OS — skill detekuje)
- Pro deploy ukázky: **Cloudflare účet** (free tier stačí) — `wrangler login` proběhne interaktivně
- Volitelně GitHub repo (pro git-based CMS a produkční Pages Git integraci)

## Náklady a rozsah

Migrace a audit používají **multi-agent workflow** (jeden agent na stránku/oblast). Web s ~40 stránkami znamená řádově 30–50 agentů a desítky minut běhu — Claude vám před spuštěním fan-outu řekne odhad a čeká na potvrzení. Pro weby s 200+ stránkami skill navrhne dávkování.

## Co kit záměrně neřeší

- Backendové funkce starého webu (e-shop, přihlašování, vyhledávání nad DB) — skill je identifikuje v analýze a navrhne náhradu (serverless funkce), ale automaticky je nereplikuje.
- Obsah za přihlášením a soubory, které nejsou veřejně dostupné.
- Právní stránku — replikujte jen weby, ke kterým máte oprávnění (vlastní/klientské).
