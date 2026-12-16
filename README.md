# Tinta böngészőbővítmény

A [Tinta](https://tintaapp.hu) a KRÉTA weboldalán, Chrome-ban és Firefoxban, telefonos Firefoxban is.

> Nem hivatalos bővítmény, nem áll kapcsolatban az e-KRÉTA fejlesztőjével és üzemeltetőjével
> (Educational Development Informatikai Zrt.). Az „e-KRÉTA” név a tulajdonosáé. Mindenki a saját
> felelősségére használja.

## Mit tud?

A KRÉTA weboldala helyett a Tinta felülete jelenik meg, ugyanúgy, mint az appban: Kobalt vagy Üveg
téma, világos vagy sötét módban.

- **Kezdőlap:** a következő órád, a mai órarended, az átlagod, a legutóbbi jegyeid és a faliújság.
- **Jegyek:** átlag grafikonnal és jegyeloszlással. Tantárgyanként látod a **jegyhatást** (mennyit
  mozdított egy jegy az átlagodon), és ott a **célátlag-tervező** is.
- **Órarend:** heti nézet. Egy órára kattintva minden kiderül róla: téma, terem, helyettesítés,
  dolgozat, házi feladat, mulasztás.
- **Mulasztások, Házi feladatok, Tanórák, Feljegyzések, Bejelentett számonkérések, Igazolások.**
- **Üzenetek:** mappák, keresés, olvasott/olvasatlan jelölés, Kukába helyezés és visszaállítás,
  válasz és új üzenet (ha az iskolád engedi).
- A többi KRÉTA- és e-Ügyintézés-oldal (Profil, Kérdőívek, Értesítők, Fogadóóra, kérelmek…) a
  KRÉTA saját űrlapjaival marad, csak Tinta-színeket kap.

Ha a KRÉTA átalakítja az oldalait, és a bővítmény nem találja az adatokat, az eredeti oldal jön be,
így semmi nem akad el. A bővítmény ikonjára kattintva bármikor visszaválthatsz az eredeti KRÉTA-ra.

**Ír a KRÉTA-ba?** Csak az Üzeneteknél, és csak akkor, ha te kéred (jelölés, Kukába, küldés).
Törlés és küldés előtt rákérdez. Minden más oldalon csak olvas. Részletek: [PRIVACY.md](PRIVACY.md).

## Telepítés

A Chrome Web Store-ba és a Firefox kiegészítők oldalára már beküldtük, ellenőrzésre vár. Addig a legújabb verziót a [Releases](https://github.com/Pacuka/tinta-extension/releases/latest)
oldalon találod.

**Chrome, Edge, Brave:**
1. Töltsd le és csomagold ki a ZIP-et.
2. Nyisd meg a `chrome://extensions` oldalt, és jobb felül kapcsold be a **Fejlesztői módot**.
3. Kattints a **Kicsomagolt bővítmény betöltése** gombra, és válaszd ki a kicsomagolt mappát.

Itt nincs automatikus frissítés: új verziónál cseréld le a mappát, aztán a `chrome://extensions`
oldalon nyomd meg a frissítés gombot.

**Firefox:** kattints a kiadásnál lévő `.xpi` fájlra, és a Firefox telepíti. A frissítéseket
utána magától letölti.

**Firefox Androidon:** a linkre koppintva a telefonos Firefox nem telepíti, ezért:
1. Töltsd le a `.xpi` fájlt a telefonra.
2. Firefoxban: *Beállítások → Firefox névjegye*, és koppints ötször a Firefox logójára.
3. Lépj vissza a Beállításokba: megjelent egy új menüpont, *Kiegészítő telepítése fájlból*
   (angolul *Install extension from file*). Válaszd ki a letöltött `.xpi`-t.

## Adatvédelem

A bővítmény csak a KRÉTA-val beszél, a te bejelentkezéseddel. Saját szervere nincs, máshova nem
küld semmit, analitika és reklám sincs benne. Részletek: [PRIVACY.md](PRIVACY.md).

## Köszönet

A bővítmény a [Firka bővítményének](https://github.com/QwIT-Development/firka-extension)
továbbfejlesztése, a KRÉTA-térkép [Zan1456](https://github.com/Zan1456) [Folio extension](https://github.com/Zan1456/folio-extension)
nevű bővítményéből származik. Köszönöm!

## AI

A kódírást AI gyorsította fel, felügyelet mellett.

## Fejlesztés

```sh
npm test          # a számolás és a kiolvasás tesztjei (Node 20+, függőség nélkül)
scripts/pack.sh   # telepíthető ZIP a dist/ mappába
```

A `test/manual/` mappában kitalált adatokkal működő KRÉTA-utánzatok vannak, ezeken az oldalak a
böngészőben, belépés nélkül is kipróbálhatók.

## Licenc

GNU AGPL-3.0, ugyanaz, mint a Tintáé. Lásd: [LICENSE.md](LICENSE.md).
