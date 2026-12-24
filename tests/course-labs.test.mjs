import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const page = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const schema = html => JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
const catalogue = page('corsi-ai-in-pratica.html');
const cards = Array.from(catalogue.matchAll(/<a class="card" href="\/([^"]+)"/g), m => m[1]);
const sales = 'corso-agenti-ai-vendite.html';

test('catalogue, structured list and course files agree, including the text-only sales course', () => {
  const list = schema(catalogue).mainEntity;
  assert.equal(list.numberOfItems, 6);
  assert.deepEqual(list.itemListElement.map(item => item.url), cards.map(file => 'https://niuexa.ai/' + file));
  assert.ok(cards.includes(sales));
  const lesson = page(sales);
  assert.doesNotMatch(lesson, /VideoObject|youtube|data-video-time|trascrizione/i);
  assert.match(lesson, /Lezione scritta/);
});

test('course pages have usable internal links and distinct controls even without tracking', () => {
  for (const file of ['corsi-ai-in-pratica.html', ...cards]) {
    const html = page(file);
    const ids = Array.from(html.matchAll(/\sid="([^"]+)"/g), m => m[1]);
    assert.equal(ids.length, new Set(ids).size, file);
    assert.ok(html.includes('href="/webinar-ai-'), file);
    assert.ok(html.includes('href="/contatti.html?intent=formazione-ai#form-column"'), file);
    for (const [, link] of html.matchAll(/<a [^>]*href="([/#][^"]*)"/g)) {
      const dest = new URL(link, 'https://niuexa.ai/' + file);
      const target = dest.pathname.slice(1) || 'index.html';
      assert.ok(existsSync(new URL('../' + target, import.meta.url)), link);
      if (dest.hash && target.endsWith('.html')) assert.ok(page(target).includes('id="' + dest.hash.slice(1) + '"'), link);
    }
  }
});

const cases = {
  'corso-claude-in-pratica.html': ['R17', 'R18'],
  'corso-chatgpt-in-pratica.html': ['O21', 'O22'],
  'corso-copilot-in-pratica.html': ['F11', 'F12', 'F13'],
  'corso-gemini-in-pratica.html': ['1.080', '1.230'],
  [sales]: ['V41', 'V42', 'V43']
};
for (const [file, evidence] of Object.entries(cases)) {
  test(file + ' has a discoverable written exercise and a checkable answer', () => {
    const html = page(file);
    const url = 'https://niuexa.ai/' + file;
    const course = schema(html)['@graph'].find(node => node['@type'] === 'Course');
    assert.ok(html.includes('rel="canonical" href="' + url + '"'));
    assert.match(html, /href="#laboratorio"/);
    assert.equal(course.hasPart['@id'], url + '#laboratorio');
    assert.equal(course.hasPart.isAccessibleForFree, true);
    assert.ok(html.includes('id="titolo-laboratorio">' + course.hasPart.name + '</h2>'));
    const lesson = html.split('id="laboratorio"')[1].split('</article>')[0];
    assert.match(lesson, /Lezione scritta/);
    assert.match(lesson, /id="prompt-laboratorio"[\s\S]*aria-controls="prompt-laboratorio"/);
    const solution = lesson.split('<summary>')[1].split('</details>')[0];
    for (const value of evidence) assert.ok(solution.includes(value), value);
  });
}

test('copy buttons use their own prompt and feedback, including the existing video exercise', async () => {
  const copied = [];
  const prompts = { 'prompt-laboratorio': { textContent: '  caso  ' }, prompt: { textContent: 'video' } };
  const controls = Object.keys(prompts).map(id => ({
    hidden: true, nextElementSibling: {}, getAttribute: () => id === 'prompt' ? null : id,
    addEventListener(type, listener) { this[type] = listener; }
  }));
  const document = { querySelectorAll: () => controls, getElementById: id => prompts[id] };
  const navigator = { clipboard: { writeText: async text => copied.push(text) } };
  runInNewContext(page('corsi-in-pratica-esercizio.js'), { document, navigator });
  for (const button of controls) {
    assert.equal(button.hidden, false);
    await button.click();
    assert.equal(button.nextElementSibling.textContent, 'Prompt copiato.');
  }
  assert.deepEqual(copied, ['caso', 'video']);
});

test('full course captions and short extracts are distinguished and present in static HTML', () => {
  const sources = [
    ['chatgpt-in-pratica', 13, 'Diventa più importante che mai', 'miei processi.'],
    ['ai-marketing-agent', 6, 'Non andremo a vedere', 'alle prime automazioni.'],
    ['copilot-in-pratica', 1, 'Io tutti i lunedì', 'quegli stessi passaggi.'],
    ['claude-in-pratica', 1, 'Scrivi un’email', 'raggiungere questo obiettivo.'],
    ['gemini-in-pratica', 1, 'Se voi prendete', 'arrivare a questo obiettivo?»']
  ];
  for (const [slug, chapters, start, end] of sources) {
    const html = page('corso-' + slug + '.html');
    const text = html.split('id="trascrizione">')[1].split('</details>')[0];
    assert.equal((text.match(/<h3>/g) ?? []).length, chapters);
    assert.ok(text.includes(chapters > 1 ? 'Trascrizione del videocorso' : 'Trascrizione di un estratto breve'));
    assert.ok(text.includes(start) && text.includes(end), slug);
    assert.doesNotMatch(text, /[^\s]+@[^\s]+|[A-Z]:\\|\.srt|<script/);
  }
});

test('next-course links form a single circuit through all six lessons', () => {
  const visited = new Set();
  let file = sales;
  while (file && !visited.has(file)) {
    visited.add(file);
    file = page(file).match(/href="\/([^"]+)">Prossimo corso/)?.[1];
  }
  assert.equal(file, sales);
  assert.deepEqual(visited, new Set(cards));
});
