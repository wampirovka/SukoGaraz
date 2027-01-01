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

Aplikaci provozujte za HTTPS reverzní proxy. Proxy musí předávat správné `Host` a `X-Forwarded-Proto` hlavičky a přepisovat (ne pouze připojovat) `X-Forwarded-For` nebo `X-Real-IP`, aby klient nemohl podvrhnout IP adresu používanou pro rate limiting. Docker konfigurace důvěřuje hostu předanému přes tuto proxy (`AUTH_TRUST_HOST=true`); port aplikace proto zůstává navázaný pouze na loopback. Před nasazením zálohujte databázi a privátní adresář. Migrace aplikujte před přepnutím provozu na novou verzi.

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

## Relace a změna hesla

Po změně hesla se zvýší verze relace uživatele a dříve vydané JWT relace přestanou být platné. Při prvním nasazení této ochrany budou odmítnuty také starší relace bez verze; uživatelé se proto budou muset znovu přihlásit.

## Privátní dokumenty

Dokumenty jsou povolené jako PDF/JPG/PNG/WEBP, maximálně 15 MB. Server kontroluje deklarovaný MIME typ i základní signaturu souboru. Soubory jsou pojmenovány náhodným identifikátorem a stahují se pouze přes autorizovaný endpoint. Mechanik může dokumenty vozidla číst a nahrávat; smazat je může vlastník nebo jejich nahrávající.

## Před otevřením veřejné registrace

- [ ] Nastavit silný `AUTH_SECRET` a `CRON_SECRET`
- [ ] Ověřit doručování SMTP a SPF/DKIM/DMARC domény
- [ ] Nastavit persistentní úložiště a otestovat obnovu souborů ze zálohy
- [ ] Nastavit denní databázové zálohy a pravidelný test obnovy
- [ ] Nastavit HTTPS, bezpečnostní hlavičky a limit uploadu alespoň 16 MB na proxy
- [ ] Spustit `npm run test:policy`, typecheck a build
- [ ] Spustit CI a odstranit všechna selhání
- [ ] Otestovat role majitele a mechanika včetně přímých API požadavků
- [ ] Otestovat registraci, ověření e-mailu, reset hesla a cron
- [ ] Zkontrolovat závislosti a bezpečnostní advisories; CI spouští `npm audit --audit-level=high`
- [ ] Provést testovací nasazení s reálnou PostgreSQL a persistentním diskem

## Docker Compose na vlastním serveru

Repozitář obsahuje samostatný Docker Compose stack pro SukoGaráž. Databáze nemá publikovaný host port a je dostupná pouze uvnitř vlastní Docker sítě. Aplikace se na hostitele váže výhradně přes loopback, aby nebyla přímo vystavená internetu; veřejný provoz má obsloužit stávající HTTPS reverzní proxy.

1. Naklonujte repozitář a přepněte se na schválenou produkční větev.
2. Zkopírujte `.env.docker.example` do `.env`. Nastavte silná tajemství, SMTP a veřejnou HTTPS adresu.
3. **Než vyberete `SUKOGARAZ_HOST_PORT`, zkontrolujte obsazené porty a všechny existující kontejnery.** Compose záměrně nemá výchozí port a bez výslovného nastavení se nespustí.
4. Pro `POSTGRES_PASSWORD` použijte 64 hexadecimálních znaků (např. výstup `openssl rand -hex 32`), aby bylo bezpečné vložit heslo do PostgreSQL connection URL.
5. Ověřte výslednou konfiguraci příkazem `docker compose config`. Zkontrolujte, že ukazuje pouze port určený pro SukoGaráž.
6. Teprve po kontrole spusťte `docker compose up -d --build`.
7. Ověřte `docker compose ps`, `docker compose logs --tail=100 app` a lokální health endpoint `/api/health`.
8. V existující reverzní proxy přidejte samostatný host/domain pro SukoGaráž a nasměrujte jej na `127.0.0.1:SUKOGARAZ_HOST_PORT`. Neměňte konfiguraci ostatních projektů.

Compose používá vlastní pojmenované volumes `sukogaraz_prod_postgres_data` a `sukogaraz_prod_private_uploads`; nepřipojuje ani nemaže volumes ostatních projektů. PostgreSQL není publikována na hostitelský port. Před každou migrací nebo aktualizací proveďte zálohu databáze i privátních dokumentů. Nikdy nepoužívejte `docker compose down -v` na produkčních datech.

Pro kontrolu portů ve Windows PowerShellu:
```powershell
docker ps --format "table {{.Names}}\t{{.Ports}}"
Get-NetTCPConnection -State Listen | Sort-Object LocalPort | Select-Object LocalAddress,LocalPort,OwningProcess
```

Na Linuxovém hostiteli:
```bash
docker ps --format 'table {{.Names}}\t{{.Ports}}'
sudo ss -ltnp
```

Cron připomínek nastavte na hostiteli jednou denně. Použijte port SukoGaráže a tajný token z lokálního `.env`; token nikdy nevkládejte do repozitáře ani do plánovací URL.
