# Changelog

Le versioni seguono SemVer, secondo [development.md](docs/engineering/development.md#versionamento).
Le voci registrano le versioni del repository; quando una versione è anche uno
snapshot rilasciato, la relativa ricevuta identifica ambiente e deployment. Le note
pubbliche IT/EN e il tag Git restano requisiti delle sole release Production.

## 2.13.9 — in preparazione

- Aggiornati Node, gli strumenti Cloudflare, le librerie Shopify e le dipendenze
  di sviluppo e di CI.

## 2.13.8 — in preparazione

- Se il merchant aggiunge da Impostazioni › Check-out una seconda regola CF
  Ready, l’app tiene quella configurata, elimina le copie e riattiva il
  controllo se era attivo, senza bisogno di contattare l’assistenza. L’owner
  riceve una notifica al rilevamento e alla riparazione (D-242).

## 2.13.7 — in preparazione

- La riconciliazione e il salvataggio delle regole non azzerano più il diritto
  attivo nel checkout in caso di errore temporaneo nella lettura del piano
  Shopify; migliorata la gestione di duplicati, cancellazioni di piano, code di
  webhook, rinnovo sessioni ed etichette checkout.
- Corretto il comportamento della barra di salvataggio, dei conflitti di
  configurazione, del passo 2 dell’onboarding con etichette già attive, dei
  clic rapidi in Home durante la verifica iniziale, della ricerca nelle FAQ e
  del simulatore checkout (inclusi gli scenari B2B).
- Aggiornate guide, schermate localizzate, `llms.txt` e documentazione al
  comportamento reale; snelliti gate CI, hook, linter e copertura di mutation
  sul validatore di Codice Fiscale e PEC.

## 2.13.6 — in preparazione

- In Home il riepilogo del controllo dice che cosa succede all’ordine con le
  regole salvate, campo per campo, al posto di una frase unica per tutti i casi
  con campi obbligatori.
- La conferma di disattivazione dice che cosa il cliente potrà fare senza le
  regole salvate, per esempio completare l’ordine senza Codice Fiscale.
- App, sito e documentazione dicono «valido» al posto di «formalmente valido» e
  «una PEC valida» al posto del formato email.

## 2.13.5 — in preparazione

- La home italiana e inglese carica la schermata dello stato del controllo alla
  risoluzione adatta al dispositivo. L’ingrandimento apre l’immagine completa.

## 2.13.4 — in preparazione

- `ws` passa alla 8.23.1 negli strumenti di sviluppo per correggere un avviso di
  sicurezza. Il secondo avviso su `minimatch` entra tra le eccezioni temporanee
  dell’audit fino al 31 dicembre, come il primo.
- App, sito e documentazione non descrivono più il rifiuto dei Codici Fiscali
  numerici e con omocodia da parte del campo Shopify. Il simulatore tratta
  questi codici come gli altri codici validi; le due Guide dedicate sono state
  rimosse e reindirizzano alla Guida sulla validazione formale.
- App, Guide, Home e `llms` descrivono in positivo cosa fa CF Ready: tolte le
  frasi che lo contrapponevano a ciò che resta fuori, con le relative domande
  frequenti.
- Le Guide sono riscritte in modo più diretto: spiegano il problema, mostrano
  come CF Ready lo risolve e chiudono con l’invito a installare l’app.

## 2.13.3 — in preparazione

- Aggiornati `cross-spawn` e `glob` negli strumenti di sviluppo per
  correggere gli avvisi di sicurezza segnalati in CI.

- Il salvataggio delle regole completa le operazioni sugli ordini anche quando
  mancano i permessi delle etichette. Home e Control Center gestiscono gli
  errori di accesso con la stessa logica.
- La Home e la lettura del billing condividono la selezione GraphQL. I controlli
  aggregati generano i tipi una volta per esecuzione.
- La preparazione Pages rifiuta percorsi sovrapposti e completa autore ed
  editore nei dati strutturati delle guide. Testi e istruzioni chiariscono
  permessi sugli ordini e modalità della PEC.

## 2.13.2 — in preparazione

- Il bot Telegram esclude i negozi di test, interni, di sviluppo e di review
  dai conteggi di installazione e billing. Le disinstallazioni mostrano
  soltanto i merchant.

## 2.13.1 — in preparazione

- I dati strutturati delle Guide hanno date con ora e fuso orario e indicano
  nome e sito dell’autore; le offerte della Home non usano più un campo che
  Google non accetta per le app.

## 2.13.0 — in preparazione

- Il simulatore indica perché le regole non si applicano, distingue i rifiuti
  del campo Shopify e prova il completamento anche senza consegna.
- La Guida permette di cercare le risposte. In Messaggi al cliente puoi
  ripristinare un testo alla volta e vedere esempi coerenti con l’errore.
- Il sito mostra i prezzi ricorrenti in euro, anche nel JSON-LD, e il pagamento
  unico su richiesta. La galleria offre ritagli per telefono e ingrandimento.
  L’apertura mostra una correzione del Codice Fiscale e le pagine 404 rimandano alle guide.
- Il sito ha una pagina indice delle Guide in italiano e in inglese; menu,
  percorso e pagina 404 puntano lì.
- La Home mostra la valutazione e tre recensioni dello Shopify App Store,
  riportate anche nei dati strutturati.
- Le Guide mostrano la data di pubblicazione accanto a quella di aggiornamento.
- Title della Home più chiaro, logo nei dati strutturati, schermate più leggere
  su mobile e date della sitemap aggiornate.
- In Messaggi al cliente l'errore di un campo compare quando lo lasci e sparisce
  quando ci torni per correggerlo.
- La Home spiega cosa succede alla fine della prova e separa «Disattiva nel
  checkout» da «Modifica regole». La Guida non accosta più una diagnostica
  «non eseguita» alla data dell'ultima verifica.
- Il sito riporta l'email di assistenza nel footer di ogni pagina e dà
  un'immagine alla pagina 404.

## 2.12.3 — in preparazione

- La Home inglese mostra le schermate di stato, regole e simulatore
  acquisite in inglese dall’app in Production.

## 2.12.2 — in preparazione

- Aggiornate le schermate di Home, Regole e Simulatore nella pagina italiana
  del sito. Le schermate provengono dall’app in Production.

## 2.12.1 — in preparazione

- Rivisti in italiano e inglese i testi dell’app, del checkout e del sito.
  La Guida distingue il controllo al checkout, i conteggi e l’uniformazione
  negli ordini. Il simulatore chiarisce a quali controlli si riferisce l’esito.

## 2.12.0 — in preparazione

- Il riepilogo dell’onboarding controlla l’etichetta del Codice Fiscale senza
  cambiare pagina. La Home segnala le incongruenze. Quando individua il testo
  sorgente, CF Ready apre l’editor Shopify con la ricerca precompilata.
- La Home dà precedenza al piano scaduto e indica quando il controllo è
  sospeso. Su schermi ampi i piani mensile e annuale si confrontano affiancati.

## 2.11.6 — in preparazione

- Aggiornate le librerie Shopify, React Router e gli strumenti locali e di CI.

## 2.11.4 — in preparazione

- La riconciliazione billing segue i cicli mensili senza vendita abbinata anche
  dopo il rinnovo e segnala il singolo ciclo dopo 37 giorni.

## 2.11.3 — in preparazione

- Il sito pubblico mostra il badge ufficiale Built for Shopify del media kit:
  sopra il titolo nell'hero della Home IT/EN e nella chiamata finale
  delle Guide. I dati strutturati dell'app dichiarano lo status con `award`.

## 2.11.2 — in preparazione

- Strumenti aggiornati: `cf` 1.0.0-rc.1, `@cloudflare/vite-plugin` 2.0.0-rc.1
  (Build Output in `.cloudflare/output/v1`), React Router 8.5.1, Wrangler
  4.164.0, `@cloudflare/vitest-plugin` 1.8.4, oxlint 1.94.0 e oxfmt 0.79.0.
  React Router legge ora il manifest client dalla Build Output e il plugin Vite
  locale che lo spostava non serve più. Playwright resta alla 1.65.0: con la
  1.65.1 Chromium crasha nei test visivi.

## 2.11.1 — in preparazione

- La card «Ordini degli ultimi 30 giorni» passa in cima alla colonna laterale
  della Home, con etichetta e valore sulla stessa riga; l'invito a concedere la
  lettura degli ordini è una sola frase.

## 2.11.0 — in preparazione

Correzioni dalla review Built for Shopify del 16 novembre 2026:

- la Home si apre dal nome dell'app nel menu dell'Admin, senza la voce «Home»
  separata (4.1.4, D-230);
- la Home mostra quanti ordini degli ultimi 30 giorni contengono Codice Fiscale e
  PEC; senza permesso sugli ordini lo chiede dalla Home, contando solo i campi
  compilati senza leggerne i valori (4.2.3, D-231);
- «Continua» del simulatore è un pulsante primario Polaris nero (4.1.1);
- su mobile i Messaggi mostrano il riepilogo dei messaggi collegati alle regole
  sotto i campi (4.1.2);
- nelle etichette del checkout «Istruzioni» e «Conferma verifica manuale» vanno
  su righe distinte su mobile e badge e riepiloghi restano dentro la card anche
  a 320px (4.1.2);
- il pulsante Assistenza sta più in basso, con posizione e spazio in fondo alle
  pagine definiti in un solo punto, e non copre più «Svuota» del simulatore;
- in cima alla Home compare un solo banner alla volta (4.3.4).

Fixes from the 16 November 2026 Built for Shopify review. The app name in the
Admin navigation opens the home page, without a separate Home item. The home
page shows how many orders from the last 30 days include a Codice Fiscale and a
PEC, and can request order access for that count. The simulator's Continue
button is a black Polaris primary button. On mobile, the messages summary
stays available and the checkout label actions no longer overflow. The support
button sits lower and no longer covers the simulator. The home page shows one
banner at a time.

Strumenti di sviluppo:

- Oxfmt ordina gli import e normalizza i commenti JSDoc in tutto il codice
  formattato; il comportamento di app, Worker e sito non cambia.
- Oxlint controlla anche i tipi TypeScript, React e l'accessibilità del markup, e
  blocca sugli avvisi (D-232). Correzioni emerse:
  - gli invii dei fetcher e le navigazioni dichiarano che non attendono la risposta;
  - i campi dei form diversi da testo non diventano più `[object File]`;
  - l'errore della query ordini conserva la causa originale;
  - gli ordinamenti non modificano più l'array di partenza.

## 2.10.3 — in preparazione

- Sito e app seguono Modern Web Guidance di Google Chrome dopo un controllo
  completo delle 208 guide.
- Sito:
  - menu mobile come popover nativo con voci da 44px;
  - percorso delle Guide in un `nav` con separatore muto per i lettori di schermo;
  - barra di avanzamento disegnata dallo scroll in CSS;
  - sezione in vista calcolata senza letture di layout a ogni scroll;
  - token caricati in parallelo allo stile, senza `@import`;
  - 404 statica in italiano e in inglese;
  - logo con dimensioni dichiarate;
  - solo tema chiaro dichiarato;
  - Trusted Types, COOP, CORP e `X-Frame-Options` negli header.
- Con la preferenza per meno movimento spariscono gli spostamenti e restano le
  transizioni di colore (D-228).
- La Home non ha più la sezione «Cosa CF Ready non fa»: la verifica formale resta
  nelle domande frequenti, che ora rispondono anche su fatture, Partita IVA e SDI.
- App embedded:
  - simulatore che mostra l'errore di formato dopo l'uscita dal campo, con
    l'esito annunciato in modo affidabile;
  - Assistenza in un `<dialog>` nativo;
  - onboarding con transizioni nel verso del passo;
  - focus sul contenuto dopo una navigazione;
  - Web Vitals associati al documento iniziale, con dettaglio INP solo per una
    durata locale corrispondente e univoca (D-229), riassunto anche da `report:performance`;
  - header `nosniff`, `Referrer-Policy` e una CSP degli script in sola
    segnalazione.

The website and the embedded app follow Google Chrome's Modern Web Guidance
after a full review of its 208 guides. On the website, the mobile menu is a
compact native popover with larger tap targets. The home page drops the
"What CF Ready doesn't do" section; the FAQ now also covers invoices, VAT
numbers and SDI. The guide breadcrumbs are better for
screen readers. Reduced motion now removes movement but keeps colour
transitions. The 404 page loads directly in Italian or English. Security headers
are stricter.

La revisione corregge l'attribuzione INP nei casi ambigui e mantiene le metriche
sul documento iniziale dopo le navigazioni client. Il menu della Home lascia
nessuna voce corrente tra le sezioni collegate; la documentazione del disclosure
rispecchia la posizione della freccia.

The review keeps ambiguous INP attribution out of reports and preserves the
initial document route across client navigation. The home menu clears its current
item between linked sections, and disclosure documentation matches the chevron.

## 2.10.2 — in preparazione

- Home e Guide del sito descrivono il risultato per il merchant senza spiegare
  come funziona CF Ready (D-227); la Guida sulla validazione formale chiarisce
  che serve su tutti i piani, senza Shopify Plus.
- Privacy Policy e Termini descrivono trattamenti, conservazione e limiti del
  servizio senza dettagli tecnici di funzionamento.
- Dopo la rilettura del sito: FAQ della home su quando l'app ferma un ordine,
  PEC per chi compila Azienda, avvisi su omocodia e codici numerici e frasi più
  chiare in Guide, Assistenza, Privacy e Termini.

The website home and guides describe what merchants get without explaining how
CF Ready works; the formal validation guide states that it works on every plan,
without Shopify Plus. The Privacy Policy and Terms describe processing,
retention and service limits without technical implementation details. After a
full read-through, the home FAQ explains when the app stops an order and several
pages read more clearly.

## 2.10.1 — in preparazione

- La Privacy Policy descrive in forma più sintetica le statistiche aggregate
  sull'uso dell'app.

The Privacy Policy describes aggregate app usage statistics more concisely.

## 2.10.0 — in preparazione

- Nella pagina Regole la nuova spunta «Campi facoltativi nei checkout B2B» rende
  facoltativi Codice Fiscale e PEC obbligatori per chi acquista con un account
  aziendale Shopify; un valore compilato resta validato (D-226). Il simulatore
  prova il caso con l'opzione «Account aziendale (B2B)».
- Il comando `/usage` del Control Center ordina gli store che hanno concesso
  l'accesso agli ordini per numero di ordini degli ultimi 60 giorni con Codice
  Fiscale o PEC, senza leggerne i valori (D-225).
- La Privacy Policy descrive il conteggio e la sua finalità.

A new "Optional fields in B2B checkouts" option on the Rules page makes the
required tax code and PEC optional for customers who buy with a Shopify company
account; a value they enter is still validated. The simulator can preview it.
The Privacy Policy now describes how CF Ready counts, for stores that granted
order access, the orders from the last 60 days that contain a Codice Fiscale or
PEC, without reading their values.

## 2.9.2 — in preparazione

- Il title delle home italiana e inglese nomina Shopify.
- La Guida su Indirizzo 2 indica i percorsi dell'Admin Shopify per la riga
  dell'indirizzo e per l'etichetta, con frasi più brevi.
- La Guida inglese sui campi fiscali è centrata sulla ricerca «Italian tax code».
- Le Guide sulla PEC mostrano esempi di indirizzi accettati e respinti dal
  controllo formale; le Guide sull'ordine spiegano export CSV e campi letti dalle
  app collegate.
- Il deploy del sito minifica CSS e JavaScript.

Home titles now mention Shopify. The Address 2 guide gives the Shopify admin
paths for the address line and its label, the English tax fields guide targets
"Italian tax code", the PEC guides show accepted and rejected addresses, the
order guides cover the CSV export and the fields read by connected apps, and the
site deploy minifies CSS and JavaScript.

## 2.9.1 — in preparazione

- Strumenti: Node 26.13.1, Vitest 5.1.0, Stryker 10.1.1, GraphQL Codegen 8,
  CLI `cf` 1.0.0-beta.31 e plugin Vite Cloudflare 2.0.0-beta.v.16.
- Librerie Shopify aggiornate alle ultime patch, dipendenze transitive
  aggiornate e compatibility date del Worker al 10 novembre 2026, senza
  cambiamenti per i merchant.

Tooling: Node 26.13.1, Vitest 5.1.0, Stryker 10.1.1, GraphQL Codegen 8, `cf`
CLI 1.0.0-beta.31 and Cloudflare Vite plugin 2.0.0-beta.v.16. Shopify libraries
updated to their latest patches, transitive dependencies refreshed and Worker
compatibility date moved to 10 November 2026, with no merchant-facing change.

## 2.9.0 — 12 novembre 2026

- Cinque Guide nuove sul sito, in italiano e in inglese: metodi per raccogliere
  il Codice Fiscale, dove trovarlo nell'ordine, PEC per i clienti azienda,
  ordini senza spedizione, codici numerici e omocodie rifiutati da Shopify.
- Le quattro Guide esistenti sono più complete, con passaggi, casi limite,
  domande frequenti e data di aggiornamento.
- Dati strutturati per l'app, le Guide e le domande frequenti; sitemap con data
  di modifica; `llms.txt` aggiornato.
- Il deploy del sito avvisa IndexNow, così Bing riceve subito le pagine nuove.

Five new bilingual guides and four expanded ones, structured data for the app,
guides and FAQs, sitemap modification dates and IndexNow notification after each
site deploy.

## 2.8.3 — 11 novembre 2026

- Worker e Function leggono soltanto la configurazione della Validation allo
  schema 3: nessuno store attivo usa più lo schema 2.
- La configurazione non scrive più la proprietà storica `errorDisplay`, che la
  Function ignorava già.
- Nessun effetto visibile per i merchant.

Worker and Function now read only schema 3 of the Validation configuration, and
the unused `errorDisplay` property is no longer written. Merchants see no change.

## 2.8.2 — 11 novembre 2026

- Nell'Admin Shopify la validazione si chiama «CF Ready – Codice Fiscale e PEC»,
  in italiano e in inglese.
- Con molti store il controllo periodico degli abbonamenti ne rilegge più di
  uno per giro, così nessuno resta senza verifica oltre le 48 ore.
- Il rinnovo automatico del token non riattiva più uno store disinstallato
  nello stesso istante.
- Pulizia interna: codice e indici inutilizzati, letture più leggere.

In the Shopify admin the validation is now named “CF Ready – Codice Fiscale and
PEC”. Periodic billing checks scale with the number of stores, and a token
renewal no longer reactivates a store uninstalled at the same moment.

## 2.8.1 — 11 novembre 2026

- La chiusura del check-in, la recensione già lasciata e la data di attivazione
  restano valide anche dopo dodici mesi, quando la telemetria scade.
- Dopo «Rileggi i campi da Shopify» il salvataggio delle regole usa le etichette
  appena rilette e non segnala più un conflitto.
- La card di check-in resta chiusa anche se la chiudi mentre CF Ready sta ancora
  verificando lo stato con Shopify.
- Le FAQ citano i controlli con i nomi che hanno nella pagina Regole; in inglese
  le date usano ovunque lo stesso formato.
- I link alle impostazioni del checkout restano dentro l'Admin Shopify.
- Notifiche owner: una sola notifica per reinstallazione, disinstallazioni senza
  stato già azzerato, niente più avvisi di progresso verso l'obiettivo BFS.
- Un webhook di aggiornamento permessi senza elenco non modifica la sessione.

Check-in dismissal, a completed review and the activation date now persist
beyond the twelve-month telemetry retention. Saving rules after “Read fields
again from Shopify” uses the labels just read. FAQs name the controls as shown
on the Rules page, and English dates use one format everywhere.

## 2.8.0 — 10 novembre 2026

- Si chiude il prezzo di lancio: chi avvia la prova da questa versione vede
  €3,99 al mese o €39,90 all'anno. Chi ha già una prova o un piano al prezzo di
  lancio lo mantiene.
- Il pagamento unico si ottiene su richiesta: lo store con un'offerta vede il
  prezzo concordato, gli altri possono chiederla al supporto dalla pagina piani
  con un'email già compilata.
- Nel Control Center il comando `/lifetime` assegna o revoca l'offerta.

The launch price ends: stores starting the trial from this version see €3.99
per month or €39.90 per year, while existing launch-price trials and plans keep
it. The one-time payment is now available on request: a store with an offer sees
the agreed price, the others can request it from the plans page.

## 2.7.3 — 8 novembre 2026

- Attivando CF Ready dall'onboarding vengono uniformati anche gli ordini degli
  ultimi 60 giorni, come già avviene dalla Home.
- Con Validation duplicate CF Ready non modifica gli ordini finché il duplicato
  non è risolto.
- Riorganizzazione interna del codice.

Activating CF Ready from onboarding now also normalizes orders from the last 60
days, as it already did from Home. With duplicate Validations, CF Ready leaves
orders untouched until the duplicate is resolved. Internal code reorganization.

## 2.7.2 — 6 novembre 2026

- L'opzione per uniformare Codice Fiscale e PEC negli ordini è disponibile a
  tutti i merchant, dopo l'approvazione Shopify dell'accesso ai dati protetti.
  Ogni merchant può attivarla dalla pagina Regole concedendo i permessi ordini.

The option to normalize tax codes and PEC addresses in orders is now available
to all merchants following Shopify's protected customer data approval. Each
merchant can enable it from Rules and grant the optional order permissions.

## 2.7.1 — 6 novembre 2026

- Dal 6 novembre 2026 il campo Codice Fiscale di Shopify rifiuta da sé i codici
  numerici a 11 cifre e quelli con omocodia, prima del controllo di CF Ready.
  CF Ready continua ad accettarli; il simulatore ora avvisa quando un codice
  valido verrebbe rifiutato da Shopify, e FAQ, sito e guide descrivono il
  limite. Il problema è stato segnalato a Shopify.

Since 6 November 2026, Shopify’s own tax code field rejects 11-digit numeric
codes and codes with omocodia before CF Ready checks them. CF Ready still
accepts them; the simulator now warns when Shopify would reject a valid code,
and the FAQ, website and guides describe the limitation. The issue has been
reported to Shopify.

## 2.7.0 — 5 novembre 2026

- Nuova opzione nella pagina Regole: “Salva negli ordini il Codice Fiscale in
  maiuscolo e la PEC in minuscolo”. Dopo ogni ordine CF Ready salva il Codice Fiscale in maiuscolo e la
  PEC in minuscolo, senza spazi esterni, per i campi gestiti con valori validi, e
  corregge anche gli ordini degli ultimi 60 giorni. L'accesso agli ordini è
  facoltativo e viene chiesto solo all'attivazione.
- Termini e Privacy Policy descrivono l'opzione per gli ordini: CF Ready legge
  e riscrive Codice Fiscale e PEC solo se il merchant la attiva, senza
  conservarli.
- Strumenti: Shopify CLI 5.0.1, Node 26.13.0, npm 12.2.2, dipendenze aggiornate
  e scansione di sicurezza Shopify deterministica in CI, senza cambiamenti per i
  merchant.

New option on the Checkout rules page: “In orders, save the tax code in uppercase and the PEC in lowercase”.
After each order, CF Ready saves the Italian tax code in uppercase and the PEC in
lowercase, without leading or trailing spaces, for managed fields with valid
values, and also corrects orders from the last 60 days. Access to orders is
optional and requested only when the option is turned on.

Terms and Privacy Policy describe the order option: CF Ready reads and rewrites
the tax code and PEC only if the merchant turns it on, without storing them.

Tooling: Shopify CLI 5.0.1, Node 26.13.0, npm 12.2.2, updated dependencies and
the deterministic Shopify security scan in CI, with no merchant-facing change.

## 2.6.5 — 3 novembre 2026

- Nessun cambiamento per i merchant: l'app Development rifiuta gli store fuori
  dalla lista ammessa già al salvataggio della sessione, così ripetere la stessa
  richiesta di installazione non lascia più una sessione attiva.

No merchant-facing change: the Development app now refuses stores outside its
allow-list when the session is stored, so replaying the same install request no
longer leaves an active session.

## 2.6.4 — 3 novembre 2026

- Nessun cambiamento per i merchant: manutenzione dei metadati del repository.

No merchant-facing change: repository metadata maintenance.

## 2.6.3 — 2 novembre 2026

- Nessun cambiamento per i merchant: i commenti del codice rimandano ai nuovi
  documenti di tema invece che alle sezioni del Master Plan archiviato.

No merchant-facing change: code comments now point to the new topic documents
instead of the archived Master Plan sections.

## 2.6.2 — 30 ottobre 2026

- In “Messaggi al cliente” annullare le modifiche toglie anche gli errori del
  salvataggio rifiutato, come “Il messaggio non può restare vuoto”, invece di
  lasciarli sotto il testo ripristinato.

In “Customer messages”, discarding changes also clears the errors of a rejected
save, such as an empty message, instead of leaving them under the restored text.

## 2.6.1 — 30 ottobre 2026

- “Gestisci piano” preseleziona il piano attuale e consente di scegliere un’altra
  opzione prima di confermare dal footer del dialogo. Annulla, X ed Escape
  scartano la scelta; l’addebito richiede sempre l’approvazione su Shopify.

“Manage plan” preselects the current plan and lets merchants choose another
option before confirming in the dialog footer. Cancel, X and Escape discard
the selection; charges still require approval on Shopify.

- Il Control Center registra la verifica manuale delle conversioni con una
  ricevuta distinta dai dati Shopify, conservando la prova e risolvendo gli
  incidenti senza attendere il payout o emettere nuovi rimborsi.

- La riconciliazione delle conversioni conserva la finestra storica fino
  all'osservazione della vendita e della rettifica: un controllo senza risultati
  non esclude più rettifiche precedenti agli ultimi sette giorni. Le conversioni
  storiche restano da verificare e non generano nuovi rimborsi.

## 2.6.0 — 30 ottobre 2026

- Una reinstallazione riparte dall'onboarding: la disinstallazione azzera
  onboarding, gestione delle etichette, scelte sul campo Interno e ultimo errore,
  così il salvataggio delle regole non chiede più permessi già revocati da Shopify.
- Criteri Built for Shopify (D-201): errori in rosso, “Possibile doppione” in
  giallo, onboarding dalla Guida in una finestra, campo Interno salvato con la
  barra di salvataggio, azione principale evidente nella verifica manuale, niente
  banner “modifiche non salvate”, in Home data di attivazione e ultima conferma
  Shopify, piano gestito da “Gestisci piano” per chi ha un abbonamento e motivo
  accanto all'attivazione non disponibile.
- Le notifiche billing all'owner non si fermano più quando una charge viene
  creata e mai approvata.
- Il pulsante Assistenza non copre più l'ultimo contenuto della pagina, anche su
  desktop; in Messaggi al cliente il campo d'esempio ha la larghezza di un campo
  del checkout; testi inglesi corretti.

Reinstalling now starts again from onboarding: uninstalling resets onboarding,
label management, second address line choices and the last error, so saving
rules no longer asks for permissions Shopify already revoked. Errors are shown
in red, a possible duplicate label is a warning, onboarding opens from the Guide
in a window, the second address line setting is saved with the save bar, the
next step stands out in manual verification and the unsaved-changes banner is
gone. The home page shows when validation was turned on and last confirmed by
Shopify, subscribers manage their plan from “Manage plan”, and an unavailable
activation explains why. Owner billing notifications no longer stop on charges
that were never approved. The Support button no longer covers the last page
content, the example field in Customer messages is as wide as a checkout field,
and English texts are corrected.

## 2.5.16 — 29 ottobre 2026

- La Privacy Policy indica per categoria i fornitori diversi da Shopify (D-200),
  descrive le notifiche operative in forma generica e dichiara nome dello store,
  valute e metriche di prestazione dell'app con la loro conservazione.
- Privacy e Termini usano `supporto@cfready.it`; l'articolo 3 dei Termini in
  inglese segue il testo italiano.
- I dati strutturati della home non collegano più il profilo partner Shopify.

The Privacy Policy lists providers other than Shopify by category, describes
operational notifications generically and declares store name, currencies and
app performance metrics with their retention. Privacy and Terms use
`supporto@cfready.it`, and article 3 of the English Terms follows the Italian
text. The homepage structured data no longer links the Shopify partner profile.

## 2.5.15 — 28 ottobre 2026

- La Home non si sposta più quando Shopify conferma uno stato diverso da quello
  salvato (D-199). L'avviso presente all'apertura resta al suo posto e dice
  quando il problema è risolto; un problema emerso dopo l'apertura compare nella
  card della Validation. Check-in e avviso della prova compaiono solo se c'erano
  all'apertura, e il check-in si chiude subito al clic.
- Se Shopify non risponde sul billing, la Home mostra il piano già noto accanto
  all'avviso invece di passare a "nessun piano".
- Il monitoraggio Web Vitals registra quale area della pagina produce lo
  spostamento CLS più ampio e `report:performance` lo riepiloga per rotta.

The Home no longer shifts when Shopify confirms a state that differs from the
saved one. A notice shown on opening stays in place and says when the issue is
resolved; an issue found after opening appears in the Validation card. The
check-in and trial notices appear only if they were there on opening, and the
check-in closes as soon as it is clicked. If Shopify billing cannot be read,
the Home keeps the known plan next to the notice. Web Vitals monitoring now
records which area of the page causes the largest CLS shift.

## 2.5.14 — 27 ottobre 2026

- Assistenza, FAQ, privacy, policy di sicurezza e messaggio di check-in nell’app
  descrivono chi risponde e chi accede ai dati in forma impersonale o come
  Temisfera, senza riferimenti a una singola persona.

Support, FAQ, privacy, security policy and the in-app check-in message describe
who replies and who can access data impersonally or as Temisfera, without
referring to a single person.

## 2.5.13 — 27 ottobre 2026

- Privacy e Termini in italiano e inglese riportano solo Temisfera. Il deploy
  non inserisce più il nome personale; autore e modelli di comunicazione sono
  allineati allo stesso riferimento.

Italian and English privacy policies and terms now refer only to Temisfera.
Deployment no longer inserts a personal name; author metadata and communication
templates use the same reference.

## 2.5.12 — 28 ottobre 2026

- `@shopify/shopify-app-react-router` passa alla 4.0.0 e React Router alla 8.5.0.
  La 4.0 carica Polaris 2 come predefinito; CF Ready imposta già `polaris-2.js`
  in modo esplicito nello script e nel preload, quindi l'interfaccia non cambia.

`@shopify/shopify-app-react-router` moves to 4.0.0 and React Router to 8.5.0.
Version 4.0 loads Polaris 2 by default; CF Ready already sets `polaris-2.js`
explicitly in the script and the preload, so the interface does not change.

## 2.5.11 — 25 ottobre 2026

- Il testo del pagamento unico cita la fine della prova solo mentre la prova è in
  corso; a prova scaduta o da un abbonamento indica soltanto addebito e rinnovi.

The one-time payment copy mentions the trial ending only while the trial is
running; after the trial or from a subscription it states only charge and renewals.

## 2.5.10 — 25 ottobre 2026

- La scelta del piano ha testi più brevi: titolo «Scegli il piano», primo
  addebito a fine prova, rinnovo mensile e annuale, bottone «Disdici il rinnovo».
- La modalità senza rinnovi si chiama «Pagamento unico» nell'app, nel sito, nei
  Termini e nel listing (D-070).

Plan selection uses shorter copy: "Choose your plan", first charge after the
trial, monthly and annual renewal wording. The no-renewal option is called
"One-time payment" in the app, site, Terms and listing (D-070).

## 2.5.9 — 24 ottobre 2026

- Function e simulatore condividono le decisioni su Paese, campi assenti e
  obbligatorietà della PEC aziendale; i test confrontano gli esiti sui medesimi input.
- Regole e Messaggi separano la gestione delle bozze dal rendering, conservando
  salvataggio, conflitti e ripristino. Il confronto degli slot delle etichette è unico.
- Owner Control separa formattazione Telegram e pannelli commerciali, mantiene
  nel modello la regola di chiusura delle conversioni e verifica nei test contenuti
  e azioni dei pannelli. Nessuna modifica ai contratti persistiti o alle regole checkout.

The Function and simulator share country, absent-field and company PEC decisions,
with tests comparing their outcomes for the same inputs. Rules and Messages keep
draft handling separate from rendering, and checkout labels share one slot identity
comparison. Owner Control separates Telegram formatting and commercial panels,
keeps conversion eligibility in the model, and tests panel contents and actions.
Persisted contracts and checkout rules are unchanged.

## 2.5.8 — 23 ottobre 2026

- `zod` passa alla 4.6.6 per l'avviso GHSA-mrhx-c7xc-m3w5. Lo usano soltanto gli
  strumenti di sviluppo e build; app, Worker e Function restano invariati.

`zod` moves to 4.6.6 for advisory GHSA-mrhx-c7xc-m3w5. Only development and build
tools use it; the app, Worker and Function are unchanged.

## 2.5.7 — 23 ottobre 2026

- Polaris passa dalla release candidate al canale stabile 2.x, condiviso fra
  script e preload Shopify, con tipi TypeScript 2.0.0.
- Assistenza resta sopra Sidekick e la barra mobile dell'Admin e usa il font
  del nuovo Admin; le etichette del checkout mostrano uno spinner durante il
  primo caricamento.
- Una nuova FAQ, nell'app e sul sito, spiega come togliere «(opzionale)»
  dall'etichetta del Codice Fiscale obbligatorio, in automatico o a mano.
- Un piano mensile o annuale scelto dopo aver disdetto o cambiato un piano
  approvato durante la prova riceve i giorni di prova residui, e la Home mostra
  la data corretta del primo addebito. Prima la nuova sottoscrizione partiva
  senza prova e veniva addebitata subito.

Polaris moves from the release candidate to the stable 2.x channel, shared by
the script and Shopify preload, with TypeScript types 2.0.0.
Support stays above Sidekick and the mobile admin bar and uses the new admin
font. Checkout labels show a spinner while they first load.
A new FAQ, in the app and on the site, explains how to remove "(optional)"
from the required Codice Fiscale label, automatically or manually.
A monthly or annual plan chosen after cancelling or changing a plan approved
during the trial now keeps the remaining trial days, and Home shows the correct
first charge date. Previously the new subscription started without a trial and
was charged immediately.

## 2.5.6 — 23 ottobre 2026

- semplificati i testi di Home, Messaggi, configurazione iniziale e sito in
  italiano e inglese. L'editor mostra l'anteprima principale su desktop e gli
  esempi accanto ai campi su schermi stretti, senza duplicarli; disponibilità
  e limiti restano nei rispettivi punti.
- su mobile Assistenza usa un pulsante compatto con nome accessibile e spazio
  per le ultime azioni; i messaggi non previsti dalle regole sono indicati
  vicino agli editor, al posto del riepilogo in fondo alla pagina.

Home, customer messages, onboarding and website copy is simpler in Italian and
English. The editor shows the main preview on desktop and examples beside each
field on narrow screens, without displaying both. Availability and preview limits
remain in their respective places.
On mobile, support uses a compact accessible button with room to scroll the last
actions clear of it. Messages not used by the current rules are identified beside
their editors instead of in a summary at the bottom.

## 2.5.5 — 22 ottobre 2026

- il cambio viene letto dall'API JSON Frankfurter, verificata nel runtime
  Workers, al posto del feed XML BCE. I redirect restano rifiutati tramite
  gestione manuale, compatibile con Workers. Rimossi i riferimenti tecnici
  dalla vista Telegram; le rettifiche nulle restano visibili come zero.

Exchange rates now use the Frankfurter JSON API, verified in the Workers runtime,
instead of the ECB XML feed. Manual redirect handling rejects redirects without
unsupported runtime options. Telegram hides technical rate details and displays
zero adjustments even when a rate is unavailable.

## 2.5.4 — 22 ottobre 2026

- la vista billing Telegram aggiunge la stima della commissione Hyperwallet
  dello 0,5% direttamente nei netti MRR/ARR e converte i netti cumulati USD
  in EUR con il cambio giornaliero BCE, senza aggiungere righe alla vista.

Telegram billing estimates the 0.5% Hyperwallet fee in net MRR/ARR and converts
cumulative USD net amounts to EUR using the daily ECB reference rate, without
adding rows. Gross amounts and Shopify fees retain their original currency.

## 2.5.3 — 22 ottobre 2026

- riordinate evidenze, audit, test owner, componenti UI e moduli webhook in
  cartelle dedicate, aggiornando import, collegamenti e percorsi dei controlli;
  rimossi il pacchetto ZIP duplicato della listing e i file di scaffolding superflui.

Evidence, audits, owner tests, UI components and webhook modules now live in
dedicated folders, with imports, links and verification paths updated. The duplicate
listing ZIP and obsolete scaffolding files have been removed.

## 2.5.2 — 20 ottobre 2026

- gli aggiornamenti ordinari delle dipendenze attendono almeno sette giorni
  dalla pubblicazione, tramite Dependabot per npm e GitHub Actions e tramite
  la configurazione npm locale. Le vulnerabilità note si correggono senza
  attendere, con un'eccezione npm temporanea limitata al pacchetto necessario.
- la Home accetta richieste di navigazione e apertura dei piani soltanto dalla
  finestra onboarding aperta, verificando anche la finestra mittente oltre
  all'origine e al contenuto del messaggio.

Routine dependency updates wait at least seven days after publication, through
Dependabot for npm and GitHub Actions and through the local npm configuration.
Known vulnerabilities are fixed promptly, using a temporary npm exception limited
to the affected package when needed.

The Home page accepts navigation and plan comparison requests only from the open
onboarding window, checking the sender window as well as the message origin and
content.

## 2.5.1 — 20 ottobre 2026

- al momento del pagamento il checkout mostra in alto anche la causa del blocco,
  con lo stesso messaggio del campo Codice Fiscale o PEC (D-193). Dopo un
  pagamento esterno come PayPal Shopify mostrava in alto soltanto un avviso
  generico e il messaggio di CF Ready restava visibile solo scorrendo.

When the customer pays, checkout also shows the reason for the block at the top,
with the same message as the tax code or PEC field. After an external payment such
as PayPal, Shopify only showed a generic notice at the top and the CF Ready message
was visible only by scrolling.

## 2.5.0 — 20 ottobre 2026

- Regole checkout aggiunge, sotto le etichette, l'opzione “Blocca anche quando
  Shopify non mostra il campo”, disattivata di default (D-192). Con fatturazione
  italiana e senza Paese di consegna, come per servizi digitali, ritiro o il
  percorso PayPal, un Codice Fiscale o una PEC obbligatori che non arrivano alla
  Function bloccano l'ordine con il messaggio di campo obbligatorio. Simulatore,
  Home, guida e condizioni d'uso descrivono il nuovo comportamento.
- le notifiche billing dell'owner saltano le transizioni senza un piano da
  segnalare, come una richiesta mai attivata su un conto già scaduto, invece di
  fermare il ciclo a ogni esecuzione; gli eventi successivi tornano a essere
  notificati.

Checkout rules adds, below the labels, the option “Block even when Shopify does
not show the field”, off by default. With an Italian billing address and no
delivery country, as with digital services, pickup or the PayPal flow, a required
tax code or PEC that does not reach the Function blocks the order with the
required-field message. Owner billing notifications skip transitions with no plan
to report, such as a never-activated request on an already expired account,
instead of stopping the cycle on every run; later events are notified again.

## 2.4.5 — 19 ottobre 2026

- la disdetta senza proratazione conserva l'accesso fino alla scadenza verificata
  prima della cancellazione, anche quando Shopify restituisce una fine periodo
  nulla; una nuova richiesta di piano in attesa, rifiutata o scaduta non
  interrompe il periodo residuo, e la riconciliazione ripristina i conti già
  sospesi per errore.

Cancellation without proration preserves access until the previously verified
period end when Shopify returns a null period end. A new plan request that is
pending, declined or expired does not interrupt the remaining access period, and
reconciliation restores accounts that were suspended by mistake.

## 2.4.4 — 19 ottobre 2026

- aggiornati React, toolchain Node/npm, CLI Shopify e Cloudflare, strumenti di
  test e analisi e dipendenze transitive compatibili; versioni allineate nei
  workflow e nel workspace della Validation Function;
- le migrazioni D1 locali usano ora `cf`, che dalla beta.18 termina correttamente.

Updated React, the Node/npm toolchain, Shopify and Cloudflare CLIs, testing
and analysis tools, and compatible transitive dependencies, with matching
versions in workflows and the Validation Function workspace. Local D1 migrations
now use `cf`, whose beta.18 exits correctly.

## 2.4.3 — 16 ottobre 2026

- il poll finanziario prosegue sulle transazioni abbinabili quando Shopify
  restituisce una voce con charge o store nullo, senza forzare riconciliazioni
  né chiudere conversioni da verificare.

Financial polling continues past transactions with a null charge or shop,
without forcing matches or closing conversions awaiting review.

## 2.4.2 — 16 ottobre 2026

- Knip e actionlint bloccano i gate locali e la CI su codice inutilizzato ed
  errori nei workflow; versioni fissate ed eccezioni documentate.

Knip and actionlint now block local checks and CI on unused code and workflow errors.

## 2.4.1 — 14 ottobre 2026

- il menu comandi del bot owner si riallinea da solo ogni ora all'elenco del
  codice, senza eseguire a mano lo script Telegram dopo un deploy (D-190).

The owner bot command menu now realigns itself hourly with the code.

## 2.4.0 — 14 ottobre 2026

- le disinstallazioni separano merchant e store di review Shopify o interni, con
  un criterio dedotto dalle review osservate: nomi `app-review-*`,
  `appstoretest*`, `apdev*`, `REDACTED`, store interni noti e store di sviluppo.
- la nuova vista Telegram `/uninstalls` elenca dal vivo, senza salvarli, nome,
  dominio, data e motivo delle disinstallazioni Partner, e riassume lo storico
  anonimo locale: stato commerciale, durata, Validation e onboarding (D-189).

Uninstalls now separate merchants from Shopify review and internal stores. A
new Telegram view lists Partner uninstalls live and summarizes an anonymous
local history.

## 2.3.0 — 14 ottobre 2026

- la vista billing del Control Center Telegram raggruppa gli store in paganti,
  in prova o omaggio e senza piano, mostra MRR e ARR con il netto sulla stessa
  riga, dichiara i piani esclusi dal run-rate, evidenzia le anomalie di
  riconciliazione e aggiunge le scorciatoie verso store paganti e trial.
- il totale delle disinstallazioni combina gli eventi Partner dal lancio con un
  contatore aggregato D1 che sopravvive a `shop/redact` (D-188).
- le raccolte coverage instrumentate hanno timeout per test più ampi, così la
  pubblicazione locale non fallisce per il solo carico della macchina.
- ogni vista ha il pulsante «📋 Copia», che invia lo stesso contenuto come testo
  preformattato copiabile per intero. Nessun cambiamento merchant.

The Telegram billing view groups stores, shows net run-rate inline, flags
reconciliation issues and reports total uninstalls. Every view can be copied as
plain text.

## 2.2.16 — 14 ottobre 2026

- Home, Guida e Messaggi mostrano le due colonne fin dal primo paint: con
  Polaris 2 la colonna laterale compariva dopo il contenuto e lo restringeva,
  spostando la pagina (CLS fino a 0,33 in laboratorio, p75 della Home sopra 0,1
  in Production). Un componente condiviso fissa la griglia con un segnaposto
  vuoto e lascia la colonna vera dopo il contenuto, dove Polaris la mostra su
  schermo stretto.

Home, Guide and Messages now lay out both columns from the first paint. With
Polaris 2 the sidebar appeared after the content and narrowed it, shifting the
page.

## 2.2.15 — 13 ottobre 2026

- la pulizia elenca le directory ignorate in forma compatta, evitando il limite
  del buffer con `node_modules`; i file ignorati non generati restano protetti.
- il riallineamento `develop` al merge Production riusa la CI della PR
  Development solo dopo aver verificato la promozione GitHub, il secondo parent
  e l'identità del tree, senza ripetere la suite sullo stesso contenuto.

Cleanup uses compact ignored-directory listings. Reconciliation reuses verified
Development checks through the recorded Production merge, with identical trees.

## 2.2.14 — 13 ottobre 2026

- pubblicazione proporzionata per superficie: riuso della CI dopo squash con
  tree identico e prove complete, raccolte coverage parallele con provenienza,
  verifica locale unica, ripresa Production senza collisioni Shopify, attesa
  adattiva, ricevute del ciclo e pulizia dei checkout temporanei (D-187).
  Le soglie dei gate restano invariate; cambia il perimetro applicabile alle
  sole modifiche di metadati e tooling operativo. Nessun cambiamento merchant.

Publication checks follow the changed surface, reuse verified identical trees,
collect coverage in parallel and resume partial deployments with coordinated
rollback. Runtime coverage thresholds and fresh provider readback remain required.

## 2.2.13 — 13 ottobre 2026

- la configurazione dell'app non dichiara più la sezione `[events]` vuota:
  Shopify CLI 4.9 la tratta come rimozione da confermare e bloccava il deploy;
  un solo deploy per ambiente ha rimosso il modulo con `--allow-deletes`, poi
  tolto dai workflow (D-186).

The app configuration no longer declares an empty Events section; no change
for merchants or the checkout.

## 2.2.12 — 13 ottobre 2026

- aggiorna le dipendenze all'ultima versione disponibile: librerie Shopify
  (`@shopify/shopify-api` 15.0.1, `shopify-app-react-router` 3.0.2,
  `shopify-app-session-storage` 7.0.1, CLI 4.9.3 anche nei workflow), Vite
  8.3.4, Playwright 1.64, Wrangler 4.150, `@cloudflare/vitest-plugin` 1.4.1,
  oxfmt 0.73, oxlint 1.88, React Doctor 0.9.18, `@shopify/polaris-types`
  2.0.0-rc.3 e gli override `@graphql-tools/utils` 12.0.4 e `graphql-config`
  5.1.8; sostituisce la PR Dependabot #694;
- Vitest resta alla 5.0.3: la 5.0.4 rompe la cache dei moduli nel pool Workers
  e Dependabot la salta;
- Dependabot aggiorna `shopify-app-react-router` fuori dal gruppo minor e
  patch, perché la sua `packageExtension` richiede un aggiornamento manuale;
- lo schema Function API `2026-10` resta invariato con la CLI aggiornata.

Dependencies are updated to their latest working releases; no change for
merchants or the checkout.

## 2.2.11 — 13 ottobre 2026

- toglie i consumer delle code webhook temporanee `-eu`, ormai vuote: il Worker
  consuma soltanto `cf-ready-webhooks-dev` e `cf-ready-webhooks-prod` con le
  rispettive failure queue (D-184).

Only the original webhook queue names remain in use; no change for merchants
or the checkout.

## 2.2.10 — 13 ottobre 2026

- le code webhook e il D1 di Development tornano ai nomi senza suffisso,
  `cf-ready-webhooks-dev`, `cf-ready-webhooks-prod` e `cf-ready-db-dev`,
  sempre nella jurisdiction `eu`; le code `-eu` restano consumate per questo
  rilascio, finché si svuotano (D-184, D-185).

Webhook queues and the Development database keep the EU jurisdiction under
their original names; no change for merchants or the checkout.

## 2.2.9 — 13 ottobre 2026

- il D1 di Development passa a `cf-ready-db-dev-eu`, nella jurisdiction `eu`
  come quello di Production; i preflight rifiutano un D1 fuori da `eu`
  (D-185);
- il runbook spiega come dismettere una coda, perché `cf deploy` non stacca i
  consumer tolti dalla configurazione.

The Development database now lives in Cloudflare's EU jurisdiction like
Production; no change for merchants or the checkout.

## 2.2.8 — 13 ottobre 2026

- toglie i consumer delle code webhook senza jurisdiction, ormai vuote: il
  Worker consuma soltanto `cf-ready-webhooks-dev-eu` e
  `cf-ready-webhooks-prod-eu` con le rispettive failure queue (D-184).

Only the EU webhook queues remain in use; no change for merchants or the
checkout.

## 2.2.7 — 13 ottobre 2026

- Regole ha la stessa larghezza complessiva di Home, Messaggi e Guida: senza
  colonna laterale `s-page` si fermava a 966 px contro 1088 px, e ora il
  contenitore, banner compresi, si allarga in modo simmetrico fino a quella
  misura; regole e simulatore restano affiancati al 50%.

The Checkout rules page now has the same overall width as the other pages.

## 2.2.6 — 13 ottobre 2026

- sposta le code webhook nella jurisdiction `eu` di Cloudflare Queues con i
  nomi `cf-ready-webhooks-dev-eu` e `cf-ready-webhooks-prod-eu`, ciascuna con la
  propria failure queue;
- il deploy Production crea le code mancanti con `--jurisdiction eu` e i
  preflight rifiutano code fuori da `eu`;
- le code precedenti restano consumate per questo rilascio, finché si svuotano
  (D-184);
- `shopify app dev` torna a usare URL del tunnel, chiave e scope di Shopify
  CLI: con la Vite plugin 2.0 il Worker locale riceveva quelli di
  Development;
- i singoli secret si impostano con `cf workers secrets update`, non più con
  Wrangler.

Webhook queues now live in Cloudflare's EU jurisdiction. Local development with
`shopify app dev` again uses the tunnel URL, API key and scopes from Shopify
CLI; single secrets are set with the `cf` CLI. No change for merchants or the
checkout.

## 2.2.5 — 12 ottobre 2026

- passa alla CLI Cloudflare `cf`: `cloudflare.config.ts` sostituisce
  `wrangler.json`, con le mode `dev` e `prod`, e una build senza mode viene
  rifiutata;
- build e deploy usano la Vite plugin 2.0 beta e la Build Output di `cf`;
  preflight, readback, migrazioni D1, rollback, code e report D1 passano a `cf`;
- Wrangler resta solo per log live, singoli secret, export e restore D1,
  migrazioni locali, oggetti R2 del backup e deploy Pages (D-183, ADR 0004).

Cloudflare tooling now runs on the `cf` CLI, with `cloudflare.config.ts` as the
single Workers configuration; no change for merchants or the checkout.

## 2.2.4 — 12 ottobre 2026

- riduce la CPU del ciclo owner: sincronizzazione finanziaria Partner, piani e
  progresso BFS e controllo prestazioni BFS girano una volta all'ora, in tick
  diversi;
- il replay Partner salta nome e snapshot dello store per gli eventi già
  notificati, e chiavi HMAC e formatter di valuta si riusano;
- Shopify e la riconciliazione billing si caricano solo quando c'è uno store da
  aggiornare.

The owner cycle now uses less CPU: Partner financial sync, BFS plan refresh and
BFS performance checks run hourly on separate ticks, replayed Partner events
skip store lookups, and Shopify modules load only when there is work to do.

## 2.2.3 — 11 ottobre 2026

- riduce i Cron Trigger da due a uno per ambiente: il tick delle :00 esegue la
  retention in un'invocazione separata, gli altri il ciclo owner;
- registra gli errori della retention e porta a 20 minuti la soglia
  dell'incidente Partner, anche in Dashboard e `/health`.

Each environment now uses a single Cron Trigger: the :00 tick runs data
retention in its own invocation and the others run the owner cycle. Retention
failures are recorded, and the Partner ingestion alert threshold is now
20 minutes.

## 2.2.2 — 11 ottobre 2026

- riduce di circa il 90% le righe D1 lette dal controllo prestazioni BFS del
  ciclo owner, calcolando soltanto i p75 globali di LCP, CLS e INP;
- limita il confronto delle regressioni alle due versioni più recenti e lascia
  le durate server al solo report CLI, con gli stessi valori di prima.

The BFS performance check in the owner cycle reads about 90% fewer D1 rows by
computing only the overall LCP, CLS and INP p75. Regression comparison covers
the two most recent versions, and server timings remain in the CLI report;
reported values are unchanged.

## 2.2.1 — 10 ottobre 2026

- integra in Performance e Dashboard Telegram la stima del progresso verso i
  50 store BFS, basata sui piani Shopify e distinta dal billing CF Ready;
- notifica ogni cinque store aggiuntivi e il raggiungimento di 50, con stato
  persistente per evitare duplicati e conteggi incompleti;
- segnala superamenti e rientri delle soglie BFS di LCP, CLS e INP sul p75
  degli ultimi 28 giorni, distinguendo i campioni preliminari;
- mantiene otto comandi nel menu Telegram, con Activity al posto di Help.

Telegram Performance and Dashboard show estimated progress toward 50 BFS
stores using Shopify plans independently of CF Ready billing. Persistent
notifications report every five additional stores and reaching 50. LCP, CLS
and INP alerts track threshold breaches and recovery using the 28-day p75,
with preliminary samples identified. The eight-command menu includes Activity
in place of Help, which remains available as a typed command.

## 2.2.0 — 10 ottobre 2026

- aggiunge al messaggio PEC non valida un suggerimento IT/EN sulla causa formale,
  identico nel checkout e nel simulatore, senza cambiare i formati accettati;
- adegua il lotto di rinnovo token all'arretrato, da 3 a 15 sessioni per ciclo,
  mantenendo al massimo 3 rinnovi contemporanei, e ne espone lo stato in `/health`;
- estende le coorti di attivazione con piani paganti non test, tempi e tassi
  di conversione e disinstallazioni successive all'attivazione. Le attivazioni
  dei piani non attestano incassi liquidati; i dati restano soggetti a retention.

Invalid PEC messages now include an Italian or English format hint, shared by
checkout and simulator. Accepted formats remain unchanged. Offline token refresh
batches adapt to the backlog from 3 to 15 sessions, with at most 3 concurrent
refreshes; `/health` exposes aggregate renewal status. Activation cohorts now
include non-test paid plans, conversion timings and rates, and uninstalls after
activation. Plan activation does not prove settled revenue; retention still applies.

## 2.1.6 — 10 ottobre 2026

- distingue errori di rete, timeout, HTTP e GraphQL nelle richieste Partner;
- ritenta gli errori transitori fino a tre tentativi, rispettando `Retry-After`,
  e identifica la fase del ciclo owner che fallisce;
- conserva il cursore degli eventi dopo un fallimento per recuperarli al ciclo
  successivo, senza registrare contenuti riservati delle risposte.

Partner requests distinguish network, timeout, HTTP and GraphQL failures.
Transient failures are retried up to three attempts while respecting
`Retry-After`. Owner cycle diagnostics identify the failing stage, and event
checkpoints remain unchanged after a failure so the next cycle can recover.

## 2.1.5 — 10 ottobre 2026

- distingue le etichette automatiche mai scritte dalle sincronizzazioni fallite,
  anche durante la riconciliazione periodica;
- richiede il confronto e la conferma per i nuovi slot automatici anche quando
  la gestione è già attiva, mostrando la scelta come «Da verificare».

Automatic labels that have never been written now require confirmation instead
of reporting a failed synchronization, including during periodic reconciliation.
New automatic slots require comparison and consent even when label management
is already active, and the interface presents them as needing review.

## 2.1.4 — 8 ottobre 2026

- aggiorna Vitest a 5.0.3 e il plugin di test Cloudflare a 1.4.0, con browser,
  coverage e benchmark allineati;
- applica durante l'installazione il backport della PR Stryker #6247 per
  selezionare correttamente i test annidati nei mutation test con Vitest 5.
- separa i casi visivi di etichette e messaggi per lingua e larghezza, così
  ognuno conserva il proprio budget di esecuzione anche con la coverage.

Vitest is upgraded to 5.0.3 with aligned browser, coverage and benchmarks.
The Cloudflare test plugin is upgraded to 1.4.0. Installation applies the
Stryker #6247 backport to select nested tests correctly with Vitest 5.
Visual label and message tests run separately for each language and width,
preserving the execution budget of each case under coverage.

## 2.1.3 — 8 ottobre 2026

- aggiorna i sei screenshot del listing App Store in italiano e inglese alla
  versione 2.x e riallinea la documentazione ai testi pubblicati;
- patch autorizzata per promuovere il materiale del listing già verificato,
  senza modifiche alle funzionalità dell'app.

The six App Store screenshots in Italian and English now reflect version 2.x,
and the listing documentation matches the published copy. This authorized patch
promotes the verified listing materials without changing app functionality.

## 2.1.2 — 8 ottobre 2026

- quando la configurazione si completa durante la visita, la guida in Home resta
  al suo posto con tutti i passi completati invece di sparire: la sua rimozione
  spostava l'intera pagina, con un CLS misurato fino a 0,6 su schermo stretto;
- i marchi CF Ready e l'icona della scheda restano in cache per un giorno, così
  l'app non li richiede a ogni apertura.

When setup is completed during a visit, the Home setup guide stays in place with
every step done instead of disappearing, which shifted the whole page. CF Ready
brand images and the tab icon are now cached for a day, so the app no longer
requests them on every load.

## 2.1.1 — 8 ottobre 2026

- il pulsante «Assistenza» usa lo stesso carattere senza grazie dell'app invece
  del carattere predefinito del browser;
- la chat occupa l'altezza disponibile, così su finestre basse il contenuto non
  resta schiacciato.

The «Support» button now uses the app's sans-serif typeface instead of the
browser's default font, and the chat uses the available height so its content
is no longer squeezed in short windows.

## 2.1.0 — 7 ottobre 2026

- aggiunge una chat di assistenza espandibile dal pulsante fisso in basso a destra
  su tutte le pagine dell’app, nei colori e con il marchio di CF Ready; il pannello conserva la conversazione quando viene ridotto;
- aggiorna Guida e FAQ, assistenza e informativa privacy in italiano e inglese;
- carica tawk.to alla prima apertura, senza inviare automaticamente dati Shopify
  o diagnostica; l’email precompilata resta disponibile.

An expandable support chat is available from the CF Ready branded button at the
bottom right of every app page. Minimizing keeps the conversation loaded. Help and FAQ, support and
privacy texts are updated in Italian and English. The chat loads on first opening
without automatically sending Shopify data or diagnostics; prefilled email remains available.

## 2.0.20 — 7 ottobre 2026

- la riconciliazione periodica rilegge anche le etichette checkout gestite, così
  un esito scritto da una versione precedente non resta tra gli errori aperti
  finché il merchant non riapre l'app.

The periodic reconciliation now also re-reads managed checkout labels, so an
outcome stored by an earlier version no longer stays among open store errors
until the merchant reopens the app.

## 2.0.19 — 7 ottobre 2026

- invia un solo messaggio Telegram aggiuntivo quando il feedback Partner della
  disinstallazione arriva dopo un avviso senza motivo o commento;
- gli avvisi locali indicano quando il motivo non è ancora disponibile;
- aggiorna GraphQL Tools alla versione corretta e rende stabile la fixture
  temporale del confronto prestazioni;
- riallinea lo spazio del banner della prova al rendering Polaris corrente.
- mantiene entro la colonna mobile le etichette del checkout più lunghe.

Late uninstall feedback from Shopify Partners now sends one separate Telegram
message when the original notice contained no feedback. Local notices explicitly
show when the reason is unavailable. GraphQL Tools uses a patched version,
performance comparison fixtures remain valid over time, and trial banner spacing
matches the current Polaris rendering. Long checkout labels remain within their
mobile column.

## 2.0.18 — 5 ottobre 2026

- nelle righe di stato impilate l'etichetta usa tutta la larghezza e non va
  più a capo a metà riga (NP-1);
- la FAQ sulla verifica manuale cita «Ultima lettura da Shopify» come la
  pagina Regole (NP-2);
- la tabella di «Campo Interno» intitola le colonne «Configurazione Shopify»
  e «Testo standard Shopify» e scrive «Già standard» quando il testo coincide
  (NP-3);
- in Messaggi l'esempio non dichiara la provenienza dell'etichetta finché la
  lettura da Shopify non è arrivata (NP-4);
- il riepilogo dei testi del checkout chiarisce che lo stato riguarda tutte
  le lingue, anche quando la tabella mostra solo quella selezionata;
- registra gli audit italiani di Production su Numisleo in Chrome e Safari,
  con tutte le schermate e i limiti delle verifiche.

Stacked status labels use the full width; the manual-check FAQ names “Last
read from Shopify” as shown in Rules; the Apartment field table labels its
columns “Shopify setting” and “Shopify standard text”; the message example
no longer states where the label comes from before Shopify answers. The checkout
text summary explicitly covers all languages, regardless of the selected table language.

## 2.0.17 — 4 ottobre 2026

- carica Polaris 2.0 release candidate in tutti gli ambienti, Production
  compresa; Polaris 1 resta disponibile come ritorno rapido.
  Promossa in Production su autorizzazione dell’owner.

Polaris 2.0 release candidate now loads in every environment, Production
included; Polaris 1 remains available as a quick fallback.

## 2.0.16 — 4 ottobre 2026

- impila etichetta e badge delle righe di stato fino a 400 px, così Home e
  riepilogo della configurazione non troncano i badge a 390 e 320 px (C-2);
- toglie la nota «Tutti i mercati usano questo testo» quando Shopify non
  conferma la configurazione di alcuni mercati, perché contraddiceva la
  richiesta di controllarli (C-3);
- registra nell’audit di Claude la verifica finale in Chrome degli stati
  ancora aperti;
- non avvia il deploy Development quando una PR unita cambia solo
  documentazione. Promossa in Production su autorizzazione dell’owner.

Status rows stack label and badge up to 400 px so badges are no longer
truncated on narrow screens. The “All markets use this text” note no longer
appears when Shopify cannot confirm some markets. Documentation-only
changes no longer trigger a Development deploy.

## 2.0.15 — 4 ottobre 2026

- corregge l’istruzione delle bozze non salvate in italiano e inglese:
  descrive come salvare o scartare le modifiche senza dipendere dai nomi
  dei pulsanti della barra Shopify;
- aggiorna l’audit di Claude con la verifica indipendente in Chrome,
  i difetti residui e i limiti delle prove live.
  Pubblicazione solo Development, senza promozione Production.

Unsaved draft guidance describes saving or discarding changes without
depending on Shopify’s button labels. The audit records current Chrome
evidence, remaining findings and live verification limits.

## 2.0.14 — 4 ottobre 2026

- usa tutta la larghezza della FAQ per le risposte, senza la fascia vuota
  introdotta dal limite di 70 caratteri;
- centra il link «Il controllo non compare?» tra i divisori dell’assistenza
  Polaris 2, mantenendo la spaziatura Polaris 1.
  Pubblicazione solo Development, senza promozione Production.

FAQ answers use the available card width. The diagnosis link is centred
between the support dividers in Polaris 2.

## 2.0.13 — 4 ottobre 2026

- allinea domande e risposte delle FAQ e limita la larghezza delle risposte;
- raccoglie la diagnosi in un riquadro con riepilogo, link distinti e icone
  informative; alleggerisce le azioni di assistenza;
- mostra badge nel riepilogo onboarding e mette l’azione principale per prima;
- spiega come lasciare una bozza aperta e corregge i testi inglesi dei piani e
  delle etichette. Pubblicazione solo Development, senza promozione Production.

FAQ answers are easier to read, diagnostics have a summary and distinct links,
and onboarding uses consistent status badges and action order. Unsaved drafts
show navigation guidance; English plan and setup headings are corrected.

## 2.0.12 — 4 ottobre 2026

- distingue gli esempi dei messaggi dai campi modificabili anche su mobile;
- raccoglie nota e anteprima nello stesso riquadro e rimuove il badge del
  messaggio selezionato;
- raggruppa i messaggi per disponibilità nelle regole, senza indicatori ripetuti,
  in italiano e inglese. Sidekick resta accettato per decisione dell'owner.
  Pubblicazione solo Development, senza promozione Production.

Customer message examples are clearer on mobile, keep their explanatory note
inside the preview, and group rule availability without repeated badges.

## 2.0.11 — 4 ottobre 2026

- sposta la procedura di verifica manuale delle etichette in una modale nativa,
  elimina gli stati ripetuti e allinea modalità, ultima lettura e azioni;
- distingue i gruppi del simulatore e spiega quando Shopify non mostra i
  campi gestiti, con testi italiani e inglesi;
- aggiorna i percorsi dell’Admin italiano a «Check-out» e mostra le
  conseguenze della disattivazione sotto la casella di gestione.
- rimuove dal passo 2 dell’onboarding l’intera sezione delle etichette,
  comprese anteprime, controllo guidato e richiesta dei permessi; la gestione
  resta in Regole checkout e il salvataggio conserva lo stato già configurato.
  Pubblicazione solo Development, senza promozione Production.

## 2.0.10 — 4 ottobre 2026

- rimuove la configurazione del campo «Interno» dal passo 2 dell’onboarding,
  mantenendola in Regole checkout;
- mostra al passo 3 soltanto i messaggi di errore previsti dalle regole scelte,
  con testi italiani e inglesi aggiornati e una spiegazione quando entrambi
  i campi sono non gestiti.
  Pubblicazione solo Development, senza promozione Production.

## 2.0.9 — 4 ottobre 2026

- nella Home mette sempre per primo il bottone principale e rende terziaria
  la disattivazione, colora di verde «Attiva» solo con almeno un campo
  configurato e dà a ogni «Prossimo passo» un testo e un'azione;
- durante la prova mostra la data soltanto nel banner;
- nella scelta del piano usa il nome come titolo e dà a ogni opzione una
  riga descrittiva. Pubblicazione solo Development, senza promozione
  Production.

## 2.0.8 — 4 ottobre 2026

- mostra gli esempi dei messaggi come campi nativi in sola lettura con
  l'errore in linea e il confronto delle etichette come tabella nativa;
- porta fuori dalla card i titoli dei passi dell'onboarding e della
  diagnosi, usa titoli nei gruppi del simulatore e badge neutri nel passo 3,
  con «Consigliato» nel tono del banner della prova;
- toglie ripetizioni in Regole, Messaggi e onboarding e raggruppa per
  vicinanza i risultati della diagnosi e le scelte del passo 2;
- completa l'audit grafico Polaris 2 con la verifica EN-3 e le correzioni.
  Pubblicazione solo Development, senza promozione Production.

## 2.0.7 — 4 ottobre 2026

- porta l'esito del simulatore in alto a destra nell'intestazione e toglie la
  nota sulle etichette e la spiegazione degli scenari, lasciando a «Prova uno
  scenario» l'etichetta nativa del campo;
- rimette il banner della prova nella Home subito dopo la card della
  validazione, equidistante dalla card e dal titolo successivo, con «Scegli
  un piano» nello slot nativo del banner;
- include l'audit grafico di Claude e le prove delle verifiche Development
  sulle versioni 2.0.5 e 2.0.6.
  Pubblicazione solo Development, senza promozione Production.

## 2.0.6 — 4 ottobre 2026

- affianca al 50% regole e simulatore in Regole e porta le etichette a tutta
  larghezza sotto, così simulatore e regole restano in vista insieme;
- dà al simulatore un unico fondo panna e il «Continua» verde bottiglia, unico
  accento di brand ammesso nell'app (brand A-19);
- toglie dalla Home il banner della prova in corso, ora con «Scegli un piano»
  nella sezione Piano, e compatta righe di stato, confronto delle etichette e
  aiuto del campo Interno, con un solo badge di stato per pannello.
  Pubblicazione solo Development, senza promozione Production.

## 2.0.5 — 4 ottobre 2026

- porta il simulatore di Regole nella colonna laterale nativa, così le quattro
  pagine condividono lo stesso impianto e il bordo sinistro non si sposta;
- unifica i disclosure su `details` con il chevron Polaris, il logo in due sole
  forme senza fondo panna e le righe etichetta-valore in un'unica griglia;
- rende neutri i badge di configurazione e possibilità, usa «» per tutte le
  citazioni italiane e un solo nome inglese per il Codice Fiscale.
  Pubblicazione solo Development, senza promozione Production.

## 2.0.4 — 3 ottobre 2026

- uniforma i titoli principali con la sezione FAQ nativa Polaris e completa
  il titolo inglese, conservando il comando globale anche a 390 px;
- distingue la scelta iniziale dei testi checkout dalle verifiche manuali
  effettivamente pendenti, con badge brevi in italiano e inglese;
- riduce il banner della prova nella Home e mette in risalto prezzi e
  periodicità, conservando condizioni commerciali e azioni esistenti.
  Pubblicazione solo Development, senza promozione Production.

## 2.0.3 — 3 ottobre 2026

- affida a Polaris le cornici dei pannelli etichette, i separatori FAQ e gli
  esempi dei messaggi, rimuovendo i fallback della vecchia palette;
- mantiene completi i badge a 390 px, semplifica i casi etichette e impedisce
  il taglio dei contenuti nelle griglie interne;
- allinea icona e testo informativo su mobile e presenta i messaggi come
  esempi, con nota bilingue sulla resa Shopify, anche nell'onboarding.
  Pubblicazione solo Development, senza promozione Production.

## 2.0.2 — 3 ottobre 2026

- consente l'installazione dell'app Development sui due soli store autorizzati,
  `cf-ready-dev` e `cf-ready-polaris-2`, per confrontare il vecchio Admin con
  la preview del nuovo design; conserva il rifiuto di tutti gli altri domini
  e vincola il preflight alla lista esatta. Pubblicazione solo Development.

## 2.0.1 — 3 ottobre 2026

- include gli errori di sincronizzazione delle etichette nei conteggi e nei
  controlli owner ed esclude gli abbonamenti di test dai negozi paganti;
- conserva l'ultima lettura Shopify anche quando la sincronizzazione è parziale
  e distingue le osservazioni D1 dalla verifica effettiva del checkout;
- aggiorna le prove M12 e lo stato dei requisiti Built for Shopify.

## 2.0.0 — 3 ottobre 2026

Milestone di design scelta dall'owner il 3 ottobre 2026, pubblicazione limitata
a Development senza promozione in Production.

- prepara Polaris 2.0 release candidate soltanto in Development, con tipi
  aggiornati e script allineato al preload Shopify anche nei build ottimizzati;
- lascia alla v2 fondo e spazi nativi e conserva il ripristino visivo della
  v1 in Production; verifica le schermate con entrambi i runtime in Chromium
  e WebKit, con fixture sintetiche. Upgrade riservato a Development.

## 1.15.24 — 3 ottobre 2026

- consente al browser di caricare il webmanifest del sito pubblico dallo stesso
  dominio, eliminando il blocco CSP senza ampliare le altre origini consentite.

## 1.15.23 — 3 ottobre 2026

- riduce le letture duplicate dopo il salvataggio di regole e messaggi usando
  il risultato verificato su Shopify e conserva la rilettura per gli esiti incompleti;
- dichiara la lingua dell'anteprima del checkout e rende bilingue la pagina 404;
- chiude il menu del sito quando il focus o un clic passano al contenuto;
- conserva la conferma manuale delle etichette quando una regola cambia e poi
  torna com'era: i mercati che ereditano una traduzione scritta da CF Ready non
  richiedono più una nuova verifica (R-H4 b, riprodotto su Numisleo);
- "Ultima lettura delle etichette da Shopify" mostra l'ultima lettura reale,
  anche quando restano verifiche manuali;
- "Salva" mostra il caricamento durante il salvataggio di regole e messaggi;
- l'anteprima dei messaggi dice sempre se il messaggio può comparire, così la
  sua altezza non cambia e i campi non si spostano;
- nell'onboarding avvicina i titoli di Codice Fiscale e PEC alle opzioni e, al
  passo 3, segnala i messaggi che non compaiono con le regole scelte;
- "Mostra le etichette" porta la sezione in cima e il riepilogo elenca le lingue
  in ordine fisso, italiano poi inglese.

## 1.15.22 — 3 ottobre 2026

- nel simulatore spiega il blocco dovuto a un campo obbligatorio che Shopify
  non mostra e indica come riprovare con il campo visibile;
- toglie l'indicatore di obbligatorietà nello scenario del simulatore quando
  le regole non si applicano;
- adatta l'altezza dei messaggi ai ritorni a capo e alla larghezza effettiva,
  rendendo leggibili anche testi lunghi senza spazi;
- affianca a ogni messaggio un'anteprima compatta nei layout stretti;
- mantiene visibile il titolo della diagnostica dopo il salto dalla Guida,
  anche sotto l'intestazione fissa dell'Admin;
- elimina il titolo FAQ duplicato nella struttura accessibile;
- distingue nell'onboarding le capacità della modalità Mista dalle verifiche
  manuali ancora da completare;
- con un errore runtime l'app mostra una pagina bilingue con "Ricarica la
  pagina" invece di quella predefinita di React Router, in inglese;
- in Home "Scegli un piano" porta alle offerte e vi sposta il focus; gli avvisi,
  come quelli delle etichette in Regole e il conflitto di configurazione, si
  portano in vista; la guida di configurazione dispone i quattro passi in 2 × 2
  e la data del primo addebito compare una volta;
- un errore salvato sulle etichette si presenta come "Controllo non completato"
  con la spiegazione, non come verifica manuale; scelte neutre con badge
  neutro, etichette del campo Interno tra virgolette e bottoni dei permessi
  affiancati;
- i messaggi di errore nominano i comandi reali ("Rileggi i campi da Shopify",
  "Aggiorna e verifica"), la procedura manuale cita tra virgolette le voci di
  Shopify e i riepiloghi non uniscono più frammenti con "·";
- in Home lo stato salvato resta a vista mentre Shopify conferma; "Verifica in
  corso…" compare solo se la conferma supera un secondo, senza lampi di colore;
- dalla Guida, il simulatore torna in vista anche dopo il caricamento delle
  etichette; la diagnosi mostra un solo orario di verifica;
- l'onboarding conserva il passo nell'URL e al passo 2 dà a Codice Fiscale e PEC
  lo stesso titolo del campo “Interno”;
- non mostra più "Stiamo verificando l'eventuale credito" per gli addebiti di
  test, né i prezzi di lancio a chi ha il pagamento unico;
- `npm audit` ammette eccezioni temporanee con scadenza (D-175): la prima
  copre fino al 31 ottobre 2026 l'avviso di `braces`, senza ancora una versione
  corretta e presente solo negli strumenti di build della Function.

## 1.15.21 — 2 ottobre 2026

- mostra il banner "Grazie per aver scelto CF Ready" solo dopo la conferma
  Shopify, evitando che compaia per un istante durante la ricarica degli store
  Development.

## 1.15.20 — 2 ottobre 2026

- sposta l'esito del simulatore del checkout subito sopra "Continua", così resta
  in vista mentre si compilano i campi (audit UI/UX R-S1);
- con dati da correggere, "Continua" nel simulatore porta in vista il primo
  campo in errore e gli dà il focus, invece di spostare il bottone sotto il
  puntatore (R-S2);
- in Messaggi al cliente dà un titolo alla card dei campi, spiega che
  l'anteprima segue il messaggio in modifica e su desktop affianca i campi di
  Codice Fiscale e PEC in due colonne vicino all'anteprima (M1, M2);
- avvisa nell'anteprima quando, con le regole attuali, il messaggio non compare
  nel checkout e toglie il badge di lingua ripetuto (M3, M6);
- mostra sempre il contatore dei caratteri, così il focus non sposta i campi
  (M4);
- raggruppa per campo la card laterale e sostituisce "Previsto" / "Non
  previsto" con "Può comparire" / "Non compare", anche nell'onboarding (M7);
- scrive la lingua in minuscolo nella conferma di ripristino ("in inglese")
  (M8);
- nella Guida la diagnostica mostra esiti in linguaggio comune con icone di
  stato e link blu, senza valori interni né il termine "Validation" (G-B1);
- "Il controllo non compare?" porta in vista la diagnosi con il suo titolo e le
  passa il focus; "Riproduci il caso nel simulatore" apre Regole sul simulatore
  (G-B2, G-B4);
- alleggerisce le FAQ: titolo nativo della card, domande senza grassetto e
  sfondo di hover entro le linee divisorie (G-B5, G-B7);
- con piano omaggio la FAQ su prova e pagamenti non parla di prova e prezzi
  (G-B8);
- riordina la card Assistenza: spiegazione, argomento, invio e copia, con
  bottoni della stessa larghezza e il salto alla diagnosi in fondo (G-B9,
  G-N1); "Espandi tutte" passa a destra del titolo delle FAQ;
- nell'onboarding usa la larghezza ridotta di Polaris, aggiunge una barra di
  avanzamento e mette un'icona piccola accanto al titolo di benvenuto (O1, O4,
  O5);
