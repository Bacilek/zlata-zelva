# Deník cyklů

## Cyklus 0 – kostra a nasazení
Repo, dokumentace, Vite + TypeScript + Vitest, GitHub Actions na Pages.

## Cyklus 1 – dráha a řetěz
Hladká dráha s tunely, řetěz s tlačením zadního úseku, přitahováním a vkládáním. Testy.

## Cykly 2 a 3 – střelba a game loop
Střely, trojice, komba, série, průstřel, ukazatel cíle, výhra a prohra, power-upy, mince, základ bossů.

## Cyklus 4 – grafika
Perly se symboly, želva, vír, koryto, tunely, efekty, HUD.
Kontrola v headless prohlížeči: hra běží, konzole bez chyb (doplněna ikonka).

## Cykly 6 a 7 – levely, menu, ukládání, zvuk
66 levelů v 6 oblastech, mapa, režimy, nastavení se zálohou, syntetizované zvuky a hudba.
Automatická kontrola drah všech levelů.

## Cyklus 10 – obtížnost
Automatický hráč (`npm run balance`, BOT_DELAY nastaví tempo). Prodlouženy levely, posíleni bossové, zmírněna Železná želva.
Rychlý bot dohraje vše; pomalý (1,7 s na tah) skoro vše. Skutečnou obtížnost ukáže až babička.

## Cyklus 12 – vzhled a drobnosti
Nové kulisy, tunel pod perlami, ukazatel vlny nahoře, mety ve Výzvách, čas v Souboji strážců, oprava přepisu „Pokračovat“, offline režim.

## Cyklus 13 – kontrola celého průchodu
Ověřeno v prohlížeči: výhra, další level, prohry, záchytný bod, pauza, nastavení, výzva, 60 fps, nasazená stránka.
Opraveno: pomalý pád řetězu do propasti, chyba offline cache, příliš vysoký bonus za rychlost.
Neověřeno: poslech zvuků a hudby, hraní skutečným člověkem.

## Cyklus 14: vzhled a dynamika (zpětná vazba)
- Prostředí laguny nahradil chrám v džungli, nové masky strážců, želví idol, leštěné kameny s viditelným kutálením.
- Rychlejší nájezd, střela, přitahování a řetěz (speedScale 1.1); kruhy výbuchů, stopa střely, cvakání, bubny.
- Kontrola: 242 testů, build, bot (všechny levely dohratelné), screenshoty v bezokenním Chrome. Zvuk neověřen poslechem.
