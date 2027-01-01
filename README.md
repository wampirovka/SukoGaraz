# SukoGaráž

Veřejná webová aplikace/PWA pro evidenci vozidel, tankování, servisu, závad, nákladů a připomínek.

## Základní architektura

- Next.js + TypeScript
- PostgreSQL + Prisma
- Auth.js pro přihlášení a správu relací
- Responzivní rozhraní, PWA
- Soukromé soubory mimo veřejný webový adresář

## Bezpečnostní model

- Každé vozidlo má jednoho vlastníka (Vehicle.ownerId).
- Další uživatelé získávají přístup přes VehicleMember; role mechanika je omezena na svěřená vozidla.
- Vlastník vidí všechny servisní záznamy a všechny finanční údaje.
- Mechanik vidí servisní úkony a popisy všech servisních záznamů na svěřeném vozidle, ale ceny a finanční položky pouze u záznamů, jejichž je autorem.
- Mechanik nemá přístup k tankování, cenám paliva ani souhrnným nákladům vozidla.
- Tato pravidla se musí vynucovat na serveru v každém dotazu, API endpointu i exportu. Skrytí prvků v klientském rozhraní není bezpečnostní opatření.
- Dokumenty se vydávají pouze přes autorizovaný serverový endpoint; storageKey není veřejná URL.

## Databáze

První datový model a PostgreSQL migrace jsou v prisma/.

```bash
npm install
npx prisma migrate deploy
npx prisma generate
```

Před spuštěním nastavte DATABASE_URL na PostgreSQL databázi.

## Stav projektu

- [x] Založen datový model V1
- [x] Přidána počáteční PostgreSQL migrace
- [ ] Ověřit migraci proti čisté PostgreSQL databázi a validovat Prisma schema
- [ ] Implementovat autentizaci, autorizaci a testy přístupových práv
- [ ] Základní layout, navigace a dashboard
- [ ] Moduly vozidel, servisu, tankování, závad a připomínek
- [ ] Dokumenty, notifikace, exporty a PWA

## Důležité

Databázové schéma je výchozí základ V1. Před nasazením musí projít validací Prisma CLI a integračními testy proti skutečné PostgreSQL databázi. Zvláštní pozornost patří autorizaci mechaniků a oddělení finančních údajů.
