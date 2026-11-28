# Adatkezelés – Tinta böngészőbővítmény

**Röviden: a bővítmény csak a KRÉTA-val beszél, a te bejelentkezéseddel. Saját szervere nincs,
semmit nem küld máshova.**

## Mit csinál a bővítmény?

- Csak a KRÉTA oldalain fut (`*.e-kreta.hu`): az iskolád KRÉTA-oldalán, az e-Ügyintézésben,
  a belépőoldalon és az Intézménykeresőben.
- Ugyanazokat az adatokat kéri le a KRÉTA-tól, amelyeket a KRÉTA oldalai is megmutatnak neked
  (jegyek, órarend, mulasztások, házi feladatok, üzenetek stb.), a te bejelentkezéseddel, és
  ezekből rajzolja meg a Tinta-felületet. Az adatokat nem menti el, és nem küldi tovább.
- A számolások (pl. jegyhatás, célátlag-tervező) a gépeden, a böngészőben történnek.

## Mikor ír a KRÉTA-ba?

Csak az **Üzenetek** oldalon, és csak akkor, ha te kéred:

- egy üzenet megnyitásakor olvasottnak jelöli (ahogy a KRÉTA saját felülete is),
- az „Olvasottnak / Olvasatlannak jelöl”, a „Kukába” és a „Visszaállítás” gombra,
- a „Küldés” gombra (válasz vagy új üzenet).

Törlés és küldés előtt mindig rákérdez. Minden más oldalon a bővítmény csak olvas. A KRÉTA saját
űrlapjait (pl. igazolás beküldése, fogadóóra-jelentkezés, kérdőív) a bővítmény nem tölti ki és
nem küldi be: azokat a KRÉTA saját felülete intézi, a bővítmény csak a kinézetüket változtatja meg.

## Mit ment el a gépeden?

A böngésző helyi tárhelyén (`storage.local`, nem szinkronizálódik):

- a választott témát és megjelenést (pl. „Kobalt, automatikus”), és hogy a Tinta-felületet vagy
  az eredeti KRÉTA-t szeretnéd-e,
- az iskolád KRÉTA-címét (pl. `iskolanev.e-kreta.hu`), hogy az e-Ügyintézés oldalán is működjön
  a Tinta-menü.

A böngészőlap idejére (`sessionStorage`) azt is megjegyzi, ha az adott lapon az eredeti KRÉTA-ra
váltottál.

## Amit nem csinál

Nincs saját szerver, nincs analitika, nincs reklám, és semmilyen adatot nem ad át harmadik félnek.

A bővítmény eltávolításával a mentett beállítások is törlődnek.

Kapcsolat: hello@tintaapp.hu
