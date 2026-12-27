# Mechaniky

Podklady: Steam stránka Zuma's Revenge, Wikipedie (Zuma, Zuma's Revenge!), recenze ZTGD.
Většina wiki odmítla automatické čtení, proto jsou **všechny konkrétní hodnoty odhad**
(v `src/core/config.ts`) a ladí se hraním.

## Jádro
- Myš míří, levé tlačítko střílí, pravé tlačítko nebo mezerník prohodí perlu.
- Tři a více stejných perel v řadě zmizí.
- Tlačí jen zadní úsek řetězu. Úseky před mezerou stojí.
- Mají-li perly na obou stranách mezery stejnou barvu, přední úsek se vrátí zpět.
  Pokud po spojení vznikne trojice, je to kombo.
- Po naplnění ukazatele cíle přestanou přibývat perly. Level končí, když na dráze žádná nezbyde.
- Řetěz v propasti = ztráta života. Extra život za každých 50 000 bodů.
- V tunelu perly nejsou vidět a nejde je trefit.

## Body
Perly, kombo, série zásahů (od pátého), průstřel mezerou, mince, bonus za rychlost.

Konkrétně: 10 bodů za perlu; kombo +100 za každý další stupeň; série od 5. zásahu +100 a +10 za každý další;
průstřel 50–500 podle šířky mezery (násobí se počtem mezer); květ 500; bonus za rychlost 1000 + 50 za každou ušetřenou sekundu.

## Power-upy
Zpomalení, zpětný chod, zaměřovač, výbuch, barevný blesk, laser, trojstřela, dělo, násobič.

## Speciální levely
Dva oltáře (přeskok), posuvná želva, dvě dráhy, tunely, bossové (bez ztráty životů).

## Režimy
Dobrodružství, Výzvy, Železná želva (1 život), Hrdinský režim, Souboj bossů, Nekonečný.

## Novinky
Duhová perla, kamenná perla, krunýřová vlna, klidný režim.
