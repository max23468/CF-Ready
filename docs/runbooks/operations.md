# Operazioni — risorse, backup, osservabilità e verifiche

Le operazioni Production richiedono l'autorizzazione dell'owner, concessa con
“Promuovi” o “Pubblica in Production” come descritto in
[AGENTS.md](../../AGENTS.md#pubblica). I workflow, da soli, non costituiscono
autorizzazione.

## Soglie piano Workers Paid

| Risorsa | Limite o quota inclusa Paid | Stop point operativo |
| --- | --- | --- |
| Richieste Worker | 10 milioni/mese | 5 milioni/mese per due cicli |
| CPU Worker totale | 30 milioni ms/mese | 15 milioni ms/mese per due cicli |
| CPU per invocazione | 30 s per HTTP e cron ogni 5 minuti | `p95 > 15 s` per sette giorni o un solo `exceededCpu` |
| Memoria Worker | 128 MB | un solo `exceededMemory` |
| D1 letture | 25 miliardi righe/mese | 12,5 miliardi/mese per due cicli |
| D1 scritture | 50 milioni righe/mese | 25 milioni/mese per due cicli |
| D1 storage per database | 10 GB | 5 GB |
| D1 storage account | 5 GB inclusi | 2,5 GB |
| Queues | 1 milione operazioni/mese | 500.000/mese per due cicli |
| R2 Standard storage | 10 GB-mese/mese | 5 GB-mese per due cicli |
| R2 operazioni Class A | 1 milione/mese | 500.000/mese per due cicli |
| R2 operazioni Class B | 10 milioni/mese | 5 milioni/mese per due cicli |

Le quote incluse valgono per l'intero account e si azzerano al rinnovo mensile:
oltre la quota Cloudflare addebita il consumo senza interrompere il servizio.
CPU per invocazione, memoria e dimensione del database sono limiti che fanno
fallire l'operazione.

Al raggiungimento di uno stop point: verificare che il contatore appartenga a CF
Ready, controllare indici e richieste anomale, quindi scegliere fra ottimizzazione
mirata e costo a consumo. Nessuna soglia avvia automaticamente una migrazione. Le
quote vanno confrontate con le fonti Cloudflare prima di una decisione commerciale
o di capacità.

## Verifica browser

Gli E2E non conservano una sessione staff nel repository o in GitHub Actions.
`npm run test:e2e` prova la superficie pubblica e l'ingresso pre-OAuth.
`npm run test:ui` esegue tutte le superfici merchant sintetiche in Chromium e
ripete in WebKit le suite delle route selezionate in `vitest.browser.config.ts`:
navigazione embedded, apertura e chiusura dell'onboarding, Save Bar, conflitti,
richiesta permessi ed espansione delle etichette. I flussi embedded reali restano
una matrice Development eseguita con una sessione staff aperta dall'owner. Questo
evita una credenziale browser persistente e un'infrastruttura di autenticazione
per percorsi che richiedono comunque Shopify reale. Il job `e2e` è un controllo
richiesto sui rami protetti.

| Superficie | Controllo | Browser e viewport |
| --- | --- | --- |
| Sito pubblico | home IT/EN, cambio lingua, skip link, landmark, CTA disabilitate, supporto e legali | WebKit stretto e largo |
| Ingresso app | `/`, `/app` e `/auth/login` inoltrano all'autenticazione senza UI o errori server | Chromium stretto e largo |
| Admin embedded | prima installazione, onboarding, completa senza attivare, riapertura | browser Admin, stretto e largo |
| Regole e messaggi | Save Bar/Annulla, radio/anteprima, selettore lingua, reset separato | browser Admin, tastiera |
| Validation | attivazione, disattivazione, errore sync e riparazione fail-open | browser Admin |
| Stato merchant | store non italiano operativo, prova 7/3/1/0, billing e reinstallazione | test automatici; stato reale quando disponibile |

### Controllo ripetibile su iPhone

1. Eseguire `npm run test:ui` e registrare separatamente gli esiti
   `merchant-chromium` e `merchant-webkit-critical`; questi test usano DOM e dati
   sintetici e non provano l'iframe Shopify né Safari su iPhone.
2. Sullo store Development, aprire Shopify Admin dall'iPhone con una sessione
   staff dell'owner e caricare CF Ready come app embedded.
3. Passare dalla Home a Regole e Messaggi; aprire e chiudere l'onboarding;
   modificare una regola e un messaggio, verificare comparsa e annullamento della
   Save Bar, quindi provocare un conflitto tramite una seconda sessione senza
   sovrascriverlo.
4. In Regole, espandere “Campo Interno” e “Testi del checkout”, richiedere i
   permessi opzionali soltanto sullo store Development autorizzato e verificare
   sia concessione sia rifiuto in esecuzioni distinte.
5. Registrare commit, modello iPhone, versione iOS/Safari, store Development,
   viewport/orientamento, righe eseguite ed esito. Una prova locale WebKit resta
   distinta da questa ricevuta embedded su dispositivo reale.

Per la chiusura di una release annotare nella ricevuta commit, browser,
viewport, righe eseguite, esito e limiti non riproducibili. Checkout standard,
e wallet seguono [le regole su checkout reale](../engineering/development.md#matrici)
e non vengono simulati da questi E2E.

La ricevuta riga per riga della chiusura M8 è in
[`docs/evidence/2026-08-02-m8-hardening.md`](../evidence/2026-08-02-m8-hardening.md).

## Backup D1 in R2

Il workflow `Backup D1 Production` esporta `cf-ready-db-prod`, cifra l'export
con AES-256-GCM e lo scrive nel bucket `cf-ready-backups-prod` con jurisdiction
`eu`. Il formato `.cfrb` contiene IV, tag autenticato e checksum SHA-256; la
chiave `D1_BACKUP_KEY` resta nell'environment GitHub `Production Backups` e non
nel bucket. Il file SQL in chiaro esiste soltanto nel runner effimero.

Il cron del lunedì vive sul branch predefinito, ma può soltanto avviare
`backup-production.yml` sulla revisione promossa in `main`; il workflow reale
rifiuta ogni altro branch. Aggiorna uno di otto slot settimanali e, il primo
lunedì del mese, uno di dodici slot mensili. Le chiavi sono circolari e
mantengono esattamente 8+12 copie dopo il riempimento iniziale, senza job di
cancellazione né permessi R2 aggiuntivi. Un marker tecnico non cifrato contiene
soltanto l'ultimo mese completato: se il primo tentativo mensile fallisce o
resta in attesa, il cron settimanale ritenta finché backup e marker non sono
stati pubblicati.

Ogni esecuzione:

1. verifica account, UUID e jurisdiction D1 e nome/jurisdiction R2;
2. esporta il database remoto con `wrangler d1 export --remote`, unico residuo
   Wrangler del ciclo insieme al restore locale e agli oggetti R2;
3. cifra prima dell'upload;
4. decifra e importa la copia in un D1 locale effimero, quindi verifica
   separatamente l'export con `PRAGMA integrity_check` del runtime SQLite
   incluso in Node.js e richiede tutte le tabelle applicative minime;
5. soltanto dopo il restore riuscito sovrascrive gli slot R2, riscarica quello
   settimanale e ne verifica identità, autenticità e uguaglianza con l'export;
6. registra chiave R2, checksum e risultato nel riepilogo GitHub.

La prima esecuzione remota richiede: environment `Production Backups`, secret
`CLOUDFLARE_API_TOKEN` con i permessi minimi sufficienti a export D1 e oggetti
R2, secret `D1_BACKUP_KEY` di 32 byte in base64 conservato anche in un secret
store recuperabile e autorizzazione dell'owner. La chiave resta stabile finché
esistono slot cifrati con quella versione; una rotazione conserva la versione
precedente per almeno dodici mesi. Il workflow non ripristina mai sopra
Production.

### Ripristino di emergenza

Entro la finestra disponibile, preferire D1 Time Travel. Per una copia R2:

1. ottenere autorizzazione Production e identificare timestamp e slot;
2. scaricare e decifrare l'oggetto su un runner o host effimero;
3. ripetere il restore drill locale e verificare le tabelle attese;
4. creare un nuovo database D1 con jurisdiction `eu` e importare lì l'export;
5. fare readback sul nuovo database;
6. cambiare il binding Production con un deploy coordinato e relativo smoke;
7. conservare il vecchio database come rollback finché la verifica è chiusa.

Non importare un export sopra il database Production esistente: un errore a
metà import lascerebbe uno stato misto difficile da annullare.

## Workers Logs

`cloudflare.config.ts` mantiene Workers Logs attivi al 100% e gli invocation log
disattivati. Il 100% evita di perdere errori e webhook; è l'app a inviare
sempre errori e webhook e a campionare al 10% gli eventi ordinari. Ogni oggetto
log contiene `event`, `class`, `occurredAt`, `correlation_id`, `webhook` e la
sola allowlist di metadati tecnici. Non contiene URL, query string, shop domain,
payload, header, token, Codice Fiscale o PEC.

Nel Query Builder Cloudflare riusare, o creare se assenti, queste query per
ciascun ambiente. Fissare sempre il dataset Workers Logs e il servizio esatto
`cf-ready-dev` o `cf-ready-prod`; non interrogare l'intero account condiviso.
Confermare la rappresentazione dei campi custom nel Query Builder prima di
salvare e aggiungere l'ambiente al nome della query:

| Nome | Filtro | Vista |
| --- | --- | --- |
| `CF Ready — errori` | `class = "error"` | Count, group by `event` e `error_code` |
| `CF Ready — webhook` | `webhook = true` | Count, group by `event` |
| `CF Ready — correlation` | `correlation_id = "<id>"` | Events, ordine temporale |
| `CF Ready — scrittura eventi fallita` | `event = "app_event_write_failed"` | Count |

Soglie iniziali:

- un solo `app_event_write_failed`: P2 e controllo D1;
- tre `webhook_failed` con lo stesso `error_code` in 15 minuti: P1;
- cinque `session_decrypt_failed` in 15 minuti fuori da una rotazione nota: P1;
- qualunque sequenza compatibile con checkout legittimi bloccati: P0 e [runbook](#incidenti-e-rollback).

La retention nativa del piano corrente è breve: il correlation ID va copiato
nella ricevuta dell'incidente, non i log completi. Query e retention vanno
riverificate trimestralmente sulle fonti Cloudflare correnti.

### Dashboard tecnici Cloudflare

Usare `CF Ready · Production` e `CF Ready · Development` nell'account dichiarato
in `cloudflare.config.ts`. Cercare prima dashboard e query esistenti, senza modificare
quelli di altri progetti. Configurare manualmente i grafici con una finestra
iniziale di 24 ore e granularità di cinque minuti, quando supportata. Ogni
grafico deve fissare il Worker dell'ambiente, anche se esiste un filtro globale.

| Grafico | Sorgente e filtro | Misura |
| --- | --- | --- |
| Errori registrati | Workers Observability — Logs; servizio uguale al Worker, Level `error` | Events nel tempo: record conservati, non invocazioni o incidenti unici |
| Invocazioni runtime per esito | `workersInvocationsAdaptive`; `scriptName` esatto, dimensione temporale e `status` | `sum.requests`; leggere `sum.errors` nella query nativa per il tasso di errore |
| CPU per invocazione | Stesso dataset; dimensione temporale e, nel confronto release, `scriptVersion` | `quantiles.cpuTimeP50` e `quantiles.cpuTimeP95`, da microsecondi a millisecondi |
| Wall time per invocazione | Stesso dataset e filtri | `quantiles.wallTimeP50` e `quantiles.wallTimeP95`, da microsecondi a millisecondi |

Verificare che il selettore dei Custom Dashboards esponga dataset e campi prima
di salvare. Se non li espone, usare il grafico nativo nella scheda Metrics e
registrarne il percorso operativo: non creare una pipeline alternativa. CPU e
wall time nei Workers Logs dipendono dagli invocation log, disattivati in CFR;
il dataset Traces non alimenta alcun grafico. Non presumere che i campi custom
del Query Builder siano disponibili anche nei Custom Dashboards.

Gli eventi ordinari sono campionati dall'app: i conteggi dei log non si
espandono moltiplicandoli per dieci e non costituiscono denominatori di traffico.
Errori e webhook non sono campionati dall'app, ma il conteggio riguarda i record
effettivamente conservati e può includere più errori della stessa operazione.
Un tasso di errore runtime usa soltanto `sum.errors / sum.requests` della stessa
query, con valore non disponibile se il denominatore è zero. Gli errori runtime
non coincidono con tutti gli HTTP `5xx`. Non sommare né mediare percentili di
bucket o versioni differenti: interrogare l'intera finestra omogenea. I
percentili nativi sono stime statistiche; wall time comprende anche attese e
`waitUntil`, quindi non equivale a tempo di risposta, LCP o durata checkout.

Il readback API del 12 ottobre 2026 conferma le sorgenti metriche e questi
limiti: `workersInvocationsAdaptive` conserva 90 giorni con finestre massime
di 32 giorni; `workersInvocationsScheduled` conserva 90 giorni con finestre
massime di sette giorni. I grafici Logs seguono invece la retention dei log.
Rileggere `settings.enabled`, `availableFields`, `notOlderThan`, `maxDuration`
e `maxPageSize` prima di estendere una query; un intervallo senza dati non
dimostra assenza di errori o invocazioni.

Per approfondire una variazione del traffico, usare anche Analytics → Traffic
della zona `cfready.it`, senza un filone di monitoraggio separato. Il dataset
`httpRequestsAdaptiveGroups` consente, nel readback del 12 ottobre, 31 giorni
di storico e al massimo 30 giorni per query. Fissare
`clientRequestHTTPHost = "app.cfready.it"` per l'app; per il sito leggere
`cfready.it` e `www.cfready.it` separatamente dall'app. Il confronto usa volume
HTTP nel tempo, `edgeResponseStatus` e giorni omologhi delle settimane
precedenti. Gli aggregati adattivi sono stime, con il campionamento disponibile
dichiarato; non indicano visite merchant, conversioni o acquirenti. Development
su `workers.dev` non appartiene a questa vista. Non inserire grafici Security
Events senza aver verificato il dataset: `firewallEventsAdaptiveGroups` risultava
non disponibile con l'accesso usato nel readback.

L'annuncio sullo storico analytics non estende Workers Logs e non modifica il
percorso Web Analytics del sito né quello dei Web Vitals dell'app. Fino al
30 novembre 2026 Workers Logs conserva tre giorni sul Free e sette sul Paid;
Paid include 20 milioni di eventi/mese, poi $0,60 per milione aggiuntivo. Dal
1 dicembre 2026 il modello Observability condivide le quote fra i prodotti
dell'account: Free include 0,5 GB/giorno con stop dell'ingestione a esaurimento;
Paid include 50 GB di ingestione e 10 GB-mese per ciclo, poi $0,25/GB e
$0,10/GB-mese. La retention predefinita è sette giorni. Query, dashboard,
analytics e alert non hanno un costo aggiuntivo. La transizione è automatica
per clienti Free/Pro/Business, senza addebiti retroattivi; Enterprise segue il
rinnovo contrattuale. I dashboard su dati esistenti non aggiungono ingestione o
storage, ma non eliminano i costi generali futuri dell'account condiviso.
Verificare piano Workers e consumo in Billable Usage senza cambiare piano,
quote o retention; il piano della zona non identifica quello Workers.

Accettazione della configurazione:

1. riaprire dashboard e query e verificare i filtri dell'ambiente;
2. confrontare conteggi e percentili con la sorgente nativa usando la stessa
   finestra e gli stessi filtri, dichiarando arrotondamenti e campionamento;
3. se log e query restituiscono entrambi zero, non dichiarare provato il
   percorso completo; usare la successiva osservazione pertinente, senza
   provocare errori Production o aggiungere eventi soltanto per il grafico;
4. associare un marker di release esistente alla ricevuta provider, senza
   eseguire un rollback Production per verificare il grafico;
5. leggere aggregati HTTP più vecchi di otto giorni con gli hostname esatti;
6. rileggere le impostazioni dei due Worker e confermare ancora
   `invocation_logs == false` e `traces.enabled == false`.

La ricevuta di configurazione conserva nomi e link dei dashboard, filtri,
finestre, sorgenti, confronti aggregati e verifiche pendenti, mai log completi
o dati merchant. Prima di modificare un dashboard esistente annotarne la
configurazione precedente. Il rollback ripristina soltanto dashboard/query
modificati in questo incarico e le aggiunte documentali, senza rollback Worker
o migrazioni. I gate delle modifiche repository restano quelli di `AGENTS.md`
e `scripts/ci-lane.mjs`: Registro decisioni e runbook sono governance operativa, corsia
`full`, senza bump SemVer quando non cambia il prodotto.

Fonti da riconfermare: [Custom Dashboards](https://developers.cloudflare.com/analytics/custom-dashboards/),
[Workers Metrics](https://developers.cloudflare.com/workers/observability/metrics-and-analytics/),
[GraphQL Workers Metrics](https://developers.cloudflare.com/analytics/graphql-api/tutorials/querying-workers-metrics/),
[Settings node](https://developers.cloudflare.com/analytics/graphql-api/features/discovery/settings/),
[storico analytics](https://developers.cloudflare.com/changelog/post/2026-10-02-30-days-analytics-on-every-plan/),
[Workers Logs pricing](https://developers.cloudflare.com/workers/observability/logs/workers-logs/#pricing)
e [Observability pricing](https://developers.cloudflare.com/observability/pricing/).

Configurazione salvata il 12 ottobre 2026:

- [CF Ready · Production](https://dash.cloudflare.com/98195e505f42abaaeb4827f71a924b1a/dashboards/fa27be7d-6c01-4f00-bf85-8232f0d1a19a), filtro `cf-ready-prod`;
- [CF Ready · Development](https://dash.cloudflare.com/98195e505f42abaaeb4827f71a924b1a/dashboards/e44c8f45-c1a9-43d4-a5e9-16b7704769db), filtro `cf-ready-dev`.

Entrambi contengono quattro grafici temporali: `Errori registrati · record di log`,
`Invocazioni runtime · per esito`, `CPU · p50 e p95` e
`Wall time · p50 e p95`. Nei Logs i filtri salvati sono
`$metadata.service` uguale al Worker e `$metadata.level = "error"`.
Le altre viste usano Invocazioni Workers: CPU e wall time hanno due serie
personalizzate con filtro `scriptName` esatto su entrambe. Il selettore CPU
indica microsecondi, mentre il grafico converte automaticamente in ms o s.
La finestra iniziale è 24 ore; l'intervallo salvato è automatico, con bucket
di 15 minuti nella finestra verificata. Scegliere cinque minuti dal menu
`Azioni grafico` quando serve un confronto più fine.

Le quattro query della tabella Workers Logs sono salvate per ciascun ambiente,
otto in tutto, con il servizio esatto nel filtro; il Query Builder espone
`class`, `event` ed `error_code` come campi applicativi. Il marker Production
visibile in Metrics corrisponde alla versione attiva `9e4f74c5`, distribuita
dal commit `4a068e9`. Il readback finale dei due Worker conferma log al 100%,
`invocation_logs == false` e `traces.enabled == false`.

## Report prestazioni Built for Shopify

Il report operativo legge i campioni Web Vitals degli ultimi 28 giorni e
calcola il p75 con metodo nearest-rank per LCP, INP e CLS. Produce gruppi
complessivi, per versione e per coppia versione/rotta, senza esporre store,
sessioni, URL o singoli campioni:

```bash
npm run report:performance -- development
npm run report:performance -- production
```

Le soglie iniziali sono LCP ≤ 2.500 ms, INP ≤ 200 ms e CLS ≤ 0,1. Ogni gruppo
ha stato `insufficient_samples` finché non raggiunge 100 campioni; dopo quella
soglia è `pass` o `fail`. `layout_shift_sources` riporta per rotta l'area della
pagina che ha prodotto lo spostamento CLS più ampio (D-199), con campioni,
campioni oltre 0,1 e valore massimo: è il primo dato da leggere quando il CLS
sale. Quando sale l'INP, `inp_attribution` riporta per rotta e per file dello
script più lungo i campioni, quelli oltre 200 ms e la media delle tre fasi
dell'interazione locale con durata corrispondente e univoca: attesa dell'input,
elaborazione e presentazione. Il dettaglio è assente se la durata non è osservata,
è ambigua o è uscita dal buffer delle dieci interazioni più lente. La corrispondenza
per durata è un indizio diagnostico: App Bridge non espone l'interazione originale.
Il gruppo `unknown` raccoglie i campioni senza script attribuito. Il comando è di sola lettura e non sostituisce lo
stato Built for Shopify assegnato e riletto da Shopify.

Nel Control Center Telegram, `/performance` mostra anche la ripartizione degli
store attivi per piano Shopify (D-180): a pagamento, di sviluppo, altri esclusi
e da verificare. Il piano commerciale CF Ready non influenza il conteggio:
Lifetime, mensile, annuale, prova e omaggio possono contribuire. È una stima
interna: la pagina Distribution Shopify resta autorevole. Basic, Grow, Advanced,
Plus, Starter e Lite senza `partnerDevelopment` sono a pagamento; sviluppo,
Trial, Plus Trial, Paused e Inactive sono esclusi; gli altri piani o letture
incerte sono da verificare. La dashboard riporta gli store a pagamento e quelli
da verificare.

L'obiettivo delle 50 installazioni Built for Shopify è stato raggiunto, con
conferma dell'owner dell'11 novembre 2026: la notifica di progresso, la
variazione a sette giorni e il conteggio verso il traguardo non esistono più.
La lettura dei piani resta perché distingue gli store di sviluppo nello storico
delle disinstallazioni.

La fase `bfs_plans` del ciclo owner rilegge una volta all'ora fino a tre piani
scaduti: cache di 24 ore, retry degli incerti dopo un'ora. Il pulsante Aggiorna
già nella vista rilegge fino a tre piani con cooldown di cinque minuti (un'ora
per gli incerti). Il ciclo seguente continua gli altri store.

La fase `bfs_performance` controlla separatamente il p75 complessivo LCP/CLS/INP: un superamento
genera un avviso anche se già presente alla prima osservazione; sotto 100 campioni
è preliminare, poi arriva una conferma. Non si ripete mentre persiste. Il rientro
si notifica solo con almeno 100 campioni; perdere campioni non prova un rientro.
Più metriche cambiate nello stesso ciclo producono un solo messaggio.

Il menu configurato dallo script Telegram espone nove comandi, in ordine:
`/dashboard`, `/performance`, `/shops`, `/billing`, `/uninstalls`, `/growth`,
`/issues`, `/health`, `/activity`. Gli altri restano richiamabili digitandoli.
La modifica locale dello script non aggiorna il menu del bot remoto.

`/lifetime dominio.myshopify.com 99,90` assegna allo store l’offerta di
pagamento unico concordata, in euro; ripetuto con un altro importo la
aggiorna, con `off` la revoca (D-221). Serve il dominio myshopify esatto. Il
merchant vede l’offerta alla successiva apertura della pagina piani e
l’acquisto passa comunque dall’approvazione Shopify.

`/usage` mostra, per gli store attivi che hanno concesso `read_orders`, il
numero di ordini degli ultimi 60 giorni con Codice Fiscale o PEC (D-225). Legge
solo le chiavi dei localized fields, fino a 3.000 ordini per store, e tiene in
cache i soli totali per sei ore; Aggiorna rilegge con il cooldown di cinque
minuti. Gli store senza permesso ordini si misurano dalla Dev Dashboard.

La rotta del campione e i valori `Server-Timing` sono quelli del documento
iniziale, anche se Shopify consegna CLS e INP dopo navigazioni client (D-229).
I gruppi per rotta confrontano quindi visite avviate su quella pagina, senza
attribuire la causa di ogni metrica alla pagina iniziale o a quella aperta alla
consegna. Per un'analisi causale
separare sempre la shell Shopify Admin dall'iframe CF Ready: un LCP il cui
elemento appartiene alla shell non prova una regressione del bundle o del
loader dell'app.

I campioni arrivano da uno script inline registrato durante il parsing di
`/app` e inviati a `/performance` (D-165): con `fetchLater`, dove esiste, i report
della stessa rotta arrivati entro dieci secondi partono insieme anche se l'iframe
si chiude; altrove con `sendBeacon`. Per verificare che
D1 veda gli stessi caricamenti di Shopify, confronta per giorno il numero di
campioni LCP con i caricamenti del Dev Dashboard, sezione Monitoraggio: uno
scarto stabile indica report persi o filtri Shopify, e va annotato prima di
trarre conclusioni dal p75 locale.

## Cron Trigger

Ogni Worker ha un solo trigger `*/5 * * * *` (D-181): il tick delle :00 UTC
esegue la retention, gli altri il ciclo owner. Dopo un deploy che cambia i
trigger, Cloudflare può impiegare fino a 15 minuti per propagarli: il readback
dei schedules va fatto dopo quella finestra. Un rollback a una versione
precedente alla `2.2.3` non ripristina il vecchio trigger orario e lascia la
retention ferma: ridistribuisci la configurazione con `0 * * * *` e
`*/5 * * * *`. Un errore di retention registra `retention_failed`.

Dalla `2.2.4` (D-182) il ciclo owner esegue a ogni tick eventi Partner, notifiche
locali, incidenti, consegna, rinnovo token e riconciliazione billing; la
sincronizzazione finanziaria Partner gira alle :20, la lettura dei piani Shopify alle
:35, il controllo prestazioni BFS alle :50. Per attribuire la CPU a una fase
confronta in `workersInvocationsScheduled` i tick di quel minuto con quelli
ordinari: il Worker non misura la propria CPU. Una lettura finanziaria urgente
si forza dal Control Center invece di attendere le :20.

Per un confronto CPU leggere `cpuTimeUs / 1000` insieme a `cron`,
`scheduledDatetime`, `datetime` e `status` in `workersInvocationsScheduled`.
Raggruppare per minuto UTC di `scheduledDatetime`, filtrare il trigger
pertinente e separare le finestre dei deployment. Il dataset non espone
`scriptVersion`: attribuire le righe alla release tramite la finestra fra due
deployment verificati, senza includere periodi di propagazione incerti. I
vecchi tick `0 * * * *` non sono esecuzioni della retention nella versione
attuale. Differenze tra tick sono compatibili con il costo aggiuntivo della
fase, non una misura isolata della sua CPU. Campioni su più versioni o sul
cambio dei trigger non provano l'effetto di una singola release.

## Rinnovo dei token offline

Lo stesso cron ogni cinque minuti rinnova per primo i token offline in scadenza
entro venti minuti. Il lotto parte da tre store e cresce fino a quindici in
base all'arretrato e ai cicli disponibili prima della scadenza più vecchia;
le ondate eseguono al massimo tre rinnovi contemporanei (D-178).
`/health` mostra sessioni da rinnovare, scadute ancora ritentabili, scadenza
più vecchia e dimensione del prossimo lotto. Sono letture aggregate su richiesta,
senza nuovi eventi periodici o dati di sessione. Un evento
`offline_token_refresh_failed` isolato non richiede interventi: l'apertura
successiva dello store esegue il token exchange. Se l'evento si ripete a ogni
esecuzione, lo store più urgente non si rinnova e l'LCP a freddo torna a
includere circa 500 ms di autenticazione. Un token scaduto da oltre un giorno
esce dai tentativi finché un'apertura o la riconciliazione billing non lo
rinnovano.

## Notifiche owner

Il cron Production ogni cinque minuti acquisisce dalla Shopify Partner API gli
eventi di installazione, riattivazione, disattivazione e disinstallazione, oltre
all'intero ciclo degli abbonamenti e dei pagamenti unici: accettazione,
attivazione, disdetta, rifiuto, scadenza, sospensione e riattivazione. Ogni poll
rilegge le ultime 24 ore, così un evento pubblicato in ritardo non resta oltre il
checkpoint. In parallelo, cursori monotoni sugli ID locali recuperano
installazione, disinstallazione, prova, onboarding, Validation e tutte le
transizioni presenti in `billing_events`. Il readback Shopify Admin costituisce
quindi il fallback dell’attivazione commerciale anche se la Partner API non
restituisce l’evento; chiavi semantiche comuni impediscono il doppio messaggio
quando entrambe le fonti osservano la stessa transizione. Il passaggio tra piani
usa il precedente stato billing riconciliato per produrre una notifica esplicita
`Da`/`A`.

Il runtime mantiene separati i confini: `app/owner-notifications/repository.server.ts`
possiede outbox e deduplicazione; i moduli `*-source.server.ts` fanno il polling;
`app/owner-notifications/model.ts` valida payload e tipi di evento;
`app/owner-notifications/presentation.ts` costruisce copy e sezioni operative;
`app/owner-notifications/delivery.server.ts` gestisce claim, retry e trasporto
Telegram. Il bootstrap del cursore locale conserva il fallback dal checkpoint
temporale storico finché la chiave numerica non è stata materializzata, evitando
di ripartire dall’inizio o di perdere eventi durante il passaggio.

L'outbox viene consegnato tramite la Telegram Bot API. Development non configura
i secret e non invia notifiche. Il destinatario è la sola chat privata
identificata dal secret `TELEGRAM_CHAT_ID`; ogni messaggio riporta nome pubblico e
dominio tecnico `.myshopify.com` dello store, piano, stato operativo e istante
dell'evento. Le transizioni billing includono importo, cadenza e prossimo addebito
quando Shopify li espone. Il contenuto viene inviato con `sendRichMessage` in
tabelle native compatte e offre pulsanti
per aprire o copiare l'URL dello store. Il rilevamento automatico delle entità è
disattivato per evitare anteprime e `protect_content` non viene impostato, quindi
copia, salvataggio e inoltro restano consentiti. I valori dinamici sono campi di
testo strutturati e non markup interpretabile. La notifica non include nome
dell'owner, email, Codice Fiscale, PEC, shop ID o GID Shopify.

La configurazione distribuita è attiva soltanto in Production; Development non
configura i secret e non invia. Per configurare un nuovo ambiente o ruotare le
credenziali:

1. ottenere l’autorizzazione Production e identificare account Cloudflare,
   app e organizzazione Shopify Partner;
2. creare un bot Telegram dedicato, aprire la sua chat privata, premere
   **Avvia** e ricavare il relativo identificatore numerico senza registrare il
   token in file o cronologia shell;
3. scrivere nel secret store Worker `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`,
   `SHOPIFY_PARTNER_ORGANIZATION_ID`, `SHOPIFY_PARTNER_APP_ID` e
   `SHOPIFY_PARTNER_ACCESS_TOKEN`, senza stamparne i valori;
4. impostare `OWNER_NOTIFICATIONS_ENABLED=true`, eseguire preflight e gate
   completi, poi distribuire con il workflow Production autorizzato;
5. verificare che fixture controllate per lifecycle, prova e billing producano
   una sola riga `sent` per evento, che un secondo poll non le duplichi e che i
   messaggi contengano nome pubblico, dominio `.myshopify.com`, stato e piano senza
   shop ID o GID, che il nome resti testo letterale e che i pulsanti aprano e
   copino l'URL atteso senza bloccare l'inoltro del messaggio;
6. in rollback, riportare il flag a `false` e ridistribuire: le righe già
   acquisite restano in D1 e non vengono consegnate finché il flag è spento.

Un errore di trasporto, JSON o struttura della risposta Partner non avanza il
checkpoint. Un singolo evento incompleto viene escluso senza bloccare gli altri:
il runtime registra soltanto il codice del campo invalido per gli eventi nuovi,
senza payload, identificatori o dati dello store. La risposta Telegram è valida
soltanto con HTTP riuscito e `ok: true`. La consegna tenta al massimo
cinque volte con backoff; una riga `failed` richiede diagnosi del codice
sanitizzato e una decisione esplicita prima del replay.
`shop/redact` elimina immediatamente tutte le righe dell'outbox associate al
dominio tecnico, comprese quelle già inviate, così nessuna notifica pendente può
partire dopo la cancellazione dei dati dello store. Una barriera HMAC conserva
soltanto l'istante di redazione e scarta replay Partner anteriori; un evento di
reinstallazione con istante successivo resta notificabile.

## Control Center owner Telegram

Il Control Center usa lo stesso trasporto Telegram delle notifiche, ma ricezione,
ricevute D1 e risposte interattive restano separate dall’outbox. L’endpoint
`POST /internal/telegram/webhook` risponde soltanto quando il flag
`OWNER_TELEGRAM_CONTROL_ENABLED` vale `true`; la configurazione committata lo
mantiene disattivato in Development e attivo in Production.

La configurazione Production richiede i secret `TELEGRAM_WEBHOOK_SECRET` e
`TELEGRAM_OWNER_USER_ID`, oltre ai cinque secret usati da Telegram e Partner.
Il bot accetta la sola chat privata per cui chat ID e owner user ID coincidono.
Il webhook secret deve contenere almeno 32 caratteri casuali tra lettere, numeri,
trattino e underscore.
Non usare il bot Production per prove Development: un collaudo reale separato
richiede un secondo bot e secret distinti.

Il tooling legge le variabili dall’ambiente del processo senza stamparne i valori:

```bash
npm run owner-control:telegram -- --check
npm run owner-control:telegram -- --apply
```

`--check` chiama soltanto `getWebhookInfo` e `getMyCommands` e fallisce se URL,
update ammessi o menu della chat owner divergono. `--apply` esegue
`setWebhook` con `message` e `callback_query`, imposta gli shortcut di
`config/telegram-owner-menu.json` nella sola chat owner e ripete lo stesso
readback. Il menu non richiede più `--apply` dopo un deploy: con il Control
Center attivo, il Worker lo confronta ogni ora al minuto :05 e lo riscrive solo
se diverge (D-190); un errore resta nella fase `telegram_menu` del ciclo owner. L’URL predefinito deriva da
`SHOPIFY_APP_URL`, così il tooling configura sempre il target dell’ambiente caricato.
Il deploy non aggiorna il webhook: dopo ogni cambio di `SHOPIFY_APP_URL` Production
eseguire `--apply` e `--check` prima di disattivare il vecchio host, altrimenti
Telegram continua a consegnare comandi e callback all’URL registrato.

D1 fornisce stato corrente, commerciale e operativo; gli aggregati Growth a 7 e
28 giorni arrivano dalla Partner API e usano una cache D1 breve. Le viste
`/shops` e `/shop` leggono dall'Admin API il piano Shopify corrente degli store
attivi; un token non disponibile non blocca gli altri risultati.

I conteggi merchant di Telegram escludono gli store riconosciuti come interni,
di review, di sviluppo o esplicitamente classificati come store di test in
`app/owner-control/review-stores.ts`. Un addebito di test è escluso dai paganti
e dalla riconciliazione finanziaria. Il comando `/shop` continua a
mostrare il dettaglio del singolo store. Le viste delle disinstallazioni
mostrano i merchant. Gli eventi Partner restano attribuiti secondo i dati
Shopify e D1 disponibili. Lo storico anonimo precedente conserva la
classificazione registrata al momento della disinstallazione.

La sezione dei ricavi cumulati di `/billing` legge la query Partner `transactions`
e richiede che il client Partner Production abbia anche il permesso
`View financials`. Senza quel permesso la sezione indica l’accesso mancante e il
resto del Control Center continua a funzionare.

La sequenza Production autorizzata è:

1. verificare identità dell’account Cloudflare, Worker `cf-ready-prod`, app e
   organizzazione Partner;
2. creare e conservare il webhook secret fuori dal repository, quindi scrivere
   i due nuovi secret nel Worker senza mostrarli;
3. applicare la migrazione `0017_owner_control.sql`, distribuire il Worker con
   il flag ancora `false` ed eseguire smoke e readback del deployment;
4. eseguire `--apply`, rileggere webhook e menu con `--check` e verificare che
   gli update pending restino sotto controllo;
5. impostare il flag a `true` in una nuova release tecnica, distribuire e provare
   `/help`, `/dashboard`, navigazione, refresh, paginazione e un utente non
   autorizzato;
6. rileggere le ricevute D1 aggregate e confermare che nessun payload, testo,
   chat ID o user ID venga conservato.

Per il rollback, riportare il flag a `false` e ridistribuire. Se serve fermare
anche la consegna degli update prima del deploy, sostituire o eliminare il
webhook tramite una procedura Telegram autorizzata e verificarne subito il
readback. Le ricevute già processate restano tecniche e vengono eliminate dopo
sette giorni; le notifiche outbound continuano secondo il proprio flag.

## Traces Development temporanee

Traces resta `enabled: false`. Si usa solo per riprodurre un difetto con dati
sintetici sul dev store:

1. eseguire preflight e annotare commit/versione Worker attivi;
2. in un worktree temporaneo, impostare nella mode `dev` di
   `cloudflare.config.ts` `observability.traces.enabled: true` e
   `headSamplingRate: 1`, senza committare;
3. distribuire quella configurazione su `cf-ready-dev` con
   `npm run build && npx cf deploy --prebuilt --mode dev --message "..."`, con
   messaggio che include il commit Development attivo;
4. verificare via API `GET /accounts/<account>/workers/scripts/cf-ready-dev/script-settings`
   che Traces sia attivo, quindi generare soltanto traffico sintetico;
5. ridistribuire immediatamente dal worktree pulito dello stesso commit;
6. ripetere il readback API e chiudere solo con `traces.enabled == false` e
   Worker/Shopify ancora riferiti allo stesso commit.

Non abilitare Traces su Production o durante traffico merchant. Se la
disattivazione non supera il readback, trattare l'operazione come P1.

## Opzione ordini

`ORDER_NORMALIZATION_ENABLED` vale `true` nelle mode `dev` e `prod` di
`cloudflare.config.ts` (D-213). L'accesso ai protected customer data dell'app
Production è stato approvato il 6 novembre 2026, come verificato nella Partner
Dashboard di Temisfera, app `403321946113`, sezione “Richieste di accesso API”.

L'abilitazione globale rende disponibile nella pagina Regole la sezione “Codice
Fiscale e PEC uniformati negli ordini”: ogni merchant sceglie se attivarla e
concede gli scope opzionali. Con la variabile a `false` nessuno store può
attivare l'opzione, quindi non servono sottoscrizioni `orders/create` né scope
ordini. Per il rollback riportare la variabile a `false` nella mode interessata
e seguire il ciclo di pubblicazione.

## Incidenti e rollback

| Severità | Esempio | Azione |
|---|---|---|
| P0 | checkout legittimi bloccati su vasta scala | fail-open immediato, rollback, comunicazione |
| P1 | billing o attivazione errati per più store | blocca nuove mutazioni, riconcilia, fix urgente |
| P2 | funzione Admin degradata con checkout sicuro | fix prioritario |
| P3 | difetto cosmetico o documentale | backlog ordinario |

Un sospetto incidente di sicurezza segue il
[runbook dedicato](security-incident-response.md).

Runbook P0:

1. confermare il sintomo con prove fresche;
2. identificare versione e store interessati;
3. disabilitare la regola interessata o distribuire una configurazione fail-open;
4. preservare le configurazioni;
5. non disinstallare l'app;
6. riprodurre con l'app Development sul dev store;
7. correggere la causa condivisa;
8. aggiungere il test minimo che falliva;
9. eseguire test automatici e smoke checkout sul dev store;
10. ottenere l'autorizzazione Production;
11. eseguire deploy e verifica;
12. riattivare automaticamente solo se sicuramente corretto, altrimenti chiedere
    un'azione al merchant;
13. redigere un postmortem breve.

Rollback:

- Worker: redeploy della versione salvata precedente;
- Function: release Shopify precedente compatibile;
- D1: migrazioni forward-fix; Time Travel solo per perdita o corruzione, R2 per
  disaster recovery;
- nessuna migrazione distruttiva insieme a una release non verificata.

Il rollback è concluso solo dopo il readback dell'allineamento tra Worker, Function e
schema, non quando termina il comando.

### Verifiche periodiche

- Mensile: GitHub, alert, workflow falliti, dipendenze e documentazione.
- Trimestrale: API Shopify, quote Cloudflare, secret e accessi, restore drill.
- Prima di ogni release: controllo completo con prove fresche.

Rientrano nei controlli anche scadenza di token e refresh, Function su checkout reale,
URL legali, casella di supporto, retention, coerenza di `SECURITY.md`, link e comandi.

## Ricevuta deploy/readback

Ogni riepilogo GitHub di deploy usa questi campi, con `non applicabile` quando
la superficie non li possiede:

- ambiente e configurazione;
- versione repository/Shopify e commit;
- deployment/version ID di Worker, Shopify o Pages;
- migrazioni e backup applicabili;
- smoke e readback osservati;
- target di rollback verificato.

Il workflow genera anche una ricevuta JSON con commit, tree e identificatori di
readback. L'artifact resta legato al run per 90 giorni; in Production viene
attestato con la provenienza GitHub Actions. La chiusura collega run, artifact o
GitHub Release e non apre una PR per copiare la ricevuta nel repository.

Durante la diagnosi aprire anche la scheda Metrics del Worker nella finestra
interessata. I marker nativi mostrano deployment diretti al 100% e rollback;
versioni soltanto caricate o configurate allo 0% non compaiono. Collegare il
marker a versione, deployment ID, commit e orario UTC della ricevuta, poi
confrontare CPU, wall time ed errori su intervalli con traffico e fasi cron
comparabili. Dopo un rollback necessario, verificare separatamente versione
attiva e andamento delle metriche. Un marker non sostituisce il readback e
non introduce un nuovo gate automatico di pubblicazione. Fonte:
[release nei grafici Metrics](https://developers.cloudflare.com/changelog/post/2026-09-25-release-flows-workers-metrics/).

## Coordinatore di pubblicazione

Le richieste affermative di pubblicazione e promozione (`AGENTS.md`) si eseguono
con tre comandi:

```sh
npm run publish:development   # Pubblica, dal worktree pulito del branch
npm run promote:production    # Promuovi, da qualsiasi checkout
npm run publish:production    # Pubblica in Production, i due passi insieme
```

Il coordinatore gira nel workflow `publish.yml` (D-198, [ADR 0009](../adr/0009-publication-cycle.md)).
I comandi sono l'unico percorso, sul Mac come in una sessione cloud: eseguono il
gate locale, riallineano e pubblicano il branch, avviano il workflow da
`develop` e ne mostrano stato e step almeno ogni cinque minuti fino all'esito.
Dopo l'avvio chiudere la sessione o spegnere il Mac non ferma la pubblicazione:
rilanciare lo stesso comando riaggancia il run attivo, o ne avvia uno nuovo se
l'ultimo è fallito, e in quel caso mostra la coda del log del passo fallito. Il
titolo del run contiene operazione, branch e commit ed è il legame fra avvio e
run. La concorrenza `publication` esegue un ciclo alla volta.

Il workflow usa il PAT fine-grained dell'owner nel secret `PUBLISH_TOKEN`
dell'environment `Publication`, limitato a `develop`: con il `GITHUB_TOKEN` PR e
merge non avvierebbero CI né `reconcile-develop`. Copia il coordinatore da
`develop` prima di passare al candidato e controlla che il branch remoto sia
ancora sul commit verificato; un branch già unito ed eliminato si recupera dal
commit.

Prima di ogni release completare i
[controlli ufficiali Shopify e la prova del candidato](shopify-release-security-checks.md).
La review del coding agent è un passaggio operativo: i gate CI e il coordinatore
non ne attestano automaticamente l'esecuzione.

Durante lo sviluppo eseguire test mirati; per la verifica finale locale usare
`npm run verify:change`. Il comando include modifiche locali e nuovi sorgenti
non tracciati nel diff ed esegue lo stesso gate locale del coordinatore:
`check:local` (documentazione, lint, formato, typecheck e React Doctor bloccante,
D-117), la politica di
versione, `test:changed` sui test Vitest collegati al diff per il runtime,
`test:ui:changed` sui test browser Chromium collegati al diff se cambiano `app/`
o `tests/browser/`, `test:function` se cambia la Function e `test:operations`
se cambiano script, workflow, sito o manifest. I soli
metadati usano `check:docs`. Un gate verde lascia in `cf-ready-publications`,
nei metadati Git, una ricevuta per tree, base e comandi: `Pubblica` non ripete
un `verify:change` già verde sullo stesso contenuto. Coverage, WebKit, build,
dry-run e mutation restano alla CI, che li esegue in parallelo sul candidato:
in locale servono solo a diagnosticare un errore.

In locale Vitest esegue i file in parallelo; con `CI` impostata, come in GitHub
Actions, resta un file alla volta per non consumare il timeout nei cold start
dei pool Workers. `coverage:app` resta seriale ovunque, perché la
strumentazione rende instabile il parallelismo anche in locale. `test:ui` e
`test:ui:changed` installano prima i browser Playwright della versione nel
lockfile, così un aggiornamento della dipendenza non lascia il gate locale
senza eseguibile.

`publish:development` crea o riprende la PR verso `develop`. Il deploy
Development parte solo se cambia una superficie distribuita nel Worker o
nell'app Shopify; documentazione, metadati, tooling, test, benchmark, sito e un
`package.json` cambiato solo in versione o script di tooling non lo avviano.
Le raccolte instrumentate `coverage:app`, `coverage:ui-chromium` e
`coverage:ui-webkit` hanno timeout per test di 30 e 45 secondi: istanbul e i
runner simultanei rallentano i test, e su una macchina carica i limiti ordinari
di 10 e 15 secondi facevano fallire la raccolta senza un difetto reale.
I job browser installano Playwright con `.github/actions/setup-playwright`, che
tiene in cache browser e pacchetti apt delle dipendenze di sistema: il 23
ottobre 2026 il mirror apt ha bloccato quattro job fino al timeout. Installazione
e test hanno un timeout per step, così un blocco emerge in pochi minuti.
GitHub rende una cache creata in una PR visibile solo a quella PR, e su `develop`
i job browser girano di rado: `playwright-cache.yml` ogni giorno, e quando cambia
Playwright, riempie su `develop` la cache dei tre insiemi di browser senza fretta.
Con una nuova immagine runner il ripiego parte dai pacchetti dello stesso insieme.
Prima del push il comando riallinea il branch a `develop` con un rebase;
un conflitto ferma il ciclo. Se il coordinatore ha già unito `develop` nel
branch durante la CI, il comando porta avanti il checkout locale prima di
decidere. Prima dello squash merge il coordinatore attende tutti i
check obbligatori del ruleset `develop`, anche quelli non ancora registrati come
`mutation`, e la fine di promozioni o deploy di un'altra pubblicazione,
così `develop` non avanza sotto un ciclo in corso. Legge tutti i check della PR:
un job del workflow CI fallito ferma subito il ciclo, anche se il check
obbligatorio che lo aggrega è ancora in attesa. Se `develop` è avanzato durante
la CI, unisce `develop` nel branch e riattende i check, al massimo tre volte:
lo squash conserva così il tree verificato dalla PR. Il deploy Development accetta
i gate dell'HEAD PR quando il commit unito ne conserva il tree, senza attendere
che la CI di push li ripeta (D-162). Promozione e merge Production richiedono
invece i check della CI di push su `develop`, con la suite completa eseguita o
riusata da una run PR già completa (D-233). Dopo il merge il workflow `dependabot-automerge.yml` elimina
il branch remoto unito in `develop`, perché le sessioni cloud non possono
cancellare branch; checkout e branch locale restano, così un retry riparte dallo
stesso comando e dallo stesso worktree, e il branch locale si rimuove a ciclo
chiuso.

Comando e coordinatore parlano con GitHub solo tramite REST (D-197): nelle
sessioni Claude Code nel cloud GraphQL è bloccato, quindi niente `gh pr`,
`gh release` o auto-merge. Il merge parte quando i check obbligatori della base
sono verdi, anche per la promozione verso `main`; se GitHub lo rifiuta perché
altre regole del branch, come code scanning, non sono ancora concluse, riprova
con la stessa attesa crescente e si ferma subito su conflitti o PR in bozza.
I deploy usano i segreti dei workflow GitHub e non chiedono credenziali alla
sessione.

`promote:production` promuove il tip di `develop` (D-191). Riusa la ricevuta
dell'ultimo deploy Development riuscito se dopo quel commit non è cambiata una
superficie distribuita; altrimenti distribuisce il tip in Development prima di
promuovere. `publish:production` esegue lo stesso passo dopo il proprio deploy
Development, quindi promuove anche il lotto già presente su `develop`. Prima di
aprire la promozione il coordinatore controlla che `main` sia antenato del
candidato: se `main` contiene una promozione senza deploy non ancora collegata,
avvia `reconcile-develop` in modalità `no-deploy-promotion` e promuove il merge
che unisce `main` al commit distribuito in Development, solo se ne conserva il
tree. Confronta poi il candidato con `main`: un tree identico non apre nessuna
promozione; superfici distribuite senza nuova versione, o una nuova versione
senza superfici distribuite, fermano il ciclo prima della PR. Crea o riprende la
promozione `develop` → `main`; se il ciclo si ferma prima del merge, per check
falliti, conflitti o timeout, la commenta con il motivo e la chiude, perché una
promozione aperta occupa la pipeline e ogni `Pubblica` successivo la
attenderebbe. Il rilancio di `Promuovi` apre una nuova PR sullo stesso
candidato. Impone il merge commit e, rispetto al primo
parent del merge, avvia soltanto ciò che è cambiato: deploy e readback di Worker
e Shopify, Pages Production per `site/`. Dopo un deploy verifica la
riconciliazione di `develop`; una promozione di solo tooling o documentazione
non avvia deploy né release e lascia il collegamento a `no-deploy-promotion`
della promozione successiva. Il confronto col merge precedente non basta dopo un ciclo
interrotto: il coordinatore confronta anche `main` con l'ultimo run riuscito di
`deploy-production.yml` e `deploy-pages-production.yml` e con le release
esistenti, e riprende deploy, sito o release mancanti anche quando `main`
contiene già il tree di `develop`. Una nuova versione produce la GitHub Release dopo
che tutte le superfici applicabili hanno concluso sullo stesso commit.

La politica di versione (`scripts/version-policy.mjs`) gira nel job `verify`
di ogni PR verso `develop` e nel gate locale. Confronta la versione promossa su
`origin/main`, quella della base e quella della PR: il primo cambiamento
distribuito del lotto richiede un bump di un solo passo, le PR successive
riusano la versione del lotto o ne alzano il livello rispetto a `main`, e un
bump senza superfici distribuite è rifiutato. Le PR Dependabot possono
aggiornare dipendenze senza bump: la promozione si ferma finché una PR non
prepara la versione.

La CI del push su `develop` esegue la suite completa, oppure riusa l'ultimo run PR
riuscito con tree identico solo se quel run era la suite completa e ha pubblicato
`ci-reusable` e gli artifact mutation non scaduti. Salva la base mutation
incrementale per le PR; la cache di `node_modules` la salva quando installa, e
`playwright-cache.yml` la semina anche quando il push riusa la PR (D-233).
Nei workflow di deploy le chiamate provider idempotenti (letture, release di una
versione Shopify esistente, deployment di una versione Worker già caricata)
passano da `scripts/provider-retry.mjs`: quattro tentativi con attesa crescente e
l'errore del provider sempre nel log. Il 23 ottobre 2026 un HTTP 500 Cloudflare
ha fatto fallire il readback Production e il rollback non ha rilasciato la
versione Shopify precedente, che esisteva. `shopify app deploy` non si ritenta,
perché crea una versione nuova.
Il coordinatore riusa PR e release già riuscite per lo stesso commit. I run
provider in corso si attendono; dopo un run Worker/Shopify già riuscito si
avvia una nuova verifica con preflight e readback freschi. Production distingue
versione Shopify assente, dello stesso commit già attiva o disponibile da
rilasciare, e rifiuta collisioni. Una ripresa parziale recupera uno snapshot
Worker/Shopify dello stesso commit per il rollback delle sole scritture avviate.
Dopo
un errore si rilancia quindi lo stesso comando: riparte dal primo passaggio
incompleto. Quando viene avviato, il workflow Pages riconferma a sua volta la
differenza dal deployment canonico e, come Deploy Production, riusa i gate del
merge Production senza ripetere la suite completa, prima di distribuire il sito
e completare readback e smoke. Prima del deploy assegna a `menu.js`, `style.css` e
`tokens.css` un nome derivato dal contenuto e aggiorna i riferimenti HTML nella
copia preparata: ogni modifica produce quindi un URL nuovo anche se una regola
cache del dominio mantiene gli asset precedenti. Lo smoke scarica i tre asset
versionati e li confronta con la copia preparata. I workflow provider restano manuali e vincolati al
proprio branch; il coordinatore li avvia con il PAT dell'owner.
Eseguire questi comandi costituisce un'azione remota e richiede l'autorizzazione
prevista da `AGENTS.md`.

L'attesa cresce da cinque a dieci secondi, entro i timeout originali, e mostra
le transizioni di fase nel log del run. Stato e durate vengono salvati anche nei
tentativi falliti, senza registrare payload o errori provider non sanitizzati,
nell'artifact `publication-record` del run.
Il coordinatore scarica e valida le ricevute Worker/Shopify; a ciclo chiuso il
comando scarica la ricevuta del ciclo, ne mostra fasi, durate e deployment e la
conserva con il risultato della pulizia in
`cf-ready-publications/<source-sha>.json`, o `promotion-<develop-sha>.json` per
`promote:production`, nella directory Git comune. Elimina
solo il branch temporaneo pulito, cioè un branch `codex/` o quello di un
worktree in `.claude/worktrees/`, ancora sul candidato e con tree
equivalente allo squash; elimina il relativo worktree solo se secondario e
privo di file ignorati non generati. I worktree gestiti da Codex restano alla
pulizia dell'host, che li archivia con la relativa ricevuta. Conserva gli altri checkout e dichiara il
motivo nella ricevuta. Il worktree e il branch locali restano disponibili fino
alla chiusura del ciclo, così gli errori precedenti alla pulizia sono riprendibili.

### Sessione cloud

Una sessione Claude Code nel cloud si prepara con `.claude/cloud-setup.sh`:
scarica Node e actionlint nelle versioni di `mise.toml` dai rilasci ufficiali,
verificandone il checksum, installa npm della stessa fonte, le dipendenze con
`npm ci` e Chromium di Playwright con le dipendenze di sistema, e salta i passi
già fatti. `mise` non serve nel cloud. Lo richiamano lo setup script
dell'ambiente, il cui risultato resta in cache, e l'hook `SessionStart` di
`.claude/settings.json`, che scrive il PATH in `CLAUDE_ENV_FILE`; lo script lo
mette anche nella prima riga di `~/.bashrc` per le sessioni in cui l'hook non
gira, come quelle con più repository, dove la cartella di progetto è quella sopra
i clone. Le shell non interattive leggono `~/.bashrc` solo fino al controllo di
`PS1` iniziale: una riga in fondo non raggiunge i comandi, e senza `actionlint`
`verify:change` si ferma su `quality:workflows` (prova del 25 ottobre 2026). Gli
shim di mise aggiunti dopo dall'ambiente restano davanti e risolvono Node per
cartella. Un hook di progetto blocca Prettier come quello globale del Mac.

Nell'ambiente cloud (claude.ai/code, impostazioni dell'ambiente):

- accesso di rete *Full*, scelto dall'owner; con *Custom* servono, oltre alla
  lista predefinita, `*.githubusercontent.com` per actionlint,
  `cdn.playwright.dev` e `playwright.download.prss.microsoft.com` per Chromium;
- nello setup script, condiviso con gli altri progetti, un blocco che parte solo
  se trova il clone di CF-Ready, riconosciuto dal `package.json`, e non blocca l'ambiente se fallisce:

```bash
for setup in $(find / -maxdepth 6 \( -path /proc -o -path /sys -o -name node_modules \) -prune -o -path '*/.claude/cloud-setup.sh' -print 2>/dev/null); do
  if grep -q '"name": "cf-ready"' "${setup%/.claude/cloud-setup.sh}/package.json" 2>/dev/null; then
    bash "$setup" || echo "Setup CF-Ready non riuscito: lo ripete l'hook di sessione."
  fi
done
```

Se la cache dell'ambiente nasce dalla sessione di un altro progetto, il blocco
non trova il clone e l'hook `SessionStart` esegue lo stesso script alla prima
sessione CF-Ready. Gli strumenti stanno in `~/.cache/cf-ready-tools`. Se
l'immagine imposta `PLAYWRIGHT_BROWSERS_PATH`, come la VM cloud con
`/opt/pw-browsers`, Chromium sta lì e non in `~/.cache/ms-playwright`: lo
script legge già quella variabile.

Nel cloud `gh auth status` segnala il token come non valido anche quando le
chiamate REST funzionano: l'accesso si controlla con
`gh api 'repos/{owner}/{repo}'` (prova del 25 ottobre 2026).

Il clone del cloud è superficiale e può essere limitato a un branch: prima di
gate e rebase il comando completa la storia con `git fetch --unshallow` e
scarica `develop` e `main`. Il download degli artifact passa da uno storage
esterno che la rete può bloccare, quindi la ricevuta del ciclo è facoltativa per il comando: l'esito è quello del
run letto via REST e la pulizia usa i commit della PR unita.

Le preferenze personali dell'owner non stanno nel repository: lo setup script
può scriverle in `~/.claude/CLAUDE.md`. La sessione non riceve segreti
Cloudflare, Shopify o Telegram; le operazioni che li richiedono restano ai
workflow.

## Deploy Production

Il workflow `deploy-production.yml` è manuale e parte solo da `main`, tramite
l'environment GitHub `Production` che ne limita i branch. I due freni sono
questi: nessun evento lo avvia da sé e nessun branch diverso da `main` può
raggiungerlo. L'environment non chiede un'approvazione interattiva — sarebbe un
terzo passaggio sullo stesso intento, dato che il lancio è già manuale.

**L'ambiente si sceglie a build time, non a deploy time.** La Vite plugin
valuta `cloudflare.config.ts` nella mode della build e la scrive nella Build
Output (`.cloudflare/output/v1`), quindi `npm run build:prod` (`--mode prod`) è
ciò che decide dove si va a finire. La mode `production`, predefinita di
`vite build`, viene rifiutata: una build senza `--mode` si ferma invece di
portare le variabili Development. Il workflow riusa i gate verdi dell'HEAD,
costruisce una sola volta, il preflight verifica `worker.config.json` e la mode
`prod` registrata, poi `cf deploy --prebuilt --mode prod` distribuisce quella
Build Output; una mode diversa ferma `cf` prima dell'upload.

Migrazioni D1 e secret si indirizzano per ID di database e nome del Worker, non
più tramite un ambiente di configurazione.

Il primo deploy Production non ha un Worker da ripristinare: il workflow lo
riconosce, lo dichiara nella ricevuta e prosegue senza rollback armato del
Worker. La versione Shopify resta ripristinabile fin dal primo giro.

Un Worker che non esiste ancora nasce dal primo deploy con i secret, passati
con `cf deploy --secrets-file <file>`: finché non esiste, il preflight si ferma
e lo dice.

Un singolo secret si imposta con
`npx cf workers secrets update <NOME> --worker <worker> --body @<file>`, dove il
file, creato con `umask 077` e cancellato subito dopo, contiene
`{"name":"<NOME>","type":"secret_text","text":"<valore>"}`. Il valore non passa
dalla riga di comando, e `cf workers secrets delete` lo rimuove.

## CLI Cloudflare

`cf` è la CLI predefinita (D-183, [ADR 0004](../adr/0004-cf-cli.md)):
`cloudflare.config.ts` è l'unica configurazione Workers, con le mode `dev` e
`prod`. Wrangler resta una dipendenza pinnata solo per questi comandi, che `cf`
1.0.0-rc.1 non copre o esegue in modo errato (riprova del 17 novembre 2026):

| Operazione | Comando | Motivo |
| --- | --- | --- |
| Log live | `npx wrangler tail <worker>` | `cf observability tail` segue le impostazioni di observability, che non registrano le invocazioni |
| Export D1 del backup | `wrangler d1 export` con configurazione generata | `cf` non esporta D1 |
| Restore di prova da file SQL | `wrangler d1 execute --local --file` con configurazione generata | `cf d1 raw --local` accetta SQL inline o batch JSON, senza import da file SQL |
| Oggetti R2 del backup | `wrangler r2 object get/put` | `cf r2 objects` codifica `/` nella chiave e ignora la jurisdiction `eu` |
| Deploy del sito | `wrangler pages deploy` | `cf pages deployments create` accetta branch e commit ma non una cartella: vuole il manifest degli hash già caricati |

Le query e le migrazioni D1 locali usano `cf` dalla beta.18, verificata con dati
sintetici e senza accessi remoti. `npm run db:migrate:local` usa il binding `DB`
di `cloudflare.config.ts` e la persistenza `.cloudflare/state` della Vite plugin.
Il dry-run R2 della rc.1 codifica ancora `/` nella chiave, benché l'help lo
vieti, e non mostra la jurisdiction passata con `--cf-r2-jurisdiction`.
`cf observability tail --worker` si connette e resta in ascolto, ma sul Worker
Development una richiesta senza log applicativi non ha prodotto eventi.

Le configurazioni Wrangler generate nominano soltanto il database interessato e
non entrano nel repository. A ogni aggiornamento di `cf` si riprova ciascuna
riga e si toglie quella che `cf` copre.

`cf deploy` non stacca i consumer Queue tolti da `cloudflare.config.ts`: la coda
resta collegata al Worker. Per dismettere una coda, dopo il deploy che toglie il
consumer, si verifica con `cf queues metrics get` che il backlog sia zero, si
eliminano i consumer residui con `cf queues consumers delete --queue-id` e poi
la coda con `cf queues delete`. Una coda che fa ancora da DLQ a un altro consumer
non si elimina: si toglie prima quel consumer.

Fonti operative correnti: [Workers limits](https://developers.cloudflare.com/workers/platform/limits/),
[Workers metrics](https://developers.cloudflare.com/workers/observability/metrics-and-analytics/),
[D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/),
[R2 pricing](https://developers.cloudflare.com/r2/pricing/),
[cf CLI](https://developers.cloudflare.com/cf/),
[D1 export](https://developers.cloudflare.com/d1/wrangler-commands/#d1-export),
[R2 CLI](https://developers.cloudflare.com/r2/get-started/cli/),
[Workers Logs](https://developers.cloudflare.com/workers/observability/logs/workers-logs/),
[Query Builder](https://developers.cloudflare.com/workers/observability/query-builder/)
e [Traces](https://developers.cloudflare.com/workers/observability/traces/).
