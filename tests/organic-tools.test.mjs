import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const read = name => readFileSync(new URL('../' + name, import.meta.url), 'utf8');

test('all four business exercises are linked, indexed and described in the article list', () => {
  const home = read('index.html');
  assert.match(home, /href="\/consulenza-aeo-geo.html" data-track-cta="home_aeo_consulting"/);
  assert.match(home, /href="https:\/\/aeo.niuexa.ai\/\?lang=it" data-track-cta="home_aeo_self_service"/);
  const cards = read('research.html');
  const collection = Array.from(cards.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g), m=>JSON.parse(m[1])).find(x=>x.mainEntity?.itemListElement).mainEntity;
  assert.equal(collection.numberOfItems, collection.itemListElement.length);
  for(const slug of ['preventivo-ai-dati-mancanti', 'tempo-risparmiato-ai', 'sollecito-preventivo-crm', 'richiesta-sconto-ai']) {
    const file = 'articolo-' + slug + '.html';
    const url = 'https://niuexa.ai/' + file;
    assert(home.includes('href="/' + file + '"'));
    assert(cards.includes('class="article-link" href="' + file + '"'));
    assert.equal(collection.itemListElement.filter(x=>x.url===url).length,1);
    assert(read(file).includes('rel="canonical" href="' + url + '"'));
    assert(read('sitemap.xml').includes('<loc>' + url + '</loc>'));
    assert(read('llms.txt').includes('(' + url + ')'));
    assert(read('llm.txt').includes('(' + url + ')'));
  }
});

test('the sales and Gemini lessons send readers to working exercises and approval rules', () => {
  const sales = read('corso-agenti-ai-vendite.html');
  const gemini = read('corso-gemini-in-pratica.html');
  const discount = read('articolo-richiesta-sconto-ai.html');
  assert(sales.includes('/articolo-sollecito-preventivo-crm.html#simulatore'));
  assert(sales.includes('/articolo-richiesta-sconto-ai.html'));
  assert(gemini.includes('/articolo-richiesta-sconto-ai.html#la-quantita-cambia-mentre-aspetti-la-risposta'));
  assert(discount.includes('id="la-quantita-cambia-mentre-aspetti-la-risposta"'));
  assert(discount.includes('1.850 €') && discount.includes('1.170 euro'));
  assert(discount.includes('una sola trattativa, due versioni e zero offerte pronte per l’invio'));
});

test('time demo includes review, reset and the cost of exceptions above break-even', () => {
  const html = read('articolo-tempo-risparmiato-ai.html');
  const controls = new Map();
  const demo = {hidden:true, querySelector(key) {
    assert(html.includes((key[0] === '#' ? 'id="' : 'class="') + key.slice(1) + '"'),key);
    if (!controls.has(key)) controls.set(key,{
      style:{},addEventListener(name,fn){this[name]=fn;},focus(){this.focused=true;},
      max:'40',defaultValue:'8',value:'8',get valueAsNumber(){return Number(this.value);}
    });
    return controls.get(key);
  }};
  vm.runInNewContext(read('tempo-ordini.js'), {document:{getElementById(id){assert.equal(id,'simulatore');return demo;}}});
  assert.equal(demo.hidden,false);
  const input=controls.get('#ordini-da-correggere');
  const result=controls.get('#tempo-risultato');
  assert.equal(result.textContent,'72 minuti risparmiati');
  for(let i=0;i<=40;i++){
    input.value=String(i);
    input.input();
    assert.equal(controls.get('#tempo-assistito').textContent,(200+i*6)+' min');
    assert.match(result.textContent,i===20?/Stesso tempo/:i>20?/in più/:/risparmiati/);
  }
  controls.get('#tempo-ripristina').click();
  assert.equal(input.value,'8');
  assert(input.focused);
  assert.equal(result.textContent,'72 minuti risparmiati');
});
