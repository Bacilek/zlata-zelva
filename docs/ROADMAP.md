# Plán cyklů

Každý cyklus: cíl → implementace → kontrola (testy, build, hraní) → opravy → zápis → commit a push.

| # | Cíl |
|---|---|
| 0 | Repo, dokumentace, kostra, nasazení |
| 1 | Dráha a pohyb řetězu |
| 2 | Střelba, vkládání, trojice, komba |
| 3 | Game loop: cíl, výhra, prohra, životy, skóre |
| 4 | Grafika želvy a perel, efekty |
| 5 | Power-upy a mince |
| 6 | Levely, první oblast, mapa, ukládání |
| 7 | Zvuky a hudba |
| 8 | Dva oltáře, posuvná želva, tunely, dvě dráhy |
| 9 | Bossové |
| 10 | Oblasti 2–6, ověření botem |
| 11 | Další režimy a nové schopnosti |
| 12+ | Ladění, přístupnost, offline, chyby |

## Stav
Cykly 0–12 hotové. Proti původnímu plánu chybí editor levelů (dráhy se skládají z tvarů v
`src/levels/` a hlídají je testy) a levely jsou v TypeScriptu, ne v JSON.

## Čeká na zpětnou vazbu od hráčky
Rychlost a délka levelů, obtížnost bossů, velikost perel, hlasitost a charakter hudby,
jestli zapnout Klidný režim, co jí oproti oblíbeným hrám chybí.