- al passo 3 mostra ogni messaggio in un blocco con il riquadro d'errore visto
  dal cliente (O2, O3) e toglie la frase tecnica sui permessi al passo 2 (O7);
- allinea il riepilogo del passo 4 sull'etichetta più lunga, così in inglese le
  voci non vanno a capo (EN2);
- il coordinatore di pubblicazione prende la versione di promozione e release
  dal commit promosso, non dal `package.json` del worktree locale: la 1.15.18
  era stata promossa e rilasciata come `v1.15.19` perché `develop` era già
  avanzato.

## 1.15.19 — 2 ottobre 2026

- aggiorna Shopify React Router alla patch che limita le destinazioni dei
  redirect di autenticazione e allinea la CLI locale e dei workflow alla 4.8.4;
- aggiorna npm, Wrangler, plugin Cloudflare, Vite, strumenti Oxc, tipi Node e
  dipendenze transitive; Vitest resta alla 4.1.11 e Polaris alla 1.1 stabile;
- aggiorna gli override Sharp e Undici e porta la compatibility date Workers
  al 2 ottobre 2026;
- allinea Admin GraphQL, webhook e Validation Function alla versione stabile
  Shopify `2026-10`, con schema e tipi rigenerati dalla CLI; la Partner API
  resta sulla sua ultima versione disponibile `2026-07`;
