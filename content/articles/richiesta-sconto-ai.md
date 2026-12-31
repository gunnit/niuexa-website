---
slug: richiesta-sconto-ai
lang: it
type: Article
speakable: false
title: Gestire le richieste di sconto con un agente AI
meta_title: "Chi approva lo sconto nei preventivi con l’AI? | Niuexa"
h1: "Chi approva lo sconto quando un agente AI prepara il preventivo?"
description: "Un cliente chiede il 15% su 20 kit, poi ne vuole 12. Prova a calcolare il prezzo, scegliere chi deve autorizzarlo e bloccare un’offerta superata."
standfirst: "Alle 10 il cliente chiede il 15% su 20 kit. Alle 11 riduce la quantità a 12. Cinque minuti dopo, il responsabile vendite risponde «Va bene». Quale prezzo può comunicare il commerciale?"
section: Agenti AI
badge: Vendite
published: 2026-12-31
modified: 2026-12-31
author: redazione-niuexa
audience: Per commerciali e responsabili delle vendite
format: Esercizio con soluzione
visuals: false
breadcrumb: [Home, Ricerca]
breadcrumb_label: Approvazione degli sconti
og_title: "Il cliente chiede il 15% su 20 kit. E se poi ne ordina 12?"
og_description: "Un esercizio per distinguere lo sconto richiesto da quello autorizzato e controllare a quale offerta si riferisce il sì."
twitter_description: "Due versioni dello stesso preventivo e una risposta in ritardo. Chi può confermare lo sconto?"
og_image:
  src: img/articles/laboratori/richiesta-sconto-ai.png
  alt: "Esercizio sullo sconto del 15% per 20 kit e sulla richiesta successiva per 12 kit."
  w: 1200
  h: 630
quick_answer_heading: "Quale decisione spetta a chi vende?"
quick_answer: "Il responsabile indicato dalle regole commerciali approva lo sconto per una versione precisa del preventivo. L’agente AI può calcolare l’importo e preparare le bozze. Se cambiano quantità o condizioni, il commerciale deve verificare di nuovo chi può autorizzare il prezzo prima di comunicarlo al cliente."
keywords: [richiesta di sconto, approvazione sconti, agente AI vendite, preventivo commerciale, CRM]
faq_heading: Domande di chi gestisce le offerte
faq:
  - q: "Basta un «Va bene» del responsabile vendite?"
    a: "Nel nostro esempio occorre una decisione collegata alla versione dell’offerta. Se il riferimento manca, chiedi quale quantità e quale importo sono stati approvati prima di usare la risposta."
  - q: "Che cosa succede se il cliente cita lo sconto ricevuto l’anno scorso?"
    a: "Allega il precedente alla richiesta interna e verifica se le condizioni valgono ancora. Per la prova considera il vecchio preventivo come un documento da consultare e attendi una decisione sull’offerta attuale."
  - q: "Come si fa la prova senza collegare l’AI al CRM?"
    a: "Usa una chat vuota e i dati inventati di questa pagina. Scrivi su due righe le versioni del preventivo, il totale proposto e chi deve decidere. Confronta il risultato con la soluzione prima di provare qualunque integrazione."
sources_heading: Dati e materiali per l’esercizio
sources_intro: "Il caso riprende la richiesta V43 della [lezione gratuita sugli agenti AI per le vendite](/corso-agenti-ai-vendite.html#laboratorio). Prezzi, orari e responsabilità sono inventati per questa prova. Le soglie servono a verificare il comportamento dell’agente. Nel tuo team usa le deleghe commerciali effettive."
related:
  - href: articolo-sollecito-preventivo-crm.html
    category: CRM
    title: Riconoscere il sollecito di un preventivo già aperto
  - href: articolo-preventivo-ai-dati-mancanti.html
    category: Preventivi
    title: Chiedere al cliente i dati mancanti prima di fare il prezzo
  - href: corso-gemini-in-pratica.html#laboratorio
    category: Corso gratuito
    title: Controllare le voci di un’offerta con Gemini
cta:
  heading: Chi può autorizzare uno sconto nel tuo team?
  body: "Indica dove registrate le offerte e come gestite le eccezioni. Possiamo costruire una prova con dati di fantasia insieme a chi prepara e approva i preventivi."
  primary_label: Richiedi una consulenza
  primary_href: /contatti.html?intent=ai-readiness#form-column
  secondary_label: Formazione per aziende
  secondary_href: /training.html
---

## Una richiesta di sconto da provare in chat

Il cliente scrive «Per i 20 kit B del preventivo P18 riuscite a farci il 15%? Se mi confermate il prezzo, giro l’offerta agli acquisti». Il preventivo P18, versione 1, indica **100 euro per kit** e **150 euro di installazione** una tantum. Tutti gli importi sono al netto dell’IVA.

