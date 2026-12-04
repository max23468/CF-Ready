import { MESSAGE_MAX_LENGTH } from "../config";
import { ORDER_BACKFILL_DAYS } from "../order-normalization/domain";

export const it = {
  nav: {
    home: "Home",
    rules: "Regole checkout",
    messages: "Messaggi al cliente",
    guide: "Guida e FAQ",
  },
  errorPage: {
    reload: "Ricarica la pagina",
  },
  common: {
    save: "Salva",
    cancel: "Annulla",
  },
  trialContinuity: {
    choosePlan: "Scegli un piano",
    goHome: "Vai alla Home",
    activeHeading: "CF Ready è attivo",
    trialActive: (date: string) => `Prova gratuita fino al ${date}.`,
    expired:
      "I controlli al checkout sono in pausa. Scegli un piano per riattivarli con le tue impostazioni salvate.",
    confirmed: (date: string) =>
      `Abbonamento confermato. Il primo addebito è previsto dal ${date}.`,
    onboardingTrial: (date: string) =>
      `La prova termina il ${date}. Per continuare senza interruzioni, puoi scegliere un abbonamento già ora mantenendo i giorni gratuiti rimanenti.`,
  },
  conflict: {
    heading: "La configurazione è cambiata",
    body: "Confronta la configurazione attuale con la tua bozza. Riapplica conserva solo i campi che hai modificato: controlla il risultato e premi Salva.",
    current: "Attuale",
    draft: "La tua bozza",
    reapply: "Riapplica le mie modifiche",
    discard: "Usa la configurazione attuale",
  },
  errors: {
    validation_locked: "Un’altra operazione sul controllo è in corso. Riprova fra poco.",
    validation_write_failed:
      "Shopify ha rifiutato il salvataggio. Riprova. Se succede di nuovo, contatta l’assistenza.",
    validation_readback_failed:
      "Shopify non ha confermato il salvataggio. Ricarica la pagina per verificare lo stato del controllo.",
    order_scopes_required:
      "Per uniformare i campi negli ordini devi concedere l’accesso agli ordini.",
    order_webhook_failed:
      "Shopify non ha confermato la ricezione dei nuovi ordini. Le regole non sono state salvate: riprova.",
    checkout_labels_scope_required:
      "Per leggere e sincronizzare le etichette devi concedere i permessi facoltativi Shopify.",
    checkout_labels_resource_missing:
      "Shopify non espone una delle etichette attese. Le regole continuano a funzionare; usa la procedura guidata.",
    checkout_labels_resource_ambiguous:
      "Shopify restituisce più testi per la stessa etichetta, quindi CF Ready non ha modificato nulla. Controlla le etichette nell’editor dei testi del checkout; se il problema resta, scrivici.",
    checkout_labels_locale_missing:
      "Italiano o inglese non sono disponibili nello store. Pubblica la lingua oppure continua con quelle disponibili.",
    checkout_labels_conflict:
      "Un’etichetta è cambiata dopo l’ultima lettura. Premi «Aggiorna da Shopify» prima di decidere quale testo mantenere.",
    checkout_labels_confirmation_required:
      "Conferma il confronto prima della prima scrittura automatica delle etichette.",
    checkout_labels_confirmation_pending:
      "Le regole sono salvate. Aggiorna in Shopify le etichette indicate, poi confermale in CF Ready.",
    checkout_labels_stale_digest:
      "Shopify ha aggiornato il contenuto durante il salvataggio. Premi «Aggiorna da Shopify» e riprova.",
    checkout_labels_partial_sync:
      "Le regole sono salvate, ma alcune etichette richiedono un nuovo tentativo.",
    checkout_labels_readback_failed:
      "Shopify non ha confermato tutte le etichette. Premi «Aggiorna da Shopify» prima di modificarle ancora.",
    address2_restore_conflict:
      "Il testo del campo «Interno» è cambiato dopo il confronto. Premi «Aggiorna da Shopify» prima del ripristino.",
    validation_limit_reached:
      "Questo store ha già il numero massimo di controlli al checkout consentito da Shopify. Le tue regole restano salvate. Disattiva il controllo di un’altra app da Impostazioni → Check-out, poi riprova.",
    entitlement_required: "Per attivare il controllo, avvia la prova o scegli un piano.",
    config_conflict:
      "La configurazione è cambiata in un’altra finestra. Confronta i valori e scegli se riapplicare le tue modifiche o usare la configurazione attuale.",
    duplicate_validations:
      "Shopify restituisce più controlli CF Ready e non ha confermato l’eliminazione delle copie, quindi per ora sono disattivati. CF Ready riprova da solo: riapri la pagina fra qualche minuto.",
    duplicate_validations_active:
      "Shopify restituisce più controlli CF Ready e non ha confermato la loro disattivazione. Riprova la riparazione.",
    billing_read_failed:
      "Le informazioni sul piano non sono aggiornate. Riapri la pagina fra qualche minuto.",
    one_time_already_active:
      "Questo store ha già il pagamento unico: un altro addebito non aggiungerebbe nulla.",
    one_time_on_request:
      "Il pagamento unico è disponibile su richiesta: scrivici per ricevere un’offerta.",
    charge_pending:
      "Un pagamento unico è già in attesa di approvazione. Completalo o attendi la sua scadenza prima di riprovare.",
    charge_failed: "Non è stato possibile avviare il pagamento. Riprova fra poco.",
    trial_unavailable:
      "La prova di questo store è già stata usata. Scegli come pagare per riattivare il controllo nel checkout.",
    no_subscription: "Non risulta alcun abbonamento da cancellare.",
    cancel_failed: "La cancellazione non è riuscita. Riprova fra poco.",
    entitlement_write_failed:
      "Non siamo riusciti ad aggiornare il controllo al checkout. Ricarica la pagina per verificarne lo stato.",
    entitlement_readback_failed:
      "Shopify non ha confermato l’aggiornamento del controllo al checkout. Ricarica la pagina per verificarne lo stato.",
    subscription_cancel_failed:
      "La disdetta non è confermata. Ricarica la pagina e controlla lo stato dell’abbonamento prima di riprovare.",
    generic: "Qualcosa non ha funzionato. Riprova; se l’errore si ripete, scrivici.",
  },
  home: {
    heading: "CF Ready",
    nextHeading: "Prossimo passo",
    badgeActive: "Attivo",
    badgeInactive: "Disattivato",
    badgeNotStarted: "Non ancora attivo",
    badgeSuspended: "Sospeso",
    validationHeading: "Controllo nel checkout",
    syncNeeded:
      "Lo stato mostrato qui potrebbe non coincidere con Shopify. Riapri la pagina fra qualche minuto.",
    verifying: "Verifica in corso…",
    verificationUnavailable: "Stato Shopify da verificare",
    noticeResolved: "Verifica completata: lo stato ora corrisponde a Shopify.",
    verificationRetry: "Riprova",
    repair: "Ripara configurazione",
    messagesLabel: "Messaggi al cliente",
    activeSince: "Attivo dal",
    lastConfirmed: "Ultimo controllo di Shopify",
    messagesDefault: "Predefiniti",
    messagesCustom: "Personalizzati",
    pecRequiredForCompanies: "Obbligatoria per aziende",
    editRules: "Modifica regole",
    activate: "Attiva nel checkout",
    activateNeedsPlan: "Per attivarlo, avvia la prova gratuita o scegli un piano.",
    deactivate: "Disattiva nel checkout",
    activated: "Controllo attivato nel checkout.",
    deactivated: "Controllo disattivato.",
    openOrders: "Apri gli ordini",
    showPlans: "Prova e piani",
    deactivateConsequence: {
      required: {
        taxCode:
          "Disattivando il controllo, i clienti potranno di nuovo completare l’ordine senza Codice Fiscale o con un Codice Fiscale non valido.",
        pec: "Disattivando il controllo, i clienti potranno di nuovo completare l’ordine senza PEC o con una PEC non valida.",
        both: "Disattivando il controllo, i clienti potranno di nuovo completare l’ordine senza Codice Fiscale e PEC, o con valori non validi.",
      },
      companyPec: {
        first: "Disattivando il controllo, chi compila Azienda potrà di nuovo ordinare senza PEC.",
        next: "Anche chi compila Azienda potrà ordinare senza PEC.",
      },
      optional: {
        first: {
          taxCode:
            "Disattivando il controllo, il Codice Fiscale inserito dal cliente non sarà più controllato e negli ordini potranno arrivare codici non validi.",
          pec: "Disattivando il controllo, la PEC inserita dal cliente non sarà più controllata e negli ordini potranno arrivare indirizzi non validi.",
          both: "Disattivando il controllo, Codice Fiscale e PEC inseriti dal cliente non saranno più controllati e negli ordini potranno arrivare valori non validi.",
        },
        next: {
          taxCode:
            "Il Codice Fiscale inserito non sarà più controllato e negli ordini potranno arrivare codici non validi.",
          pec: "La PEC inserita non sarà più controllata e negli ordini potranno arrivare indirizzi non validi.",
          both: "Codice Fiscale e PEC inseriti non saranno più controllati e negli ordini potranno arrivare valori non validi.",
        },
      },
      kept: "Regole e messaggi restano salvati e puoi riattivare il controllo quando vuoi.",
    },
    nextConfigure: "Scegli quali campi controllare nel checkout.",
    nextActivate: "Le regole sono pronte. Attivale per farle valere nel checkout.",
    nextTestOrder:
      "Controlla i prossimi ordini per verificare che le regole siano applicate come previsto.",
    nextStartTrial: "Le regole sono pronte. Puoi avviare la prova gratuita o scegliere un piano.",
    nextChoosePlan: "Riattiva le regole al checkout.",
    checkInHeading: "Grazie per aver scelto CF Ready",
    checkInBody:
      "Il controllo nel checkout è attivo. Se hai feedback sulla configurazione o hai bisogno di aiuto, scrivici direttamente.",
    checkInContact: "Scrivici",
    checkInDismiss: "Non mostrare più",
    orderUsage: {
      heading: "Ordini degli ultimi 30 giorni",
      taxCode: "Con Codice Fiscale",
      pec: "Con PEC",
      atLeast: (value: string) => `Almeno ${value}`,
      noScope:
        "Consenti la lettura degli ordini per vedere quanti contengono Codice Fiscale e PEC.",
      grant: "Consenti la lettura degli ordini",
      unavailable: "I dati degli ordini non sono disponibili in questo momento.",
    },
  },
  messages: {
    heading: "Messaggi al cliente",
    saved: "Messaggi salvati.",
    italian: "Italiano",
    english: "Inglese",
    taxCodeRequired: "Codice Fiscale obbligatorio",
    taxCodeInvalid: "Codice Fiscale non valido",
    pecRequired: "PEC obbligatoria",
    pecInvalid: "PEC non valida",
    counter: (used: number) => `${used}/${MESSAGE_MAX_LENGTH} caratteri`,
    tooLong: `Massimo ${MESSAGE_MAX_LENGTH} caratteri.`,
    empty: "Il messaggio non può restare vuoto.",
    reset: "Ripristina testi predefiniti",
    resetOne: "Ripristina predefinito",
    resetOneConfirm: (label: string) => `«${label}» tornerà al testo predefinito quando salvi.`,
    resetConfirm: (language: string) =>
      `I messaggi in ${language} torneranno ai testi predefiniti quando salvi.`,
    appearHeading: "Messaggi previsti dalle regole",
    noneExpected: "Nessun messaggio previsto dalle regole attuali.",
    languageSelector: "Lingua dei messaggi",
    previewHeading: "Esempio del messaggio",
    previewHint:
      "L’anteprima mostra il testo; posizione e aspetto nel checkout dipendono da Shopify.",
    editorHeading: "Messaggi di errore",
    previewCurrentFieldLabel: "Etichetta generale in Shopify",
    previewProposedFieldLabel: "Etichetta proposta da CF Ready",
    manageLabels: "Modifica le etichette dei campi",
  },
  setup: {
    heading: "Prepara CF Ready",
    progress: (done: number, total: number) => `${done} di ${total} completati`,
    rulesTitle: "Scegli cosa controllare",
    rulesBody: "Decidi se Codice Fiscale e PEC sono non gestiti, facoltativi o obbligatori.",
    activateTitle: "Attiva nel checkout",
    activateBody: "Finché non attivi, le regole restano salvate ma non valgono per i clienti.",
    planTitle: "Avvia la prova",
    planTitleLapsed: "Scegli un piano",
    planTitleActive: "Accesso attivo",
    planBody:
      "La prova gratuita dura 14 giorni, non richiede una carta e inizia solo quando la avvii.",
    planBodyLapsed:
      "I controlli al checkout sono in pausa. Scegli un piano per far valere di nuovo le regole nel checkout; configurazione e messaggi restano salvati.",
    startTrial: "Avvia la prova gratuita",
    labelsTitle: "Controlla le etichette del checkout",
    labelsBody:
      "Confronta le etichette di Codice Fiscale e PEC in italiano e inglese; il campo «Interno» ha un controllo separato.",
    guided: "Apri la procedura guidata",
  },
  onboarding: {
    heading: "Configura CF Ready",
    stepOf: (current: number, total: number) => `Passo ${current} di ${total}`,
    back: "Indietro",
    next: "Continua",
    welcomeHeading: "Benvenuto in CF Ready",
    step1Body: "Configura il controllo di Codice Fiscale e PEC nei campi del checkout di Shopify.",
    step1Preview:
      "Scegli le regole per le consegne in Italia e guarda in anteprima i messaggi che vedranno i clienti.",
    step2Heading: "Scegli cosa controllare",
    step3Heading: "Anteprima delle regole",
    labelsMixedDescription:
      "La modalità Mista supporta aggiornamenti automatici e verifiche manuali. «Regole checkout» mostra eventuali verifiche ancora da completare.",
    step3Messages: "Messaggi nel checkout",
    step3MessagesBody:
      "Puoi modificare questi messaggi in italiano e inglese da «Messaggi al cliente».",
    step3NoMessages:
      "Codice Fiscale e PEC sono entrambi non gestiti. Puoi tornare al passo 2 per scegliere cosa controllare.",
    step4Heading: "Riepilogo",
    labelsSummary: "Gestione etichette",
    address2Summary: "Controllo di «Interno»",
    step4Body: "Le regole sono salvate ma non ancora attive.",
    step4TrialBody: "Avvia la prova gratuita o scegli un piano per poterle attivare.",
    step4StartTrial: "Avvia la prova gratuita",
    step4SeePlans: "Confronta i piani",
    step4TrialActive: "La prova è attiva.",
    step4PlanActive: "Il piano è attivo.",
    step4Suspended: "Controllo sospeso. Scegli un piano per riattivare le regole.",
    reviewStep4Body: "Il controllo è già attivo nel checkout.",
    activate: "Attiva nel checkout",
    finishWithout: "Torna alla Home senza attivare",
    goHome: "Torna alla Home",
    doneHeading: "Configurazione completata",
    doneBody:
      "Le regole sono salvate. Puoi cambiarle quando vuoi, e questa procedura resta disponibile dalla Guida.",
    reopen: "Rivedi la configurazione iniziale",
  },
  support: {
    heading: "Assistenza",
    body: "Ti risponde chi sviluppa CF Ready. Puoi scrivere in chat o via email.",
    minimizeChat: "Riduci",
    chatTitle: "Chat di assistenza CF Ready",
    chatFallback: "Se la chat non si carica, scrivi a",
    privacyNote:
      "L’email precompilata contiene dominio dello store, versione, lingua e stato tecnico dell’app. In chat questi dati non vengono inviati automaticamente: puoi copiarli con «Copia diagnostica».",
    subject: "Assistenza CF Ready",
    chooseCategory: "Scegli l’argomento",
    requestSupport: "Scrivi un’email",
    categories: {
      checkout: "Checkout e regole",
      billing: "Piano e pagamento",
      other: "Altro",
    },
    technicalHeading: "--- Dati tecnici, puoi cancellarli ---",
    fieldShop: "Store",
    fieldVersion: "Versione app",
    fieldLanguage: "Lingua",
    fieldCountry: "Paese rilevato",
    fieldEntitlement: "Prova o piano attivo",
    fieldEntitlementKind: "Tipo di accesso",
    fieldValidation: "Controllo attivo nel checkout",
    fieldErrorCode: "Ultimo codice di errore",
    fieldConfigSchema: "Versione schema configurazione",
    fieldConfigHash: "Hash configurazione",
    fieldStateRevision: "Revisione stato",
    fieldLastSync: "Ultima sincronizzazione",
    fieldDiagnosticId: "ID diagnostica",
    copyDiagnostics: "Copia diagnostica",
    diagnosticsCopied: "Diagnostica copiata. Incollala nella richiesta di assistenza.",
    diagnosticsCopyFailed: "Non è stato possibile copiare la diagnostica.",
    entitlementKinds: {
      annual: "annuale",
      complimentary: "omaggio",
      monthly: "mensile",
      none: "nessuno",
      one_time: "una tantum",
      trial: "prova",
    },
    yes: "sì",
    no: "no",
  },
  taxCodeLabelReview: {
    heading: "Etichetta del Codice Fiscale",
    current: "Aggiornata",
    pending: "Da verificare",
    unavailable: "Controllo non completato",
    currentBody: "L’etichetta nella lingua principale è a posto così. Puoi continuare.",
    optional: (context: string) =>
      `L’etichetta del Codice Fiscale ${context} indica ancora che il campo è facoltativo, anche se lo hai impostato come obbligatorio.`,
    different_field: (value: string, context: string) =>
      `L’etichetta del Codice Fiscale ${context} è «${value}». Correggi il testo per indicare ai clienti quale dato inserire.`,
    custom: (value: string, context: string) =>
      `L’etichetta del Codice Fiscale ${context} è «${value}». Controlla che sia chiaro quale dato inserire.`,
    context: (language: string, market: string | null) =>
      market
        ? `nel checkout in ${language} per il mercato ${market}`
        : `nel checkout in ${language}`,
    primaryContext: "nel checkout nella lingua principale",
    permissionsBody:
      "Concedi i permessi per confrontare l’etichetta nella lingua principale con la regola salvata.",
    unavailableBody:
      "CF Ready non ha potuto verificare l’etichetta nella lingua principale. Puoi riprovare.",
    manual:
      "Per via dei limiti di Shopify, CF Ready non può aggiornare automaticamente questa etichetta. Puoi modificarla direttamente in Shopify.",
    check: "Controlla l’etichetta",
    recheck: "Ricontrolla l’etichetta",
    fix: "Come correggere l’etichetta",
    edit: "Modifica l’etichetta in Shopify",
    openEditor: "Per continuare, premi",
    editPrimary: "Modifica il testo nella lingua principale",
    bannerHeading: "Controlla l’etichetta del Codice Fiscale nel checkout",
  },
  guide: {
    diagnosis: {
      heading: "Il controllo non compare?",
      body: "Rilegge da Shopify regole, attivazione e piano. Per vedere il comportamento reale, prova poi un ordine nel checkout.",
      refresh: "Aggiorna e verifica",
      failed:
        "Non è stato possibile leggere lo stato da Shopify. Riprova fra poco con «Aggiorna e verifica».",
      enabled: "Il controllo è attivo su Shopify.",
      disabled: "Il controllo è disattivato o assente. Puoi attivarlo dalla Home.",
      configured: "Almeno un campo è configurato per essere controllato.",
      unconfigured: "Entrambi i campi sono non gestiti: scegli le regole da applicare.",
      notChecked: "Il dettaglio di regole, attivazione e piano compare dopo «Aggiorna e verifica».",
      openPlan: "Verifica il piano",
      openRules: "Configura i controlli",
      openLabels: "Verifica le etichette del checkout",
      openAddress2: "Verifica il campo «Interno»",
      needsAttention: "Ci sono impostazioni da verificare.",
      incomplete: "Alcune impostazioni non sono ancora state verificate.",
      checked: "Le impostazioni verificate non richiedono interventi.",
      lastSync: "Ultima verifica di regole e attivazione",
      unknown: "Non disponibile",
      manualHeading: "Da verificare nel checkout",
      manualBody:
        "Conferma Paese di fatturazione e consegna, presenza dei campi fiscali nativi e momento in cui completi il checkout. Il campo «Interno» non è il campo Codice Fiscale. Queste condizioni richiedono una verifica manuale.",
      simulate: "Riproduci il caso nel simulatore",
      entitled: "Prova o piano attivi.",
      notEntitled: "Nessuna prova o piano attivi.",
      labelsStatus: {
        synced: "Etichette del checkout aggiornate.",
        action_required: "Le etichette del checkout richiedono attenzione.",
        scope_required: "Concedi i permessi per controllare le etichette.",
        unknown: "Etichette del checkout non ancora verificate.",
      },
      address2Decision: {
        accepted: "Hai scelto di mantenere la personalizzazione.",
        manual_restore_required: "Ripristino manuale richiesto.",
      },
    },
    complimentaryBillingAnswer:
      "Il tuo negozio ha un piano omaggio permanente: non ci sono prove né pagamenti da gestire.",
    heading: "Guida e FAQ",
    faqHeading: "Domande frequenti",
    faqSearch: "Cerca nelle domande frequenti",
    faqNoResults: "Nessuna domanda corrisponde alla ricerca.",
    expandAll: "Espandi tutte",
    collapseAll: "Comprimi tutte",
    asideLinks: "Dove si configura",
    groups: [
      {
        heading: "Regole e controllo",
        entries: [
          {
            q: "Che cosa fa CF Ready?",
            a: "Con CF Ready scegli quando chiedere Codice Fiscale e PEC nei campi nativi del checkout italiano di Shopify. Puoi verificare il formato dei dati inseriti o renderli obbligatori, con regole separate per ciascun campo. Per la PEC puoi far scattare l’obbligo quando il cliente compila il campo Azienda nell’indirizzo di fatturazione. Puoi anche allineare le etichette del checkout alle regole che hai scelto.",
          },
          {
            id: "taxCodeLabel",
            q: "Come cambio l’etichetta del Codice Fiscale nel checkout?",
            steps: [
              "In Shopify, vai in Impostazioni → Check-out. Nella sezione «Lingua del check-out», premi «Modifica contenuto del check-out».",
              "Premi «Cerca e filtra i risultati» e cerca il testo che vedi accanto al campo, per esempio «Codice fiscale».",
              "Nei risultati, cerca «Tax credential it» nella sezione «Checkout localized fields additional information». Shopify mostra questi nomi in inglese anche nell’Admin in italiano. Sostituisci il testo con «Codice fiscale» oppure con «Codice fiscale (obbligatorio)» per indicare che il campo è richiesto. Premi «Salva».",
            ],
            a: "Per modificare il testo in una lingua tradotta, apri Translate & Adapt → Contenuto predefinito del tema → Checkout and system. Seleziona la lingua che vuoi aggiornare, cerca «Tax credential it» in «Filtra campi», modifica il testo nella lingua selezionata e premi «Salva».",
          },
          {
            q: "In quali checkout si applicano le regole?",
            a: "Le regole si applicano quando almeno una consegna è in Italia e l’indirizzo di fatturazione è italiano o non ancora disponibile. Non si applicano quando l’indirizzo di fatturazione è estero o tutte le consegne indicate sono estere. Se Shopify non fornisce un Paese di consegna, CF Ready controlla soltanto i campi fiscali presenti nel checkout: un campo che Shopify non mostra non blocca l’ordine, salvo che tu attivi in Regole checkout l’opzione per gli ordini senza spedizione. Con quell’opzione e fatturazione italiana anche il campo non mostrato blocca, perfino in pagamenti come PayPal in cui il cliente potrebbe non vederlo.",
          },
          {
            q: "Che cosa viene controllato?",
            a: "Per il Codice Fiscale ordinario a 16 caratteri CF Ready controlla struttura, data, formato del codice catastale, omocodia e carattere di controllo. Per il Codice Fiscale numerico di società, enti e codici provvisori controlla le 11 cifre e la cifra di controllo. Per la PEC controlla che il valore abbia il formato di un indirizzo email.",
          },
          {
            q: "Posso richiedere la PEC soltanto quando il cliente compila Azienda?",
            a: "Sì. Se scegli «Obbligatoria quando il campo Azienda è compilato», la PEC diventa obbligatoria quando il cliente inserisce un valore nel campo Azienda dell’indirizzo di fatturazione. Negli altri casi è facoltativa e CF Ready la controlla se viene inserita.",
          },
          {
            q: "Quando compaiono gli errori nel checkout?",
            a: "Un valore compilato ma non valido può essere segnalato mentre il cliente procede nel checkout. Un campo obbligatorio vuoto può essere segnalato prima quando Shopify ha già definito la consegna; il tentativo di completare l’ordine esegue comunque il controllo finale. Puoi personalizzare i messaggi dalla pagina «Messaggi al cliente».",
          },
        ],
      },
      {
        heading: "Etichette e campo Interno",
        entries: [
          {
            q: "Come devo gestire il campo «Interno»?",
            aliases: "indirizzo 2 riga 2 address 2",
            a: "«Interno» è la seconda riga dell’indirizzo e non deve essere usato per raccogliere il Codice Fiscale. In «Regole checkout» apri «Campo Interno» e indica se in Shopify il campo è obbligatorio, facoltativo o non mostrato. Quando è visibile, CF Ready può controllarne il testo e ripristinare le traduzioni supportate. La configurazione attiva la indichi tu, perché Shopify non la comunica all’app.",
          },
          {
            q: "Come vengono gestite le etichette del checkout?",
            a: "Dopo che concedi i permessi, CF Ready confronta le etichette di Codice Fiscale e PEC in italiano e inglese. Aggiorna automaticamente soltanto i testi che Shopify consente all’app di modificare; per gli altri mostra una procedura manuale. Prima di scrivere rilegge i valori correnti, così una modifica effettuata con Translate & Adapt o con un’altra app non viene sovrascritta senza avvisarti.",
          },
          {
            q: "Come completo la verifica manuale delle etichette?",
            a: "In «Regole checkout», scegli la lingua e apri il caso che richiede attenzione. Segui i passaggi mostrati per controllare il checkout reale e, se necessario, modificare i testi nell’editor Shopify. Dopo aver salvato in Shopify, torna in CF Ready e premi «Aggiorna da Shopify». Quando i valori coincidono, conferma la verifica manuale. «Ultima lettura da Shopify» indica quando CF Ready ha riletto i campi; «Ultima conferma manuale nel checkout» indica quando hai confermato il controllo nel checkout reale.",
          },
          {
            q: "Perché Codice Fiscale o PEC hanno ancora un’etichetta diversa?",
            a: "Controlla di aver selezionato la lingua corretta e apri tutti i casi indicati in «Etichette in italiano e inglese». Un mercato può ereditare il testo generale oppure avere una personalizzazione propria. Dopo ogni modifica in Shopify premi «Aggiorna da Shopify» e verifica infine il checkout reale per la lingua e il mercato interessati.",
          },
          {
            q: "Cosa succede se interrompo la gestione o disinstallo CF Ready?",
            a: "Se interrompi la gestione, CF Ready smette di controllare e aggiornare le etichette del checkout. Il controllo di Codice Fiscale e PEC resta attivo. CF Ready ripristina le traduzioni che ha scritto e che sono ancora uguali all’ultimo aggiornamento. Se trova una modifica successiva, la conserva e ti chiede di risolvere il conflitto. Per ripristinare le etichette prima di disinstallare CF Ready, disattiva la gestione automatica in «Regole checkout», salva e controlla le lingue e i mercati pubblicati. La disinstallazione interrompe anche il controllo dei campi.",
          },
        ],
      },
      {
        heading: "Piano, privacy e assistenza",
        entries: [
          {
            q: "Come contatto l’assistenza?",
            a: "Premi «Assistenza» in basso a destra da qualsiasi pagina dell’app. Puoi ridurre la chat e riaprirla mentre continui a usare l’app. La chat ti chiede un’email, così possiamo risponderti anche più tardi; in alternativa puoi scrivere direttamente via email. Per descrivere un problema puoi incollare i dati di «Copia diagnostica», senza aggiungere Codici Fiscali o PEC dei clienti.",
          },
          {
            id: "billing",
            q: "Come funzionano la prova e i pagamenti?",
            a: "La prova gratuita dura 14 giorni, parte soltanto quando la avvii ed è disponibile una sola volta per negozio. Non richiede un metodo di pagamento. Se durante la prova scegli il piano mensile o annuale, i giorni residui vengono aggiunti come giorni di prova della sottoscrizione Shopify. Il pagamento unico è disponibile su richiesta: scrivici e ti mandiamo un’offerta. Se lo accetti, l’addebito è immediato e rinunci ai giorni di prova rimasti.",
          },
          {
            q: "Quali ordini e canali sono coperti?",
            a: "Il controllo vale per il checkout online di Shopify, compresi i checkout accelerati supportati da Shopify. POS, ordini creati e completati dal pannello di amministrazione e rinnovi successivi degli abbonamenti seguono percorsi propri.",
          },
          {
            q: "Quali dati usa CF Ready?",
            a: "Al checkout, il controllo di Codice Fiscale e PEC avviene in Shopify. Con il tuo permesso, CF Ready conta gli ordini che contengono ciascun campo. Se attivi l’uniformazione, legge e aggiorna i valori in Shopify senza conservarli. CF Ready conserva le impostazioni del negozio, lo stato della prova e del piano, i testi necessari per ripristinare le etichette e gli eventi tecnici dell’app.",
          },
          {
            q: "Cosa faccio se qualcosa non torna?",
            a: "Usa «Aggiorna e verifica» nella sezione «Il controllo non compare?» di questa pagina per controllare regole, attivazione e piano. Usa «Aggiorna da Shopify» in Regole checkout per aggiornare le etichette. Verifica poi un checkout reale nella lingua e nel mercato interessati. Se il problema resta, premi «Copia diagnostica» nel box Assistenza e incolla il risultato nella richiesta.",
          },
        ],
      },
    ],
  },
  plan: {
    heading: "Piano",
    trial: (date: string) => `Prova attiva fino al ${date}.`,
    trialActive: "Prova gratuita attiva.",
    oneTime: "Pagamento unico attivo, senza rinnovi.",
    complimentary: "Piano omaggio permanente attivo, senza rinnovi.",
    subscription: (date: string) => `Abbonamento attivo fino al ${date}.`,
    trialOver: "Prova terminata: scegli come continuare per riattivare le regole.",
    trialEnded: "Prova terminata.",
    trialEndNote:
      "Alla fine della prova serve un piano per continuare ad applicare le regole. Regole e messaggi restano salvati e non parte nessun addebito automatico.",
    none: "Nessun piano attivo.",
    notStartedStatus: "La prova gratuita non è ancora iniziata.",
    notStartedHeading: "Prima di attivare il controllo",
    notStartedBody:
      "Avvia la prova gratuita di 14 giorni per attivare le regole. Non serve una carta.",
    startTrial: "Avvia la prova gratuita",
    orChoose: "Oppure scegli direttamente un piano.",
    monthlyStart: "Attiva il mensile",
    monthlyPeriod: "al mese",
    annualPeriod: "all’anno",
    oneTimePeriod: "una sola volta",
    monthlyDescription: "Si rinnova ogni mese. Puoi disdire in qualsiasi momento.",
    annualDescription: "Al prezzo di 10 mesi del piano mensile. Si rinnova ogni anno.",
    monthlySwitch: "Passa al mensile",
    annualStart: "Attiva l’annuale",
    annualSwitch: "Passa all’annuale",
    oneTimeStart: "Scegli il pagamento unico",
    cancelRenewal: "Disdici il rinnovo",
    keepSubscription: "Mantieni l’abbonamento",
    cancelBody:
      "L’accesso resta fino alla fine del periodo corrente, senza credito per i giorni non usati. Regole e messaggi restano salvati.",
    firstCharge: (date: string) => `Attiva quando vuoi: paghi solo dal ${date}.`,
    firstChargeAfterTrial: "Attiva quando vuoi: paghi solo dopo la prova.",
    firstChargeNow: "L’addebito parte alla tua approvazione su Shopify.",
    oneTimeCharge: "Un solo addebito, nessun rinnovo.",
    oneTimeChargeTrial: "Un solo addebito, nessun rinnovo. La prova termina quando approvi.",
    oneTimeChargeNotStarted:
      "Addebito unico alla tua approvazione su Shopify. La prova gratuita non verrà avviata.",
    chooseNowHeading: "Scegli subito un piano",
    chooseHeading: "Scegli il piano",
    chooseBody:
      "Tutti i piani includono le stesse funzionalità. Il primo addebito compare nella fattura di Shopify dopo la tua approvazione.",
    chooseBodyAfterTrial:
      "Tutti i piani includono le stesse funzionalità. Per il mensile e l’annuale, il primo addebito compare nella fattura di Shopify dopo la prova.",
    chooseBodyOnDate: (date: string) =>
      `Tutti i piani includono le stesse funzionalità. Per il mensile e l’annuale, il primo addebito compare nella fattura di Shopify a partire dal ${date}.`,
    // billing.md, Comunicazione «Pagamento unico»: formulazione approvata. brand-foundation.md §7.2 vieta «a vita», «per sempre», «illimitato» e
    // «senza limiti di tempo»: si dice cosa il pagamento include, senza promettere una durata.
    oneTimeSettled: "Include gli aggiornamenti dell’app e l’assistenza, senza costi aggiuntivi.",
    complimentarySettled: "Include gli aggiornamenti dell’app e l’assistenza, senza addebiti.",
    includedHeading: "Cosa include il piano",
    recommended: "Consigliato",
    nextCharge: (date: string) => `Prossimo addebito il ${date}.`,
    periodEnds: (date: string) => `Il periodo contrattuale corrente finisce il ${date}.`,
    lastAttempt:
      "Non è stato possibile leggere lo stato del piano. Riapri la pagina fra qualche minuto.",
    endingAlready: "Il rinnovo è cancellato: l’accesso resta fino alla fine del periodo corrente.",
    monthlyName: "Mensile",
    currentHeading: "Il tuo piano",
    manage: "Gestisci piano",
    currentSelection: "Piano attuale",
    changeConfirmation: "Il cambio richiede la conferma su Shopify.",
    noRenewals: "Senza rinnovi",
    annualName: "Annuale",
    oneTimeName: "Pagamento unico",
    oneTimeRequestHeading: "Pagamento unico",
    oneTimeRequestPrice: "Su richiesta",
    oneTimeRequestBody: "Un solo addebito, senza rinnovi.",
    oneTimeRequest: "Richiedi un’offerta",
    oneTimeRequestSubject: "Offerta di pagamento unico",
    oneTimeRequestMessage:
      "Buongiorno, vorrei ricevere un’offerta di pagamento unico per il mio store.",
    creditExpected:
      "Shopify applicherà separatamente l’eventuale credito per il periodo non usato.",
    creditProcessing: "Stiamo verificando l’eventuale credito. Non devi fare nulla.",
    creditComplete: "Shopify ha registrato il credito.",
  },
  rules: {
    heading: "Regole checkout",
    saved: "Regole salvate.",
    labelsSaved: "Regole salvate. Le etichette richiedono attenzione.",
    showLabels: "Mostra le etichette",
    labelsConflict:
      "Le etichette su Shopify sono cambiate dopo l’ultima lettura. CF Ready le ha rilette e le tue modifiche sono ancora qui: premi di nuovo Salva.",
    taxCodeLabel: "Codice Fiscale",
    pecLabel: "PEC",
    taxCode: {
      unmanaged: "Non gestito",
      unmanagedHelp: "Il checkout resta come è oggi.",
      optional_validated: "Facoltativo con controllo",
      optional_validatedHelp: "Il cliente può lasciarlo vuoto. Se lo compila, deve essere valido.",
      required_validated: "Obbligatorio con controllo",
      required_validatedHelp: "Il cliente non completa l’ordine senza un Codice Fiscale valido.",
    },
    pec: {
      unmanaged: "Non gestita",
      unmanagedHelp: "Il checkout resta come è oggi.",
      optional_validated: "Facoltativa con controllo",
      optional_validatedHelp: "Il cliente può lasciarla vuota. Se la compila, deve essere valida.",
      required_validated: "Obbligatoria con controllo",
      required_validatedHelp: "Il cliente non completa l’ordine senza una PEC valida.",
      required_when_company: "Obbligatoria quando il campo Azienda è compilato",
      required_when_companyHelp:
        "Richiede la PEC quando il campo Azienda dell’indirizzo di fatturazione è compilato. Negli altri casi la PEC è facoltativa e CF Ready la controlla se viene inserita.",
    },
    exceptionsHeading: "Quando si applicano",
    exceptions: [
      "Le regole si applicano alle consegne in Italia. Non si applicano se l’indirizzo di fatturazione è estero. Se manca il Paese di consegna, i campi obbligatori non mostrati da Shopify non bloccano l’ordine.",
    ],
    exceptionsBlockingAbsent:
      "Le regole si applicano alle consegne in Italia. Non si applicano se l’indirizzo di fatturazione è estero. Se manca il Paese di consegna e la fatturazione è italiana, i campi obbligatori non mostrati da Shopify bloccano l’ordine.",
    absentWithoutDelivery: {
      heading: "Ordini senza spedizione",
      label: "Blocca anche quando Shopify non mostra il campo",
      details:
        "Vale per servizi digitali e ritiro in negozio con fatturazione italiana. Con alcuni pagamenti, come PayPal, Shop Pay, Google Pay o Apple Pay, l’ordine potrebbe essere bloccato anche se il cliente non vede il campo da compilare.",
      on: "Attivo",
      off: "Disattivato",
    },
    b2bFieldsOptional: {
      heading: "Clienti aziendali (B2B)",
      label: "Campi facoltativi nei checkout B2B",
      details:
        "Per chi acquista con un account aziendale Shopify. CF Ready controlla i campi compilati.",
      on: "Attivo",
      off: "Disattivato",
    },
    orderFormatting: {
      heading: "Codice Fiscale e PEC uniformati negli ordini",
      label: "Salva negli ordini il Codice Fiscale in maiuscolo e la PEC in minuscolo",
      details: `Vale per i nuovi ordini e per quelli degli ultimi ${ORDER_BACKFILL_DAYS} giorni, sui campi gestiti con valori validi. Toglie anche gli spazi iniziali e finali e richiede l’accesso agli ordini.`,
      scopeMissing: "CF Ready non ha accesso agli ordini: i nuovi ordini non vengono uniformati.",
      grant: "Concedi accesso",
      on: "Attivo",
      off: "Disattivato",
    },
    previewHeading: "Come funzionerà il checkout",
    simulator: {
      unknownCountry: "Non indicato",
      heading: "Simulatore del checkout",
      previewLanguage: "Lingua dell’anteprima",
      italian: "Italiano",
      english: "Inglese",
      orderContext: "Destinazione dell’ordine",
      customerData: "Dati fiscali del cliente",
      noFieldsShown:
        "In questo scenario Shopify non mostra i campi gestiti da CF Ready: il cliente non ha nulla da compilare.",
      company: "Azienda",
      deliveryCountry: "Paese di consegna",
      billingCountry: "Paese di fatturazione",
      countries: { IT: "Italia", FR: "Francia", DE: "Germania" },
      advanced: "Opzioni avanzate",
      checkoutStep: "Fase del checkout",
      interaction: "Compilazione",
      completion: "Completamento ordine",
      shippingSelected: "Metodo di spedizione selezionato",
      mixedDelivery: "Aggiungi una consegna estera",
      taxCodePresent: "Shopify mostra il campo Codice Fiscale",
      pecPresent: "Shopify mostra il campo PEC",
      b2bBuyer: "Account aziendale (B2B)",
      missingRequiredField: (label: string) =>
        `Il campo «${label}» è obbligatorio, ma Shopify non lo mostra in questo scenario: l’ordine viene bloccato al completamento.`,
      showMissingFields:
        "Per provare la compilazione, apri «Opzioni avanzate» e seleziona «Shopify mostra il campo» per il campo mancante.",
      scenarioLabel: "Prova uno scenario",
      scenarioPlaceholder: "Scegli uno scenario",
      scenarios: {
        valid: "Dati validi",
        invalidTaxCode: "Codice Fiscale non valido",
        invalidPec: "PEC non valida",
        numericTaxCode: "Codice Fiscale numerico a 11 cifre valido",
        omocodiaTaxCode: "Codice Fiscale con omocodia valido",
        companyWithoutPec: "Azienda compilata senza PEC",
        empty: "Campi vuoti",
      },
      clear: "Svuota",
      continue: "Continua",
      checkAgain: "Verifica di nuovo",
      exceptions: {
        foreignBilling: "Il Paese di fatturazione è estero.",
        foreignDelivery: "Le destinazioni di consegna indicate sono tutte estere.",
      },
      outcomes: {
        notApplied: "Regole non applicate",
        noChecks: "Nessun controllo",
        editing: "Compilazione in corso",
        blocked: "Checkout bloccato",
        ready: "Controlli di CF Ready superati",
      },
    },
    labels: {
      heading: "Etichette del checkout",
      loading: "Rilettura delle etichette Shopify in corso…",
      nativeHeading: "Etichette in italiano e inglese",
      permissionsHeading: "Controlla le etichette Shopify",
      permissionsBody:
        "Per confrontare le etichette, CF Ready ha bisogno di accedere a traduzioni, lingue e mercati.",
      requestPermissions: "Concedi i permessi",
      statusUpToDate: "Aggiornati",
      statusKept: "Gestiti da te",
      statusManualRequired: "Da verificare",
      statusChoiceRequired: "Da configurare",
      statusError: "Controllo non completato",
      nativeSummaryNeedsReview: (count: number, languages: string[]) =>
        `${count === 1 ? "Un checkout" : `${count} checkout`} in ${languages.join(" e ")} ${count === 1 ? "richiede" : "richiedono"} una verifica.`,
      languageNames: { it: "italiano", en: "inglese" },
      nativeSummaryNeedsChoice: "Scegli se CF Ready deve gestire questi testi.",
      nativeSummaryError: "CF Ready non ha completato l’ultimo controllo.",
      nativeSummaryKept: "Hai scelto di mantenere i testi attuali.",
      nativeSummaryReady: "I testi sono coerenti con le regole salvate.",
      enable: "Gestisci automaticamente le etichette supportate da Shopify",
      enableGuided: "Mantieni attivo il controllo guidato delle etichette",
      disableWarning:
        "Salvando, CF Ready ripristina le etichette che aveva scritto e smette di aggiornarle. Le etichette modificate da te o da altre app restano come sono.",
      enableConfirmHeading: "Conferma gestione automatica",
      enableConfirmBody: "CF Ready aggiornerà questi campi tramite Shopify:",
      enableConfirmAction: "Conferma e salva",
      mode: "Modalità",
      modeValues: {
        off: "Disattivata",
        guided: "Guidata",
        automatic: "Automatica",
        partial: "Mista",
      },
      fieldColumn: "Campo",
      current: "Testo attuale",
      proposed: "Testo proposto",
      language: "Lingua delle etichette",
      italian: "Italiano",
      english: "Inglese",
      noChange: "Nessuna modifica",
      generalText: "Predefinito per questa lingua",
      marketException: (market: string) => `Personalizzazione per il mercato ${market}`,
      unknownMarket: "mercato non identificato",
      allMarketsSame: "Tutti i mercati usano questo testo.",
      marketCheckIncluded: (markets: string[]) =>
        `Controlla anche il checkout per ${markets.join(", ")}: Shopify non ne distingue con certezza la configurazione.`,
      primary: "Lingua primaria.",
      unpublished: "Lingua non pubblicata.",
      marketAmbiguous:
        "Shopify segnala almeno un mercato con una configurazione ereditata o non univoca. CF Ready accorpa i valori uguali e indica quali checkout aggiuntivi controllare.",
      refresh: "Aggiorna da Shopify",
      refreshComplete: "Campi riletti da Shopify.",
      lastReadLabel: "Ultima lettura da Shopify",
      neverSynced: "Nessuna lettura riuscita",
      automaticCountLabel: "Etichette aggiornate automaticamente",
      close: "Chiudi",
      manualHeading: "Come completare la verifica manuale",
      manualOpen: "Istruzioni",
      manualSteps: (
        language: string,
        market: string | null,
        primary: boolean,
        verificationMarkets: string[],
      ) => [
        market
          ? `Apri il negozio e nel selettore «Paese/area geografica» scegli un paese disponibile del mercato ${market}. Seleziona ${language} come lingua.`
          : `Apri il negozio nel mercato predefinito e seleziona ${language} come lingua.`,
        ...(verificationMarkets.length > 0
          ? [
              `Ripeti il controllo per ${verificationMarkets.join(", ")}: nel selettore «Paese/area geografica» scegli un paese disponibile di ciascun mercato e mantieni ${language} come lingua.`,
            ]
          : []),
        "Per ogni caso indicato, aggiungi un prodotto al carrello e raggiungi il checkout. Imposta Italia come paese di consegna e seleziona un indirizzo italiano riconosciuto da Shopify: Codice Fiscale e PEC compaiono dopo che l’indirizzo è stato acquisito.",
        "Confronta le etichette di Codice Fiscale e PEC con «Testo proposto» nella tabella di CF Ready.",
        "Se differiscono, premi «Apri l’editor dei testi del checkout». In Shopify, nella sezione «Lingua del check-out», premi «Modifica contenuto del check-out».",
        ...(primary && !market
          ? [
              "Nell’editor premi «Cerca e filtra i risultati». Per Codice Fiscale cerca il valore indicato come «Testo attuale» e modifica «Checkout localized fields additional information → Tax credential it».",
              "Per PEC cerca «PEC», scorri fino a «Checkout localized fields additional information» e modifica «Tax email it». Inserisci per entrambi il relativo «Testo proposto», poi premi «Salva».",
              ...(verificationMarkets.length > 0
                ? [
                    `Se un’etichetta differisce soltanto in ${verificationMarkets.join(", ")}, premi «Traduci» nell’editor, apri il selettore «Traduzione in…» e scegli «Adatta un mercato». Apri uno alla volta ${verificationMarkets.join(", ")} con lingua ${language}, quindi in «Checkout and system» usa «Filtra campi» per cercare «Tax credential it» o «Tax email it», inserisci il relativo «Testo proposto» e salva.`,
                  ]
                : []),
            ]
          : [
              "Nell’editor premi «Traduci». Se Shopify Translate & Adapt mostra la guida iniziale, premi «Successivo» fino all’ultima schermata, poi «Chiudi».",
              market
                ? `Apri il selettore «Traduzione in…» e scegli «Adatta un mercato» → ${market} → ${language}.`
                : `Controlla che in alto sia selezionato «Traduzione in ${language}». Se non lo è, apri il selettore «Traduzione in…» e scegli ${language} sotto «Traduci per tutti i mercati».`,
              "Apri «Checkout and system». In «Filtra campi» cerca «Tax credential it» e «Tax email it», inserisci per ciascuno il relativo «Testo proposto», poi premi «Salva».",
            ]),
        "Torna in CF Ready e premi «Aggiorna da Shopify». Quando i due valori coincidono, il pulsante di conferma si attiva.",
      ],
      manualMismatch:
        "Shopify restituisce ancora un testo diverso. Correggilo seguendo le «Istruzioni», quindi premi «Aggiorna da Shopify».",
      openStorefront: "Apri il negozio",
      openCheckoutContentEditor: "Apri l’editor dei testi del checkout",
      confirmGuided: "Conferma verifica manuale",
      lastManualVerification: (value: string) => `Ultima conferma manuale nel checkout: ${value}`,
      checkoutCheckRequired: "Verifica manuale nel checkout richiesta.",
      keepNative: "Mantieni le mie etichette",
      keepNativeAccepted: "Scelta registrata: mantieni le etichette attuali",
      addressHeading: "Campo Interno",
      addressModeLabel: "Configurazione del campo Interno",
      addressModePlaceholder: "Seleziona la configurazione attiva",
      addressModeHelp:
        "Indica l’opzione attiva in Impostazioni → Check-out. Shopify non la espone automaticamente a CF Ready.",
      addressModeSummary: "Indica se il campo Interno è obbligatorio, facoltativo o non mostrato.",
      addressRequired: "Obbligatorio",
      addressOptional: "Facoltativo",
      addressHidden: "Non mostrato",
      addressHiddenHelp: "Non ci sono etichette da controllare finché il campo resta nascosto.",
      addressStatus: {
        unknown: "Da controllare",
        expected: "Nessuna etichetta fiscale",
        nonstandard: "Testo personalizzato",
        fiscal_conflict: "Possibile doppione",
      },
      addressSummary: {
        unknown: "Concedi l’accesso per controllare il testo del campo «Interno».",
        expected: "Nel campo «Interno» non è stata rilevata un’etichetta fiscale.",
        nonstandard: "Il campo «Interno» usa un testo personalizzato che non sembra fiscale.",
        fiscal_conflict:
          "Il campo «Interno» è etichettato come Codice Fiscale e può creare un doppione.",
      },
      addressLimit:
        "CF Ready controlla il testo. Visibilità e obbligatorietà restano nelle impostazioni checkout di Shopify.",
      notAvailable: "Non disponibile",
      addressSettingColumn: "Configurazione Shopify",
      standardLabel: "Testo standard Shopify",
      addressAlreadyStandard: "Già standard",
      restoreAddress: "Ripristina le traduzioni gestibili",
      restoreAddressConfirm: "CF Ready ripristina le traduzioni mostrate qui, poi rilegge Shopify.",
      keepAddress: "Mantieni questa personalizzazione",
      openCheckout: "Apri le impostazioni checkout",
      sourceManual:
        "Il testo sorgente della lingua primaria si ripristina dall’editor del contenuto checkout Shopify.",
      noSnapshot: "Concedi i permessi per confrontare i testi correnti dello store.",
    },
  },
  checkout: {
    nothing: "Nessun campo è configurato: il checkout resta invariato.",
    taxCodeRequired: "Il Codice Fiscale è obbligatorio e deve essere valido.",
    taxCodeOptional: "Il Codice Fiscale può restare vuoto; se inserito, deve essere valido.",
    pecRequired: "La PEC è obbligatoria e deve essere valida.",
    pecRequiredWhenCompany:
      "La PEC è obbligatoria quando è compilato il campo Azienda. Negli altri casi resta facoltativa e CF Ready la controlla se viene inserita.",
    pecOptional: "La PEC può restare vuota; se inserita, deve essere valida.",
    b2bOptional: "Nei checkout B2B i campi obbligatori sono facoltativi.",
    summaryRequired: {
      taxCode: "Senza un Codice Fiscale valido il cliente non completa l’ordine.",
      pec: "Senza una PEC valida il cliente non completa l’ordine.",
      both: "Senza un Codice Fiscale e una PEC validi il cliente non completa l’ordine.",
    },
    summaryCompanyPec: {
      alone: "Se il cliente compila Azienda, deve inserire una PEC valida.",
      also: "Se compila Azienda, deve inserire anche una PEC valida.",
    },
    summaryOptional: {
      taxCode: "Il Codice Fiscale è facoltativo e, se inserito, deve essere valido.",
      pec: "La PEC è facoltativa e, se inserita, deve essere valida.",
      both: "Codice Fiscale e PEC sono facoltativi e, se inseriti, devono essere validi.",
    },
    disabled: "Il controllo non è attivo: queste regole non valgono per i tuoi clienti.",
    lapsed: "Scegli un piano per riattivare i controlli di CF Ready al checkout.",
  },
};
