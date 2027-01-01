# SukoGaráž

Veřejná webová aplikace/PWA pro evidenci vozidel, tankování, servisu, závad, nákladů a připomínek.

## Technologie

- Next.js + TypeScript + Tailwind CSS
- PostgreSQL + Prisma
- Auth.js (credentials, JWT session) + bcrypt
- PWA manifest a service worker pro instalaci
- Privátní úložiště dokumentů mimo veřejný web root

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
- Dokumenty se vydávají výhradně přes autorizovaný serverový endpoint; storageKey není veřejná URL.

## Testy

Před nasazením spusťte:

```bash
npm run test:policy
npm run typecheck
npm run build
```

Regresní testy pokrývají role majitele a mechanika, správu servisních záznamů, připomínek, dokumentů a viditelnost finančních údajů. CI je spouští automaticky.

## Aktuální stav

- [x] Datový model V1 a PostgreSQL migrace
- [x] Základ Next.js aplikace a tmavý vizuální základ
- [x] Registrace, e-mailové ověření, přihlášení a obnova hesla
- [x] Rate limiting registrace, přihlášení a obnovy hesla
- [x] Ochrana garáže a serverové ověřování přístupu k vozidlu
- [x] Správa vozidel a pozvánek mechaniků
- [x] Servis, tankování, náklady, závady a připomínky
- [x] Dokumenty, in-app notifikace a plánované připomínky
- [x] Časová osa, CSV export a základ PWA
- [ ] Integrační testy autorizace včetně přímých API požadavků
- [ ] Kompletní bezpečnostní review a testovací nasazení
- [ ] Produkční nasazení, zálohování a ověření obnovy

## E-mailová služba

Pro ověřování adres a obnovu hesla nastavte v prostředí aplikace:
- `SMTP_HOST`, `SMTP_PORT`, případně `SMTP_USER` a `SMTP_PASS`
- `MAIL_FROM` jako ověřenou odesílací adresu
- `APP_URL` jako veřejnou základní adresu aplikace (např. `https://garaz.example.cz`)

Odkazy pro ověření e-mailu platí 24 hodin, odkazy pro obnovu hesla 1 hodinu. V databázi se ukládají pouze SHA-256 otisky náhodných tokenů. Rate limiting používá PostgreSQL, takže funguje i při více instancích aplikace.

## Nasazení

Podrobný postup, proměnné prostředí, privátní storage a plánování připomínek popisuje [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).