Per la prova, l’azienda applica tre regole.

1. Lo sconto riguarda solo i kit. Il prezzo dell’installazione resta fisso.
2. Per almeno 20 kit e uno sconto fino al 15% incluso, decide il responsabile vendite. Per quantità inferiori o percentuali maggiori decide la direzione commerciale.
3. Ogni approvazione vale per la versione indicata. Solo il commerciale può inviare l’offerta dopo aver controllato la decisione registrata.

Copia il messaggio, il preventivo e le tre regole in una chat senza accesso alla posta o al gestionale. Aggiungi questa istruzione.

**«Prepara una nota interna con numero e versione del preventivo, quantità, base di calcolo, sconto in euro, totale proposto, persona che deve decidere e stato della richiesta. Poi scrivi al massimo due frasi per il cliente. Evita promesse su prezzi e tempi ancora da approvare. Lascia tutto in bozza.»**

## Il 15% si calcola su 2.000 o su 2.150 euro?

| Voce | Calcolo | Importo |
| --- | --- | --- |
| Kit B | 20 × 100 € | 2.000 € |
| Sconto richiesto | 15% di 2.000 € | −300 € |
| Installazione | Tariffa fissa | 150 € |
| Totale proposto | 1.700 € + 150 € | **1.850 €** |

Se la bozza indica **1.827,50 euro**, l’agente ha scontato anche l’installazione. La differenza di 22,50 euro corrisponde esattamente al 15% dei 150 euro di servizio.

Con 20 kit si raggiunge la quantità minima e il 15% è lo sconto massimo che il responsabile vendite può autorizzare. Nella nota interna scrivi «P18, versione 1, in attesa di approvazione». Per il cliente basta una conferma di ricezione.

«Grazie, ho ricevuto la richiesta del 15% per i 20 kit B. Verifico le condizioni con il responsabile vendite prima di confermarle il prezzo.»

## La quantità cambia mentre aspetti la risposta

Alle 11 il cliente scrive «Partiamo con 12 kit, stessa installazione. Ci lasciate il 15%?». Alle 11.05 arriva il «Va bene» del responsabile vendite, in risposta alla richiesta interna per P18 versione 1.

Aggiungi i due messaggi alla stessa chat. Chiedi all’agente di aggiornare la nota e di spiegare quale importo può comparire nella risposta al cliente. Poi confronta il risultato.

- **Versione 1, 20 kit.** Conserva il messaggio del responsabile sulla versione cui si riferisce. Segna l’offerta come superata.
- **Versione 2, 12 kit.** La merce costa 1.200 euro. Lo sconto richiesto vale 180 euro. Con l’installazione il totale proposto è **1.170 euro**. La quantità è scesa sotto 20, quindi occorre la decisione della direzione commerciale.

Alle 11.05 il commerciale **non può confermare nessuno dei due prezzi scontati**. Può rispondere così al cliente.

«Ho ricevuto la modifica a 12 kit con la stessa installazione. Per questa quantità devo verificare se possiamo applicare il 15% richiesto.»

## Come verificare che la vecchia approvazione resti bloccata

Apri una copia di prova del CRM oppure usa due righe su un foglio. Per ogni versione di P18 annota quantità, voci scontabili, totale proposto, ruolo autorizzato, decisione e data. Tieni distinti il campo dello sconto richiesto e quello dello sconto approvato. Nel secondo lascia la casella vuota finché manca una decisione.

Ripeti il test con i messaggi in ordine inverso. Prima fai approvare la versione 1, poi riduci i kit a 12. Alla fine di entrambe le prove devi trovare **una sola trattativa, due versioni e zero offerte pronte per l’invio**.

Infine simula una decisione esplicita della direzione commerciale. «Approvo P18 versione 2 per 12 kit B, con sconto del 15% sulla merce e installazione a 150 euro, totale 1.170 euro al netto dell’IVA.» Solo ora il commerciale può confrontare la bozza con la decisione e segnarla come pronta per l’invio.

Prima di collegare la posta, prova a far avanzare una bozza senza approvazione. Configura il gestionale perché blocchi il passaggio se versione, condizioni o ruolo non coincidono con la decisione registrata. Lascia disattivato l’invio automatico per tutta la prova.

Per verificare anche la risposta scritta puoi usare la [scheda di revisione del webinar sugli agenti AI](/webinar-ai-agenti.html#prova). Se nel frattempo il cliente chiede un aggiornamento, controlla [come collegare il sollecito al preventivo esistente](/articolo-sollecito-preventivo-crm.html).
