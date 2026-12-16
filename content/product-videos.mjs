// Italian catalog in display order. Run node build/product-videos.mjs after editing.
export const published = '2026-12-16';
export const products = [
  {
    id: 'aeo-analyzer', name: 'AEO Analyzer', category: 'Visibilità nelle risposte AI',
    description: 'Scopri se gli assistenti AI citano il tuo marchio quando i clienti cercano un prodotto. Confronta le risposte e individua le domande a cui i tuoi contenuti non rispondono ancora.',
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
    description: 'Il chatbot risponde sul tuo sito usando le pagine e i documenti che hai scelto. Chi scrive può aprire la fonte e leggere il passaggio da cui arriva la risposta.',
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
    description: 'Da un unico brief, l’agente prepara bozze diverse per il blog, la newsletter e i social. Il team controlla i contenuti, li adatta al tono del marchio e decide cosa pubblicare.',
    links: [['Scopri l’agente', '/landing-marketing-agent.html'], ['Guarda il corso', '/corso-ai-marketing-agent.html']],
    clip: 'marketing', seconds: 16, title: 'Agente Marketing AI, da un brief a tre bozze',
    summary: 'Un webinar sui resi da promuovere su tre canali. L’Agente Marketing AI prepara bozze per blog, newsletter e LinkedIn che il team può rivedere.',
    story: [
      'Il team marketing vuole invitare i negozianti a un webinar sulla gestione dei resi. Prepara un solo brief con pubblico, tema e obiettivo.',
      'L’agente usa le stesse informazioni per tre bozze diverse. Prepara un testo per il blog, un invito per la newsletter e un post per LinkedIn.',
      'Il team rivede i messaggi prima di approvarli per la pubblicazione.'
    ]
  },
  {
    id: 'sales-agent', name: 'Agente Vendite AI', short: 'Vendite', category: 'Gestione dei contatti commerciali',
    description: 'L’agente ordina le richieste in base alle priorità del team commerciale. Raccoglie i dettagli nel CRM e propone una risposta che il venditore può modificare prima dell’invio.',
    links: [['Scopri l’agente', '/landing-sales-agent.html'], ['Richiedi una demo', '/landing-sales-agent.html#demo']],
    clip: 'vendite', seconds: 16, title: 'Agente Vendite AI, dal modulo alla risposta',
    summary: 'Un cliente chiede una demo dal sito. L’Agente Vendite AI segnala la priorità nel CRM e propone una risposta che il commerciale può approvare.',
    story: [
      'Dal modulo sul sito arriva una richiesta. «Vorremmo una demo del CRM entro venerdì.»',
      'L’agente registra la richiesta nel CRM e le assegna priorità alta perché la scadenza è vicina. Propone di rispondere «Giovedì alle 10 va bene?». Il commerciale decide se inviare il messaggio.'
    ]
  },
  {
    id: 'voice-agent', name: 'Agente Vocale AI', short: 'Voce', category: 'Assistenza telefonica',
    description: 'L’agente risponde al telefono, raccoglie la richiesta e prepara le modifiche a ordini o appuntamenti. Una persona le conferma prima che entrino nel CRM o nel gestionale.',
    links: [['Scopri l’agente', '/landing-voice-agent.html'], ['Richiedi una demo', '/landing-voice-agent.html#demo']],
    clip: 'voce', seconds: 16, title: 'Agente Vocale AI, cambio di appuntamento al telefono',
    summary: 'Un cliente chiama per spostare un appuntamento. L’Agente Vocale AI prepara la variazione e un operatore la conferma prima di aggiornare il CRM.',
    story: [
      'Un cliente telefona per spostare l’appuntamento di mercoledì dalle 10 alle 15. L’agente raccoglie la richiesta e prepara il nuovo orario.',
      'L’operatore può confrontare i due orari. La modifica entra nel CRM dopo la sua conferma.'
    ]
  },
  {
    id: 'dvr-automatico', name: 'DVR automatico', category: 'Documenti per la sicurezza sul lavoro',
    description: 'DVR automatico organizza i dati aziendali e le schede di sicurezza per preparare una bozza del Documento di Valutazione dei Rischi (DVR). Il professionista verifica le informazioni e completa il documento.',
    links: [['Parliamo del tuo DVR', '/contatti.html#form-column']],
    clip: 'dvr', seconds: 16, title: 'DVR automatico, dalle schede alla bozza',
    summary: 'Dai dati di un’officina e dalle schede di sicurezza alla bozza del Documento di Valutazione dei Rischi, da verificare con il professionista.',
    story: [
      'L’esempio parte dai dati di un’officina immaginaria e dalle sue schede di sicurezza. DVR automatico raccoglie le informazioni in una bozza del Documento di Valutazione dei Rischi.',
      'Il professionista confronta la bozza con le fonti e verifica quali informazioni occorre integrare prima di completare il documento.'
    ]
  }
];

export const questions = [
  ['Quale prodotto AI fa per me?', 'Per capire se gli assistenti AI citano la tua azienda, scegli AEO Analyzer. Per rispondere ai clienti usando i tuoi documenti, scegli ChatAziendale. Keel serve a interrogare i dati Amazon e Liberabot a gestire gli inviti. Gli agenti coprono marketing, vendite e telefonate. DVR automatico prepara una bozza da verificare.'],
  ['Quanto costa un agente AI?', 'La prima chiamata di 30 minuti è gratuita. Dopo aver verificato il volume di lavoro, i sistemi da collegare e le regole di approvazione, Niuexa prepara un preventivo scritto con i costi di avvio, utilizzo e assistenza.'],
  ['Si integra con il mio CRM?', 'Sì, se il CRM offre le API o i connettori necessari. Prima di iniziare verifichiamo quali dati l’agente può leggere, quali può modificare e quali azioni richiedono l’approvazione di una persona.'],
  ['Come si gestiscono i dati?', 'Prima di attivare l’agente definiamo con te quali fonti può usare, chi può accedere ai dati, dove vengono trattati e per quanto tempo si conservano. Per la prova possiamo usare dati di esempio o anonimizzati.'],
  ['Quanto tempo serve?', 'Dipende dal processo e dai sistemi da collegare. Dopo l’analisi concordiamo le date della prova e della verifica dei risultati. Il passaggio all’uso quotidiano dipende dall’esito della prova.'],
  ['Posso provare una soluzione prima di adottarla?', 'Sì. Possiamo partire da una dimostrazione o da una prova su un singolo processo. Concordiamo in anticipo quali risultati misurare e confrontiamo tempi, errori e costi prima di estendere il progetto.']
];