- fissa React Doctor in CI alla stessa versione usata localmente.
- elimina il falso allarme del controllo schema Function quando Shopify
  cambia soltanto descrizioni o annotazioni di deprecazione; i cambiamenti
  effettivi al contratto continuano a bloccare il controllo.

## 1.15.18 — 1 ottobre 2026

Non rilasciata da sola: è entrata in Production con la 1.15.19 (release
`v1.15.19`, promozione #611).

- mostra gli orari di etichette e Guida nel fuso dello store, con la
  sigla del fuso; il fuso si salva in D1 alla riconciliazione (migrazione 0027,
  D-173) e la diagnostica copiabile resta in UTC;
- conferma i salvataggi riusciti con il toast di App Bridge; avvisi ed errori
  restano banner e si portano in vista quando compaiono;
- usa per FAQ e simulatore la stessa freccia dei pannelli di “Campo Interno” al
  posto del triangolo del browser;
- avvicina titolo e testo nelle card di Home, onboarding e Guida;
- colora i badge: verde per i messaggi previsti, azzurro per i campi controllati
  e i messaggi personalizzati, grigio per i casi non gestiti o non previsti;
- cita tra virgolette le etichette reali del checkout Shopify;
- nomina le lingue nella lingua dell'interfaccia (“Inglese”, “Italian”) e
  allinea i nomi delle letture Shopify tra Regole e FAQ;
- toglie i due punti da “Scegli l'argomento” e limita al testo il focus dei
  collegamenti nelle card.
- Home: la card principale ha il titolo fisso “Validazione nel checkout” e lo
  stato nel badge; l'icona del riquadro informativo resta sulla riga del testo;
- Home: “Disattiva nel checkout” usa il tono critico anche nella conferma; da
  disattivata, con un diritto attivo, “Attiva nel checkout” diventa l'azione
  principale; attivazione e disattivazione confermano l'esito con un toast;
- Home: “Prossimo passo” collega la pagina Ordini di Shopify quando la
  validazione è attiva e il testo da disattivata non dice più “ancora”.
- Regole: toglie la cronologia configurazioni e il ripristino; D1 conserva solo
  l'ultima configurazione per il primo caricamento della Home (D-174);
- Regole: se le etichette cambiano su Shopify durante il salvataggio, l'app le
  rilegge da sola, conserva le modifiche e chiede di premere di nuovo Salva;
- Regole: “Testi del checkout” indica la lingua da verificare e “Lingua” si
  posiziona sulla prima lingua in sospeso;
- Regole: il banner “Le etichette richiedono attenzione” ha il pulsante “Mostra
  le etichette”, che apre e porta in vista “Testi del checkout”;
- Regole: durante la rilettura delle etichette i pannelli aperti restano aperti
  e il salvataggio della configurazione del campo Interno si conferma con un
  toast;
- Regole: togliendo la gestione automatica delle etichette compare cosa succede
  al salvataggio.
- Regole: il simulatore ha un'intestazione sola (“Simulatore del checkout”) con lo
  stato accanto al titolo; la riga “Prova uno scenario” è allineata ai campi e
  “Svuota” è un pulsante Polaris; la nota sulle etichette spiega che seguono le
  regole selezionate;
- Regole: “Testi del checkout” mostra lo stato “Aggiornati” (o “Gestiti da te”),
  conta le etichette di tutte le lingue e porta modalità e ultima lettura in
  fondo al pannello, senza il pannello annidato “Dettagli tecnici”;
- Regole: le note dei contesti sono frasi separate, “Nessuna etichetta fiscale
  rilevata” ha un badge neutro, il badge resta accanto al titolo dei pannelli e
  le card delle regole usano il titolo nativo con la stessa spaziatura delle
  altre; la select diventa “Lingua delle etichette”;
- Regole: dopo la scrittura delle etichette automatiche l'app ricontrolla la
  rilettura di Shopify prima di segnalare una sincronizzazione parziale, così il
  ritorno a una regola già verificata non mostra più un avviso falso;
- i banner di esito restano separati dalle card che seguono e in Home la PEC
  obbligatoria per aziende ha il badge azzurro “Obbligatoria per aziende”;
- onboarding: il passaggio da un passo all'altro sposta il focus senza mostrare
  il contorno blu attorno al contenuto; le etichette proposte nell'onboarding e
  nella conferma della gestione automatica sono tra virgolette.

## 1.15.17 — 1 ottobre 2026

- corregge la fixture degli screenshot delle etichette per mostrare la modalità
  “Mista” e verifica il testo del badge su desktop e mobile;
- vincola il valore della fixture al tipo del dominio per impedire modalità
  inesistenti. Il comportamento dell'app resta invariato.

## 1.15.16 — 1 ottobre 2026

- sposta il collegamento alla diagnosi nel box Assistenza della Guida e rimuove
  il pulsante Assistenza ridondante;
- mostra il cursore della mano sui dettagli espandibili del simulatore;
- uniforma padding e spaziatura dei dettagli tecnici delle etichette e separa
  modalità, ultima rilettura e riepilogo operativo;
- aggiunge spazio tra il titolo e il testo di “Quando si applicano”;
- riallinea lo schema Function API 2026-07 alla deprecazione Shopify della valuta
  `ANG`, senza modificare query, tipi generati o logica di validazione.

## 1.15.15 — 30 settembre 2026

- aggiunge il contenitore responsive nativo alla Home: regole su due colonne
  nei box ampi e su una colonna sui display stretti, senza tagliare le etichette.

## 1.15.14 — 30 settembre 2026

- mantiene i due box del Piano, distinguendo stato e rinnovi dai servizi inclusi;
- rende leggibili le regole nella Home anche a 320 px e compatta l'introduzione
  dei Messaggi, le FAQ e le azioni di assistenza;
- allinea i selettori del simulatore e aggiorna le etichette native quando cambia
  la lingua dell'anteprima;
- migliora spaziatura, riepilogo e scorrimento dei passaggi della configurazione,
  chiarendo le etichette miste e i messaggi previsti nel checkout.

## 1.15.13 — 30 settembre 2026

- ripristina il fondo grigio e la distinzione delle card native in tutta l'app;
- compatta lo stato Home e uniforma a 16 px la distanza dei box laterali e
  delle card su mobile, con margini laterali di 16 px;
- separa Codice Fiscale e PEC in due card e rende l'anteprima Messaggi sempre
  visibile sopra i campi, con titolo unico e avviso compatto con icona;
- riporta l'assistenza in alto nella Guida, rende più marcate le domande FAQ
  e raccoglie la lingua del simulatore nelle opzioni avanzate;
- permette di tornare direttamente alla Home dalla revisione di una
  configurazione già attiva, senza registrarne nuovamente il completamento;
- aggiorna le dipendenze transitive `brace-expansion` e `fast-uri` alle
  versioni corrette, eliminando tutte le vulnerabilità segnalate da npm audit.

## 1.15.12 — 30 settembre 2026

- rende effettivi i salti rapidi della Guida su mobile con azioni Polaris di
  scorrimento e bersagli HTML con dimensioni reali, anche nell’Admin embedded;
- verifica scorrimento, posizione dei campi e stabilità della riga Home sui
  contenuti effettivamente disegnati dai Web Components.

## 1.15.11 — 30 settembre 2026

- stabilizza lo stato di verifica Shopify nella Home, senza badge temporanei;
- ripristina focus e token CSS, alleggerisce gli spazi del simulatore su mobile;
- mette i campi Messaggi prima dell’anteprima espandibile, dichiara la lingua
  cliente e separa gli errori simulati dagli alert reali;
- aggiunge accessi rapidi a diagnosi e assistenza, separa i dettagli tecnici
  delle etichette e corregge testi e leggibilità del riepilogo onboarding;
- aggiunge verifiche di regressione delle superfici merchant. Restano invariati
  la duplicazione del piano e lo stile visivo del simulatore.

## 1.15.10 — 30 settembre 2026

- accorcia il box informativo Messaggi in italiano e inglese, terminando il testo
  con il rimando a Regole checkout.
- ripristina il canale stabile Polaris 1.x (`polaris-1.js`) e i tipi
  `@shopify/polaris-types` `1.1.0` dopo le regressioni visive osservate nel nuovo
  Admin Shopify; la configurazione e la validazione checkout restano invariate.

## 1.15.9 — 29 settembre 2026

- rende meno difensivi i testi di app, sito e listing: errori e avvisi dicono
  cosa fare senza ripetere che il checkout resta aperto; privacy e cautele
  legali restano nelle sezioni dedicate; gli avvisi di fine prova invitano a
  scegliere un piano. I limiti formali e di copertura restano dichiarati;
- aggiorna le regole di tono in brand foundation (A-18) e Master Plan (D-172);
- forza `undici` 7.29.1 contro l'advisory GHSA-3wwx-pv8p-q78v.
- il retry di un deploy Development annullato dopo lo snapshot Shopify pubblica
  lo stesso tree con l'etichetta `.rN` invece di fermarsi; la verifica di
  capacità attende fino a 60 secondi gli eventi consegnati in ritardo dal tail.
- la verifica di capacità distanzia le 120 richieste misurate di 1,5 secondi,
  sotto il ritmo di consegna del tail Cloudflare, senza cambiare soglie.

## 1.15.8 — 28 settembre 2026

- separa letture e riconciliazione degli incidenti del Control Center e porta
  le costanti condivise nel modello, conservando ordine e atomicità degli alert;
- separa decisioni, scritture e coordinamento delle etichette checkout,
  mantenendo consenso, lock e verifica dello stato remoto;
- suddivide i test del Control Center e delle schermate merchant per
  responsabilità, conservando tutti i casi e la copertura Chromium e WebKit.

## 1.15.7 — 28 settembre 2026

- l'alert Telegram sul readback billing si apre dopo 48 ore senza una lettura
  Shopify riuscita, invece che alla scadenza ordinaria delle 24 ore. Mostra
  soglia, ultimo tentativo ed errore registrato; la chiusura conferma soltanto
  il ripristino del readback. La disinstallazione non produce una falsa
  notifica di ripristino.

## 1.15.6 — 27 settembre 2026

- `shop/update` dello store configurato in `SHOP_UPDATE_ACK_ONLY_SHOP` riceve
  risposta dopo l'autenticazione, senza D1 né coda (D-171). Il Paese diagnostico
  viene aggiornato dalla Home e dalla riconciliazione periodica esistente.
  Gli altri store e topic conservano il percorso attuale.

## 1.15.5 — 25 settembre 2026

- il Control Center Telegram permette all'owner di chiudere una conversione di
  piano “Da verificare” dopo averla controllata nel Partner Dashboard (D-170):
  il pulsante compare solo dopo 37 giorni dalla richiesta e senza credito
  Shopify osservato, e chiede conferma prima di scrivere. È l'unica eccezione
  alla sola lettura del Control Center (D-148).

## 1.15.4 — 25 settembre 2026

- gli update `shop/update` con il Paese appena confermato non leggono più D1
  (D-169): l'isolate del Worker ricorda la conferma per dieci minuti e risponde
  subito, così i rari picchi di latenza verso D1 non superano il timeout di
  consegna Shopify per gli store che inviano centinaia di update l'ora.

## 1.15.3 — 24 settembre 2026

- la Home non attende più la riconciliazione Shopify prima dell'HTML (D-167):
  mostra subito l'ultimo stato salvato con “Verifica in corso…” e le azioni
  disabilitate, poi lo sostituisce con lo stato confermato in streaming nella
  stessa risposta; se la verifica non riesce compare un avviso con “Riprova”.
- i webhook Shopify usano URI assoluti sull'origine dell'app (D-168): dalla
  1.15.2 l'App URL `/app` faceva arrivare le consegne su `/app/webhooks/*`,
  respinte con 404; i preflight rifiutano ora URI relativi.

## 1.15.2 — 24 settembre 2026

- il ciclo periodico rinnova in anticipo i token offline in scadenza degli
  store attivi (D-164): alla prima apertura dopo un'ora il merchant non paga più
  il token exchange prima dell'HTML, circa 500 ms di LCP misurato da Shopify;
- il reporter Web Vitals si registra durante il parsing del documento e invia
  i report con `sendBeacon` a `/performance`, firmati per lo store (D-165): i
  caricamenti chiusi prima dell'idratazione non mancano più dai campioni D1
  confrontati con il Dev Dashboard;
- l'App URL è `/app` (D-166): l'apertura dall'Admin arriva alla Home senza il
  redirect dalla radice, che resta attivo per i link precedenti.

## 1.15.1 — 24 settembre 2026

- il pannello Billing di Telegram mostra il totale degli store attivi e
  assegna ogni store a una sola riga, così le righe sommano sempre al totale:
  si aggiungono “Prova scaduta senza acquisto”, “Prova mai avviata” e, solo se
  serve, “Altro da verificare”; “Scaduti” diventa “Piani scaduti”, perché
  conta i piani a pagamento e non le prove;
- i test delle azioni billing della home importano la route una volta sola, e
  la compilazione a freddo sotto coverage non consuma più il timeout dei primi
  test.

## 1.15.0 — 24 settembre 2026

- l'app embedded carica la release candidate di Polaris 2
  (`polaris-2.0-rc.js`) e ne adotta i tipi `2.0.0-rc.0`: negli store con il
  nuovo design dell'admin Shopify l'interfaccia usa colori, tipografia,
  spaziature e icone nuovi, negli altri mantiene l'aspetto di Polaris 1.
- lo schema della Validation Function segue l'aggiornamento Shopify della
  Function API `2026-07`, che aggiunge il codice valuta `XCG`; CF Ready non
  usa le valute e la validazione non cambia.

## 1.14.2 — 23 settembre 2026

- il poll finanziario Partner non scarta più la vendita di un abbonamento
  registrata nella prima notte del ciclo: l'istante UTC della transazione cadeva
  nel giorno precedente alla data locale di inizio ciclo, e negli store a est di
  Greenwich la vendita restava non osservata fino all'alert dopo 37 giorni.

## 1.14.1 — 23 settembre 2026

- il ciclo periodico non ripropone ogni ora gli store che non hanno mai avuto
  un addebito: la priorità di backfill vale una sola volta per le righe mai
  tentate dopo la migrazione `0026`, e gli abbonati da riconciliare non restano
  più in coda dietro di loro;
- un errore della riconciliazione billing periodica viene registrato e non
  ferma più polling Partner, incidenti e consegne Telegram dello stesso ciclo;
- il poll finanziario Partner legge le transazioni solo dalla voce pendente più
  vecchia, invece dell'intera storia a ogni ciclo;
- la retention oraria degli eventi ordinari usa l'indice per classe invece di
  scandire tutta la tabella;
- il Master Plan registra i limiti D1 misurati del ciclo owner.

## 1.14.0 — 22 settembre 2026

- il ciclo periodico riconcilia anche il diritto nel metafield della
  Validation: un rinnovo Shopify, che non invia webhook, non lascia più il
  checkout senza controlli per un merchant pagante che non apre l'app;
- i rinnovi dovuti hanno priorità e vengono riletti ogni ora per tre giorni;
  Development esegue lo stesso ciclo ogni cinque minuti;
- un diritto non scritto nel metafield apre un alert owner, chiuso al primo
  tentativo riuscito;
- per un Codice Fiscale non valido il checkout aggiunge al messaggio del
  merchant una breve frase fissa sulla causa formale, mostrata anche dal
  simulatore;
- le pagine Regole e Messaggi caricano le etichette del checkout dopo il
  primo rendering, riducendo il Largest Contentful Paint;
- le librerie app Shopify passano a `@shopify/shopify-api` 15,
  `@shopify/shopify-app-react-router` 3 e session storage 7, senza effetti sui
  webhook di CF Ready;
- i tipi Polaris seguono Polaris 1.1, già servito dal canale CDN `polaris-1.js`;
- toolchain aggiornata a Node.js 26.10.0, npm 12.1.0, Wrangler 4.136.3,
  plugin Cloudflare, oxlint e oxfmt; Vitest resta sulla major 4 finché
  `@cloudflare/vitest-plugin` non supporta la 5.

## 1.13.3 — 22 settembre 2026

- la riconciliazione commerciale evita di riscrivere una prova già convertita;
- la lettura billing Shopify richiede direttamente l'ultima sottoscrizione
  storica invece di paginare l'intera cronologia;
- la pagina Regole sovrappone il readback Shopify delle etichette alla
  riconciliazione e ne separa il tempo dal successivo lavoro D1.

## 1.13.2 — 22 settembre 2026

- i tempi server della Home distinguono la riconciliazione completa, le
  sincronizzazioni commerciali e Validation e la lettura della revisione D1,
  senza includere dati merchant né modificare il comportamento applicativo.

## 1.13.1 — 22 settembre 2026

- la Home descrive il credito di conversione con un copy essenziale, senza
  mostrare stime come importi confermati;
- il refresh Billing del Control Center rilegge le transazioni Partner e
  distingue vendite abbinate, in attesa e non ancora dovute durante la prova;
- gli abbonamenti senza un ciclo pagato non generano falsi incidenti di vendita
  mancante, mentre le conversioni incoerenti restano da verificare.

## 1.13.0 — 22 settembre 2026

- la riconciliazione billing legge anche lo storico Shopify, distingue gli
  addebiti test e revoca subito il diritto per stati terminali senza ereditare
  periodi ambigui dalla cache;
- una cancellazione ordinaria conserva l'accesso fino alla scadenza soltanto
  quando richiesta dall'app e confermata da Shopify per lo stesso periodo
  contrattuale;
- il ciclo periodico riconcilia gli account obsoleti indipendentemente dalle
  notifiche Telegram e registra gli errori senza inventare entitlement;
- il Control Center distingue contratto, vendita Partner, incasso della fattura,
  payout e credito, esclude i test dagli aggregati e apre incidenti sulle
  osservazioni finanziarie mancanti;
- Home e scelta piani descrivono il periodo contrattuale e il credito di
  conversione senza presentare stime o vendite Partner come pagamenti riscossi;
- il runbook finanziario definisce le verifiche manuali necessarie prima di
  rimborsi, crediti e chiusura delle conversioni storiche.

## 1.12.3 — 21 settembre 2026

- il documento embedded e il bootstrap Shopify condividono lo stesso URL
  Polaris, evitando il download duplicato della libreria durante il caricamento;
- il rinnovo della sessione non ripete la riconciliazione Shopify già eseguita
  dalla rotta di destinazione;
- i tempi server distinguono lettura, cifratura, salvataggio e rinnovo della
  sessione, così i prossimi campioni LCP possono attribuire la latenza senza
  conservare dati merchant.

## 1.12.2 — 20 settembre 2026

- il ciclo owner in Production passa da ogni minuto a ogni cinque minuti,
  mantenendo separata la retention oraria e riducendo il consumo periodico su
  Cloudflare Workers Free;
- preflight, test e documentazione operativa verificano la nuova cadenza e
  registrano le misure CPU raccolte sulla release precedente.

## 1.12.1 — 20 settembre 2026

- Guida e FAQ distingue con maggiore chiarezza titolo, gruppi e domande;
- Regole checkout presenta Codice Fiscale e PEC come veri titoli delle rispettive
  scelte.

## 1.12.0 — 20 settembre 2026

- i webhook Shopify entrano da un percorso Worker leggero che verifica la firma,
  conserva idempotenza e accodamento e carica React Router soltanto per le route
  merchant, riducendo il bootstrap CPU comune in vista di Workers Free;
- il Control Center mostra il piano Shopify corrente degli store attivi nelle
  viste `/shops` e `/shop`, senza bloccare gli altri risultati quando una
  sessione Admin non è disponibile;
- la ricevuta Built for Shopify e il registro operativo descrivono il readback
  del 20 settembre, mantenendo separati segnali interni e stato autorevole
  Shopify.

## 1.11.7 — 20 settembre 2026

- il monitor operativo dei webhook limita le letture agli eventi falliti o ancora in elaborazione e usa indici dedicati, mantenendo il ciclo owner ogni minuto con un consumo D1 proporzionato agli incidenti aperti.
- lo schema della Validation Function è riallineato al contratto Shopify API `2026-07` restituito dalla CLI ufficiale.

## 1.11.6 — 16 settembre 2026

- il ciclo delle notifiche owner parte con qualsiasi trigger pianificato diverso dalla retention oraria, così un cambio di frequenza non interrompe gli avvisi mentre Cloudflare propaga il nuovo cron.

## 1.11.5 — 16 settembre 2026

- le etichette guidate ancora da confermare non risultano più un errore di sincronizzazione: la pagina Regole indica le verifiche da completare e il monitor operativo non apre allarmi;
- la Home non ripropone la richiesta di recensione dopo che Shopify ha registrato una recensione;
- le notifiche owner identificano lo store con il nome pubblico, riconoscono omaggio e prova gratuita, mostrano in minuti le installazioni brevi e il solo giorno del prossimo addebito;
- il Control Center traduce stati, piani ed eventi in `/shop`, `/shops` e attività recente;
- il ciclo delle notifiche owner in Production gira ogni minuto.

## 1.11.4 — 15 settembre 2026

- l’app embedded carica Polaris dal canale stabile della versione 1, che riceve gli aggiornamenti compatibili senza adottare automaticamente una nuova major;
- Node.js 26.8.2, Shopify CLI 4.8.0, React 19.3, React Router 8.4, Wrangler 4.132 e gli altri strumenti di build e test passano alle ultime versioni compatibili; Vitest resta sulla major 4 finché il plugin Cloudflare non supporta la 5.

## 1.11.3 — 14 settembre 2026

- Home e completamento onboarding spiegano quando termina la prova e permettono di scegliere facoltativamente un piano senza perdere i giorni gratuiti rimanenti;
- dopo l’approvazione di un abbonamento durante la prova, Home mostra la continuità del servizio e la data prevista del primo addebito senza riproporre l’invito a scegliere un piano.

## 1.11.2 — 13 settembre 2026

- il deploy Pages assegna a JavaScript e CSS pubblici nomi derivati dal contenuto
  e verifica che la Home live carichi copie identiche alla sorgente, evitando che
  la cache del dominio separi il markup dal comportamento appena pubblicato.

## 1.11.1 — 13 settembre 2026

- il coordinatore di pubblicazione avvia Pages Production soltanto quando il
  tree `site/` differisce dal precedente commit Production e attende readback e
  smoke prima di creare la release.

## 1.11.0 — 13 settembre 2026

- Regole checkout separa presentazione, azioni server e gestione dei permessi in
  componenti più piccoli, mantenendo distinti il campo “Interno” e le etichette
  native di Codice Fiscale e PEC;
- i workflow condividono il setup Node e npm e verificano i readback dei provider
  con un unico contratto operativo;
- la CI riusa sul merge Production i gate verificati di `develop`, esegue i
  mutation test soltanto per i domini coinvolti ed evita di ripetere le suite già
  coperte dal job coverage;
- il coordinatore di pubblicazione riprende PR, deploy, riconciliazione e release
  dal primo passaggio incompleto;
- il sito mostra una CTA mobile persistente e mantiene il menu accessibile durante
  navigazione, ridimensionamento e ritorno alla pagina;
- i testi italiano e inglese distinguono con chiarezza i messaggi di errore dai
  nomi dei campi gestiti in Regole checkout.

## 1.10.1 — 13 settembre 2026

- il simulatore usa scenari senza mostrare esempi di Codice Fiscale o PEC e la
  sezione delle etichette adotta un titolo diretto;
- la verifica guidata distingue il paese che seleziona il mercato dalla
  destinazione italiana richiesta per mostrare i campi e apre un mercato alla
  volta in Translate & Adapt;
- l’avviso sui mercati con configurazione ambigua scompare dopo la conferma di
  tutte le verifiche manuali richieste.

## 1.10.0 — 12 settembre 2026

- il simulatore riproduce Interaction e Completion della Function, comprese le
  delivery group, i campi assenti e le diagnosi formali di Codice Fiscale e PEC;
- lo storico conserva e ripristina fino a dieci configurazioni differenti degli
  ultimi 90 giorni tramite la lease e l’hash della Validation corrente;
- la gestione delle etichette considera soltanto la variante visibile del campo
  “Interno”, limita le letture Shopify concorrenti e rifiuta pagine incomplete;
- il Control Center genera notifiche owner deduplicate per incidenti webhook,
  acquisizione Partner ed errori persistenti delle etichette, inclusa la
  risoluzione;
- Regole checkout espone durate server dettagliate e la suite browser ripete in
  WebKit i percorsi merchant sensibili, mantenendo separata la prova su iPhone
  embedded reale.

## 1.9.3 — 12 settembre 2026

- la Guida raccoglie quattordici FAQ chiuse all’apertura, organizzate per tema e
  aggiornate in italiano e inglese per descrivere regole, validazione, etichette,
  privacy, assistenza e conseguenze della disinstallazione;
- il campo “Interno” può essere dichiarato obbligatorio, facoltativo o non
  mostrato; quando è nascosto CF Ready non richiede confronti sulle sue etichette;
- le date distinguono l’ultima rilettura da Shopify dall’ultima conferma manuale
  nel checkout e il comando di rilettura aggiorna lo stato restituito;
- titoli, pill e riepilogo dell’onboarding restano leggibili anche sugli schermi
  stretti;
- il sito pubblico espone favicon, icona Apple e manifest web coerenti in tutte
  le pagine italiane e inglesi.

## 1.9.2 — 12 settembre 2026

- la sezione “Etichette del checkout (impostazioni avanzate)” contiene, in
  quest’ordine, i pannelli “Campo Interno” e “Testi del checkout”; entrambi
  partono chiusi, mantengono lo stesso bordo quando vengono aperti e mostrano un
  comando esplicito per espandere il contenuto;
- il confronto di Codice Fiscale e PEC ignora maiuscole e minuscole;
- la verifica manuale indica i passaggi effettivi dell’editor del checkout e di
  Shopify Translate & Adapt, compresa la ricerca dei campi e la guida iniziale,
  e mantiene le istruzioni chiuse finché il merchant non le espande;
- il riquadro dei permessi appare sotto il selettore della lingua e descrive
  l’accesso richiesto senza mostrare esempi delle etichette;
- “Rileggi i campi da Shopify” esegue una richiesta server esplicita, mostra il
  caricamento e applica subito testi globali, personalizzazioni di mercato,
  stati e conferme aggiornati;
- l’onboarding configura il campo “Interno” nel secondo passo e rimuove la
  conferma manuale dei testi e il simulatore;
- il simulatore della pagina Regole mostra soltanto Codice Fiscale e PEC.

## 1.9.1 — 11 settembre 2026

- l’assistenza usa `supporto@cfready.it` nel messaggio precompilato dell’app,
  nelle FAQ e nella pagina Support;
- Privacy Policy, Termini, `SECURITY.md`, primo contatto di sicurezza e
  istruzioni per il reviewer usano `info@cfready.it`;
- l’indirizzo iCloud usato prima del dominio non compare più nel sito, nell’app
  e nella documentazione corrente;
- il sito pubblica `llms.txt`, `llms-full.txt` e `/.well-known/security.txt`,
  verificati dai test documentali e dallo smoke Pages insieme al redirect da
  `cf-ready.pages.dev`;
- i dati strutturati `Organization` collegano il profilo sviluppatore Shopify e
  il recapito di assistenza;
- il Worker Production dichiara `app.cfready.it` come custom domain e disattiva
  l’URL `workers.dev`, con verifica nel preflight;
- nel Control Center, MRR e ARR netti sottraggono anche la commissione operativa
  regolamentare del 3% per i negozi italiani e indicano gli abbonamenti di Paesi
  senza tariffa nota;
- `/billing` mostra i ricavi cumulati di abbonamenti, acquisti lifetime, rimborsi
  e crediti dalle transazioni Shopify Partner, con lordo, commissioni e netto
  nella valuta degli accrediti;
- `/performance` confronta i p75 degli ultimi 28 giorni con le soglie Built for
  Shopify e M12 e mostra i campioni raccolti rispetto al minimo di 100 per metrica.

## 1.9.0 — 9 settembre 2026

- “Campo Interno” precede “Testi del checkout (impostazioni avanzate)”; il
  selettore Italiano/Inglese conserva sempre il valore visibile e il confronto
  distingue il testo predefinito dalle personalizzazioni di mercato;
- la verifica manuale guida il merchant fino al checkout reale, registra la
  conferma e la invalida quando cambiano il testo osservato o le regole; i
  collegamenti e la rilettura indicano il percorso Shopify corretto;
- gli stati delle etichette restano nella pagina Regole e non producono avvisi
  nella Home;
- il campo “Interno” mostra soltanto la variante obbligatoria o facoltativa
  scelta dal merchant nelle impostazioni del checkout;
- le scritture automatiche e il ripristino di “Interno” usano modal Polaris con
  l’elenco dei campi interessati;
- il sito consente indicizzazione, citazioni e risposte assistite, ma dichiara
  che i contenuti non possono essere usati per addestrare modelli;
- test documentali e smoke Pages verificano che i Content Signals pubblicati
  coincidano con il `robots.txt` versionato.

## 1.8.0 — 9 settembre 2026

- il sito pubblico usa `https://cfready.it` in sitemap, robots, URL canonici,
  metadati sociali, dati strutturati, listing e documentazione corrente;
- il Worker Production e il callback OAuth usano `https://app.cfready.it`;
- il workflow Pages verifica il dominio personalizzato, lo smoke pubblico e il
  reindirizzamento permanente da `www.cfready.it` alla radice.

## 1.7.1 — 9 settembre 2026

- “Testi del checkout” occupa una sezione autonoma a tutta larghezza e riassume
  separatamente Codice Fiscale/PEC e il campo Interno;
- i confronti dei campi fiscali sono raggruppati per lingua e mercato, con una
  sola verifica per checkout, mentre Interno omette gli override uguali;
- il consenso alle etichette resta nella pagina corrente e ne rilegge subito lo
  stato; il controllo automatico di Interno sostituisce la dichiarazione manuale.

## 1.7.0 — 9 settembre 2026

- il Control Center distingue i problemi operativi ancora aperti dagli errori
  storici e considera recuperati i `SHOP_UPDATE` seguiti da un aggiornamento
  riuscito o riferiti a uno store già redatto;
- Health esclude dal backlog Telegram la richiesta corrente e Billing affianca
  a MRR e ARR l'importo dopo le fee Shopify standard correnti;
- con consenso Shopify separato, l'app confronta le etichette native di Codice
  Fiscale e PEC e sincronizza automaticamente la traduzione globale inglese
  supportata, lasciando fonti primarie, altre lingue e mercati alla verifica
  guidata;
- il controllo di “Interno” mostra valori correnti ed ereditati per lingua e
  mercato, conserva le decisioni già registrate e ripristina soltanto le
  traduzioni scelte dal merchant.

## 1.6.2 — 9 settembre 2026

- attivato in Production il Control Center Telegram privato dell’owner dopo la
  configurazione dei secret, del webhook e degli otto comandi del menu;
- verificati il readback Telegram, l’assenza di update pendenti e il mantenimento
  del flag disattivato in Development.

## 1.6.1 — 9 settembre 2026

- la PEC può essere resa obbligatoria soltanto quando il cliente compila il
  campo Azienda dell’indirizzo di fatturazione;
- negli altri casi la PEC resta facoltativa e, se inserita, viene comunque
  controllata formalmente;
- configurazione, Function, riepiloghi, onboarding e simulatore distinguono i
  quattro stati PEC dai tre stati del Codice Fiscale e continuano a leggere le
  configurazioni precedenti.
- aggiunto il Control Center Telegram privato e di sola lettura con quindici
  comandi, Rich Message, navigazione inline, paginazione e aggiornamento dello
  stesso messaggio;
- il webhook inbound verifica secret, chat privata e owner, limita il JSON a
  64 KiB e usa ricevute D1 idempotenti con retention di sette giorni;
- dashboard, store, billing, trial, funnel, problemi, errori, notifiche, attività,
  health e versione leggono fonti operative correnti; Growth usa aggregati
  Shopify Partner 7/28 giorni con cache e cooldown;
- il reporting funnel e performance condivide query e policy con i comandi CLI;
  Performance confronta le due versioni osservate più recenti soltanto con
  campioni sufficienti;
- aggiunti Version Metadata Cloudflare, tooling idempotente per setup/readback
  Telegram e preflight dei nuovi secret quando il Control Center viene abilitato.

## 1.5.4 — 8 settembre 2026

- il menu Shopify inoltra la route a React Router senza richiedere una View
  Transition, così il render non dipende dal ciclo di animazione del WebView;

## 1.5.3 — 8 settembre 2026

- un evento Shopify Partner incompleto non blocca più gli altri eventi della
  pagina né l’avanzamento del checkpoint;
- la diagnostica distingue il campo Partner invalido senza conservare payload,
  identificatori o dati dello store e viene emessa una sola volta per gli eventi
  nuovi.

## 1.5.2 — 8 settembre 2026

- i webhook `shop/update` con Paese invariato vengono riconosciuti prima della
  coda, evitando che aggiornamenti estranei dello store consumino il limite
  giornaliero di Cloudflare Queues;
- un cambio di Paese continua ad avviare la riconciliazione completa e conserva
  il comportamento fail-open esistente.

## 1.5.1 — 8 settembre 2026

- la navigazione embedded recupera la route interna anche quando Shopify
  retargettizza l'evento del menu e conserva query e hash necessari;
- destinazioni esterne o fuori da `/app` non vengono inoltrate a React Router e
  l'App Window dell'onboarding mantiene chiusura e navigazione nella pagina
  principale.

## 1.5.0 — 8 settembre 2026

- il checkout usa un solo comportamento automatico: valori invalidi e required
  sufficientemente avanzati vengono segnalati inline durante la compilazione,
  mentre il completamento resta sempre protetto;
- rimossa la scelta degli avvisi preventivi da Regole checkout, onboarding,
  simulatore e FAQ; le configurazioni precedenti vengono lette e normalizzate
  senza mantenere due rami runtime;
- la Function usa la consegna risolta e le opzioni selezionate nelle delivery
  group italiane come segnale prudente per i required vuoti, incluse le split
  delivery.

## 1.4.0 — 8 settembre 2026

- il Codice Fiscale provvisorio a 11 cifre deve superare il controllo formale
  dell’undicesima cifra e la sequenza degenere di soli zeri viene rifiutata;
- il runbook dei Function run ricostruisce da input e output il ramo che ha
  consentito o bloccato il checkout, con limiti di accesso e replay espliciti.

## 1.3.1 — 5 settembre 2026

- allineati verticalmente logo, voci del menu, lingua e pulsante di installazione
  nella testata del sito pubblico, con verifica desktop italiana e inglese.

## 1.3.0 — 5 settembre 2026

- include le funzionalità e i miglioramenti D-144 descritti nello snapshot
  Development del 5 settembre qui sotto;
- versione preparata e collaudata su `develop`, poi promossa in Production
  come `1.3.0`; la ricevuta è collegata alla release `v1.3.0`.

## Development — 5 settembre 2026 (base 1.2.2)

Snapshot `1.2.2-dev.<tree>`, identificato esattamente dalla ricevuta del workflow
Development. Intervento D-144, senza promozione Production.

- le bozze dei messaggi conservano la digitazione successiva al salvataggio;
  Regole e Messaggi permettono di confrontare e recuperare i conflitti;
- Home più compatta e avvisi preventivi in un box sotto “Interno”; il simulatore
  semplice gestisce Paesi non indicati ed errori globali preventivi;
- diagnosi guidata di regole, attivazione e piano in Guida e FAQ;
- report aggregati delle coorti di attivazione e delle prestazioni tra versioni;
- sito bilingue riallineato ad app e listing, con menu mobile compatto e
  richiudibile, titoli con separatore verticale e anteprime espandibili;
- anteprima statica con Vite e percorsi mutation canonici su macOS.

## 1.2.2 — 4 settembre 2026

- rimossi il fallback runtime del cursore notifiche, wrapper, export e testi non usati;
- il perimetro descritto in Home, onboarding e simulatore coincide con le condizioni
  effettive su fatturazione, consegna e campi fiscali presenti;
- la migrazione incrementale trasferisce una volta il cursore storico e impedisce
  generazioni tariffarie fuori contratto, senza convertire dati commerciali;
- lint e mutation escludono i sandbox temporanei; test e coverage proteggono
  cursori, migrazione e limiti di paginazione.

## 1.2.1 — 4 settembre 2026

- il contenuto iniziale dell’app resta visibile al primo paint, senza animazioni
  da opacità zero che possono impedire o ritardare la misurazione del LCP;
- le transizioni tra pagine restano attive e un test Chromium verifica il LCP
  in un documento nuovo alle larghezze desktop e mobile.

## 1.2.0 — 4 settembre 2026

- Home, onboarding, prova, billing e gestione del controllo sono disponibili
  agli store di qualunque Paese: la sede non è più un gate operativo;
- l’applicabilità resta nel singolo checkout Shopify, dove la Function usa
  consegna, fatturazione e localized fields italiani senza creare campi assenti;
- le precedenti righe `blocked_country` tornano attive alla prima
  riconciliazione, senza cambiare autonomamente lo stato della Validation;
- listing, sito, termini, guide e istruzioni reviewer dichiarano lo stesso
  perimetro e le condizioni su fatturazione, consegna e campi presenti.

## 1.1.8 — 3 settembre 2026

- i test statici del sorgente sono sostituiti da verifiche comportamentali sui
  percorsi autenticati, sulla riconciliazione Validation e sul ciclo webhook;
- billing, piani e onboarding rimuovono riesportazioni, generazione tariffaria e
  wrapper non usati, mantenendo invariati i confini fail-open e idempotenti;
- la configurazione mutation webhook confluisce nel profilo critico condiviso,
  eliminando script e duplicazioni senza ridurre le soglie di qualità.

## 1.1.7 — 2 settembre 2026

- i Web Vitals restano associati alla rotta e ai timing del documento che li ha
  avviati, senza mescolare una callback tardiva con la navigazione successiva;
- Home, Regole, Messaggi, Guida e onboarding espongono timing server tecnici e
  allowlistati per distinguere autenticazione, Shopify, D1 e durata totale;
- gli asset frontend fingerprinted usano una cache browser immutabile di un
  anno, evitando riconvalide del bundle senza rendere stale HTML o loader.

## 1.1.6 — 2 settembre 2026

- Home e onboarding sono stati separati in componenti e servizi focalizzati,
  riducendo la complessità delle route senza cambiare il percorso merchant;
- riconciliazione Validation, entitlement commerciale, notifiche owner e
  telemetria condividono ora confini espliciti, errori canonici e accessi ai
  dati isolati, mantenendo i comportamenti fail-open e idempotenti esistenti;
- dipendenze, runtime Node/npm, Shopify CLI e GitHub Actions sono aggiornati e
  protetti dagli stessi gate completi, coverage progressiva e mutation testing.

## 1.1.5 — 2 settembre 2026

- la coverage globale verificata supera il 95% per statement, branch, funzioni
  e linee, con gate progressivi per domini critici, UI, persistenza, Worker e
  sito pubblico;
- la Shopify Validation Function raggiunge e mantiene il 100% su tutte le
  metriche, includendo nel perimetro ogni dipendenza first-party del bundle;
- campagne di mutation testing separate proteggono billing, notifiche owner,
  Validation e webhook, mentre CI, CodeQL ed E2E applicano soglie e controlli
  riproducibili prima della promozione.

## 1.1.4 — 31 agosto 2026

- le pagine, gli stati condizionali, i passi dell’onboarding e le anteprime
  cambiano con transizioni brevi e progressive, rispettando la preferenza di
  movimento ridotto e mantenendo un fallback nei browser senza View Transition;
- Home, Messaggi e riepilogo onboarding allineano etichette e stato per rendere
  immediata la lettura, mentre le FAQ espongono indicatore, focus visibile e
  apertura fluida;
- il simulatore comunica il risultato con una regione live e le textarea dei
  messaggi restano non controllate senza divergenze durante l’idratazione.

## 1.1.3 — 31 agosto 2026

- Regole e Onboarding leggono contesto, Validation e billing Shopify con un
  singolo snapshot, eliminando un round trip seriale dal percorso critico;
- un benchmark riproducibile confronta le due strategie con la stessa latenza
  Shopify controllata e misura un tempo medio inferiore di circa il 50%;
- il benchmark entra nei controlli di formato e regressioni mirate impediscono
  alle due route di tornare alla lettura Shopify sequenziale.

## 1.1.2 — 31 agosto 2026

- i webhook limitano il raw body a 2 MiB prima della verifica HMAC, contano i
  byte effettivi anche senza un `Content-Length` attendibile e interrompono lo
  stream oltre soglia senza alterare il contenuto firmato;
- un'attestazione attendibile separa il control plane CI dal codice candidato,
  lega le modifiche a workflow, comandi e configurazioni dei gate allo SHA
  approvato dal proprietario e mantiene l'eccezione verificata per Dependabot;
- regressioni mirate coprono lunghezze dichiarate false, stream chunked, UTF-8
  diviso tra chunk e tentativi di rendere no-op i required check.

## 1.1.1 — 29 agosto 2026

- il runtime delle notifiche owner separa modello, presentazione e delivery,
  preservando il fallback temporale del cursore locale per gli schemi D1 già
  attivi;
- preflight e report D1 condividono primitive operative canoniche usate anche
  dai workflow Development e Production, senza re-export di compatibilità;
- i controlli documentali rifiutano percorsi assoluti legati alla macchina e
  il runbook descrive i confini correnti del runtime notifiche.

## 1.1.0 — 29 agosto 2026

- Regole checkout include un simulatore interattivo nativo che usa le regole e
  i messaggi effettivi, resta locale al browser, non salva i valori di prova e
  mantiene compatta l'intestazione anche nelle colonne più strette;
- la condizione Italia è integrata accanto ai Paesi simulati, gli avvisi
  preventivi aggiornano subito l'anteprima e il richiamo sul campo “Interno”
  resta sempre visibile, subito dopo le regole su desktop e in fondo su mobile;
- il simulatore offre scenari pronti per dati validi, valori non validi e campi
  vuoti, ne spiega l'effetto e mostra soltanto quelli pertinenti alle regole
  configurate;
- Regole checkout torna alla larghezza standard delle altre pagine dell'app,
  mantenendo due colonne soltanto quando hanno spazio sufficiente;
- Messaggi al cliente usa un selettore lingua accessibile, mostra l'anteprima
  aggiornata del messaggio selezionato e riduce il rumore dei contatori;
- l'azione **Richiedi assistenza / Get support** di Shopify apre direttamente
  la Guida in-app; la stessa Guida offre un pulsante primario visibile con
  scelta dell'argomento, mantenendo il canale email bilingue già verificato;
- la Guida prepara e copia una diagnostica minimizzata basata sul solo stato D1
  riconciliato, con correlation ID e senza dati checkout o personali, e mostra
  le FAQ già espanse e meglio separate al primo caricamento;
- la condizione Italia è integrata nello stato principale della Home invece di
  occupare una card separata;
- un report operativo calcola il p75 di LCP, INP e CLS su 28 giorni, aggregato
  per versione e rotta e con una soglia minima di 100 campioni;
- la richiesta recensione nativa registra soltanto il codice di esito
  allowlistato, senza testo, identità o dati merchant.

## 1.0.8 — 29 agosto 2026

- l'onboarding si completa automaticamente appena almeno una regola gestita,
  un accesso valido, la Validation attiva e l'assenza di errori dimostrano che
  lo setup operativo è concluso, senza chiudersi alla sola apertura dei piani;
- la Home mostra una sola volta ai merchant paganti con controllo attivo un
  check-in Polaris dismissibile, con accesso diretto all'assistenza e senza
  cercare o raccogliere recapiti esterni;
- la telemetria distingue il completamento automatico da quello manuale e la
  documentazione M12 registra in forma minimizzata il primo merchant pagante.

## 1.0.7 — 29 agosto 2026

- le notifiche owner recuperano gli eventi Partner arrivati in ritardo entro 24
  ore e usano cursori D1 monotoni per non perdere eventi locali concorrenti;
- gli eventi billing locali diventano una seconda fonte affidabile per
  attivazioni, cambi piano, scadenze, terminazioni e rimborsi, con deduplica
  semantica condivisa con la Partner API;
- il bootstrap esclude gli acquisti precedenti all'outbox e recupera l'unica
  attivazione mensile successiva rimasta senza notifica.
- il riallineamento Git può recuperare in modo fail-closed anche una promozione
  `main` di sola governance, preservando il tree `develop` senza toccare provider.

## 1.0.6 — 27 agosto 2026

- le notifiche Telegram dell'owner includono nome pubblico e URL dello store,
  stato operativo, onboarding, Validation, prova e dettagli economici disponibili,
  continuando a escludere owner, identificatori Shopify e dati checkout;
- la Telegram Bot API usa `sendRichMessage` con tabelle native compatte e
  pulsanti per aprire o copiare l'URL dello store;
- copia, salvataggio e inoltro restano consentiti perché `protect_content` non
  viene impostato; il rilevamento automatico delle entità è disattivato per
  evitare anteprime URL indesiderate.

## 1.0.5 — 27 agosto 2026

- App Bridge raccoglie campioni Web Vitals minimizzati per versione e rotta,
  correlati alle sole durate server allowlistate e conservati per 90 giorni;
- i loader annidati condividono l'autenticazione della singola richiesta e la
  Home sposta fuori dal percorso critico la persistenza dello stato Validation;
- l'editor dei messaggi elimina il doppio aggiornamento per battuta e mantiene
  non bloccanti contatori e stato della barra di salvataggio;
- il flag diagnostico Web Vitals resta disponibile soltanto nella build di
  sviluppo ed è escluso dal bundle Production.

## 1.0.4 — 27 agosto 2026

- la riconciliazione lega il token allo slug restituito dalla GitHub App senza
  invocare endpoint che richiedono un JWT App;
- un preflight separato usa il token effimero con accesso Administration per
  verificare che la GitHub App dedicata sia l'unico bypass del ruleset prima
  della scrittura non forzata di `develop`;
- le nuove notifiche Telegram dell'owner possono essere copiate e inoltrate,
  mantenendo invariata la minimizzazione dei dati contenuti.

## 1.0.3 — 27 agosto 2026

- la CI seleziona corsie proporzionate al rischio mantenendo stabili i required
  check e riusando le prove exact-HEAD nelle promozioni e nei deploy;
- Development identifica gli snapshot dal tree Git e conserva le ricevute di
  deploy come artifact immutabili, senza aprire PR di sola chiusura;
- i finding P2/P3 della review restano advisory, vengono registrati e hanno i
  thread risolti automaticamente, mentre P0/P1 continuano a bloccare il merge;
- una GitHub App dedicata riallinea `develop` al merge Production soltanto dopo
  deploy e readback verdi, con controlli fail-closed su parent, tree e ruleset;
- il Master Plan distingue lo stato storico di M11, le prove correnti di M12 e
  il lavoro successivo senza trasformare checklist future in stato runtime.

## 1.0.2 — 26 agosto 2026

- GraphQL passa alla major 17; le estensioni dei peer documentano le
  combinazioni già verificate con la toolchain GraphQL e Shopify corrente.

## 1.0.1 — 26 agosto 2026

- App Bridge riceve la chiave pubblica tramite `data-api-key` sullo script CDN
  nel `head`, nella forma canonica dello scaffold Shopify corrente; il meta
  equivalente viene rimosso per eliminare l'unica divergenza plausibile dal
  rilevatore automatico Built for Shopify;
- M12 combina i requisiti Built for Shopify correnti con i segnali operativi di
  CF Ready e si chiude soltanto quando Shopify assegna effettivamente lo status;
- la ricevuta iniziale M12 registra separatamente prove tecniche, checklist
  Shopify, soglie organiche e limiti dei campioni prestazionali osservati.

## 1.0.0 — 26 agosto 2026

- il checkout organico sul canary chiude il gate M11 senza conservare dati
  fiscali, cliente, ordine o valori commerciali;
- schema, tipi, fixture e build riconfermano la Shopify Function API `2026-07`;
- la toolchain Cloudflare avanza alla coppia coordinata Wrangler `4.126.0` e
  Vite plugin `1.54.0`; la compatibility date resta alla massima data coperta
  anche dal runtime dei test;
- la ricevuta di readiness distingue i gate locali verdi dai check, deploy e
  readback ancora richiesti sull'HEAD remoto esatto.

## 0.9.45 — 25 agosto 2026

- la ricevuta M11 conserva i conteggi operativi senza versionare domini o alias
  merchant identificabili.

## 0.9.44 — 25 agosto 2026

- i webhook firmati vengono validati senza caricare o rinnovare sessioni già
  revocate, così disinstallazione e cancellazione dati arrivano al lifecycle;
- il report Controlled Launch limita gli stati correnti agli store realmente
  attivi e documenta il confine con i fallimenti osservabili solo da Shopify;
- listing e documentazione riflettono la visibilità completa, i benefici dei
  piani e il termine di ricerca `Checkout italiano`.

## 0.9.43 — 25 agosto 2026

- il confronto dello schema Shopify Function ignora l'ordine degli elementi SDL
  semanticamente equivalenti, mantenendo bloccanti le differenze reali;
- il report del Controlled Launch restituisce conteggi a zero anche quando il
  database non contiene ancora store.

## 0.9.42 — 25 agosto 2026

- App Bridge e Polaris vengono caricati una sola volta nel `head`, con la chiave
  pubblica nel meta Shopify richiesto per il riconoscimento Built for Shopify;
- la navigazione dalla finestra dell'onboarding chiude l'App Window prima di
  aprire Home o le altre route, mantenendo visibile la sidebar Shopify;
- il build blocca regressioni oltre un budget complessivo di 350 KiB gzip per
  il JavaScript client e il candidato corrente resta a 126 KiB;
- regressioni mirate coprono bootstrap SSR, navigazione embedded, origine dei
  messaggi e ripristino della cornice dell'Admin.

## 0.9.41 — 25 agosto 2026

- Node.js, tipi React e Node, Oxfmt e Oxlint avanzano alle ultime versioni
  compatibili; la compatibility date Worker usa la massima data verificabile
  con la toolchain Cloudflare pubblicata;
- il gate M11 confronta semanticamente lo schema Shopify Function API `2026-07`
  rigenerato dalla CLI con lo schema committato;
- un report interno in sola lettura aggrega i segnali tecnici del Controlled
  Launch, incluse le prove attive non scadute, senza esporre domini,
  identificatori Shopify, Codice Fiscale o PEC;
- il runbook di outreach delimita target, messaggi, feedback e condizioni di
  stop, lasciando invii e crescita organica al titolare;
- le porte dei server E2E sono configurabili per evitare collisioni con test di
  altri repository concorrenti, mantenendo invariati i default CI.

## 0.9.40 — 25 agosto 2026

- M10 usa test automatici, ricognizione non transazionale e osservazione
  passiva degli ordini autentici, senza creare ordini o identità fittizie sullo
  store reale;
- la Home non invita più a fare un ordine di prova quando la Validation è
  attiva e propone lo stesso passo corretto in italiano e inglese;
- il canary Numisleo accetta la concessione omaggio permanente come diritto
  commerciale reale quando il readback conferma assenza di charge e rinnovi.

## 0.9.39 — 24 agosto 2026

- una concessione omaggio non cancella né rimborsa automaticamente un
  abbonamento Shopify: diventa operativa soltanto quando non esiste un
  abbonamento attivo, eliminando la finestra concorrente con una revoca.

## 0.9.38 — 24 agosto 2026

- gli store autorizzati possono ricevere un piano omaggio permanente senza
  creare addebiti Shopify;
- il piano omaggio cancella e rilegge l'eventuale abbonamento Shopify prima di
  diventare operativo, quindi sostituisce la prova in corso;
- Home e billing distinguono esplicitamente il piano omaggio dai piani a
  pagamento e non propongono nuove attivazioni finché resta attivo.

## 0.9.37 — 24 agosto 2026

- i ritorni dall'approvazione di abbonamenti e pagamenti unici riaprono CF
  Ready dentro Shopify Admin anziché mostrare il Worker come pagina autonoma;
- una guardia comune ripristina la cornice dell'Admin per Home, regole,
  messaggi, guida e onboarding, conservando la rotta corrente;
- l'avvio della prova e la chiusura dell'onboarding restano azioni interne e
  non producono redirect esterni.

## 0.9.36 — 24 agosto 2026

- le notifiche Telegram delle prove gratuite mostrano la scadenza come giorno
  civile, senza aggiungere un orario artificiale dovuto al fuso italiano;
- l'orario dell'attivazione continua a essere mostrato nel fuso Europe/Rome.

## 0.9.35 — 24 agosto 2026

- gli elenchi dell'onboarding non aggiungono spazi verticali tra il testo
  introduttivo e il primo punto, né tra punti consecutivi.

## 0.9.34 — 24 agosto 2026

- l'ultimo riquadro dei piani mantiene la stessa separazione verticale delle
  altre sezioni della Home;
- nell'onboarding il testo introduttivo e i relativi elenchi puntati usano una
  griglia esplicita, senza ereditare la spaziatura della pagina.

## 0.9.33 — 24 agosto 2026

- il confronto piani usa il canale `window.opener` previsto da Shopify per il
  contenuto di `s-app-window` e attende la chiusura dell'overlay prima di
  scorrere la Home, mantenendo visibile la barra laterale;
- l'onboarding aperto direttamente dalla Guida conserva il proprio ritorno alla
  Home, senza dipendere dalla finestra Shopify.

## 0.9.32 — 24 agosto 2026

- il confronto piani introduce un primo coordinamento tra onboarding e Home,
  risultato insufficiente nella successiva verifica live della finestra Shopify;
- la sezione piani usa un'ancora reale e riquadri separati, così l'atterraggio è
  visibile e le card mantengono la stessa spaziatura del resto della Home.
- i tre passaggi restano su una riga quando c'è spazio e gli elenchi iniziano
  subito sotto il testo che li introduce, senza margini imposti dai componenti.

## 0.9.31 — 24 agosto 2026

- il confronto piani chiude la procedura guidata e porta la Home alla sezione
  corretta senza navigare il frame della modale o nascondere Shopify Admin;
- la guida iniziale usa passaggi compatti e responsive, resta riapribile e
  mantiene gli elenchi vicini al testo che li introduce;
- onboarding e anteprime usano copy più brevi e coerenti in italiano e inglese,
  distinguendo prova, piano e accesso attivo senza spiegazioni tecniche interne.

## 0.9.30 — 24 agosto 2026

- il confronto piani dall’onboarding usa un segnale di sessione tra il modal e
  la Home, senza dipendere dai frammenti o dai parametri rimossi da Shopify.

## 0.9.29 — 24 agosto 2026

- il confronto piani dall’onboarding usa una destinazione preservata da Shopify
  e porta davvero alla sezione corretta nell’app embedded.

## 0.9.28 — 24 agosto 2026

- la prima installazione usa testi più brevi e coerenti tra Home, onboarding e
  piani, senza ripetere lo stato del checkout o presupporre attività precedenti;
- la procedura guidata resta riapribile, il confronto piani raggiunge la sezione
  corretta anche nell'app embedded e l'avanzamento non si spezza su mobile;
- l'avviso sul campo “Interno” indica chiaramente quando mostrare le istruzioni
  e, prima dell'avvio della prova, una sola azione mantiene la gerarchia primaria.

## 0.9.27 — 24 agosto 2026

- il titolare riceve su Telegram notifiche minimizzate per installazioni,
  riattivazioni, disinstallazioni, prove, acquisti, cambi piano e cessazioni,
  indicando sempre dominio tecnico dello store e piano;
- una coda D1 idempotente con retry, deduplicazione e conservazione di 90 giorni
  separa il rilevamento degli eventi Shopify dall'invio protetto al bot.

## 0.9.26 — 24 agosto 2026

- la prima installazione ha uno stato commerciale distinto da prova o piano
  terminati, senza testi che presuppongono riattivazioni o configurazioni
  precedenti;
- Home, procedura guidata, piano e messaggi distinguono prova non iniziata,
  prova attiva, piano attivo e checkout non ancora configurato, in italiano e
  inglese;
- il pagamento unico non viene presentato come un passaggio da un piano
  inesistente e non dichiara la perdita di giorni di prova mai avviati.
- il preflight Shopify tollera un codice d'uscita spurio soltanto dopo avere
  verificato l'identità completa e l'accesso remoto autenticato all'app.
- workflow e manifest usano Shopify CLI 4.7.0; la sezione `[events]` richiesta
  dalla CLI resta esplicitamente vuota, mentre le sottoscrizioni restano webhook.

## 0.9.25 — 23 agosto 2026

- la Home riunisce contesto, Validation e billing nella stessa chiamata GraphQL
  iniziale, mantenendo paginazione e fail-open senza ripetere la prima pagina;
- la riconciliazione riusa l'account billing D1 già letto invece di interrogarlo
  nuovamente durante la sincronizzazione o il fallback;
- onboarding, dichiarazione del campo Interno e ultima attivazione arrivano da un
  unico snapshot D1, eseguito in parallelo alla riconciliazione Shopify.

## 0.9.24 — 23 agosto 2026

- la Home avvia in parallelo le letture indipendenti del contesto e del billing
  Shopify, eliminando un round trip seriale dal percorso che precede il primo
  contenuto senza cambiare autorità Shopify, sincronizzazione o fail-open;
- i timing tecnici della riconciliazione restano disponibili e una regressione
  verifica che il billing inizi prima della risposta del contesto Shopify.

## 0.9.23 — 23 agosto 2026

- lo stack Shopify passa ad API 14, App React Router 2 e Session Storage 6,
  mantenendo React Router 8 e TypeScript 7 con il peer riproducibile già
  verificato dal repository;
- `AppProvider` usa il contratto embedded della v2, che carica App Bridge tramite
  la chiave dell'app senza la precedente prop `embedded`;
- Wrangler, Cloudflare Vite/Vitest, Vite, Vitest, Oxlint e Oxfmt sono aggiornati
  alle patch e minor correnti, senza dipendenze residue o vulnerabilità note.

## 0.9.22 — 23 agosto 2026

- i partner development store, riconosciuti dal piano autorevole di Shopify,
  non richiedono più una recensione impossibile da inviare, evitando che la
  modale si riapra a ogni caricamento della Home embedded.

## 0.9.21 — 23 agosto 2026

- Validation e billing sono separati in moduli per dominio, accesso Shopify,
  persistenza e orchestrazione, mantenendo invariati gli export pubblici e il
  comportamento applicativo;
- la Home separa loader e action server-side dai componenti UI, mentre i
  cataloghi i18n e le suite monolitiche sono suddivisi per responsabilità;
- la fixture Validation usa la data locale corrente invece di una data fissa,
  evitando che la prova di 14 giorni renda i test dipendenti dal calendario;
- il gate app esegue serialmente i file che avviano Workers e D1, eliminando la
  contesa del cold start locale senza allargare il timeout delle assertion.

## 0.9.20 — 10 agosto 2026

- il billing riconosce le sottoscrizioni e gli acquisti che Shopify dichiara
  attivi anche quando l'ambiente di review marca la transazione come test;
- Production continua a creare addebiti reali, mentre le istruzioni reviewer
  verificano ora il piano attivo e l'abilitazione del controllo dopo
  l'approvazione Shopify.

## 0.9.19 — 7 agosto 2026

- la riconciliazione espone il retry separatamente dal codice operativo, così
  lock, duplicati attivi e cancellazioni subscription fallite non vengono
  mascherati da altri errori;
- la conversione a pagamento unico ricontrolla la lease prima di cancellare
  l'abbonamento e resta ritentabile se la lease non è disponibile o viene persa.

## 0.9.18 — 7 agosto 2026

- un duplicato Validation attivo osservato nel readback prevale sugli errori
  operativi precedenti, così il webhook ritenta la bonifica condivisa;
- la perdita della lease durante il refresh dell'entitlement resta un conflitto
  ritentabile invece di essere classificata come errore definitivo.

## 0.9.17 — 7 agosto 2026

- i webhook ritentano anche quando compare una Validation CF Ready duplicata e
  attiva durante il readback, riusando la bonifica condivisa al tentativo
  successivo invece di completare con un controllo ancora attivo.

## 0.9.16 — 7 agosto 2026

- se il Paese cambia durante la lease, la riconciliazione webhook ritenta sul
  contesto Shopify fresco invece di completare persistendo lo stato iniziale.

## 0.9.15 — 7 agosto 2026

- i webhook propagano anche il lock fallito della scrittura entitlement e
  ritentano la riconciliazione nella failure queue oltre il TTL della lease,
  invece di completare il job lasciando attivo un diritto scaduto.

## 0.9.14 — 6 agosto 2026

- fuori dall'Italia, il fallback azzera ancora l'entitlement se la Validation
  resta attiva, senza riattivarla dopo una disattivazione accettata da Shopify;
- la scrittura dell'entitlement rilegge Paese, regole e stato sotto la lease,
  ricontrolla la lease prima della mutation e non sovrascrive salvataggi merchant
  o attivazioni concorrenti.

## 0.9.13 — 6 agosto 2026

- i readback Shopify successivi alle riparazioni sicure della Validation usano
  un solo percorso fail-open: se Shopify non risponde, la riconciliazione
  conserva l'ultima osservazione certa e registra un errore operativo;
- disattivazione per cambio Paese e aggiornamento dell'entitlement non
  propagano più un errore `502` quando fallisce soltanto il readback finale;
- il gate app concede alla compilazione concorrente del pool Workers un budget
  coerente con gli import dinamici, evitando timeout prima delle assertion.

## 0.9.12 — 6 agosto 2026

- Regole, Messaggi e onboarding affidano al percorso condiviso di scrittura
  soltanto i campi modificati: la configurazione corrente viene ora preservata
  sotto la stessa lease usata per conflitto ottimistico, mutation e readback;
- ogni salvataggio elimina una lettura preliminare duplicata verso Shopify,
  senza cambiare attivazione, entitlement, comportamento fail-open o dati
  persistiti.

## 0.9.11 — 5 agosto 2026

- la Home avvia la lettura billing Shopify insieme allo stato commerciale D1
  e legge in parallelo onboarding, dichiarazione del campo “Interno” e data di
  attivazione; onboarding e Regole eliminano le stesse attese indipendenti;
- l’app non carica più manualmente Inter, già incluso da Polaris: nell’iframe
  resta un solo foglio dell’app e si evita un secondo font swap che poteva
  contribuire al layout shift;
- la risposta della Home espone `Server-Timing` per autenticazione, Shopify,
  billing e D1 usando soltanto nomi tecnici e durate, senza dati del merchant.
- il deploy Production crea le code webhook mancanti prima del Worker e, in
  caso di errore, ripristina soltanto i provider che erano già stati modificati.

## 0.9.10 — 5 agosto 2026

- i webhook registrano prima il claim idempotente in D1 e affidano il lavoro a
  Cloudflare Queues prima di rispondere a Shopify, evitando che riconciliazioni
  e cancellazioni lente superino la finestra di consegna senza perdere i retry;
- la coda ritenta cinque volte il lavoro fallito, poi una DLQ porta la ricevuta
  a `failed`; se D1 non accetta la finalizzazione, il messaggio continua a
  circolare senza essere eliminato, mantenendo token del claim, heartbeat ed
  eventi di errore sanitizzati;
- il gate Codex riconosce anche il verdetto pulito firmato per l’HEAD esatto e
  usa un solo trigger di review per commit, senza aprire task duplicati.

## 0.9.9 — 4 agosto 2026

- il rollback Production parte anche dopo un job cancellato, richiede uno
  snapshot Shopify valido prima delle migrazioni e verifica che Shopify e
  Worker siano davvero tornati alle versioni precedenti; Pages applica la
  stessa copertura ai deploy non conclusi con successo;
- Home e onboarding non dichiarano più avviata una prova già consumata e la
  procedura guidata propone direttamente i piani quando la prova non è più
  disponibile;
- la manutenzione segnala come errore ogni token Shopify senza una scadenza
  valida nel registro e usa l'autenticazione di `gh` anche per leggere i
  ruleset;
- istruzioni reviewer, screencast, fixture e runbook descrivono il percorso e
  il billing correnti, usando un indirizzo email sintetico sul dominio
  riservato `example.com`.

## 0.9.8 — 4 agosto 2026

- i body dei form delle route merchant sono limitati centralmente a 16 KiB
  prima del router: le richieste oltre soglia ricevono `413`, anche senza un
  `Content-Length` affidabile, mentre JSON e webhook restano invariati.

## 0.9.7 — 4 agosto 2026

- la voce «Home» torna nel menu senza reintrodurre il doppione che faceva
  sparire la navigazione: `/app` compare una sola volta e senza `rel="home"`;
  il titolo dell'app usa la radice predefinita, che inoltra già a `/app`
  dall'eliminazione della pagina di accesso (D-128, D-130);
- le istruzioni reviewer non promettono più che una charge Production sia
  gratuita su qualsiasi development store: il collaudo usa la prova di 14
  giorni e apre la conferma del piano senza approvarla (D-129).

## 0.9.6 — 4 agosto 2026

- il menu dell'app non sparisce più quando si torna alla Home da un link dentro
  una pagina: `/app` era dichiarata due volte in `s-app-nav`, una voce visibile
  e una con `rel="home"`, e ora è dichiarata una sola volta. La voce «Home»
  scompare dal menu: per tornare a casa si usa il titolo dell'app, come
  prevede App Bridge (D-130).

## 0.9.5 — 4 agosto 2026

- in Production gli addebiti dei merchant sono reali: `BILLING_TEST` vale
  `"false"`. Restava in modalità di prova per proteggere il reviewer, ma così
  l'app non poteva addebitare i merchant — il difetto contestato dal requisito
  1.2.2. Il reviewer usa invece la prova gratuita e non approva una charge
  Production (D-129). Il valore diventa effettivo al primo deploy Production
  successivo;
- audit di pre-submission e runbook di release non affermano più che il
  reviewer debba vedere addebiti di prova, e registrano la voce 2.3.1 come
  chiusa dalla rimozione della pagina di accesso.

## 0.9.4 — 4 agosto 2026

- `/auth/login` non risponde più con un errore del server: tolta la pagina in
  `0.9.3` quell'indirizzo ricadeva sulla rotta generica di autenticazione, e la
  libreria vi riconosceva il proprio percorso di accesso rispondendo `500` con
  il nome della funzione da chiamare e la configurazione interna. Ora inoltra a
  `/app` come la radice;
- l'E2E pre-OAuth controlla anche lo status e copre `/auth/login`: la versione
  precedente guardava solo il corpo della risposta, e un errore del server la
  attraversava senza far rumore.

## 0.9.3 — 4 agosto 2026

- l'URL dell'app non mostra più la pagina che chiedeva di digitare il dominio
  dello store: chi arriva finisce sempre nell'autenticazione. Quel form era il
  residuo del template per la distribuzione custom e faceva fallire il check
  automatico «Immediately authenticates after install» della pre-submission,
  perché i requisiti App Store vietano sia la richiesta manuale di un dominio
  `myshopify.com` sia una UI interagibile prima di OAuth (D-128);
- gli E2E verificano il percorso pre-OAuth al posto della pagina rimossa.

## 0.9.2 — 4 agosto 2026

- la prova non parte più da sola: la avvia il merchant, dalla procedura guidata
  o dalla Home, e chi preferisce sceglie subito una modalità a pagamento
  saltandola. Finché non la chiede non si consuma alcun giorno (D-126);
- l'interfaccia non dice più «Validation» né «validazione» ma **controllo nel
  checkout**: il termine tecnico non dice niente a chi vende, e conta se le
  regole valgono per i suoi clienti (D-127);
- la procedura guidata si apre con un benvenuto e dichiara subito che niente
  parte da solo;
- il blocco commerciale spiega che le tre modalità hanno le stesse funzioni e
  che i pagamenti li gestisce Shopify sulla fattura dello store;
- la card di preparazione accoglie chi apre l'app per la prima volta, offre di
  iniziare la prova invece di limitarsi a nominarla, e considera concluso quel
  passo anche durante la prova, non solo con un piano a pagamento;
- nella stessa card il passo della prova precede l'attivazione: senza un diritto
  valido «Attiva nel checkout» resta disabilitato, e chi seguiva l'ordine si
  fermava su un passo che non poteva completare;
- la card ha un'icona per ogni passo e non solo la spunta sui conclusi, il
  contatore è un badge accanto al titolo e il passo in corso sta in un riquadro
  proprio, così si distingue da ciò che resta da fare.

## 0.9.1 — 4 agosto 2026

- `wrangler.json` descrive l'ambiente `production`: Worker `cf-ready-prod`, D1
  `cf-ready-db-prod`, nessuna restrizione di store e addebiti di prova finché
  non sarà il canary a renderli reali;
- `shopify.app.toml` punta all'URL Production e vieta l'aggiornamento
  automatico degli URL, così un `shopify app dev` non riscrive l'app pubblica
  con un tunnel;
- il deploy Production ha un workflow manuale, vincolato a `main` e a un
  environment che richiede approvazione, che riconosce il primo deploy quando
  non esiste ancora un Worker da ripristinare;
- il preflight Production rifiuta un bundle costruito senza
  `CLOUDFLARE_ENV=production`: il plugin Vite fissa l'ambiente al momento della
  build, e senza quel controllo un deploy pubblicherebbe le variabili
  Development sotto il nome sbagliato senza segnalarlo.

## 0.9.0 — 3 agosto 2026

- Privacy e Termini dichiarano l'identità della persona fisica titolare, in
  italiano e in inglese; il nome non sta nel repository pubblico ma nel secret
  `OWNER_LEGAL_NAME`, che il workflow Pages inietta prima del deploy;
- i quattro documenti legali rispondono con `X-Robots-Tag: noindex`: restano
  pubblici e raggiungibili, fuori dai motori di ricerca. Lo smoke del deploy
  verifica l'header e l'assenza del segnaposto sulle pagine pubblicate;
- listing bilingue, reviewer instructions, copione dello screencast e piano
  degli screenshot sotto `docs/listing/`;
- feature image 1600 × 900 della listing, in italiano e in inglese;
- audit pre-submission App Store contro i requisiti scaricati dalla fonte, e
  record di release readiness che collega ogni gate alla sua prova o ne dichiara
  l'assenza;
- i valori di Codice Fiscale e PEC che il reviewer digiterà sono verificati dai
  test della Validation Function, così le istruzioni non possono divergere dal
  validatore;
- un test impedisce che il nome del titolare finisca nei sorgenti al posto del
  segnaposto e verifica che le quattro regole `noindex` restino nel file degli
  header.

## 0.8.6 — 2 agosto 2026

- la manutenzione mensile verifica l'ultimo esito di ogni workflow attivo e gli
  alert aperti Dependabot, CodeQL e Secret Scanning;
- lo stop point D1 per database coincide con il 50% della quota Free;
- gli E2E pubblici provano focus dello skip link e pagine legali/supporto IT/EN;
- una ricevuta durevole collega ogni riga della matrice M8 alla prova eseguita o
  al limite esplicitamente differito.

## 0.8.5

- Messaggi usa la Save Bar programmatica prevista da Shopify per stato custom:
  anche il ripristino dei testi apre uno stato salvabile e Annulla lo chiude.

## 0.8.4

- le pagine Regole e Messaggi affidano la Save Bar al form nativo App Bridge:
  Annulla ripristina i valori e chiude subito lo stato non salvato;
- le conferme di disattivazione, cancellazione e ripristino testi espongono una
  descrizione accessibile esplicita ai browser assistivi.

## 0.8.3 — 2 agosto 2026

- il timeout di readiness del tail Cloudflare usa una deadline monotona e
  include la durata effettiva delle probe;
- i metadati radice e workspace del lockfile restano allineati alla versione
  dello snapshot.

## 0.8.2 — 2 agosto 2026

- la verifica capacità attende fino a 60 secondi l'avvio del tail Cloudflare
  prima del carico, senza allentare soglie CPU, numero di eventi o errori;
- una regressione copre un tail disponibile oltre la precedente soglia di 15
  secondi.

## 0.8.1 — 2 agosto 2026

- TypeScript passa al compilatore nativo `7.0.2`, mantenendo configurazione
  strict, target e tipi espliciti e il parallelismo automatico previsto da TS7;
- Node.js passa alla security patch `26.5.1` in locale, manifest e workflow,
  mentre il gate documentale impedisce divergenze future della toolchain;
- la configurazione elimina `DOM.Iterable`, ormai incluso in `DOM`, e rende
  esplicito il controllo degli import con soli effetti collaterali.

## 0.8.0

- il deploy Development misura almeno cento invocazioni sintetiche dopo warm-up
  e fallisce oltre metà del limite CPU Free al `p95`, su errori o tail incompleto;
- il runbook operativo fissa stop point numerici per Workers, D1 e R2 e una
  matrice browser ripetibile senza conservare sessioni staff nel repository;
- gli E2E Playwright ripetibili coprono login bilingue, focus, viewport e sito pubblico
  WebKit; i flussi embedded che richiedono Shopify reale restano espliciti nella
  matrice manuale.

## 0.7.7 — 2 agosto 2026

- npm rende vincolante la policy degli script di installazione e nega
  esplicitamente la versione transitiva di `fsevents` non necessaria;
- la CI considera falliti gli E2E intermittenti e conserva le trace Playwright
  dei fallimenti per la diagnosi.

## 0.7.6 — 2 agosto 2026

- la CI esegue gli E2E pubblici Playwright richiesti dal ruleset di `develop`;
- npm passa alla `12.0.2` in locale e nei workflow, con lockfile v4;
- React Router passa alla `8.3.0`, eliminando l'advisory RSC senza eccezioni e
  correggendo nel manifest root la peer dependency Shopify troppo restrittiva;
- Dependabot resta attivo, con aggiornamento manuale del lockfile se il supporto
  npm 12 non è ancora disponibile.

## 0.7.5 — 2 agosto 2026

- React Router passa alla `7.18.2`, che applica il backport della correzione RSC
  restando compatibile con il pacchetto applicativo Shopify.

## 0.7.4 — 2 agosto 2026

- la manutenzione sicurezza non richiede approvazioni manuali e non invia
  notifiche di deploy per i controlli amministrativi GitHub.

## 0.7.3 — 2 agosto 2026

- tutti i filtri `jq` del readback ruleset sono eseguiti senza escape letterali
  e il contratto documentale copre l'intera classe di regressione.

## 0.7.2 — 2 agosto 2026

- il readback dei ruleset usa un filtro `jq` eseguibile senza escape letterali
  introdotti dalla serializzazione YAML.

## 0.7.1 — 2 agosto 2026

- la manutenzione GitHub limita il readback automatico ai dati esposti al token
  standard di Actions e richiede una conferma owner tracciata per i controlli
  amministrativi.

## 0.7.0 — 2 agosto 2026

- l'audit dipendenze ammette soltanto l'advisory React Router relativo alle API
  RSC instabili e fallisce se compare un nuovo advisory o se RSC viene attivato;
- Cloudflare, Wrangler, React Doctor e Shopify CLI sono aggiornati alle patch
  compatibili e tutte le dipendenze dirette sono bloccate a versioni esatte;
- un workflow mensile verifica firme npm, documenti, governance e workflow
  GitHub; ogni trimestre rilegge accessi e stato coordinato dei provider
  Development ed esegue lo smoke senza scritture remote;
- la cancellazione automatica globale dei branch GitHub è disattivata, mentre
  la pulizia mirata dei branch temporanei resta nel flusso di merge.

## 0.6.0 — 2 agosto 2026

- il workflow promosso su `main` esporta D1, cifra l'export prima di R2,
  mantiene otto slot settimanali e dodici mensili e prova ogni copia su un D1
  locale effimero; lo scheduler sul branch predefinito può soltanto avviare
  quella revisione Production;
- errori e webhook entrano sempre nei Workers Logs strutturati, gli eventi
  ordinari sono campionati al 10% e nessun record contiene lo shop domain;
- il runbook fissa query, soglie iniziali, procedura Traces solo Development,
  ripristino su un nuovo D1 e formato comune delle ricevute di deploy;
- i workflow Development e Pages producono ricevute leggibili e complete nel
  riepilogo GitHub Actions.

## 0.5.13 — 2 agosto 2026

- un errore nella lettura billing Shopify pubblica un entitlement `none`
  fail-open senza usare la cache D1 come verità alternativa;
- un webhook di disinstallazione consegnato dopo una reinstallazione usa il
  momento autenticato dell'evento e non cancella la nuova installazione;
- il preflight Development blocca nuove migrazioni distruttive che richiedono
  un rilascio compatibile in due fasi;
- il deploy Pages arma il rollback prima dell'upload, verifica sul dominio
  canonico un marker del commit, ritenta gli errori transitori e controlla la
  destinazione finale dei redirect;
- la chiave HMAC del ledger è dichiarata stabile e recuperabile, così le prove
  già fruite restano riconoscibili.

## 0.5.12 — 2 agosto 2026

- la retention oraria applica le soglie pubblicate a ricevute webhook, errori,
  eventi tecnici e billing, e cancella gli store scaduti in batch da 25;
- il registro antifrode delle prove usa HMAC-SHA-256 con un secret dedicato; le
  sessioni online non conservano nome, email, lingua o ruolo dell’admin. La
  migrazione azzera il solo ledger Development pre-HMAC, nato prima che l’app
  fosse disponibile a merchant esterni;
- i Termini chiariscono in italiano e inglese che la disinstallazione cancella
  automaticamente l’abbonamento ricorrente tramite Shopify;
- il sito usa URL interni canonici, skip link e un gate statico bilingue; menu e
  CSS sono stati semplificati senza dipendenze nuove;
- il sito Pages Production dispone di un workflow manuale, serializzato e
  vincolato a `main`, con gate completo, readback del commit, smoke e rollback;
- l’identificazione completa del titolare resta un gate della milestone di
  lancio, prima della submission e della disponibilità per merchant esterni.

## 0.5.11 — 2 agosto 2026

- la pagina Support mantiene per scelta il solo contatto email per le
  vulnerabilità, senza riferimenti al repository: il primo messaggio non deve
  contenere dettagli sfruttabili e serve a concordare un canale sicuro;
- il Master Plan distingue questo percorso pubblico dai canali di sicurezza
  disponibili direttamente nel repository;
- il comando locale di deploy Pages Production è rimosso: la corsia controllata,
  serializzata e vincolata a `main` resta il workflow pianificato in M8.

## 0.5.10 — 2 agosto 2026

- chiusi i rilievi Codex ancora aperti su billing, riconciliazione delle
  Validation, interfaccia merchant, supporto e sito pubblico, con copy italiano
  e inglese riallineato;
- gli store ancora disinstallati vengono cancellati automaticamente al termine
  dei 90 giorni dichiarati, mantenendo soltanto il ledger pseudonimizzato della
  prova;
- Privacy Policy e Termini dichiarano il canale iCloud, la conservazione delle
  metriche Cloudflare e il comportamento fail-open effettivo; l'owner ha
  approvato i testi legali e la conservazione pseudonimizzata del ledger;
- la pagina Support indica direttamente l'indirizzo email per le segnalazioni
  di sicurezza e non rimanda più a GitHub o al file `SECURITY.md`;
- il comando di deploy del sito fissa il branch Pages Production `main`, così
  l'esecuzione da `develop` non crea soltanto una preview;
- M8 include il workflow GitHub Actions controllato per Pages; l'integrazione
  Git Cloudflare resta disattivata per evitare una seconda corsia di deploy.

## 0.5.9 — 2 agosto 2026

- la Content-Security-Policy consente gli host dedicati agli asset e alla
  raccolta Cloudflare Web Analytics, incluso l'endpoint RUM effettivamente usato
  sul dominio `pages.dev`; Privacy Policy e documentazione riportano la
  destinazione corretta.

## 0.5.8 — 2 agosto 2026

- Cloudflare Web Analytics misura visite aggregate e prestazioni del solo sito
  pubblico, senza cookie, archiviazione locale, fingerprint o query string;
- la Content-Security-Policy consente il beacon Cloudflare e il relativo invio
  RUM allo stesso dominio;
- Privacy Policy italiana e inglese e documentazione operativa descrivono
  metriche, finalità, base giuridica e confini della misurazione.

## 0.5.7 — 2 agosto 2026

- su telefono il menu resta visibile per i primi 240 pixel di scorrimento dalla
  cima, aspetta ancora un istante prima di ritirarsi e usa una transizione più
  morbida; quando si risale ricompare senza ritardo.

## 0.5.6 — 1 agosto 2026

- via il restringimento della testata allo scorrimento;
- su schermo largo il menu resta agganciato; su telefono si ritira mentre si
  scende e torna appena si risale, con `site/menu.js`: due comportamenti, nessuna
  dipendenza, e la Content-Security-Policy passa a `script-src 'self'` invece di
  ammettere codice in linea. Senza JavaScript il sito resta utilizzabile;
- il menu segna dove ci si trova: la sezione in vista sulla Home, la pagina
  aperta altrove, con una sottolineatura spessa che non dipende dal colore;
- le griglie chiudono le righe: sei schede in tre colonne e quattro in due,
  invece di lasciare buchi in fondo. Anche i tre passi stanno su una riga sola;
- i bottoni hanno tutti la stessa altezza, perché `a` e `button` avevano
  metriche diverse;
- il cambio lingua si distingue dalle voci ordinarie del menu;
- nell'esempio del checkout la sedicesima lettera non è più in grassetto: il
  codice si legge già come non valido dal bordo e dal messaggio;
- un test di billing falliva per due ore al giorno, ovunque e anche in CI: si
  aspettava la scadenza dell'abbonamento in UTC, mentre l'app la esprime nel
  fuso dello store. Se la scadenza cadeva fra le 22:00 UTC e la mezzanotte, a
  Roma era già il giorno dopo. Ora il test fissa la scadenza a mezzogiorno UTC,
  fuori dalla finestra ambigua.

## 0.5.5 — 1 agosto 2026

- il menu del sito porta anche alla Home, resta agganciato in alto mentre si
  scorre e si stringe dopo i primi centimetri di scorrimento, senza una riga di
  JavaScript: l'animazione è legata alla posizione, quindi si riavvolge da sé
  risalendo e non obbliga ad allentare la Content-Security-Policy;
- i collegamenti interni scorrono invece di saltare, e chi ha chiesto al sistema
  meno animazioni continua a vedere lo scatto secco;
- i richiami all'installazione non portano più a un 404: sono pulsanti
  disabilitati che dicono di aspettare la pubblicazione. Un collegamento rotto
  promette una destinazione che non esiste, un pulsante spento no;
- i testi del sito sono riscritti in un italiano parlato, con periodi di
  lunghezza diversa e meno costruzioni simmetriche. Nei due documenti legali
  l'intervento riguarda solo le frasi di raccordo: le clausole restano quelle.

## 0.5.4 — 1 agosto 2026

- il sito ha un ritmo verticale unico: ogni sezione porta la stessa mezza
  distanza sopra e sotto, le fasce a fondo pieno respirano di più e i tre punti
  fermi sotto il primo schermo diventano una sezione invece di un blocco fuori
  dal flusso. Spariscono gli stili in linea che davano a ogni blocco uno stacco
  diverso;
- il marchio in testata riporta alla Home e il piè di pagina della Home elenca
  anche sé stessa, come già fanno le altre pagine.

## 0.5.3 — 1 agosto 2026

- il registro delle operazioni di M7 raccoglie i due deployment del sito, lo
  snapshot Development `0.5.2`, l'esito dei gate della milestone e i residui:
  identità del titolare, link alla listing e screenshot dell'app;
- M7 è dichiarata completata nel Master Plan; il completamento dell'identità
  del titolare resta programmato in M9.

## 0.5.2 — 1 agosto 2026

- la Home pubblica passa da scheda tecnica a pagina che spiega e convince:
  problema, tre passi, cosa controlla davvero il motore — omocodia e date
  impossibili comprese — casi in cui non blocca, dati, prova e domande di chi
  deve ancora installare. Le illustrazioni sono forme del sistema, non
  fotografie, e lo schema del checkout è dichiarato tale invece di imitare la UI
  di Shopify;
- i richiami all'installazione puntano a un URL provvisorio della listing, che
  non esiste ancora: il segnaposto è registrato in §27 con la milestone che lo
  sostituisce;
- la direzione di brand §9.1 registra la decisione: cambia la densità della
  Home, non il registro, e restano fermi i divieti su prove sociali, logo wall e
  finte schermate.

## 0.5.1 — 1 agosto 2026

- la riconciliazione conserva lo stato attivo quando Shopify lascia una
  Validation CF Ready duplicata in esecuzione;
- la lease viene rinnovata durante le operazioni condivise e la disattivazione
  prosegue in best effort sugli altri duplicati dopo un errore per risorsa;
- i contratti tecnici includono i codici operativi delle Validation duplicate.

## 0.5.0 — 1 agosto 2026

- sito pubblico bilingue in `site/`, statico e senza framework: Home, Privacy
  Policy, Termini e Assistenza in italiano e in inglese, con i token di brand e
  nessuna richiesta di rete verso terzi;
- il sito non ripete quello che l'app già dice: la FAQ operativa resta in Guida
  e FAQ e i prezzi restano nell'app e nell'App Store, che sono le fonti che
  restano aggiornate da sole;
- `SECURITY.md` completa la policy di §21.9 con recapito alternativo, regole di
  disclosure coordinata e perimetro delle segnalazioni: fail-open e validazione
  formale sono comportamenti voluti, non vulnerabilità;
- registrato in §22 l'esito della verifica sull'Email binding Cloudflare, che
  invia soltanto da un dominio proprio onboardato: senza dominio vale il
  fallback `mailto:`, quindi niente numero richiesta e niente tabella
  `support_requests` nella 1.0;
- la Guida non promette più un canale «appena disponibile»: indica la casella di
  assistenza e offre un collegamento che prepara il messaggio con i soli dati
  dell'allowlist di §22, che il merchant legge e può cancellare prima di
  inviare; lo stesso contatto compare nella schermata Store non supportato, dove
  serve di più perché l'app non è utilizzabile;
- allineate le fonti canoniche: FR-090, §12.1, §12.2, §14.11, §18.3, §19.1 e §22.

## 0.4.39 — 1 agosto 2026

- la scelta di un piano apre nuovamente l'approvazione Shopify fuori dall'iframe;
- la Home offre la riparazione esplicita della configurazione e segnala le
  Validation CF Ready duplicate, disattivandole in fail-open senza sceglierne o
  cancellarne una.

## 0.4.38 — 1 agosto 2026

- regole e onboarding riusano lo stesso parser degli enum di configurazione,
  eliminando due implementazioni duplicate senza cambiare il comportamento.

## 0.4.37 — 1 agosto 2026

- la riconciliazione percorre tutti gli acquisti una tantum prima di dedurre un
  rimborso e impedisce duplicati mentre un acquisto attende approvazione;
- sottoscrizioni, conversioni e cancellazioni condividono la lease per store,
  così una cancellazione ordinaria non può sottrarre la proratazione a una
  conversione una tantum;
- la generazione tariffaria resta acquisita durante la prova e la continuità
  commerciale, ma una nuova sottoscrizione dopo cessazione completa usa il
  listino corrente;
- il runner Workers risolve direttamente gli entrypoint React, evitando gli
  errori dovuti agli spazi nel percorso locale del repository.

## 0.4.36 — 1 agosto 2026

- i checkout con consegna italiana bloccano i campi fiscali obbligatori omessi
  da Shopify con un errore generale; senza consegna osservabile restano
  fail-open;
- contratti, copy merchant, audit e Master Plan descrivono lo stesso confine e
  mantengono la verifica wallet reale nel gate M10.

## 0.4.35 — 1 agosto 2026

- il session adapter restituisce tutte le sessioni dello store senza troncarle
  dopo le prime 25.

## 0.4.34 — 1 agosto 2026

- anche l’anteprima di Regole checkout usa l’entitlement autorevole e segnala
  una Validation attiva con piano non attivo.

## 0.4.33 — 1 agosto 2026

- onboarding e Home derivano dallo stesso punto lo stato operativo della
  Validation e dichiarano quando è attiva ma il piano non lo è.

## 0.4.32 — 1 agosto 2026

- riaprendo una configurazione completata, l’onboarding descrive lo stato reale
  della Validation e, se è già attiva, termina con una sola azione di revisione;
- una revisione non riscrive regole invariate né persiste nuovamente i passaggi,
  e l’evento finale registra lo stato effettivo della Validation.

## 0.4.31 — 1 agosto 2026

- onboarding rifiuta passi non interi o fuori intervallo e una scrittura
  tardiva non può spostare una procedura già completata dal passo iniziale;
- checkbox e istruzioni condividono lo stesso stato React;
- la Setup guide mostra spunte solo sui passi conclusi e usa una griglia CSS
  nativa che riduce le colonne con lo spazio disponibile.

## 0.4.30 — 1 agosto 2026

- la cancellazione del rinnovo richiede una conferma Polaris esplicita prima
  di inviare la mutation Shopify e mantiene visibile lo stato di caricamento.

## 0.4.29 — 1 agosto 2026

- login e relativi errori seguono la locale comune italiana/inglese;
- Regole e Messaggi nascondono le rispettive conferme alla prima modifica
  successiva, anche se la bozza torna poi ai valori salvati;
- Home e onboarding mostrano il caricamento della sola azione fetcher in corso
  e la Home descrive lo stato reale della Validation.

## 0.4.28 — 1 agosto 2026

- la dichiarazione merchant sul campo “Interno” viene persistita in D1 soltanto
  dopo che Shopify ha accettato il salvataggio o l'attivazione associata.

## 0.4.27 — 1 agosto 2026

- ogni scrittura Validation riconcilia prima il billing autorevole Shopify,
  conservando lo stato D1 noto soltanto se il readback non è disponibile e
  interrompendosi se la successiva sincronizzazione locale fallisce;
- il readback confronta l'intera configurazione canonica, inclusi messaggi e
  diritto, e attivazione/disattivazione conservano la config letta nella lease;
- una Validation spenta non può essere attivata senza prova o piano valido e le
  azioni merchant restano disabilitate finché manca il diritto.

## 0.4.26 — 1 agosto 2026

- errori di trasporto o parsing Shopify restano nei risultati tipizzati di
  billing e Validation, così le action mostrano il feedback contestuale;
- il ritorno billing usa sempre lo shop autenticato e conserva soltanto un
  `host` coerente con il contesto Admin corrente;
- il server rifiuta un piano ricorrente uguale a quello già attivo prima di
  creare una nuova approvazione Shopify.

## 0.4.25 — 1 agosto 2026

- conto operativo ed evento billing vengono scritti atomicamente e l'evento
  usa prezzo e valuta della risorsa Shopify effettiva;
- due primi accessi concorrenti registrano un solo evento di avvio prova;
- il ledger è descritto come pseudonimizzato, senza attribuire a SHA-256
  proprietà di anonimizzazione.

## 0.4.24 — 1 agosto 2026

- il test delle migrazioni copre l'upgrade `0001`–`0006` → `0007` → `0008` con
  dati preesistenti e il vincolo di unicità degli eventi webhook;
- le ricevute storiche distinguono le opzioni allora sicure dal rollback
  corrente con Worker compatibile e migrazione forward-fix;
- commento e retention di `shop/redact` mantengono Shopify autorevole per gli
  acquisti una tantum e limitano il ledger alla prova fruita.

## 0.4.23 — 1 agosto 2026

- un errore, timeout o annullamento dopo lo snapshot iniziale avvia un job di
  rollback indipendente, ripristina lo snapshot Development coordinato
  precedente e ne verifica il commit su Worker e Shopify;
- un webhook interrotto mentre era `processing` può essere riacquisito dopo
  cinque minuti; un heartbeat impedisce handler paralleli ancora vivi, solo il
  claim corrente può chiudere la ricevuta e la disinstallazione applica stato,
  sessioni ed evento nello stesso batch senza confondere un rinnovo di sessione
  o un claim precedente alla migrazione con una reinstallazione; gli eventi
  sono deduplicati per webhook e `shop_redacted` nasce nello stesso batch della
  cancellazione, anonimizzando anche ricevute pre-migrazione già parzialmente
  elaborate e le altre ricevute dello stesso dominio.

## 0.4.22 — 1 agosto 2026

- il deploy Development applica le migrazioni D1, pubblica e rilegge il Worker
  dello stesso commit, esegue lo smoke e soltanto dopo pubblica Shopify; prima
  di ogni scrittura accetta come rollback solo Worker e Shopify già coordinati;
- il preflight verifica ogni target Development nella chiave e nel file che lo
  possiedono, così un nome Worker errato non può passare grazie all'URL corretto.

## 0.4.21 — 31 luglio 2026

- al quarto passo `Attiva nel checkout` sembrava non fare nulla: la validazione
  veniva attivata e la procedura conclusa, ma la schermata finale dipendeva dal
  passo locale, che dopo l'attivazione resta il quarto, quindi non compariva
  mai. La chiusura viene ora riconosciuta esplicitamente.

## 0.4.20 — 31 luglio 2026

- riaprendo la procedura guidata si torna dove si era rimasti: il passo veniva
  ricordato solo al salvataggio delle regole, quindi si ripartiva da un valore
  vecchio. Ora ogni transizione lo scrive, su un canale che non viene mai
  riletto — è la rilettura, non la scrittura, che faceva rimbalzare la pagina;
- nella procedura, spuntare la dichiarazione sul campo “Interno” mostra i due
  passaggi da fare in Shopify, come già in Regole checkout;
- la guida di configurazione dispone i passi in riga invece che incolonnati:
  tre righe corte lasciavano vuota tutta la larghezza della card. La
  spiegazione riguarda solo il passo in corso e sta sotto, e l'azione torna in
  fondo;
- il marchio in fondo alla colonna laterale è centrato.

## 0.4.19 — 31 luglio 2026

- la procedura guidata non salta più passi e non si blocca: il passo vive
  soltanto nello stato della pagina, mentre prima lo stato locale e quello del
  server si contendevano lo stesso valore. Il server lo riceve quando la
  procedura si chiude;
- i radio del secondo passo non sono più controllati: riscriverli a ogni render
  faceva sfarfallare la sezione PEC e poteva far fallire il gestore
  dell'evento, lasciando `Continua` senza risposta. I valori si leggono dal
  modulo al salvataggio, come in Regole checkout;
- la guida di configurazione mette l'azione sulla riga del titolo invece che in
  fondo: il blocco era corto e largo, con una colonna vuota a destra;
- il marchio compare in fondo alla colonna laterale della Home, come firma, e
  nel primo passo della procedura. A-16 è estesa di conseguenza.

## 0.4.18 — 31 luglio 2026

- nella procedura guidata il terzo passo non andava né avanti né indietro:
  `Continua` aveva il numero del passo scritto a mano, e `Indietro` veniva
  annullato dall'avanzamento automatico che seguiva il salvataggio delle
  regole, perché guardava se l'ultima azione era riuscita invece di quale
  azione fosse;
- la guida di configurazione era tutta cornici e vuoti: via i riquadri per
  passo, che erano riquadri dentro un riquadro con il fianco vuoto, e resta
  aperto solo il primo passo ancora da fare. I passi conclusi si riducono a
  una riga con la spunta.

## 0.4.17 — 31 luglio 2026

- la procedura guidata si apre come finestra a schermo intero sopra la Home
  invece di cambiare pagina, usando il componente che Shopify prevede per i
  flussi multi-passo. Il codice della procedura resta uno solo;
- spuntare “Uso il campo Interno per il Codice Fiscale” non salvava nulla: la
  spunta veniva letta dalla proprietà dell'elemento, che nello shadow DOM può
  non esserci, invece che dal modulo;
- compariva un “Passo 0 di 4” con la schermata vuota: la colonna del passo
  nasce a zero e il valore predefinito non scattava su una riga già esistente;
- avanti e indietro non fanno più rimbalzare l'altezza del riquadro: il passo
  vive nello stato della pagina e la scrittura viaggia in sottofondo, senza il
  giro sul server a ogni transizione. Il secondo passo resta l'eccezione,
  perché scrive su Shopify e deve aspettare l'esito.

## 0.4.16 — 31 luglio 2026

- la Home apre con la guida di configurazione, la composizione `Setup guide`
  che Polaris pubblica: passi con stato reale, spunta di completamento,
  contatore di avanzamento e il proprio collegamento. Sparisce per sempre a
  onboarding concluso (D-063), mentre `Prossimo passo` resta indipendente;
- i passi hanno un completamento oggettivo. “Fai un ordine di prova” resta
  fuori: CF Ready non legge gli ordini e non è nel suo perimetro;
- la procedura guidata mostra i passi già fatti con la spunta, non solo il
  contatore;
- via i collegamenti dalle righe di configurazione in Home: restano dati.

## 0.4.15 — 31 luglio 2026

Difetti trovati rileggendo M6 per intero.

- riaprendo l'onboarding non si passava oltre il primo passo: il contatore
  arrivava da D1 ma veniva forzato a uno finché lo stato risultava concluso,
  quindi `Continua` scriveva e la pagina tornava indietro;
- la riga dei messaggi era sparita dal primo blocco della Home e le etichette
  della configurazione non erano più collegamenti: entrambe erano andate perse
  riscrivendo la Home per assorbire il Piano;
- il banner di errore aveva perso la distinzione fra una lettura commerciale
  fallita e una divergenza di sincronizzazione, che era stata introdotta con la
  `0.4.9`.

## 0.4.14 — 31 luglio 2026

Chiusura di M6: onboarding, prompt recensioni e registro delle operazioni.

- procedura guidata in quattro passi: perimetro e limiti, scelta delle regole,
  cosa succede nel checkout con i messaggi in revisione, riepilogo con
  l'avviso sul campo “Interno” e le due azioni finali. Si torna indietro, le
  regole scelte si salvano subito e attivare resta separato dal salvare;
- completare senza attivare conserva la configurazione, la checklist della Home
  non ricompare più e la procedura resta riapribile dalla Guida senza azzerare
  nulla;
- la richiesta di recensione usa la modale nativa di Shopify e parte solo a
  onboarding concluso, con la validazione attiva da almeno sette giorni e
  nessun errore aperto — mai da un'azione del merchant;
- `docs/evidence/2026-07-31-m6-ui-completa.md` registra i quattordici snapshot
  della milestone, la migrazione, i gate live e i residui dichiarati;
- la navigazione passa a quattro voci: `Piano e fatturazione` è assorbita dalla
  Home, con lo stato commerciale nella colonna laterale e la scelta della
  modalità in quella principale;
- la Home porta dove si agisce: il prossimo passo ha il suo collegamento, le
  regole e i messaggi si raggiungono dalle righe di configurazione, e una riga
  nuova dice se i testi per il cliente sono ancora quelli predefiniti;
- l'automazione degli E2E di §23.10 è rimandata a M8, dove è registrata come
  decisione di dipendenza con il perimetro proposto.

## 0.4.13 — 31 luglio 2026

- i titoli delle voci tornano in grassetto con `strong`, l'elemento nativo:
  è inline, quindi il segnalino di apertura resta sulla riga del titolo;
- l'aside della Guida porta ai tre punti in cui si configura ciò di cui le
  voci parlano;
- l'introduzione ha una misura di lettura contenuta invece di attraversare
  tutto lo schermo;
- la sezione delle voci ha un titolo e il comando di apertura sta alla sua
  destra, dove l'Admin colloca le azioni di sezione.

## 0.4.12 — 31 luglio 2026

- il marchio non è più circondato da spazio vuoto: senza un rapporto
  dichiarato l'immagine assumeva un riquadro quadrato e la lockup, larga più
  di cinque volte la sua altezza, restava centrata in mezzo al nulla;
- il segnalino di apertura delle voci resta sulla riga del titolo:
  un'intestazione dentro `summary` è un elemento di blocco e lo mandava a capo.
  Il titolo è ora un testo forte, inline e comunque in grassetto;
- con i titoli su una riga sola la spaziatura fra le voci si stringe.

## 0.4.11 — 31 luglio 2026

Revisione della Guida dopo la lettura dei contenuti.

- le voci passano da ventuno a quindici, accorpando invece di tagliare:
  fatturazione estera, eccezioni automatiche, ritiro in negozio e checkout
  accelerati rispondevano tutte alla stessa domanda reale, cioè perché un
  ordine sia passato senza i dati richiesti, e ora sono una voce sola;
- l'ordine segue l'importanza per il merchant: funzionamento, casi limite,
  commerciale, operativo;
- la voce su Partita IVA e Codice SDI dichiara i limiti tecnici invece di una
  preferenza di prodotto;
- il titolo di ogni voce è un'intestazione, non testo forte: pesa di più ed è
  la struttura corretta per chi naviga con uno screen reader;
- un solo comando apre e chiude tutte le voci;
- dove compare il marchio ora c'è la lockup completa con la scritta, in Guida
  e nella schermata di store non supportato;
- in Home `Guida e assistenza` torna dopo `Prossimo passo`, che è l'ordine
  di §15.3.

## 0.4.10 — 31 luglio 2026

Pagina `Guida e FAQ`, glossario canonico e completamento di `Store non
supportato`.

- ventuno voci espandibili con le risposte previste da §15.7, bilingui: cosa
  controlla l'app e cosa no, eccezioni automatiche, ritiro in negozio,
  significato di “formalmente valido”, PEC, modalità di visualizzazione degli
  errori, checkout accelerati, campo “Interno”, prova e pagamenti, privacy,
  limitazioni;
- `docs/glossario.md`: termini e traduzioni IT/EN per interfaccia, checkout,
  assistenza e documenti pubblici, come chiede §16.5;
- la Home ha il blocco `Guida e assistenza` di §15.3, che finora non aveva una
  destinazione, e `Store non supportato` rimanda alla Guida;
- la Guida porta l'illustrazione del marchio ammessa da A-16: è documentazione,
  non una superficie operativa.

## 0.4.9 — 31 luglio 2026

Correzioni dalla rilettura di `Piano e fatturazione`.

- il passaggio a pagamento unico mostra anche il costo netto stimato, non solo
  il credito: FR-081 chiede prezzo, periodo residuo, credito e costo netto
  prima di creare l'acquisto;
- un rinnovo già cancellato non propone più di cancellarlo una seconda volta:
  dichiara che l'accesso resta fino a fine periodo pagato;
- il banner di errore distingue una lettura commerciale fallita da una
  divergenza di sincronizzazione: prima mostrava il testo commerciale per
  qualunque codice;
- rimosse quattro voci di dizionario rimaste senza lettore quando il Piano ha
  lasciato la Home.

## 0.4.8 — 31 luglio 2026

Pagina `Piano e fatturazione`, con i due residui che M5 aveva lasciato a M6.

- il blocco Piano lascia la Home e diventa una pagina, che riconcilia con
  Shopify a ogni apertura come chiede §11.6;
- la data del primo addebito compare accanto a ogni modalità, non in un
  riepilogo: è il giorno dopo la fine dei giorni di prova ceduti a Shopify
  (§14.6);
- avvisi di prova a sette giorni, tre giorni e all'ultimo giorno, in app e
  senza conto alla rovescia: si dice la data (FR-077, §14.3). Compaiono sia in
  Home sia nella pagina Piano;
- l'annuale è etichettato `Consigliato`, senza percentuali di risparmio
  (D-070);
- periodo corrente, prossimo addebito e generazione tariffaria acquisita sono
  dichiarati; la cancellazione ordinaria spiega che l'accesso resta fino a fine
  periodo pagato, senza rimborsi parziali.

## 0.4.7 — 31 luglio 2026

Rifiniture di `Messaggi al cliente` dai gate live.

- l'introduzione era incollata al primo box: `s-page` spazia le sezioni, non un
  paragrafo sciolto, quindi la distanza va dichiarata;
- i campi crescono con il testo. Polaris non ha un campo che si ridimensiona da
  solo, e a 200 caratteri il messaggio finiva in uno scroll interno proprio nel
  momento in cui serve vederlo tutto per decidere cosa tagliare;
- il riquadro laterale non ripete più le stesse frasi che stanno nei campi
  accanto: dice quali messaggi il cliente può davvero incontrare con le regole
  attive. Con un campo non gestito i suoi due messaggi non li legge nessuno, e
  da questa pagina non si poteva sapere.

## 0.4.6 — 31 luglio 2026

Pagina `Messaggi al cliente` e spaziatura uniforme fra le colonne.

- nuova pagina `Messaggi al cliente`: otto testi, quattro per lingua, con
  contatore, limite di 200 caratteri, divieto di valore vuoto e ripristino dei
  testi predefiniti separato per lingua con conferma. Il salvataggio conserva
  regole e stato della Validation e passa dallo stesso controllo ottimistico
  delle altre pagine;
- le due lingue sono due sezioni entrambe visibili invece di due schede:
  Polaris non ha un componente tab e costruirlo a mano significherebbe
  reimplementarne l'accessibilità. Annotato in §15.5 del Master Plan;
- la spaziatura fra i box è ora la stessa nelle due colonne di tutte le
  pagine: la colonna principale usava uno stack esplicito e quella laterale la
  spaziatura della pagina, che non coincidono. Ora la dà `s-page` per entrambe.

## 0.4.5 — 31 luglio 2026

- etichetta e modalità tornano vicine: una griglia `1fr auto` le spingeva ai
  due bordi opposti della card, e su schermo largo si leggevano come due cose
  scollegate;
- la distanza fra i box della seconda colonna è ora uguale a quella di tutti
  gli altri: la colonna laterale aveva un contenitore in più della principale e
  ne sommava la spaziatura. Stessa correzione in Regole checkout, dove il
  difetto non si notava ma la costruzione era identica.

## 0.4.4 — 31 luglio 2026

- le azioni della Home non venivano rese: dopo le regole attive restava uno
  spazio vuoto al posto di `Modifica regole` e `Disattiva nel checkout`. Il
  gruppo di bottoni è sostituito dallo stack in linea che nella stessa card
  funziona;
- `Prossimo passo` passa nella seconda colonna sotto il Piano: sono le due cose
  che il merchant può fare adesso, e la colonna principale resta stato e
  riferimento;
- tolto il filetto fra le regole attive e le azioni, che non separava nulla di
  utile.

## 0.4.3 — 31 luglio 2026

Terzo giro di correzioni dai gate live, tutte sull'aspetto e sulla reattività.

- via gli sfondi grigi: il fondo pagina dell'Admin è già grigio, quindi un
  riquadro `subdued` era grigio su grigio e per di più in Polaris legge come
  “disattivato”. Tutti i blocchi sono ora card bianche uniformi, e la gerarchia
  la fanno struttura e tipografia;
- la distanza fra i blocchi della Home è dichiarata invece di essere lasciata
  alle regole implicite della pagina: `Prossimo passo` restava attaccato al
  blocco sopra;
- ogni navigazione accende l'indicatore di caricamento nativo dell'Admin: App
  Bridge cambia l'URL al clic mentre React Router aspetta il loader, e senza
  segnale il clic sembrava ignorato;
- il primo blocco della Home non è più una riga sola. Ha un titolo che
  dichiara lo stato — compreso il caso “attiva ma piano non attivo”, che prima
  non aveva un nome — la conseguenza per il cliente, le due regole attive e le
  azioni. `Configurazione corrente` era un blocco a sé magro quanto quello:
  ora è dentro, e la Home ha un riquadro in meno.

## 0.4.2 — 31 luglio 2026

Secondo giro di correzioni dai gate live, con la revisione visiva delle due
pagine.

- i bottoni non sono più fratelli nudi: stanno in `s-button-group`, e le azioni
  non passano più da un `<form>` per bottone, che li isolava dalla spaziatura e
  mandava a capo quello di attivazione;
- il Save Bar è pilotato dalla pagina invece che dal confronto automatico, che
  non si spegneva quando il merchant tornava sui suoi passi: lo stato “da
  salvare” ora si calcola sui valori salvati e correnti;
- Stato e anteprima rientrano nel limite di tre frasi per blocco di §7.7, con
  un test che percorre le combinazioni più affollate. La Home riassume in una
  riga, Regole spiega;
- le due pagine non sono più pile di contenitori uguali: la frase di esito è il
  titolo della schermata, i blocchi di riferimento diventano riquadri leggeri e
  Regole mette l'anteprima nell'aside, accanto alle decisioni invece che sotto;
- il titolo dell'app nella barra laterale riporta alla Home invece che al form
  di accesso: la rotta di casa non era dichiarata ad App Bridge. La voce `Home`
  resta comunque visibile nel menu;
- il blocco Piano era rimasto in italiano: ora è nel dizionario come il resto,
  e importi e date seguono la lingua di chi guarda invece di essere sempre
  all'italiana. La valuta dei piani ha una sola definizione.

## 0.4.1 — 31 luglio 2026

Correzioni dai gate live sul dev store.

- la conferma di `Disattiva nel checkout` non aveva alcun pulsante: il modulo
  era nello slot dove Polaris si aspetta un bottone, quindi la modale mostrava
  il testo e non permetteva di disattivare nulla;
- le sezioni di `Regole checkout` erano attaccate fra loro: il modulo che le
  racchiude sta fuori dal layout della pagina e ora le impila con la
  spaziatura Polaris;
- i valori del modulo tornano al DOM: riscriverli a ogni render faceva vedere
  al Save Bar una modifica anche quando il merchant era tornato sui suoi
  passi, per esempio togliendo una spunta appena messa;
- le istruzioni sul campo “Interno” erano sbagliate. I passaggi reali sono
  due: portare la seconda riga dell'indirizzo su “Facoltativo” o “Non
  includere” in Impostazioni → Checkout, e rimettere l'etichetta originale da
  “Gestisci la lingua del checkout” o da Impostazioni → Lingue se la lingua è
  tradotta.

## 0.4.0 — 31 luglio 2026

M6, primo strato: interfaccia bilingue, Home riscritta e pagina Regole
checkout.

- la lingua dell'interfaccia segue l'amministratore Shopify corrente, letta dal
  parametro `locale` e dall'header impostato da App Bridge, senza librerie e
  senza preferenze salvate;
- nuova pagina `Regole checkout`: tre modalità per Codice Fiscale e PEC,
  eccezioni automatiche non modificabili, avvisi preventivi, Save Bar nativa e
  anteprima testuale che dice cosa vedrà il cliente;
- il contratto di configurazione di §11.1 esce da `validation.server.ts` e vive
  in `app/config.ts`, con lettura tollerante che torna ai default invece di
  propagare valori fuori contratto;
- salvataggio e attivazione passano da un percorso unico con lease, scrittura
  intera e readback: il primo salvataggio crea la Validation disattivata, e
  salvare non attiva mai (FR-051);
- i default di prima installazione sono quelli di FR-050: entrambi i campi non
  gestiti, non più regole fisse di sviluppo;
- il limite di Validation attive di Shopify ha ora un codice stabile
  `validation_limit_reached` e un'istruzione operativa, al posto del messaggio
  grezzo di Shopify (FR-098);
- Home riscritta: stato come conseguenza per il cliente, eccezioni automatiche,
  un solo prossimo passo e la dichiarazione FR-058 sul campo “Interno”, con la
  migrazione `0007` che aggiunge le colonne di stato UI;
- il diritto scritto nel metafield viene ricalcolato a ogni scrittura anche dal
  conto commerciale: prima l'attivazione poteva scriverlo guardando la sola
  prova;
- il salvataggio delle regole ha il controllo ottimistico di §11.4: se un'altra
  sessione ha cambiato la configurazione nel frattempo, la scrittura non parte
  e il merchant lo legge invece di sovrascrivere il lavoro altrui;
- la dichiarazione sul campo “Interno” non si revoca più da sola quando il
  Codice Fiscale torna “Non gestito” e il blocco esce dallo schermo;
- una Validation attiva senza piano non viene più descritta come disattivata:
  è un terzo stato e dice la causa vera;
- la schermata `Store non supportato` indica dove correggere l'indirizzo dello
  store e porta l'illustrazione del marchio ammessa dalla nuova decisione di
  brand A-16, che apre il colore alle sole illustrazioni su superfici senza
  azioni operative.

## 0.3.6 — 30 luglio 2026

- la conversione a pagamento unico è serializzata dalla lease per store: due
  riconciliazioni simultanee chiedevano entrambe la cancellazione
  dell'abbonamento e registravano l'evento due volte;
- la contesa sulla lease non viene più mostrata al merchant come errore: se
  un'altra riconciliazione sta già scrivendo, si esce senza segnalare nulla.

## 0.3.5 — 30 luglio 2026

- registrato il topic `app_purchases_one_time/update`: senza, un rimborso che
  revoca il diritto veniva recepito solo alla successiva apertura dell'app. Il
  gestore dei due topic billing è ora un endpoint unico.

## 0.3.4 — 30 luglio 2026

- il piano già attivo non viene più riproposto: premerlo creava un addebito che
  sostituiva sé stesso, senza alcun effetto utile per il merchant;
- nessuna rivalidazione mentre la pagina esce verso l'approvazione Shopify,
  nemmeno sulla rotta padre: la richiesta interrotta a metà faceva comparire un
  errore per il tempo del redirect.

## 0.3.3 — 30 luglio 2026

- l'app Development si installa solo sullo store di sviluppo: la distribuzione
  pubblica, necessaria alla Billing API, la renderebbe installabile da chiunque
  conosca il `client_id`, che è nel repository pubblico;
- il ritorno dall'approvazione riporta il merchant dentro l'admin, con `shop` e
  `host`: senza, atterrava sul Worker fuori da Shopify;
- nessuna rivalidazione quando la pagina sta per essere sostituita
  dall'approvazione Shopify.

## 0.3.2 — 30 luglio 2026

- un rifiuto di Shopify sulla creazione dell'addebito viene registrato con il
  messaggio originale: senza, resta indistinguibile da un guasto di rete.

## 0.3.1 — 30 luglio 2026

- l'addebito viene creato con le mutation Billing dell'Admin API e l'URL di
  conferma viene aperto a livello superiore: il redirect gestito dalla libreria
  non sopravviveva alla richiesta dentro l'iframe embedded e faceva fallire
  l'intera pagina dell'app.

## 0.3.0 — 30 luglio 2026

Milestone M5, billing. Rilasciata in Development.

- prova comune di quattordici giorni, avviata da sola quando uno store italiano
  diventa idoneo, con scadenza calcolata come data locale dello store;
- generazione tariffaria acquisita all'idoneità e mantenuta fra le modalità;
- sottoscrizione mensile e annuale con i soli giorni di prova residui, cambi con
  il comportamento nativo Shopify e cancellazione ordinaria che lascia l'accesso
  fino a fine periodo pagato;
- acquisto una tantum con conversione dall'abbonamento nell'ordine sicuro e
  credito stimato sul solo ciclo corrente;
- rimborso totale che revoca il diritto, parziale che lo conserva;
- diritto commerciale scritto nel metafield della Validation: alla scadenza la
  Function smette di bloccare senza bisogno di job periodici;
- registro pseudonimizzato delle prove già fruite, per impedire una seconda
  prova dopo la cancellazione dei dati.

## 0.2.1 — 30 luglio 2026

Correzioni emerse dai gate live di M4 sul dev store.

- `shop/redact` cancella i dati solo se lo store risulta ancora disinstallato:
  Shopify invia il topic 48 ore dopo la disinstallazione e non annulla l'invio
  se lo store reinstalla nel frattempo. Con un'installazione attiva la richiesta
  viene presa in carico e registrata, senza toccare dati né ricevute;
- l'installazione è registrata una volta per ciclo di vita: con la managed
  installation il rinnovo del token completa un'autenticazione e rieseguiva
  l'evento. La riconciliazione resta a ogni autenticazione.

## 0.2.0 — 30 luglio 2026

Milestone M4, dati, auth e lifecycle. Rilasciata in Development.

- stato tecnico in D1: `app_state`, `webhook_events` e `app_events`;
- webhook idempotenti per ID, con rielaborazione dei soli retry dopo errore;
- topic `shop/update` e i tre topic di compliance su endpoint dedicato;
- gate geografico fail-open: fuori Italia la Validation viene disattivata e lo
  store marcato, il ritorno in Italia non riattiva nulla da solo;
- riconciliazione Shopify/D1 a installazione, apertura della Home,
  `shop/update` e dopo un errore di scrittura;
- installazione, disinstallazione e cancellazione dati registrate;
- eventi e log sanitizzati con codici errore stabili per auth, webhook e
  lifecycle;
- il percorso proof of concept diventa il lifecycle definitivo;
- una chiave di cifratura ruotata invalida le sessioni invece di bloccare
  l'app, con procedura di rotazione documentata.

Nota: lo snapshot intermedio `0.1.0-dev.ff878ab` è stato sostituito da questa
release e resta solo nella cronologia Shopify.

## 0.1.0 — 29 luglio 2026

Milestone M3, motore di validazione. Primo snapshot Development fisso.

- Function di validazione con Codice Fiscale a 16 e 11 cifre, omocodia,
  checksum, PEC, geografia e fail-open;
- contratto di configurazione schema v2 nel metafield della Validation;
- backend Development minimo sull'URL persistente del Worker.
