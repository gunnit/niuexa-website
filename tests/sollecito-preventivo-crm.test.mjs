import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const article = read('articolo-sollecito-preventivo-crm.html');
const script = read('sollecito-preventivo-crm.js');

test('the three messages and the paper exercise are accessible without the script', () => {
  const panel = article.split('id="simulatore">')[1].split('id="crm-comandi" hidden')[0];
  assert.match(panel, /bozza grafica per il P-41/);
  assert.match(panel, /costo di consegna a Parma/);
  assert.match(panel, /Avete novità sull’offerta di ieri/);
  assert.match(article, /ripetere la prova anche su carta/);
  assert.match(article, /id="crm-esito" role="status"/);
  assert.match(article, /src="\/sollecito-preventivo-crm\.js\?v=\d+" defer/);
});

test('replaying the three messages preserves both separate notes and the human decision', () => {
  let focused;
  const controls = new Map();
  for (const [, id, attrs] of article.matchAll(/id="(crm-[\w-]+)"([^>]*)>/g)) {
    assert(!controls.has(id), 'duplicate id ' + id);
    controls.set(id, {
      id, hidden: attrs.includes('hidden'), disabled: attrs.includes('disabled'),
      dataset: { offerta: attrs.match(/data-offerta="([^"]+)"/)?.[1] },
      addEventListener(event, callback) { this[event] = callback; },
      focus() { focused = id; }
    });
  }
  const panel = { querySelector: key => controls.get(key.slice(1)) };
  const get = name => controls.get('crm-' + name);
  const counts = () => ['cataloghi', 'etichette', 'verifica'].map(key => Number(get(key).textContent));
  const next = get('elabora'), replay = get('ripeti');
  assert.equal(get('comandi').hidden, true);
  runInNewContext(script, { document: { getElementById: id => id === 'simulatore' && panel } });
  assert.equal(get('comandi').hidden, false);
  assert.equal(replay.disabled, true);
  assert.equal(get('telefonata').hidden, true);
  assert.deepEqual(counts(), [0, 0, 0]);
  next.click();
  assert.deepEqual(counts(), [1, 0, 0]);
  next.click();
  assert.deepEqual(counts(), [2, 0, 0]);
  assert.equal(replay.disabled, true);
  next.click();
  assert.deepEqual(counts(), [2, 0, 1]);
  assert.equal(next.disabled, true);
  assert.equal(replay.disabled, false);
  assert.equal(focused, 'crm-ripeti');
  assert.equal(get('telefonata').hidden, false);
  replay.click();
  assert.deepEqual(counts(), [2, 0, 1]);
  get('chiarisci').click();
  assert.deepEqual(counts(), [2, 1, 0]);
  assert.equal(get('telefonata').hidden, true);
  assert.equal(focused, 'crm-ripeti');
  replay.click();
  assert.deepEqual(counts(), [2, 1, 0]);
  assert.match(get('esito').textContent, /Rilettura 2 completata/);
  get('azzera').click();
  assert.deepEqual(counts(), [0, 0, 0]);
  assert.equal(focused, 'crm-elabora');
  assert.equal(next.disabled, false);
  assert.equal(next.textContent, 'Elabora M1');
  assert.equal(replay.disabled, true);
  assert.equal(get('telefonata').hidden, true);
});
