// Italian catalog in display order. Run node build/product-videos.mjs after editing.
export const published = '2026-12-16';
export const catalogUpdated = '2027-01-02';

// The buyer's problem, in their words, and the product that addresses it.
// Every product appears once; each line restates that product's description below.
export const needs = [
  { title: 'Rispondere ai clienti', items: [
    ['Sul sito mi fanno sempre le stesse domande', 'chataziendale'],
    ['Ricevo telefonate per modificare ordini e appuntamenti', 'voice-agent'],
    ['Le richieste di preventivo arrivano incomplete', 'sales-agent']
  ] },
  { title: 'Farsi trovare e promuovere', items: [
    ['Non so se ChatGPT cita la mia azienda', 'aeo-analyzer'],
    ['Devo scrivere blog, newsletter e social per un lancio', 'marketing-agent'],
    ['Ho un negozio di moda con scorte da vendere', 'retail-intelligence']
  ] },
  { title: 'Vendere su Amazon', items: [
    ['Non so quali campagne spendono troppo', 'keel'],
    ['Non so se conviene abbassare il prezzo', 'inthezon']
  ] },
  { title: 'Gestire eventi e documenti', items: [
    ['Non so chi deve ancora rispondere all’invito', 'liberabot'],
    ['Devo preparare il DVR', 'dvr-automatico'],
    ['Devo preparare i documenti per l’AI Act', 'compliance']
  ] }
];
export const products = [
  {
    id: 'aeo-analyzer', name: 'AEO Analyzer', category: 'Visibilità nelle risposte AI',
    description: 'AEO Analyzer confronta le risposte degli assistenti AI alle domande dei clienti. Mostra quando compare il tuo marchio e quali fonti vengono citate. Nella demo, il team usa una domanda sulla macinatura del caffè per progettare una guida.',
    links: [['Apri AEO Analyzer', 'https://aeo.niuexa.ai/?lang=it'], ['Richiedi l’analisi', '/consulenza-aeo-geo.html']],
    clip: 'aeo-analyzer', seconds: 40, title: 'AEO Analyzer e la domanda sul caffè per la moka',
    summary: 'Una domanda sul caffè per la moka diventa un brief per una guida. AEO Analyzer confronta le citazioni del marchio in cinque assistenti AI. Dati simulati.',
    story: [
      '«Quale caffè scelgo per la moka?» Immagina di lavorare per Lavazza e di voler sapere se il tuo marchio compare tra i consigli degli assistenti AI.',
      'AEO Analyzer confronta le risposte di ChatGPT, Claude, Gemini, Perplexity e Google AI Overviews. Quando il cliente chiede quale macinatura usare per la moka, nessuno dei cinque assistenti cita il marchio.',
      'Il team sceglie quella domanda. Il modulo Content Marketing propone il titolo «Come macinare il caffè per la moka», le parole chiave e una scaletta per la guida. Il caso è ipotetico e i risultati simulati.'
    ]
  },
  {
    id: 'chataziendale', name: 'ChatAziendale', category: 'Assistenza clienti',
    description: 'ChatAziendale risponde sul tuo sito usando le pagine e i documenti che hai scelto. Se un ospite chiede dove lasciare la valigia dopo il check-out, il chatbot indica la regola dell’hotel e mostra il passaggio della guida da cui l’ha ricavata.',
    links: [['Scopri ChatAziendale', '/chat-aziendale.html'], ['Prova la piattaforma', 'https://chataziendale.it/']],
    clip: 'chataziendale', seconds: 22, title: 'ChatAziendale e la valigia dopo il check-out',
    summary: 'Un ospite vuole lasciare la valigia dopo il check-out. ChatAziendale trova la regola nella guida dell’hotel e indica il passaggio nel PDF.',
    story: [
      'Il check-out è alle 11, ma il treno parte alle 18. Un ospite dell’Hotel Luna chiede in chat «Posso lasciare la valigia dopo il check-out?»',
      'ChatAziendale risponde «Sì, puoi ritirarla in reception entro le 20». Il collegamento alla guida degli ospiti apre il paragrafo sul deposito bagagli.',
      'L’ospite lascia la valigia in reception e trascorre il pomeriggio in città. L’hotel e la sua guida sono inventati per questo esempio.'
    ]
  },
  {
    id: 'keel', name: 'Keel', category: 'Vendite e pubblicità su Amazon',
    description: 'Keel collega gli agenti AI ai dati di Amazon Seller Central, Vendor Central e Amazon Ads tramite il protocollo MCP. Puoi chiedere quali campagne superano una soglia di ACOS, il rapporto tra spesa pubblicitaria e vendite attribuite, ed esportare i risultati in Google Sheets.',
    links: [['Scopri Keel', '/keel.html'], ['Prenota una demo', 'https://keelai.it/']],
    clip: 'keel', seconds: 32, title: 'Keel trova le campagne Amazon Ads sopra soglia',
    summary: 'Quali campagne Amazon Ads superano il 30% di ACOS? Keel collega l’agente AI ai dati pubblicitari per preparare un report in Google Sheets.',
    story: [
      '«Quali campagne Amazon superano il 30% di ACOS questo mese?» L’agente AI interroga Amazon Ads tramite Keel. L’ACOS è il rapporto tra spesa pubblicitaria e vendite attribuite agli annunci.',
      'Nei dati dimostrativi due campagne superano la soglia. Per le borracce termiche, 420 euro di spesa su 1.200 euro di vendite corrispondono al 35%. Per gli zaini da viaggio il rapporto è del 32%.',
      'Il responsabile chiede di esportare solo queste campagne. I dati finiscono in un foglio Google Sheets che il team può consultare.'
    ]
  },
  {
    id: 'inthezon', name: 'Inthezon', category: 'Assistente AI per Amazon',
    description: 'Conviene abbassare il prezzo o cambiare gli orari degli annunci? Con Inthezon confronti vendite, spesa pubblicitaria e prezzi dei concorrenti. La demo con dati simulati mostra anche come verificare due variazioni di prezzo in un unico file CSV.',
    links: [['Richiedi una demo', '/contatti.html#form-column'], ['Rassegna stampa', '/rassegna-stampa.html#inthezon']],
    published: '2026-12-21', clip: 'inthezon', seconds: 94, captions: true,
    title: 'Serve davvero uno sconto su Amazon? La demo di Inthezon',
    summary: 'Inthezon confronta vendite su Amazon, spesa pubblicitaria per ora e prezzi dei concorrenti. Segui il caso Nuvella con dati simulati.',
    storyTitle: 'Quando conviene mostrare gli annunci?',
    story: [
      'Nuvella è un marchio di fantasia. Nei dati simulati di novembre, tre modelli di biberon generano oltre metà delle vendite. La spesa pubblicitaria raggiunge il massimo a mezzogiorno, ma i clienti acquistano più biberon alle 21.',
      'Il team carica un file CSV con due variazioni di prezzo. Per il biberon da 260 ml propone di passare da 14,90 a 13,90 euro. L’approvazione è simulata e il prezzo su Amazon resta invariato.',
      'Il biberon è già terzo per unità vendute tra i sei prodotti del campione e costa 52 centesimi in meno rispetto alla media degli altri cinque. Prima di fare uno sconto, il team propone di spostare parte del budget tra le 19 e le 22. A parità di spesa, verificherà se aumentano le vendite attribuite a ogni euro investito.'
    ]
  },
  {
    id: 'liberabot', name: 'Liberabot', category: 'Organizzazione di eventi',
    description: 'Liberabot riunisce inviti, iscrizioni e conferme in una chat. Chiedi chi manca all’appello e imposta un promemoria solo per chi deve ancora rispondere.',
    links: [['Richiedi una demo di Liberabot', '/contatti.html#form-column']],
    clip: 'liberabot', seconds: 22, title: 'Liberabot trova gli invitati che non hanno risposto',
    summary: 'Su 120 invitati, 16 devono ancora rispondere. Liberabot distingue le conferme dalle rinunce e attiva un promemoria solo per chi è in attesa.',
    story: [
      'Chi manca all’appello per la Notte al Museo? L’organizzatore chiede a Liberabot quante persone hanno confermato la presenza.',
      'Nell’esempio, su 120 invitati ci sono 96 conferme e 8 rinunce. Restano 16 persone da ricontattare.',
      'L’organizzatore chiede di attivare i promemoria per chi non ha risposto. Liberabot conferma che il promemoria riguarda soltanto quei 16 invitati.'
    ]
  },
  {
    id: 'marketing-agent', name: 'Agente Marketing AI', short: 'Marketing', category: 'Contenuti e campagne',
    description: 'L’Agente Marketing AI trasforma le indicazioni per il lancio di un prodotto in bozze per il blog, la newsletter e i social. Il team adatta i testi al tono del marchio e decide quali pubblicare.',
    links: [['Scopri l’agente', '/landing-marketing-agent.html'], ['Guarda il corso', '/corso-ai-marketing-agent.html']],
    clip: 'marketing', revision: 2, seconds: 32, title: 'Agente Marketing AI, da un brief a tre bozze',
    summary: 'Come si lancia una nuova aranciata? Da un brief l’Agente Marketing AI prepara tre bozze per blog, newsletter e social. Il team le rilegge e le approva.',
    story: [
      'Venerdì alle 18 il chiosco sulla spiaggia organizza un assaggio di Ora!, un’aranciata immaginaria. Il team chiede all’Agente Marketing AI di preparare il lancio.',
      'Per il blog l’agente propone il titolo «Come nasce l’aranciata Ora!». Nella newsletter invita i lettori al chiosco indicando giorno e ora.',
      'Il post social si apre con una domanda. «Hai mai bevuto un tramonto?» Il team rilegge i tre testi e li approva.'
    ]
  },
  {
    id: 'retail-intelligence', name: 'Retail Intelligence', short: 'Retail', category: 'Moda e accessori · Progetto pilota',
    guide: '/retail-intelligence.html', watchUpdated: '2026-12-17',
    description: 'Retail Intelligence è un modulo pilota dell’Agente Marketing AI per la moda. Confronta scorte, vendite e fonti citate da ChatGPT, Gemini e Perplexity. Pubblica guide basate sul catalogo quando superano i controlli concordati con il negozio, poi verifica se gli assistenti citano il sito.',
    links: [['Richiedi una demo', '/landing-marketing-agent.html#demo'], ['Scopri l’Agente Marketing AI', '/landing-marketing-agent.html']],
    clip: 'retail-intelligence', seconds: 76, title: 'Retail Intelligence, 84 borse da vendere in 6 settimane',
    summary: 'Con dati simulati, segui la boutique Via Nove dalle scorte di fine stagione alla pubblicazione di una guida e alla verifica delle citazioni nelle risposte AI.',
    story: [
      'Mancano sei settimane alla fine della stagione. La boutique immaginaria Via Nove ha in magazzino 84 borse Livia a 189 € l’una. Ne vende tre a settimana. A questo ritmo ne resteranno 66.',
      '«Quale borsa in pelle nera scegliere per l’ufficio sotto i 200 €?» È una delle dieci domande che Retail Intelligence pone a ChatGPT, Gemini e Perplexity. AEO Analyzer rileva che nessuna delle 30 risposte cita Via Nove. Le guide citate spiegano cosa entra nella borsa.',
      'Dalle foto e dalle misure del catalogo, l’Agente Marketing AI prepara una guida originale con un link a Livia. Mostra che nella borsa entrano un’agenda A5, un portafoglio e un ombrello pieghevole. Se la guida supera i controlli concordati con il negozio, l’agente la pubblica in automatico.',
      'Nella simulazione, il modulo ripete le stesse domande. Ora 5 risposte su 30 citano Via Nove. Il video mostra una di queste risposte con il link alla guida. Il negozio registra anche 42 visite dagli assistenti AI e 3 ordini durante quelle visite. Per misurare l’effetto sulle vendite occorre un confronto con articoli simili.',
      'Quando le scorte di Livia scendono sotto la soglia stabilita dal negozio, l’agente sospende la promozione della borsa e dà la precedenza ai mocassini Dario.'
    ]
  },
  {
    id: 'sales-agent', name: 'Agente Vendite AI', short: 'Vendite', category: 'Gestione dei contatti commerciali',
    description: 'L’Agente Vendite AI ordina le richieste per priorità e segnala nel CRM quali dati mancano per preparare un preventivo. Se un rivenditore chiede dodici biciclette senza indicare le taglie, l’agente propone una domanda che il commerciale può modificare prima dell’invio.',
    links: [['Scopri l’agente', '/landing-sales-agent.html'], ['Richiedi una demo', '/landing-sales-agent.html#demo']],
    clip: 'vendite', revision: 2, seconds: 32, title: 'Agente Vendite AI, un preventivo per 12 bici',
    summary: 'Un rivenditore chiede un preventivo per 12 bici da corsa entro domani. L’Agente Vendite AI nota che mancano le taglie e prepara una domanda per il cliente.',
    story: [
      'Giovedì 15 aprile un rivenditore chiede a un’officina un preventivo per 12 bici da corsa entro il giorno successivo.',
      'L’Agente Vendite AI segnala nel CRM che la richiesta va seguita in giornata. Mancano le taglie dei telai. L’agente propone di chiedere «Quante bici vi servono per ciascuna taglia?».',
      'Il commerciale approva e invia la domanda. Il rivenditore risponde indicando 4 bici di taglia S, 6 di taglia M e 2 di taglia L. Ora l’officina può preparare il preventivo.'
    ]
  },
  {
    id: 'voice-agent', name: 'Agente Vocale AI', short: 'Voce', category: 'Assistenza telefonica',
    description: 'L’Agente Vocale AI risponde alle chiamate e prepara le modifiche a ordini o appuntamenti. Se un cliente chiede di spostare una prenotazione, un operatore verifica e conferma il nuovo orario prima che il sistema aggiorni il CRM.',
    links: [['Scopri l’agente', '/landing-voice-agent.html'], ['Richiedi una demo', '/landing-voice-agent.html#demo']],
    clip: 'voce', revision: 2, seconds: 32, title: 'Agente Vocale AI, come spostare una prenotazione',
    summary: 'Il treno è in ritardo. Un cliente telefona al ristorante per spostare la cena. L’Agente Vocale AI prepara la modifica e un operatore conferma il nuovo orario.',
    story: [
      'Il treno è in ritardo e il tavolo per due è prenotato per venerdì alle 19:30. Il cliente chiama il ristorante e chiede «Possiamo fare alle 20:30?».',
      'L’Agente Vocale AI raccoglie la richiesta e prepara il cambio di orario. Un operatore controlla la prenotazione e conferma la modifica.',
      'Solo a quel punto si aggiorna il CRM. Alle 20:30 il tavolo sul lago è pronto per due.'
    ]
  },
  {
    id: 'dvr-automatico', name: 'DVR automatico', category: 'Documenti per la sicurezza sul lavoro',
    description: 'DVR automatico organizza i dati aziendali e le schede di sicurezza per preparare una bozza del Documento di Valutazione dei Rischi (DVR). Il professionista verifica le informazioni e completa il documento.',
    partner: { name: 'N2O', logo: '/img/clienti/n2o-light.webp' },
    links: [['Apri N2O DVR', 'https://dvr-sicurezza.it/'], ['Parliamo del tuo DVR', '/contatti.html#form-column']],
    watchUpdated: '2026-12-18',
    clip: 'dvr', revision: 2, seconds: 32, title: 'DVR automatico, la bozza per una falegnameria',
    summary: 'Una falegnameria con sei addetti raccoglie i dati del laboratorio e le schede di sicurezza. DVR automatico prepara una bozza che il professionista verifica.',
    story: [
      'Da dove si parte per preparare il Documento di Valutazione dei Rischi (DVR) di una falegnameria? Nell’esempio il laboratorio ha sei addetti e usa colla e vernice.',
      'DVR automatico riunisce in una bozza i dati aziendali e le informazioni delle schede di sicurezza dei due prodotti.',
      'Il professionista controlla i dati, tra cui il numero degli addetti, e completa il documento.'
    ]
  },
  {
    id: 'compliance', name: 'Niuexa Compliance', short: 'Compliance', category: 'AI Act e gestione dei documenti',
    description: 'I consulenti Niuexa registrano i sistemi di AI della tua azienda, ne valutano i rischi e preparano i documenti per l’AI Act. Per ogni documento tengono traccia della versione approvata, del destinatario e della data di invio.',
    links: [['Richiedi una demo', '/contatti.html#form-column'], ['Scopri il servizio AI Act', 'https://compliance.niuexa.ai/'], ['Accedi · Team Niuexa', 'https://compliance.niuexa.ai/login']],
    watchUpdated: '2026-12-24',
    published: '2026-12-18', clip: 'compliance', seconds: 60, captions: true,
    title: 'Niuexa Compliance per l’AI Act',
    summary: 'Quale versione dell’avviso è stata inviata al cliente? Segui la revisione, l’approvazione e la registrazione dell’invio in Niuexa Compliance. Dati di esempio.',
    storyTitle: 'Quale versione abbiamo inviato?',
    story: [
      'Alba Studio è un’azienda di fantasia. Il suo chatbot risponde ai clienti e si presenta con un breve avviso. Prima di approvarlo, il consulente deve completare la traduzione inglese, specificare quando compare il messaggio e indicare come renderlo accessibile.',
      'Niuexa Compliance segnala i campi mancanti e blocca l’approvazione finché la bozza è incompleta. Il consulente rilegge il testo, approva la versione 1 e scarica il documento Word.',
      'Il consulente invia il file dalla propria casella di posta e annota l’invio nel registro. Quando il cliente chiede quale versione ha ricevuto, il consulente può verificare che il 18 dicembre ha inviato a Elena la versione 1.'
    ],
    companion: {
      clip: 'compliance-chatbot', seconds: 40, title: 'Come nasce l’avviso del chatbot',
      summary: 'Dal questionario AI Act al messaggio che legge chi apre la chat. Il consulente verifica la classificazione, approva il testo e lo esporta in Word.',
      story: [
        'Il consulente seleziona il chatbot nel registro dei sistemi AI e documenta come ha verificato che interagisce con le persone. Nell’esempio di Alba Studio, il questionario segnala il tema della trasparenza.',
        'Il consulente controlla la classificazione e prepara il messaggio per la chat. «Sono l’assistente AI di Alba Studio. Come posso aiutarti?» Dopo la revisione, approva il testo e lo esporta in Word.'
      ]
    }
  }
];

