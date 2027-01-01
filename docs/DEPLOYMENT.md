# Nasazení SukoGaráže

## Požadavky

- Node.js 22
- PostgreSQL 15+
- Persistentní disk pro privátní soubory
- HTTPS reverzní proxy
- SMTP účet pro ověřování e-mailů, reset hesla a upozornění

## Proměnné prostředí

Zkopírujte `.env.example` do produkčního prostředí a nastavte zejména:

- `DATABASE_URL`: produkční PostgreSQL
- `AUTH_SECRET`: dlouhý náhodný tajný klíč (nikdy nepoužívat ukázkovou hodnotu)
- `AUTH_URL` a `APP_URL`: veřejná HTTPS adresa
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`
- `PRIVATE_UPLOAD_DIR`: absolutní cesta na persistentním disku mimo veřejný web root, např. `/var/lib/sukogaraz/uploads`
- `CRON_SECRET`: samostatný dlouhý náhodný token pro plánované kontroly připomínek

Adresář `PRIVATE_UPLOAD_DIR` musí být zapisovatelný uživatelem aplikace. Nesmí být uvnitř `public`, `.next` ani jiného veřejně servírovaného adresáře. Zálohujte jej společně s databází.

## Build a spuštění

```bash
npm install
npx prisma generate
npx prisma migrate deploy
npm run build
npm run start
```

Aplikaci provozujte za HTTPS reverzní proxy. Proxy musí přepisovat (ne pouze připojovat) hlavičky `X-Forwarded-For` nebo `X-Real-IP`, aby klient nemohl podvrhnout IP adresu používanou pro rate limiting. Před nasazením zálohujte databázi a privátní adresář. Migrace aplikujte před přepnutím provozu na novou verzi.

## Plánované připomínky

Endpoint `POST /api/cron/reminders` je chráněný hlavičkou:

```
Authorization: Bearer <CRON_SECRET>
```

Spouštějte jej jednou denně (například systémovým cronem). Vytváří deduplikovaná oznámení pro vlastníka vozidla 30, 14, 7 a 0 dní před termínem, při překročení data a po dosažení kilometrového limitu. Oznámení zůstane v aplikaci i při nedostupném SMTP; e-mail se odešle, pokud je SMTP nakonfigurováno.

Příklad cron příkazu:

```bash
curl -fsS -X POST https://garaz.example.cz/api/cron/reminders \
  -H "Authorization: Bearer $CRON_SECRET"
```

Token ukládejte do prostředí cron služby, ne do repozitáře ani do URL.

## Privátní dokumenty

Dokumenty jsou povolené jako PDF/JPG/PNG/WEBP, maximálně 15 MB. Server kontroluje deklarovaný MIME typ i základní signaturu souboru. Soubory jsou pojmenovány náhodným identifikátorem a stahují se pouze přes autorizovaný endpoint. Mechanik může dokumenty vozidla číst a nahrávat; smazat je může vlastník nebo jejich nahrávající.

## Před otevřením veřejné registrace

- [ ] Nastavit silný `AUTH_SECRET` a `CRON_SECRET`
- [ ] Ověřit doručování SMTP a SPF/DKIM/DMARC domény
- [ ] Nastavit persistentní úložiště a otestovat obnovu souborů ze zálohy
- [ ] Nastavit denní databázové zálohy a pravidelný test obnovy
- [ ] Nastavit HTTPS, bezpečnostní hlavičky a omezení velikosti požadavků na proxy
- [ ] Spustit `npm run test:policy`, typecheck a build
- [ ] Spustit CI a odstranit všechna selhání
- [ ] Otestovat role majitele a mechanika včetně přímých API požadavků
- [ ] Otestovat registraci, ověření e-mailu, reset hesla a cron
- [ ] Zkontrolovat závislosti a bezpečnostní advisories; CI spouští `npm audit --audit-level=high`
- [ ] Provést testovací nasazení s reálnou PostgreSQL a persistentním diskem
