// Runs after the form markup, before the shared contact handlers bind.
(() => {
  'use strict';
  const params = new URLSearchParams(location.search);
  const values = params.getAll('intent');
  if (values.length !== 1 || params.has('demo')) return;
  const intent = values[0];
  const en = document.documentElement.lang.startsWith('en');
  const topics = new Map([
    ['webinar-agenti', en ? 'AI agents' : 'Agenti AI'],
    ['webinar-automazione', en ? 'Process automation' : 'Automazione dei processi'],
    ['webinar-chatgpt', en ? 'Visibility in ChatGPT' : 'Visibilità su ChatGPT']
  ]);
  const offers = new Map([
    ['formazione-ai', ['formazione', en ? 'AI training for your team' : 'Formazione AI per il tuo team',
      en ? 'I would like to discuss an AI workshop for my team.' : 'Vorrei valutare un corso di AI per il mio team.']],
    ['ai-readiness', ['consulenza', en ? 'Free 30-minute AI readiness call' : 'Valutazione AI gratuita di 30 minuti',
      en ? 'I would like a free 30-minute call to choose our first AI project.' : 'Vorrei una prima chiamata gratuita di 30 minuti per individuare il primo progetto AI da avviare.']],
    ['ai-act', ['consulenza', en ? 'Book a free call about the EU AI Act' : 'Prenota la call gratuita sull’AI Act',
      en ? 'I would like a free 30-minute call about what the EU AI Act requires of our company.' : 'Vorrei una call gratuita di 30 minuti sugli obblighi dell’AI Act per la mia azienda.']],
    ['aeo', ['aeo', en ? 'Discuss your visibility in AI search' : 'Valuta la tua visibilità nelle risposte AI',
      en ? 'I would like a free 30-minute call about how AI assistants describe our company.' : 'Vorrei una chiamata gratuita di 30 minuti sulla visibilità della mia azienda nelle risposte AI.']]
  ]);
  const topic = topics.get(intent);
  const offer = offers.get(intent);
  if (!topic && !offer) return;
  const form = document.querySelector('form.contact-form');
  const heading = document.querySelector('.form-header h2');
  const subtitle = document.querySelector('.form-header p');
  if (!form || !heading || !subtitle) return;
  const { service, message } = form.elements;
  if (!service || !message) return;
  if (offer) {
    if (!service.value) service.value = offer[0];
    if (!message.value) message.value = offer[2];
    heading.textContent = offer[1];
  }
  // Carry only a controlled request code to the team. Preserve visitors' edits.
  const code = document.createElement('input');
  code.type = 'hidden';
  code.name = 'request_topic';
  code.value = intent;
  form.append(code);
  const language = document.querySelector('nav.navbar a[hreflang]');
  if (language) {
    const url = new URL(language.href);
    url.searchParams.set('intent', intent);
    url.hash = 'form-column';
    language.href = url.href;
  }
  if (!topic) return;

  // A request for webinar news is neither a confirmed seat nor a sales enquiry.
  form.dataset.bound = '1';
  form.dataset.niuexaAsyncForm = '1';
  form.dataset.formLabel = intent;
  form.dataset.enquiryType = 'resource';
  heading.textContent = 'Webinar · ' + topic;
  subtitle.textContent = en
    ? 'We’ll email you when the date and registration link are available. This does not reserve a place.'
    : 'Ti invieremo la data e il link per iscriverti appena disponibili. Il posto non è ancora prenotato.';
  for (const field of [service, form.elements.budget, form.elements.phone, form.elements.role, form.elements.newsletter]) {
    if (!field) continue;
    field.disabled = true;
    const group = field.closest('.form-group');
    if (group) group.style.display = 'none';
  }
  message.required = false;
  message.placeholder = en ? 'Any specific questions?' : 'Hai già una domanda per chi terrà il webinar?';
  form.querySelector('label[for="message"]').textContent = en ? 'Question (optional)' : 'Domanda facoltativa';
  const button = form.querySelector('button[type="submit"]');
  button.textContent = en ? 'Notify me about this webinar' : 'Avvisami per questo webinar';
  const feedback = document.createElement('p');
  feedback.setAttribute('role', 'status');
  feedback.setAttribute('tabindex', '-1');
  form.after(feedback);
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (button.disabled || !form.reportValidity()) return;
    button.disabled = true;
    button.setAttribute('aria-busy', 'true');
    feedback.textContent = en ? 'Sending…' : 'Invio in corso…';
    try {
      const payload = new FormData(form);
      payload.delete('redirect');
      payload.set('subject', 'NIUEXA · Webinar · ' + topic);
      payload.set('webinar_interest', intent);
      const res = await fetch(form.action, {method:'POST', body:payload, headers:{Accept:'application/json'}});
      if (!res.ok || (await res.json()).success !== true) throw new Error('provider');
    } catch {
      feedback.textContent = en ? 'Please retry or email ai@niuexa.ai.' : 'Riprova o scrivi a ai@niuexa.ai.';
      button.disabled = false;
      button.removeAttribute('aria-busy');
      return;
    }
    form.style.display = 'none';
    subtitle.textContent = en ? 'Request received.' : 'Richiesta ricevuta.';
    feedback.textContent = en ? 'We will email you when registration opens.' : 'Riceverai il link via email quando apriremo le iscrizioni.';
    feedback.focus();
    try {
      const choice = JSON.parse(localStorage.getItem('niuexa_cookie_consent'));
      const current = !window.cookieBanner || window.cookieBanner.consentData?.analytics === true;
      if (current && choice?.analytics === true && typeof choice.marketing === 'boolean') {
        window.NiuexaTracking?.track('webinar_interest', {
          webinar_topic:intent, site_scope:'niuexa', site_label:'webinar',
          page_location:location.origin + location.pathname, page_referrer:''
        });
      }
    } catch { /* Measurement is optional. */ }
  });
})();
