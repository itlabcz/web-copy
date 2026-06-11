# Validační brány — fáze nekončí, dokud neprojde její checklist

## Brána 1 — Analýza

- [ ] Inventář obsahuje 100 % URL ze sitemap (nebo crawlu) se statusy, title, description, H1
- [ ] U každé URL určen typ stránky; známa úroveň slugů entit (root vs. prefix) a trailing slash konvence
- [ ] Brand tokeny ověřeny z reálné kaskády (ne z defaultů builderu) — namátkou 3 hodnoty zkontrolovány proti screenshotu starého webu
- [ ] Logo + favicony staženy; identifikován balast, který se NEPŘENÁŠÍ (widgety, autoplay, builder JS)
- [ ] Datový model (kolekce + pole) schválen uživatelem
- [ ] Zaznamenány obsahové anomálie (duplicitní meta, nekonzistentní stavy, rozbité prvky) → vstup pro fázi 3

## Brána 2 — Scaffold

- [ ] `npm run build` projde; vzorová entita se vyrenderuje na správné URL (slug + lomítko 1:1)
- [ ] Vizuální shoda vzorového detailu se starým webem (screenshot-pair) — typografie, barvy, komponenty
- [ ] Fonty self-hosted, latin + latin-ext, žádný request na fonts.googleapis.com
- [ ] `_headers` (noindex na pages.dev) a `_redirects` (staré sitemapy) na místě
- [ ] Admin: Sveltia self-hosted (žádný CDN skript), config s kolekcemi v jazyce webu
- [ ] OG tagy + canonical v layoutu; HTML vzorové stránky < 60 kB

## Brána 3 — Migrace obsahu

- [ ] Všechny entity zmigrované (počet .md = počet v inventáři), žádný agent neselhal bez náhrady
- [ ] Build projde bez oprav, nebo jsou opravy zdokumentované
- [ ] Fotky zmenšené (žádný soubor > 1 MB bez důvodu), pořadí zachováno, žádné loga/ikony v galeriích
- [ ] Anomálie z fáze 1 ošetřeny dle instrukcí (nepřenesené špatné meta, opravené stavy…) a vypsané v reportu
- [ ] Velikost `src/content` zaznamenána; nad ~1 GB navrhnout externí úložiště obrázků

## Brána 4 — Vizuální parita

- [ ] Každá stránka starého webu má na novém protějšek se stejnými sekcemi (dle inventářů sekcí z auditu) — vyjma vědomě vynechaného balastu
- [ ] Kritické a vysoké nálezy auditu opraveny; střední/nízké buď opraveny, nebo vypsané v reportu s důvodem
- [ ] check-url-parity: 0 chyb proti lokálnímu buildu
- [ ] Navigace a patička obsahují všechny položky starého webu

## Brána 5 — Validace a QA

- [ ] check-url-parity: 0 chyb · meta-parity: 0 nevysvětlených rozdílů · scan-overflow: 0 přetoků (320–430 px)
- [ ] Sitemap + robots.txt v dist/, redirecty fungují
- [ ] Strukturovaná data (JSON-LD) na detailech entit a článcích, validní (rychlá kontrola přes schema validátor nebo ručně)
- [ ] Žádný request na třetí strany kromě vědomě ponechaných (YouTube fasáda apod.)
- [ ] Formuláře mají funkční fallback a TODO na serverless backend

## Brána 6 — Deploy ukázky

- [ ] Živá URL: všechny URL z inventáře vrací 200
- [ ] `X-Robots-Tag: noindex` přítomen na pages.dev doméně (curl -sI)
- [ ] Redirect staré sitemap URL funguje na živé doméně
- [ ] Párové screenshoty (desktop + mobil) bez defektů
- [ ] Uživatel dostal: URL, postup aktualizace, seznam kroků do produkce