export const questions = [
  ['Quali sono i prodotti Niuexa?', 'Niuexa offre AEO Analyzer per monitorare le citazioni nelle risposte AI, ChatAziendale per l’assistenza clienti, Keel per consultare i dati Amazon e Liberabot per gestire gli inviti. Con Inthezon abbiamo sviluppato una piattaforma per confrontare vendite, pubblicità e prezzi su Amazon. Sviluppiamo anche agenti AI per marketing, vendite e telefonate. Con N2O abbiamo realizzato DVR automatico, che prepara una bozza del documento di valutazione dei rischi da sottoporre a un professionista. Retail Intelligence è un progetto pilota per la moda. Niuexa Compliance è uno strumento interno dei nostri consulenti.'],
  ['Quale prodotto AI fa per me?', 'Parti dal compito che vuoi semplificare. Se il cliente chiede informazioni sui resi, ChatAziendale può rispondere citando la tua documentazione. Se chiede un preventivo, l’Agente Vendite AI può individuare i dati mancanti e preparare una domanda per il cliente. Per un processo diverso possiamo progettare un agente su misura.'],
  ['Quanto costa un agente AI?', 'La prima chiamata di 30 minuti è gratuita. Dopo aver verificato il volume di lavoro, i sistemi da collegare e le regole di approvazione, Niuexa prepara un preventivo scritto con i costi di avvio, utilizzo e assistenza.'],
  ['Si integra con il mio CRM?', 'Sì, se il CRM offre le API o i connettori necessari. Prima di iniziare verifichiamo quali dati l’agente può leggere, quali può modificare e quali azioni richiedono l’approvazione di una persona.'],
  ['Come si gestiscono i dati?', 'Prima di attivare l’agente definiamo con te quali fonti può usare, chi può accedere ai dati, dove vengono trattati e per quanto tempo si conservano. Per la prova possiamo usare dati di esempio o anonimizzati.'],
  ['Quanto tempo serve?', 'Dipende dal processo e dai sistemi da collegare. Dopo l’analisi concordiamo le date della prova e della verifica dei risultati. Il passaggio all’uso quotidiano dipende dall’esito della prova.'],
  ['Posso provare una soluzione prima di adottarla?', 'Sì. Possiamo partire da una dimostrazione o da una prova su un singolo processo. Concordiamo in anticipo quali risultati misurare e confrontiamo tempi, errori e costi prima di estendere il progetto.']
];
