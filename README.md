# SukoGaráž

Veřejná webová aplikace/PWA pro evidenci vozidel, tankování, servisu, závad, nákladů a připomínek.

## Technologie

- Next.js + TypeScript + Tailwind CSS
- PostgreSQL + Prisma
- Auth.js (credentials, JWT session) + bcrypt
- PWA a privátní soubory budou doplněny v dalších milnících

## Spuštění lokálně

1. Nainstalujte Node.js 22 a PostgreSQL.
2. Zkopírujte .env.example do .env a nastavte DATABASE_URL a AUTH_SECRET.
3. Spusťte:

```bash
npm install
npx prisma generate
npx prisma migrate deploy
npm run dev
```

Aplikace poběží na http://localhost:3000.

## Bezpečnostní model

- Každé vozidlo má jednoho vlastníka (Vehicle.ownerId).
- Další uživatelé získávají přístup přes VehicleMember; mechanik má přístup jen po přijetí pozvánky.
- Vlastník vidí všechny servisní záznamy a všechny finanční údaje.
- Mechanik vidí servisní úkony a popisy všech servisních záznamů na svěřeném vozidle, ale ceny a finanční položky pouze u záznamů, jejichž je autorem.
- Mechanik nemá přístup k tankování, cenám paliva ani souhrnným nákladům vozidla.
- Oprávnění se ověřují na serveru podle databáze. Role z klienta ani JWT se nepovažuje za autoritativní.
- API pro servis vrací mechanikovi pouze jeho vlastní finanční položky. API tankování je pouze pro majitele.
- Dokumenty se budou vydávat výhradně přes autorizovaný serverový endpoint; storageKey není veřejná URL.

## Aktuální stav

- [x] Datový model V1 a počáteční PostgreSQL migrace
- [x] Základ Next.js aplikace a tmavý vizuální základ
- [x] Registrace s hashováním hesel a přihlášení přes Auth.js
- [x] Ochrana stránky garáže a serverové ověřování přístupu k vozidlu
- [x] Oddělení finančních údajů mechaniků v servisním API
- [ ] Spustit CI a ověřit Prisma schema, migraci, typy a produkční build
- [ ] E-mailové ověření, reset hesla a ochrana proti automatizovaným pokusům o přihlášení/registraci
- [ ] Testy autorizace včetně pokusů o přístup k cizím vozidlům
- [ ] CRUD vozidel a správa pozvánek mechaniků
- [ ] Moduly servisu, tankování, nákladů, závad a připomínek
- [ ] Dokumenty, notifikace, exporty a PWA

## Bezpečnostní poznámky

Toto je vývojová základna, nikoliv připravené veřejné produkční nasazení. Před otevřením registrace veřejnosti je nutné doplnit e-mailové ověření, rate limiting, reset hesla, bezpečnostní testy a zálohování. Databázové schéma a migrace musí projít CI validací proti PostgreSQL.
