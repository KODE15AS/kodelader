# HANDOVER — Kodelader

Levende spesifikasjon i henhold til Raven Norm 1: hvert punkt hukes av når det er levert.
Når alle punkter er levert, *er* dette dokumentet prosjektdokumentasjonen.

Daterte overganger:

- **2026-07-23 — Fase 0 til Fase 1** (oppstart)
- **2026-08-12 — Maskinvare ankommet, arkitekturendring MQTT → WebSocket** (se [2026-08-12-websocket-arkitektur.md](2026-08-12-websocket-arkitektur.md))
- **2026-08-12 — Fase 1 bygget og verifisert lokalt mot Nexi-sandkassen** (gjenstår: deploy på Raven + ekte betaling gjennom checkout)
- **2026-08-21 — Sandkasse-verifisering komplett.** Hele kundeflyten (QR → Vipps → lading → auto-/manuell avslutning → capture → SMS med kvittering) verifisert ende-til-ende på ekte maskinvare, inkludert kun-Vipps-checkout, cookie-parring og forhåndsutfylt nummer i Vipps-steget. Neste: trefaseinstallasjon med elektriker (fase 2) og produksjonssetting (fase 3)
- **2026-08-21 — Fase 2-chat startet, planendring:** Trefaseinstallasjon 400 V med elektriker er UTSATT (tas senere, blokkerer ikke). Ny rekkefølge i fase 2: (2.1) autonomi-script, (2.2) autonomitest, (2.3) overgang fra Vipps MT til skarp Vipps — skarp Vipps flyttes altså frem fra fase 3 til fase 2
- **2026-09-23 — Strategiendring for betaling: Vipps MobilePay direkte.** Etter 4+ uker uten ETA fra Nexi på den døde live-MID-en (verken Vipps eller kort reelt provisjonert — bekreftet ved ny inspeksjon av skarp checkout) er «Integrert betaling» bestilt direkte hos Vipps MobilePay (portal.vipps.no, Kode15 AS). ePayment-API-et matcher betalingsmodellen vår (reserve → delvis capture → cancel), er billigere (2,99 % + 1 kr, ingen månedsavgift — mot Nets' 227,64 kr/mnd + 3,14 % + 2,74 kr), og gir mobilnummeret med samtykke via profildeling (`profile.scope: phoneNumber`) — SMS-tasting og cookie-parring kan pensjoneres. Nexi beholdes inntil videre som mulig fremtidig kortkanal; refusjonskrav for månedsavgiftene i den døde perioden vurderes. AGENTS.md opprettet i repoet med arbeidsmodell og status for fremtidige agenter
- **2026-09-23 — Salgsvilkår publisert på kode15.no** (Vipps-krav til nettside før avtalegodkjenning): ny side https://kode15.no/salgsvilkaar/ (Umbraco på umbraco-shared.hkbits.no — å→aa i slug), org.nr. lagt i footer og Salgsvilkår-lenke i bunnlenkene. Dekker kontordeling/møterom (24 t avbestilling), elbillading (angrerettunntak ved umiddelbar levering), adgang/arrangementer, reklamasjon og konfliktløsning. Kilde i repo: `docs/salgsvilkar-kode15.md` (+ `.docx` for videre redigering). NB: prisene på siden er utkast som Jørn skal justere; ladeappens `/vilkar` skal senere peke på/speile denne siden
- **2026-09-23 — Vipps direkteintegrasjon bygget, deployet og røyktestet (MT).** Ny `app/src/vipps.ts` (ePayment: create/get/capture/cancel, token-cache, HMAC-verifisering av webhooks) bak ny fasade `payments.ts` — aktiv leverandør velges med `PAYMENT_PROVIDER` i `.env` (nå `vipps`; `nexi` beholdt urørt som mulig fremtidig kortkanal). Profildeling (`profile.scope: phoneNumber`) gir kundens nummer i authorized-webhooken — cookie-parring og SMS-tasting beholdes som reserve. Webhook registrert via API mot Funnel-URL-en (`/kodelader/webhooks/vipps`, secret i `.env`, id 2946196c). Røyktest grønn: create payment 201 → redirect til pay-mt.vipps.no, CREATED-webhook mottatt gjennom Funnel og HMAC-verifisert. **Gjenstår:** første betaling må godkjennes manuelt i Vipps MT-appen (testbruker, se `docs/vipps-mobilepay/`) — deretter kan `force approve`-endepunktet automatisere resten. Produksjonssøknaden («Integrert betaling», prod-MSN 1165947 ≠ test-MSN 542851) er mottatt hos Vipps med oppgitt behandlingstid 2–3 uker — MT-testing blokkeres ikke
- **2026-09-23 — Drift/admin med Vipps:** Vipps-portalen (portal.vipps.no) gir Kode15-administrator Transaksjoner, Rapporter og Innsikt manuelt. VURDERES i fase 2.3+: hente det samme programmatisk inn i egne admin-sider (port 8097) slik at daglig drift ikke krever portalinnlogging — **Report API** (oppgjørsdata, transaksjonsrapporter, hendelseshistorikk) er tilgjengelig for ePayment-brukersteder med de samme salgsenhet-API-nøklene som betalingsflyten bruker, og `GET /epayment/v1/payments/{reference}` gir detaljer per betaling. Se `docs/vipps-mobilepay/README.md` («Drift og rapportering»)

- **2026-11-06 — CSMS bygget og verifisert utenfra.** Ny container `kodelader-csms` (python-`ocpp` 2.1.0, port 9000, meldt inn i `drengr-nett`) oppfyller kontrakten i [2026-11-05-peker-fra-sikkerhetssjef-ocpp.md](2026-11-05-peker-fra-sikkerhetssjef-ocpp.md): ukjent stasjonsidentitet → 404, feil/manglende Basic Auth → 401, alle tilkoblingsforsøk logges (IP, stasjon, utfall) til JSONL + ringbuffer. Verifisert utenfra via `lading.kode15.app`: `/ocpp/test` → 404 (var 502), uten auth → 401, og full OCPP-handshake med riktig passord (subprotokoll `ocpp2.0.1`, BootNotification → Accepted, Heartbeat besvart). Stasjoner/passord i `.env` (`OCPP_STASJONER` — identitetsformatet avklares med DEFA og endres uten kodeendring). Ny admin-fane «05 CSMS» viser tilkoblet-status per lader og loggen (app-en henter fra CSMS-containeren på interne nettet — `/api/logg` rutes ikke av gatewayen). DEFA-e-posten er dermed ublokkert — utkast i `docs/defa-epost-utkast.md`, sendes av Jørn. NB observert i admin: Shelly-en har vært frakoblet siden 05.11 ca. 20:03 — konsistent med wifi-blokkeringen av utgående 443 mot Funnel-ingressen (sikkerhetssjefens diagnose 06.11); forsterker behovet for peker om `kodelader.kode15.app` bak web-gateway

- **2026-11-06 — DEFA-statuskort i admin + Shelly-korreksjon.** Enheter-fanen viser nå begge DEFA-laderne (SN, IP, IEC-tilstand fra reg 302 i klartekst, strøm L1/L2/L3, effekt, maks installasjonsstrøm) lest over Modbus TCP fra app-containeren (enhetsnettet) — blokklesing 290–306 i én forespørsel, KUN på forespørsel (faneåpning/knapp), aldri i 5 s-løkka (skånsomhetsregelen fra 2026-10-29-notatet). Laderlisten er innstilling (`defa_ladere`, redigeres i admin — IP-ene er dynamiske til DHCP-reservasjonene). Verifisert live mot begge ladere (32 A maks, 0 A, i ro). **Korreksjon av morgenens observasjon:** Shelly-en ringer inn igjen helt fint gjennom Funnel (±100 s etter hver deploy) — wifi-blokkeringen av utgående 443 rammer altså IKKE Shelly-innringingen; natt-frakoblingen 05.11 20:03→06.11 08:04 (mens app-containeren sto urørt) ligner halvåpen TCP-forbindelse, ikke nettblokkering. Brukerside-problemet (kundens nettleser fra wifi-en) står uendret. DEFA-laderne er bekreftet helt uavhengige av Shelly-flyten (null kodekobling; lading på dem påvirkes ikke av appen før operatørvalget tas)

- **2026-11-06 — Peker meldt: brukersiden til kodelader.kode15.app (Jørn-klarsignal ca. 10:18).** Bestilling committet i sikkerhetssjef-repoet (A-post + Caddy-blokk `kodelader.kode15.app → kodelader-app:8096`, WebSocket-passasje på `/ws`). Vår side er klar: `app`-tjenesten har fått containernavn `kodelader-app` og er meldt inn i `drengr-nett` — verifisert at web-gateway når brukersiden internt. Cutover-rekkefølge når kjeden står: GatewayAPI-hviteliste → `BASE_URL` → QR-regenerering → Shelly-WS-URL → Vipps-webhook omregistrering → DRENGR-menylenken på kode15.app. Funnel-ruten beholdes til cutoveren er verifisert

- **2026-11-06 — CUTOVER UTFØRT: brukersiden bor på kodelader.kode15.app.** Kjeden levert av sikkerhetssjef (A-post deploi-dns `9a1260a`, Caddy-blokk web-gateway `b576bf7`) og verifisert fra internett + kontor-wifi (hairpin). Utført her, i rekkefølge: (1) Vipps-webhook omregistrert via API til `…kode15.app/webhooks/vipps` (ny id f788e5a7, ny secret i `.env`, gammel 2946196c slettet), (2) `BASE_URL=https://kodelader.kode15.app` + app-restart, (3) QR-koder regenerert mot nytt domene (`docs/qr/` — **nye koder må klistres på laderen**), (4) Shelly-ens outbound-WS flyttet til `wss://kodelader.kode15.app/ws` (WS.SetConfig via enhetsnettet + reboot — ringte inn via gatewayen etter 40 s), (5) DRENGR-menylenken på kode15.app byttet, (6) GET-livssjekk lagt på webhook-endepunktene (norm «lenker»). Verifisert ende-til-ende: brukerside 200 utenfra, `/start` → 302 til pay-mt.vipps.no med ny BASE_URL. **Gjenstår manuelt (Jørn):** kodelader.kode15.app inn i GatewayAPI URL Whitelist FØR neste SMS med kvitteringslenke, nye QR-klistremerker på laderen, og — etter at ny hvitelisteoppføring er godkjent — slette den gamle (`cadify104raven.tail14de1b.ts.net`, står fortsatt per 06.11 kl. 11). **Funnel-ruten `/kodelader` kan avvikles** når de gamle QR-kodene er byttet fysisk — ingenting annet bruker den nå

- **2026-11-06 — Admin-knapp i brukersidens header + profilrevisjon.** Valgt løsning B (Jørn): server-side kontor-deteksjon — `GET /api/klient` sammenligner første X-Forwarded-For-ledd (hairpin via web-gateway gir kontorets offentlige IP) med ny innstilling `kontor_ip` (62.92.43.149, redigerbar i admin). Intern klient får aktiv Admin-knapp i headeren; andre får den grå (stiplet, tooltip «Admin krever tailnett eller KODE15-kontor-wifi»). Knappen er kun veivisning — tilgangsstyringen er fortsatt nettverket. Samtidig: `style.css` skrevet om tro mot fasiten `webprofil-kode15/kode15.css` (tokens, beige pilleknapper, hvit header, Montserrat 400/500; lamp-statusfargene beholdt som app-tillegg), og ny KODE15.app-logo (2026-11-04-varianten, nedskalert 480px) i headeren på både brukersiden og kode15.app. Verifisert: intern=true via gateway fra kontor-IP, intern=false med fremmed IP, logoer serveres begge steder

- **2026-11-06 — Finpuss brukerside + wifi-gåten løst.** Grå Admin-knapp på wifi forklart ved måling fra ravens eget wifi-ben (`wlo1`, 10.10.0.33): FortiGaten hairpin-SNAT-er wifi-klienter til sitt server-LAN-ben **10.5.0.1** — ikke til 62.92.43.149 som kablede klienter. `kontor_ip` er nå kommaseparert liste (prefiks med avsluttende punktum støttes) og satt til `62.92.43.149, 10.5.0.1`; `GET /api/klient` returnerer også observert IP for fremtidig diagnose. Øvrig finpuss: headerens hvite bånd og logo matcher hovedsiden (22px 32px / 58px, mobil 42px), logoen lenker til https://kode15.app, og brødsmuler (`k15-smuler`-mønsteret: kode15.app › kodelader) over innholdet. Verifisert i Jørns nettleser: aktiv Admin-lenke fra wifi, Shelly ringte inn igjen 10 s etter deploy

---

## Hvor vi står (fase 0 — fullført)

- [x] Prosjektbeskrivelse etablert: QR-aktivert elbil-lading med betaling, egen drift uten ladeoperatør
- [x] Betalingsleverandør avklart: Nets Easy / Nexi Checkout (EASY VIPPS + EASY CARD). Utilsiktet oppsigelse annullert, avtale gjenåpnet og omregistrert fra Widemore AS til Kode15 AS (org.nr. 989 990 330, Merchant ID 100009760)
- [x] Sandkasse-nøkler hentet fra Checkout-portalen (*Virksomhet → Integrasjon*) — oppbevares i `.env`, aldri i repo
- [x] Maskinvare valgt, dokumentert og bestilt: Shelly Pro 3EM 120A V2 + Switch Add-on + CHINT NCH8 25A/4P kontaktor (datablader og kompatibilitetssjekk i `docs/hardware/`)
- [x] Betalingsmodell besluttet: reservasjon av fast maksbeløp, trekk kun for faktisk ladet energi (kr/kWh)
- [x] Driftsplattform besluttet: Docker-stack på Raven etter plattformnormene (project.yaml, compose-labels, handover-katalog). Port 8096 (app) — 8091–8095 er tatt/reservert av prosjekt C og D
- [x] Offentlig HTTPS avklart: Tailscale Funnel på Raven (sti `/kodelader`, eksisterende Masskette-rute på `/` røres ikke [repoet raven-project-c-masskette: Slettet 15 des 2026 v Jørn]). Raven har fast IP; eget domene/DNS kommer senere — alle URL-er konfigureres derfor via `BASE_URL`
- [x] SMS-varsling besluttet: to meldinger (start + ferdig med kvitteringslenke, 30 dagers gyldighet) — sendes via GatewayAPI

## Maskinvare og nettverk (2026-08-12)

- [x] Shelly Pro 3EM ankommet og på nett: `10.10.0.25` på KODE15-wifi (id `shellypro3em-1c8f57034ae4`, fastvare 2.0.0, trefase-profil)
- [x] Nettverkstopologi kartlagt: KODE15-wifi (10.10.0.x) og Raven (10.5.0.x) er separate soner på samme brannmur, isolert begge veier (verifisert med kall begge retninger)
- [x] **Arkitekturbeslutning: Shelly Outbound WebSocket erstatter MQTT/Mosquitto.** Brannmurendringer via Borg Commit er dyre/trege, så kommunikasjonen snus: enheten kobler selv utover (HTTPS/443) til appen via Funnel. Mosquitto-containeren utgår, port 8097 gjenbrukes til admin-grensesnittet (kun tailnett). Alle fremtidige ladere på KODE15-wifi bruker samme mønster — null nettverksendringer per enhet
- [x] Outbound WebSocket konfigurert og verifisert på enheten: `wss://cadify104raven.tail14de1b.ts.net/kodelader/ws`, Default TLS (`ca.pem`). Melder tilkoblingsfeil til appen står klar — forventet
- [x] Passord satt på enhetens nød-hotspot (AP `ShellyPro3EM-1C8F57034AE4`)
- [x] **Akseptert risiko (testfase):** Adminpassord på webgrensesnittet er IKKE satt — alle på KODE15-wifi kan styre/omkonfigurere enheten. Sjekkpunkt: MÅ settes før produksjon (fase 3)

## Designprinsipp: driftsparametre er innstillinger (2026-08-12)

Pris, maksbeløp og øktslutt-regler skal IKKE hardkodes — de lagres i databasen og skal senere redigeres i et enkelt admin-grensesnitt (egen fase). Inntil admin-UI finnes gjelder disse standardverdiene:

| Innstilling | Standardverdi | Merknad |
|---|---|---|
| Pris per kWh | 5 kr | Justerbar per produkt |
| Maksbeløp (standard-QR «Start lading») | 200 kr | ~3,5 timer ved 11 kW |
| Ferdig-deteksjon | Effekt < 100 W i 10 min → avslutt | Kunden betaler aldri for tomgang |
| Makstid per økt | 12 timer | Sikkerhetsnett |

## Åpne punkter som ikke blokkerer fase 1

- [x] SMS-leverandør etablert: GatewayAPI (2026-08-21) — token i `.env`, avsender «KODE15», første SMS levert
- [ ] Avklare med elektriker: installasjon av kontaktor/kurs, forskriftskrav for uttak uten Mode 3-kommunikasjon (styrt stikkontakt / Mode 2)
- [ ] Eget domene/DNS mot Ravens faste IP (fase 3 — arkitekturen holder dette åpent i forhold til Tailscale)
- [ ] Fast DHCP-lease for Shelly-enheten (dynamisk — driftet 10.10.0.25→10.10.0.14 høsten 2026, verifisert 06.11; reservasjon ligger i fortigate-drengens planlagte DHCP-ordre)
- [x] ~~Admin-grensesnitt for innstillinger~~ — levert som del av fase 1 (se Web-UI under)

## Plan for fase 1 — betalingsflyt, WebSocket og SMS

Mål: Hele kjeden fungerer ende-til-ende i Nexi-sandkassen med en **simulert** ladeenhet, slik at kun Shelly-scriptet gjenstår før testbenken kan kjøre skarpt.

### Kundeflyt som bygges

1. Skann QR → `BASE_URL/start?enhet=proto1&produkt=kr100` (test-QR: `produkt=kr1`)
2. Appen oppretter reservasjon hos Nexi og videresender rett til hosted checkout (Vipps app-switch / kort)
3. Webhook `payment.checkout.completed` → startkommando over enhetens WebSocket-forbindelse → SMS 1: *«Elbil ladeøkt startet hos KODE15 as, og du får ny beskjed når ladingen er ferdig.»*
4. Øktslutt (ferdig-deteksjon, grense nådd eller manuelt stopp) → delvis capture `min(maksbeløp, kWh × pris)` → SMS 2: *«Ladeøkten hos KODE15 as er ferdig, du har ladet xx kWh for Kr. yy. Flytt bilen om nødvendig for at andre skal kunne lade. Her er link til kvittering som vil være tilgjengelig i 30 dager: …»*

### Leveranser

- [x] Raven-prosjektstruktur: `project.yaml`, `docker-compose.yml` (kun app-container, `raven.project`-labels), `app/Dockerfile`, `.env.example`
- [x] Innstillings- og konfigmodell: enheter/produkter i SQLite. To QR-produkter seedet for test: `kr1` (maks 1 kr) og `kr100` (maks 100 kr), begge 5 kr/kWh — redigerbare i admin
- [x] `/start`: oppretter Nexi-betaling (reservasjon) og videresender til hosted checkout
- [x] `/webhooks/nets`: autorisasjonsverifisering, ladestart via WebSocket, SMS 1
- [x] WebSocket-endepunkt `/ws`: mottar enhetsforbindelser (Shelly outbound WS), RPC begge veier, gjenkjenning per enhets-ID. Lytter på både `/ws` og `/kodelader/ws` siden Funnel-stistripping avklares ved deploy
- [x] Simulert Shelly (`device/simulator.mjs`) som kobler seg på `/ws` og oppfører seg som enheten (11 kW lading, «bil full»-modus for å teste ferdig-deteksjon)
- [x] Øktslutt-håndtering: ferdig-deteksjon, delvis capture (kansellering hvis 0 kWh), SMS 2 med kvitteringslenke
- [x] Web: brukerside (status + «Avslutt lading» + historikk), kvitteringsside og vilkårsside (30 dagers levetid, SQLite). *Beløpsvalg-siden utgikk — QR-koden bestemmer maksbeløpet direkte*
- [x] Utkast til Shelly-script — lokal autonomi (maks kWh/tid, ferdig-deteksjon) via KVS-grenser; omskrevet og flyttet til `app/device/kodelader-session.js` i fase 2.1
- [x] QR-koder generert (`app/scripts/generate-qr.mjs` → `docs/qr/`) for proto1 kr1/kr100 + simulator
- [x] Deploy på Raven (2026-08-12): klonet til `~/dev/kodelader`, `docker compose up -d --build`, Funnel-rute `/kodelader` → 8096 lagt til uten å røre Masskette-ruta på `/`. Admin nås på tailnettet: `http://cadify104raven.tail14de1b.ts.net:8097`. `.env` kopiert manuelt (aldri i repo). **Lærdom:** Nexi krever webhook-autorisasjon på 8–32 alfanumeriske tegn — ellers HTTP 400 på create payment
- [x] **Ekte Shelly tilkoblet gjennom Funnel:** `shellypro3em-1c8f57034ae4` koblet seg på `/kodelader/ws` umiddelbart etter deploy og leverer målerdata (0 W — CT-er monteres i fase 2). Outbound WebSocket-arkitekturen er dermed verifisert ende-til-ende
- [x] Ende-til-ende-verifisering i sandkassen — fullført 2026-08-21 (se sjekkliste under)

### Web-UI (bygget 2026-08-12)

Svelte 5 + Vite, KODE15-profil fra popina.no (Montserrat, benhvit `#F7F4EF`, mørk blågrå `#233038`, aksent `#BBAD9A`, navy `#263246`, nummererte seksjoner). To innganger i samme bygg:

- **Brukerside** (offentlig, port 8096, bak Funnel): lampestatus for laderen, aktiv økt med kWh/kostnad/effekt og «Avslutt lading», historikk med maskerte mobilnumre. Miljø-badge (SANDKASSE/SKARP) er alltid synlig
- **Adminside** (kun tailnett, port 8097 — gjenbrukes etter at Mosquitto utgikk): fire faner
  1. **Enheter** — lamper for online/kontaktor, effekt/målerstand, manuell PÅ/AV (testbenk)
  2. **Økter** — full historikk med mobilnumre i klartekst, stopp-knapp for aktive økter
  3. **Innstillinger** — pris/maksbeløp per QR-produkt, ferdig-terskel/-varighet, makstid
  4. **Etablering** — sjekkpunktliste for Vipps/Nexi-etableringen: automatiske lamper (nøkler, checkout, webhook, mobilnummer, capture, SMS, enhet-WS) som tennes av beviser i drift, manuelle bekreftelser (rest-frigivelse, Vipps-test, beløpskontroll, live-nøkler, Shelly-passord, DHCP-lease), «Test API-nøkler nå»-knapp og hendelseslogg

Admin har ingen egen innlogging — tilgangsstyringen ER tailnettet (dokumentert beslutning; revurderes hvis flere skal ha tilgang).

### Lokal verifisering 2026-08-12 (simulator + ekte Nexi-sandkasse)

Kjørt på utviklingsmaskin med appen på localhost og ekte test-API mot Nexi:

- `/start?enhet=sim1&produkt=kr1` → HTTP 302 til `test.checkout.dibspayment.eu` med ekte `paymentId` ✅ (nøkler + reservasjon virker)
- Simulert webhook med riktig Authorization-header → økt aktiv, kontaktor PÅ i simulatoren, SMS 1-tekst logget ✅
- Ferdig-deteksjon: simulator falt til 50 W etter 0,03 kWh → økten avsluttet automatisk med årsak «bilen er ferdig ladet», 18 øre korrekt beregnet (0,037 kWh × 5 kr) ✅
- Capture ga forventet HTTP 402 (checkouten ble aldri reelt betalt — ingen reservasjon å trekke fra); feilen ble ryddig logget og økten merket `capture_failed` ✅
- Kvitteringsside og SMS 2-tekst (med kvitteringslenke) korrekt ✅

Reell capture og rest-frigivelse kan først verifiseres med en ekte testbetaling gjennom hosted checkout (testkort/Vipps) etter deploy — sjekklisten under.

### Verifisert i sandkassen (alle punkter fullført per 2026-08-21)

- [x] Delvis capture + frigivelse av rest-reservasjon — verifisert med både kort og Vipps
- [x] `payment.checkout.completed` leveres som forventet på avtalen
- [x] Vipps kan testes i sandkassen (Nexi-support aktiverer per test-MID, testes med Vipps MT-appen)
- [x] Mobilnummer følger IKKE med i webhook-payload fra Vipps — løst med valgfritt felt + cookie-parring (se under)
- [x] Funnel-rute `/kodelader` fungerer side om side med eksisterende ruter, inkludert WebSocket-oppgradering på `/kodelader/ws`
- [x] Ekte Shelly koblet seg på `/kodelader/ws` gjennom Funnel umiddelbart etter deploy

## Fase 2 (testbenk med ekte maskinvare)

### Benketest énfas 230 V gjennomført (2026-08-19/20)

Prøveoppkobling med varmeovn (~1,8 kW) som last, dokumentert i
[docs/hardware/testoppkobling-230v.md](../docs/hardware/testoppkobling-230v.md):

- [x] Switch Add-on montert på Pro 3EM og aktivert (Add-on-type «Switch» + Switch-peripheral lagt til i Shelly-UI — begge steg kreves før `switch:100` finnes)
- [x] Kontaktor styrt fra admin-UI over WebSocket (PÅ/AV verifisert flere ganger)
- [x] Ekte kWh-måling inn i appen: spenning på klemme **C** + CT **C** på samme fase (spenning og CT må være på samme kanal, ellers 0 W)
- [x] **Full ende-til-ende på ekte maskinvare:** QR → Nexi-checkout (testkort) → webhook → kontaktor inn → varmeovn på 1776 W → «Avslutt lading» → kontaktor ut → capture 78 øre for 0,156 kWh, rest frigitt → kvittering
- [x] Auto-avslutning ved maksbeløp verifisert på ekte last (testpris 30 kr/kWh for hurtigtest)
- [x] Prislås verifisert: prisendring i admin påvirker ikke pågående økt, kun nye
- [x] Forbedring etter test: 5 s måletakt + ferskeste WS-måling i `/api/state` for jevn beløpsvisning (før: 15 s tick ga synlige hopp ved høy pris)

### Vipps verifisert i sandkassen (2026-08-20)

Nexi-support aktiverte Vipps på test-MID 100009760 samme dag som forespørselen ble sendt.
Testet ende-til-ende med Vipps MT-appen (TestFlight) og delt testbruker: QR → Vipps i checkout →
godkjenning i MT-appen → lading → auto-avslutning ved maksbeløp → full capture. Funn:

- **Vipps deler IKKE kundedata gjennom Nexi-checkouten.** Mobilnummeret kunden oppgir i
  Vipps-steget brukes kun til å rute betalingen. Med skjult checkout-skjema
  (`merchantHandlesConsumerData: true`) er betalingsobjektets consumer-data helt tomme
  (verifisert med GET /v1/payments). Med synlig skjema kommer nummeret fra det kunden
  *taster i skjemaet* — heller ikke da fra Vipps-profilen
- **Valgt løsning:** checkout-skjemaet holdes skjult (ren flyt, innstilling i admin), og SMS-varsling
  er **valgfri**: kunden kan oppgi mobilnummer på statussiden etter betaling. Ryddig personvernmessig
- **Fremtidig mulighet (fase 4+):** Vipps' egen ePayment API med «profile sharing» gir mobilnummer
  automatisk med kundens samtykke i appen — krever egen Vipps-avtale og et parallelt betalingsløp
  ved siden av Nexi. Vurderes hvis frivillig SMS-andel viser seg for lav i drift
- **Fremtidig mulighet (finpuss, fase 3/4):** SMS-opt-in uten tasting via **innkommende SMS**:
  statussiden viser en ferdig utfylt `sms:`-lenke — kunden trykker send, SMS-leverandøren
  videresender til vårt webhook med avsenderens nummer, vi matcher mot aktiv økt. To trykk,
  null tasting, verifisert nummer, helt uten Nets/Vipps. GatewayAPI støtter innkommende
  meldinger (virtuelt nummer/keyword + webhook — kostnad avklares). Krever ett nytt endepunkt

### SMS-leverandør: GatewayAPI (2026-08-21)

Første SMS-leverandør (abonnementsbasert) ble kansellert med kreditnota samme uke som den ble
etablert: programmatisk sending krevde API-tillegg, og totalkostnaden (~3 500 kr/år) sto ikke i
forhold til volumet — SMS er valgfri opt-in etter Vipps-funnet. **GatewayAPI**
([gatewayapi.com](https://gatewayapi.com) — standardplattformen, tokens gjelder ikke på tvers av
plattformene) valgt i stedet: ingen månedsavgift, betaling per SMS (~0,5–0,9 kr), €50 kreditt kjøpt.

- `app/src/sms.ts` — `POST /rest/mtsms` med token-autentisering, avsender «KODE15»
  (maks 11 tegn). Konfig: `GATEWAYAPI_TOKEN` + `SMS_SENDER` i `.env`
- **VIKTIG: URL-er i SMS-tekster må hvitelistes** i GatewayAPI-dashbordet (URL Whitelist)
  før sending — gjelder kvitteringslenken. Funnel-domenet er søkt inn; eget domene må søkes
  i fase 3 **før** `BASE_URL` byttes
- Verifisert 2026-08-21: hvitelisten godkjent av GatewayAPI-support samme dag. Begge SMS-er
  levert skarpt til ekte nummer under QR/Vipps-testøkter — inkludert ferdig-SMS med fungerende
  kvitteringslenke
- Ettersendings-fiks (2026-08-20): registreres nummeret etter øktslutt, sendes kvitterings-SMS-en
  i etterkant; statussiden viser «ferdig»-kort med SMS-felt og kvitteringslenke
- Fremtidig finpuss: leveringsrapporter via GatewayAPI-webhook, slik at hendelsesloggen skiller
  «akseptert» fra «levert»

### Kun Vipps, cookie-parring og forhåndsutfylt nummer (2026-08-21)

Tre friksjonsreduksjoner bygget og verifisert ende-til-ende i sandkassen:

- [x] **Kun Vipps i checkout:** innstillingen «Betalingsmetoder» i admin (standard «Kun Vipps»)
  sender `paymentMethodsConfiguration` til Nexi slik at kortskjemaet aldri vises — kunden går
  rett på Vipps. «Alle metoder» kan velges igjen med ett klikk
- [x] **Cookie-parring:** når kunden registrerer mobilnummer for SMS, settes en cookie (`kl_tlf`,
  1 års levetid, httpOnly) i nettleseren. Ved neste QR-skanning fra samme nettleser kobles
  nummeret på økten fra start — SMS 1 og 2 går ut uten tasting. Statussiden viser hvilket nummer
  som varsles med lenke «glem nummeret på denne enheten» (`POST /api/telefon/glem`).
  Admin-lampen viser «husket fra tidligere økt (cookie)» som kilde
- [x] **Forhåndsutfylt Vipps-nummer:** det huskede nummeret sendes som `consumer.phoneNumber`
  når betalingen opprettes (kun når checkout-skjemaet er skjult). Verifisert i sandkassen:
  nummerfeltet i Vipps-steget kom ferdig utfylt. I skarp drift app-switcher checkouten normalt
  rett til Vipps-appen når kunden skanner med samme telefon — nummerfeltet er mest relevant
  på desktop
- [ ] **Fremtidig finpuss (vurderes ved skarp drift):** forhåndsavkrysset «I accept terms and
  conditions» i checkouten for gjengangere — vilkårene er allerede akseptert ved første kjøp.
  Må vurderes juridisk/mot Nexi-oppsettet før det aktiveres

### Fase 2.1 — lokal autonomi bygget og verifisert med simulator (2026-08-21)

Scriptet flyttet fra `device/` til `app/device/kodelader-session.js` slik at det følger med i
Docker-imaget — appen kan da installere/oppdatere det på enheten **over den eksisterende
WebSocket-forbindelsen** (`Script.PutCode` i biter). Ingen nettverkstilgang til KODE15-wifi
trengs noensinne for scriptvedlikehold; nye ladere provisjoneres med én knapp.

- [x] Script omskrevet fra utkastet: bruker `sys.uptime` i stedet for `Date.now()` (monoton —
  immun mot NTP-klokkehopp etter strøm-/nettbrudd), gjenopptar overvåking hvis enheten/scriptet
  starter på nytt mens kontaktoren står på, håndterer begge KVS-svarformater (objektform < 1.4,
  arrayform >= 1.4), og melder `kodelader_autostopp` via `Shelly.emitEvent` når det slår av
- [x] Serveren skriver øktens grenser til enhetens KVS **før** kontaktoren slås på
  (`max_kwh` = maksbeløp/pris, makstid, ferdig-terskel/-varighet) — `activateSession`
- [x] Autostopp-hendelsen fanges av serveren (NotifyEvent over WS): økten avsluttes umiddelbart
  og ryddig med capture og SMS, med årsak «lokal autonomi: …»
- [x] Admin/Enheter: lampe for scriptstatus (installert/kjører) + knapp «Installer/oppdater
  script» per enhet. Nye sjekkpunkter i Etablering: `device_script` (auto) og `autonomy_tested`
  (manuell, hukes av etter benketesten)
- [x] Simulatoren utvidet med KVS/Script-RPC og etterligner scriptets autonomi (slår av ved
  `max_kwh`, sender `kodelader_autostopp`) — pluss fiks: energitikkeren dupliserte seg ved
  hver rekobling
- [x] Verifisert lokalt, begge scenarier: (a) server oppe → autostopp-hendelse → øyeblikkelig
  ryddig avslutning; (b) server DREPT midt i økten → enheten slo av selv på grensen → ved
  serverstart avstemte første tick økten («maksbeløp nådd», korrekt kWh og beløp begrenset
  til reservasjonen)

### Fase 2.2 — autonomitest på ekte maskinvare BESTÅTT (2026-08-21)

Deploy på Raven + scriptinstallasjon på ekte Shelly gikk knirkefritt (én knapp fra admin,
`device_script`-lampen grønn). Deretter full autonomitest med varmeovn som last:

- [x] Kunde-økt startet (kr1-QR, Vipps MT), lading i gang → **nettverkskabelen til KODE15-wifi
  trukket ut midt i økten**
- [x] Enheten slo av kontaktoren HELT SELV ved grensen (hørbart relé). Målt 0,039 kWh mot
  grense 0,033 — lite overskudd er ventet siden scriptet sjekker hvert 30. sekund; kunden
  belastes uansett aldri mer enn reservasjonen
- [x] Nett tilbake → enheten rekoblet etter ~2 min (halvåpen TCP måtte time ut først) →
  serveren avstemte økten **6 sekunder** etter rekobling: capture HTTP 201 (100 øre),
  «maksbeløp nådd», SMS 2 levert. Null manuell inngripen
- Kjente/aksepterte funn: (1) mens enheten er uten nett viser brukersiden «aktiv» med siste
  kjente måling — serveren kan ikke vite bedre, og lokal autonomi er sikkerhetsnettet;
  (2) kunder på samme wifi som mistet nettet når naturligvis heller ikke statussiden;
  (3) `kodelader_autostopp`-hendelsen går tapt om WS er nede i øyeblikket — avstemmingen
  tar over ved rekobling (verifisert her)

### Fase 2.3 — overgang til skarp drift (påbegynt 2026-08-21, venter på Nexi-support)

- [x] Live-nøkler lagt inn i `.env` på Raven (sandkassenøklene bevart i tidsstemplet
  `.env.bak-sandkasse-*` ved siden av — bytte tilbake er én kopiering + restart)
- [x] `NEXI_API_BASE` → `https://api.dibspayment.eu`, admin-badge viser SKARP
- [x] Nøkkeltest grønn mot live-API. Avdekket og fikset samtidig en rutefeil:
  `POST /api/checks/run-keys` ble fanget av `/api/checks/:id` (registrert først) — knappen
  «Test API-nøkler nå» har aldri virket før dette
- [ ] **BLOKKERT: Første skarpe betaling.** Vipps vises i checkout men autorisasjonen feiler
  («Payment failed», ingen feilkode, API-oppslag viser at ingen reservasjon registreres —
  eksempel-paymentId `79e956d845d14c4c970dd61ace3d4ef3`). Med «Alle metoder» vises heller
  ikke kort — **verken EASY CARD eller EASY VIPPS er reelt provisjonert på live-MID 100009760**,
  selv om portalen viser avtalene som «aktiv». Appen gjør alt riktig (create payment → 201).
  Mistanke: henger igjen etter omregistreringen Widemore AS → Kode15 AS. E-post sendt til
  ecom-no@nexigroup.com 2026-08-21 (~kl. 14) — de svarte samme dag ved sandkasse-aktiveringen
- Merk: innstillingen «Betalingsmetoder» står bevisst på «Alle metoder» inntil support har
  svart, slik at det synes umiddelbart når kort dukker opp i checkouten. Cookie-parring og
  forhåndsutfylt Vipps-nummer er for øvrig bekreftet å virke også i skarp checkout

### Gjenstår i fase 2

- [ ] 2.3-rest: første skarpe betaling (kr1-QR) når Nexi har provisjonert metodene → huk av
  `live_payment` i admin, sett «Betalingsmetoder» tilbake til ønsket verdi
- [ ] ~~Trefaseinstallasjon 400 V TN med elektriker~~ — UTSATT (2026-08-21), tas som egen
  aktivitet senere (CT på alle tre faser, kontaktorens fire poler)
- **Besluttet 2026-08-21:** kr1-testprisen (30 kr/kWh) og adminpassord på Shelly-en VENTER
  bevisst til all funksjonalitet er på plass og ferdig testet (inkl. kobling mot bilen —
  kan drøye). Begge står som sjekkpunkter i admin og i fase 3-listen, så de glemmes ikke

## DEFA-laderne — navnekonvensjon (06.11.2026)

| Kortnavn | Full identitet | SN (OCPP-brukernavn) | IP (til DHCP-reservasjon er utført) |
|---|---|---|---|
| **DEFA 1** | DEFA-Power-56101410M | 56101410M | 10.10.0.16 |
| **DEFA 2** | DEFA-Power-54C00W10M | 54C00W10M | 10.10.0.21 |

Kortnavnene brukes i admin-UI, verktøy og dokumentasjon; rekkefølgen følger
`defa_ladere`-innstillingen (DEFA 1 = første oppføring).

## DEFA Power på wifi — Modbus TCP valgt (29.10.2026)

Laderen DEFA-Power-56101410M står på KODE15-wifi-en (10.10.0.16) og nås
med Modbus TCP (port 502, slave 255) — allerede aktivert og live-
verifisert fra raven (maksstrøm 32 A lest). Jørns beslutning: Modbus er
integrasjonsveien (laststyring + måling); CloudCharge-API kun som
uoffisiell reserve. Hele utredningen:
`2026-10-29-defa-power-modbus.md`. DHCP-reservasjon ligger i
fortigate-drengens planlagte ordre. Installatør-prosedyren er vurdert og
kortet ned til ÉN gjenstående app-oppgave: sett Timeout + Fallback
current (forslag 6 A) i Junction Settings → Load balancing; resten
(hjerteslag, registre, master-rolle) er vår side og står i notatet.

## Fase 3 (produksjon)

- [ ] Live-nøkler (legges kun inn i `.env` på Raven av Jørn)
- [ ] **Adminpassord på Shelly-enheten (akseptert risiko i test — obligatorisk før produksjon)**
- [ ] Fast DHCP-lease / dokumentert enhets-ID-register
- [ ] QR-koder regenereres med endelig domene og monteres på enheten
- [ ] Eget domene/DNS mot fast IP, `BASE_URL` byttes (én innstilling i app + én i Shelly)
- [ ] Driftslogg og enkel overvåking
- [ ] Admin-grensesnitt for innstillinger

---

*Praktisk: git/GitHub-arbeid for KODE15AS-repoer skjer på Raven via SSH (`git@github-kode15`). Utvikling skjer lokalt i Cursor med push til GitHub og pull/deploy på Raven.*
