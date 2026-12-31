// The inbox and its register exist only for this exercise, in the current page.
(() => {
  const panel = document.getElementById('simulatore');
  if (!panel) return;
  const get = name => panel.querySelector('#crm-' + name);
  const inbox = ['m1', 'm2', 'm3'].map(get);
  const register = new Map();
  const next = get('elabora');
  const replay = get('ripeti');
  const call = get('telefonata');
  const codes = ['P-41', 'P-42'];
  let passes = 0;

  function record(message) {
    // Identify the email before routing it. A replay must also preserve
    // an assignment the sales team has already confirmed by phone.
    if (register.has(message.id)) return;
    const offer = message.dataset.offerta;
    register.set(message.id, codes.includes(offer) ? offer : null);
  }

  function display(feedback) {
    const assignments = [...register.values()];
    const count = code => assignments.filter(value => value === code).length;
    const finished = register.size === inbox.length;
    next.disabled = finished;
    next.textContent = finished ? '3 email elaborate' : 'Elabora M' + (register.size + 1);
    replay.disabled = !finished;
    call.hidden = !register.has('crm-m3') || register.get('crm-m3') !== null;
    get('cataloghi').textContent = count('P-41');
    get('etichette').textContent = count('P-42');
    get('verifica').textContent = count(null);
    get('esito').textContent = feedback;
  }

  function reset() {
    register.clear();
    passes = 0;
    display('Ci sono due preventivi aperti. Elabora le email una alla volta, poi ripeti la sequenza.');
  }

  next.addEventListener('click', () => {
    const message = inbox[register.size];
    if (!message) return;
    record(message);
    const code = register.get(message.id);
    if (code) {
      display('M' + register.size + ' aggiunge una nota a ' + code + '. I preventivi restano due.');
    } else {
      display('M3 resta in verifica. Entrambi i preventivi sono di ieri. Ripeti le email o chiedi conferma al cliente.');
      replay.focus();
    }
  });

  replay.addEventListener('click', () => {
    if (register.size !== inbox.length) return;
    inbox.forEach(record);
    passes++;
    display('Rilettura ' + passes + ' completata. I tre codici sono già nel registro. Nessuna nuova nota, verifica o offerta.');
  });

  get('chiarisci').addEventListener('click', () => {
    if (call.hidden) return;
    register.set('crm-m3', 'P-42');
    display('M3 ora è una nota sul P-42. Verifica chiusa. Ripeti le tre email per controllare che la scelta resti valida.');
    replay.focus();
  });

  get('azzera').addEventListener('click', () => {
    reset();
    next.focus();
  });

  reset();
  get('comandi').hidden = false;
})();
