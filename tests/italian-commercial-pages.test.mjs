import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { loadArticles, loadAuthors, loadSite, renderArticle } from '../build/build.mjs';
import { withConsentGuard } from '../build/inline-consent-guard.mjs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const site = 'https://niuexa.ai/';
const cases = [
  ['articolo-ai-pmi-italia.html', 'esempio-budget-ai', 'roi-calculator.html', 'ai-readiness'],
  ['ufficio-milano.html', 'lavoro-heading', 'training.html#esercizio-corso-aziendale', 'ai-readiness'],
  ['sede-torino.html', 'lavoro-heading', 'ai-metric-contract.html', 'ai-readiness'],
  ['articolo-ordini-email-pdf-erp.html', 'la-scheda-di-accettazione-da-copiare', 'roi-calculator.html', 'ai-readiness'],
  ['articolo-visibilita-chatgpt-perplexity-claude.html', 'menzioni-azienda', 'articolo-benchmark-visibilita-ai-template.html', 'aeo'],
  ['training.html', 'esercizio-corso-aziendale', 'downloads/guida-ai-in-azienda.pdf', 'formazione-ai'],
  ['articolo-inventario-ai-pmi.html', 'preparazione-ai-act', 'articolo-rischi-ai-azienda.html#risk-canvas', 'ai-readiness'],
];

for (const [path, section, resource, intent] of cases) {
  test(path + ' keeps its canonical, example, practical resource and service enquiry', () => {
    const page = read(path);
    const main = page.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1];
    assert.ok(main);
    assert.equal(page.match(/<link rel="canonical" href="([^"]+)"/)?.[1], site + path);
    assert.equal(main.match(/<h1\b/g)?.length, 1);
    assert.equal(main.split('id="' + section + '"').length, 2);
    const description = page.match(/<meta name="description" content="([^"]+)"/)?.[1];
    assert.ok(description);
    assert.equal(page.match(/<meta property="og:description" content="([^"]+)"/)?.[1], description);
    assert.equal(page.match(/<meta name="twitter:description" content="([^"]+)"/)?.[1], description);
    const links = [...main.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)].map(m => new URL(m[1], site + path).href);
    assert.ok(links.includes(site + resource), resource);
    const [target, id] = resource.split('#');
    if (id) assert.ok(read(target).includes('id="' + id + '"'));
    else if (target.endsWith('.pdf')) assert.equal(read(target).slice(0, 5), '%PDF-');
    else assert.ok(read(target).includes('<main'));
    assert.ok(links.includes(site + 'contatti.html?intent=' + intent + '#form-column'), intent);
    assert.ok(read('contatti.html').includes('id="form-column"'));
    assert.ok(read('enquiry-intent.js').includes("['" + intent + "',"));
  });
}

test('training FAQ advice is identical in the visible answer and structured data', () => {
  const page = read('training.html');
  const schema = [...page.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => JSON.parse(m[1]));
  const faq = schema.find(item => item['@type'] === 'FAQPage');
  const answer = faq.mainEntity.find(item => item.name.includes('AI Act')).acceptedAnswer.text;
  assert.ok(page.includes('<p>' + answer + '</p>'));
  assert.doesNotMatch(answer, /\b20\d{2}\b/);
});

test('the order-processing guide can be regenerated from its article source', () => {
  const allArticles = loadArticles(['ordini-email-pdf-erp']);
  const article = renderArticle(allArticles[0], { site: loadSite(), authors: loadAuthors(), allArticles });
  assert.ok(read('articolo-ordini-email-pdf-erp.html').replaceAll('\r\n', '\n') ===
    withConsentGuard(article).replaceAll('\r\n', '\n'), 'Regenerate ordini-email-pdf-erp with build/build.mjs');
});
