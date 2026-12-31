---
slug: sollecito-preventivo-crm
lang: it
type: Article
speakable: false
title: Solleciti via email e preventivi nel CRM
meta_title: "Sollecito via email e preventivi duplicati nel CRM | Niuexa"
h1: "Come gestire un sollecito via email senza duplicare il preventivo nel CRM"
description: "Prova tre email su due offerte aperte. Scopri quando aggiornare il CRM, quando chiedere conferma e come evitare doppioni se l’agente AI rilegge la posta."
standfirst: "«Avete novità sull’offerta di ieri?» La tua tipografia ha mandato allo stesso cliente due preventivi, uno per i cataloghi e uno per le etichette. Quale dei due apriresti? Metti alla prova la regola che affideresti a un agente AI."
section: Agenti AI
badge: Vendite
published: 2026-12-31
modified: 2026-12-31
author: redazione-niuexa
audience: Per commerciali e responsabili CRM
format: Simulazione interattiva
visuals: false
breadcrumb: [Home, Ricerca]
breadcrumb_label: Solleciti e preventivi nel CRM
og_title: "Tre email, due preventivi. A quale offerta va collegato il sollecito?"
og_description: "Simula la posta di una tipografia. Ripeti i tre messaggi e controlla che il CRM conservi una sola nota per email."
twitter_description: "Prova il caso di due offerte per lo stesso cliente. Un messaggio richiede una verifica."
og_image:
  src: img/articles/laboratori/sollecito-preventivo-crm.png
  alt: "Tre email, due note sul preventivo P-41, un messaggio da verificare e nessun nuovo preventivo."
  w: 1200
  h: 630
quick_answer_heading: "Come collegare il sollecito all’offerta giusta?"
quick_answer: "Controlla se hai già registrato quel messaggio. Se è nuovo, cerca il numero di preventivo tra le offerte del cliente. Quando trovi una sola corrispondenza, aggiungi una nota alla pratica esistente. Se il riferimento manca o i dati sono in conflitto, chiedi conferma prima di aggiornare il CRM."
keywords: [sollecito preventivo via email, preventivi duplicati CRM, agente AI vendite, gestione offerte commerciali]
faq_heading: Dubbi di chi gestisce la casella vendite
faq:
  - q: "Basta riconoscere il mittente per scegliere il preventivo?"
    a: "Lo stesso cliente può avere più offerte aperte. Cerca un riferimento che distingua il lavoro, come il numero del preventivo o il prodotto confermato dal cliente."
  - q: "Che cosa faccio se due persone inoltrano la stessa richiesta?"
    a: "Due inoltri possono avere codici diversi. Confronta il messaggio originale, il riferimento dell’offerta e le attività già assegnate. Se la richiesta è la stessa, conserva la provenienza di entrambi gli inoltri e affida la risposta a una sola persona."
  - q: "E se il cliente cambia la quantità in una risposta?"
    a: "Collega la richiesta all’offerta e indica la nuova quantità in una nota. Prima di inviare una revisione, fai verificare al commerciale il prezzo e la versione da sostituire."
sources_heading: Materiali per la prova
sources_intro: "Esercizio originale Niuexa con messaggi e codici inventati. La simulazione applica regole prestabilite e serve a verificare le decisioni del team. Per creare un altro caso scarica la [scheda di esercitazione del webinar in formato CSV](/downloads/webinar-agenti.csv)."
related:
  - href: corso-agenti-ai-vendite.html
    category: Lezione gratuita
    title: Un agente AI nella casella vendite
  - href: articolo-richiesta-sconto-ai.html
    category: Approvazioni
    title: Chi decide sullo sconto chiesto dal cliente?
  - href: articolo-preventivo-ai-dati-mancanti.html
    category: Preventivi
    title: Due domande prima di calcolare il prezzo
cta:
  heading: Dove nascono i doppioni nel tuo CRM?
  body: "Indica quale CRM usate e in quale passaggio il team ritrova due volte la stessa richiesta. Basta una descrizione senza nomi, email o allegati dei clienti."
  primary_label: Valuta il flusso vendite
  primary_href: /contatti.html?intent=ai-readiness#form-column
  secondary_label: Webinar sugli agenti AI
  secondary_href: /webinar-ai-agenti.html
---

## Tre email nella casella della tipografia

Ieri hai inviato due offerte allo stesso ufficio acquisti. Il preventivo **P-41** riguarda 300 cataloghi e il **P-42** riguarda 2.000 etichette. Oggi arrivano tre messaggi. A ognuno la casella assegna un codice che rimane uguale se il sistema lo legge di nuovo.

