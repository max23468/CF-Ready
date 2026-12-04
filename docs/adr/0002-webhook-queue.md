# ADR 0002 — Coda durevole per i webhook

- **Stato:** accettato
- **Data:** 2026-08-05

CF Ready registra il claim idempotente del webhook in D1 e pubblica su
Cloudflare Queues un messaggio che contiene soltanto ID webhook, token del claim
dominio dello store necessario ai retry dopo la sua anonimizzazione in D1 e gli
eventuali scope tecnici. Il payload non entra nella coda. CF Ready risponde `200`
a Shopify solo dopo che la coda ha accettato il messaggio.

Il consumer ricostruisce da D1 store, topic e ciclo di installazione, rinnova il
claim durante il lavoro e usa i retry nativi della coda. Dopo cinque retry il
messaggio passa a una failure queue: le prime due consegne rieseguono il lavoro
con 60 secondi di attesa, superando la durata della lease Validation; dalla
terza consegna la ricevuta passa a `failed` con il solo codice errore stabile.
Se D1 non accetta la finalizzazione, la failure queue ritenta e, dopo cento
tentativi, rimanda il messaggio alla coda primaria invece di eliminarlo.

`waitUntil` non basta: accelera la risposta ma non garantisce la riconsegna dopo
un'interruzione del Worker. Non vengono introdotti payload webhook, sessioni
nella coda o un secondo sistema di stato.

Dal 20 settembre 2026 le route webhook esatte entrano direttamente
nell'entrypoint Worker prima di React Router. L'ingresso leggero verifica metodo,
dimensione, HMAC sul corpo grezzo e header Shopify, applica gli early return
ammessi, registra il medesimo claim D1 e pubblica lo stesso messaggio Queue. Il
consumer e il codice merchant sono caricati soltanto per il rispettivo evento.
Questa separazione riduce la CPU comune senza cambiare il confine durevole
claim, Queue e ACK descritto sopra. (L'eccezione storica per singolo store D-171
è stata rimossa a favore della sola cache generica per Paese invariato D-169.)