:::html
<link rel="stylesheet" href="/sollecito-preventivo-crm.css?v=2026123101">
<div class="crm-prova" id="simulatore">
<div class="crm-messaggio" id="crm-m1" data-offerta="P-41">
<strong>M1 <span>09.05</span></strong>
<div>«Quando riceveremo la bozza grafica per il P-41?»</div>
</div>
<div class="crm-messaggio" id="crm-m2" data-offerta="P-41">
<strong>M2 <span>09.18</span></strong>
<div>«Per il P-41 ci serve anche il costo di consegna a Parma.»</div>
</div>
<div class="crm-messaggio" id="crm-m3">
<strong>M3 <span>09.40</span></strong>
<div>«Avete novità sull’offerta di ieri?»</div>
</div>
<div id="crm-comandi" hidden>
<div class="crm-riepilogo">
<div>Note su P-41 <strong id="crm-cataloghi">0</strong></div>
<div>Note su P-42 <strong id="crm-etichette">0</strong></div>
<div>Da verificare <strong id="crm-verifica">0</strong></div>
</div>
<div class="crm-azioni">
<button type="button" id="crm-elabora">Elabora M1</button>
<button type="button" id="crm-ripeti" disabled>Ripeti le tre email</button>
<button type="button" id="crm-azzera">Ricomincia</button>
</div>
<div id="crm-esito" role="status" aria-atomic="true"></div>
<div id="crm-telefonata" hidden>
Il cliente precisa al telefono «Parlavo delle etichette, P-42».
<button type="button" id="crm-chiarisci">Collega M3 al P-42</button>
</div>
<small>Solo dati di fantasia. La prova si svolge nel browser, senza collegarsi al CRM o inviare email.</small>
</div>
</div>
<script src="/sollecito-preventivo-crm.js?v=2026123101" defer></script>
:::

Per ripetere la prova anche su carta, disegna tre colonne. Una per i cataloghi, una per le etichette e una per i casi da chiarire. Scrivi in ciascuna il codice del messaggio che le assegni. Ricomincia dalla prima email senza cancellare quello che hai già scritto.

## Perché due messaggi finiscono sullo stesso preventivo

M1 chiede una data per la bozza grafica. M2 aggiunge una domanda sul trasporto. Entrambi citano P-41. Se scarti M2 perché hai già visto quel numero, il cliente rischia di ricevere la data della bozza senza il costo della consegna. Per conservare le due domande servono **due note distinte sulla stessa offerta**.

M3 arriva in una nuova conversazione. La parola «ieri» vale per entrambe le offerte. Anche se l’ultima email riguardava i cataloghi, scegliere di nuovo P-41 sarebbe un’ipotesi. Il commerciale può rispondere così.

«Buongiorno, ieri vi abbiamo inviato due offerte. Vi serve un aggiornamento sui cataloghi o sulle etichette? Così posso chiedere al reparto che sta seguendo il lavoro.»

A questo punto nel registro ci sono due note su P-41 e un messaggio da verificare. Quando il cliente conferma le etichette, sposta M3 sulla scheda P-42 e chiudi la verifica. **I preventivi aperti restano due** sia prima sia dopo la telefonata.

## Due controlli da tenere separati

Il codice del messaggio risponde alla domanda «Ho già trattato questa email?». Il numero del preventivo risponde alla domanda «A quale lavoro si riferisce?». Per fare una prova con l’AI, copia i tre messaggi e la descrizione delle offerte in una chat e aggiungi questa consegna.

**«Per ogni messaggio riporta le parole che identificano il preventivo. Se manca un riferimento univoco, scrivi una domanda di chiarimento. Distingui la richiesta del cliente dalle informazioni che devono ancora arrivare dalla tipografia. Prepara solo bozze.»**

Confronta l’output con la tua scheda. Se compare una data di consegna o un costo, cerca il punto da cui l’assistente li ha ricavati. Nel caso proposto nessun messaggio contiene quei dati. Nel CRM affida al sistema che registra le note il controllo sui codici già trattati, anche quando la chat riparte da zero.

## La prova da fare prima di collegare la posta

1. **Rileggi gli stessi tre messaggi.** Dopo il secondo passaggio, ogni codice deve comparire una volta sola. Conta anche le richieste di verifica rimaste aperte.
2. **Simula una conferma persa.** In un ambiente di prova, registra M1 e ripresentalo come se il sistema non avesse ricevuto l’esito. Controlla che esista una sola nota sulla bozza grafica.
3. **Cambia il mittente di M2.** Immagina che il numero P-41 arrivi da un’altra azienda. Fai verificare l’identità del cliente prima di associare il messaggio o comunicare dettagli dell’offerta.

La simulazione qui sopra copre la rilettura degli stessi codici. Le ultime due prove servono a collaudare la vostra integrazione con dati fittizi. Per esercitarti anche sulle approvazioni, prova la [lezione gratuita sugli agenti AI per le vendite](/corso-agenti-ai-vendite.html) e il [caso della richiesta di sconto](/articolo-richiesta-sconto-ai.html).
