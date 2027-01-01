import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const sitemap = readFileSync(new URL('sitemap.xml', root), 'utf8');
const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);

test('every indexable sitemap page publishes parseable JSON-LD, including English pages', () => {
  assert.ok(urls.length > 0);
  for (const url of urls) {
    let path = new URL(url).pathname.replace(/^\//, '');
    if (!path || path.endsWith('/')) path += 'index.html';
    const html = readFileSync(new URL(path, root), 'utf8');
    const blocks = [...html.matchAll(/<script\b[^>]*\btype=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script\s*>/gi)];
    for (const [, source] of blocks) {
      assert.doesNotThrow(() => JSON.parse(source), `${url}: malformed JSON-LD`);
    }
  }
});

test('English catalogue entries, product demos and structured data agree', () => {
  const html = readFileSync(new URL('en/products.html', root), 'utf8');
  const panels = [...html.matchAll(/<article class="product-panel" id="([^"]+)">([\s\S]*?)<\/article>/g)];
  const list = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
    .map(match => JSON.parse(match[1])).find(item => item['@type'] === 'ItemList');
  assert.equal(list.numberOfItems, panels.length);
  assert.equal(list.itemListElement.length, panels.length);
  const links = [...html.match(/<nav class="product-index"[\s\S]*?<\/nav>/)[0].matchAll(/href="#([^"]+)"/g)];
  assert.deepEqual(links.map(link => link[1]), panels.filter(panel => panel[1] !== 'custom-agents').map(panel => panel[1]));
  for (const [i, [, id, body]] of panels.entries()) {
    const entry = list.itemListElement[i];
    assert.equal(entry.position, i + 1);
    assert.ok(body.includes(entry.item.name), id);
    if (id !== 'custom-agents') {
      const href = body.match(/class="example-video" href="([^"]+)"/)?.[1];
      assert.ok(urls.includes('https://niuexa.ai' + href), id);
    }
    if (/^(marketing|sales|voice)-agent$/.test(id)) {
      assert.ok(body.includes('/en/contact.html?demo=' + id + '#form-column'), id);
    }
  }
});

test('homepage images reserve space and published social images are not the small wordmark', () => {
  for (const url of urls) {
    const path = new URL(url).pathname.slice(1);
    const html = readFileSync(new URL(path.endsWith('/') || !path ? path + 'index.html' : path, root), 'utf8');
    assert.doesNotMatch(html, /<meta [^>]*(?:twitter|og):image"[^>]*\/niuexalogo\.png/i, url);
    if (path) continue;
    for (const [tag] of html.matchAll(/<img\b[^>]*>/gi)) {
      assert.match(tag, /\bwidth="[1-9]\d*"/);
      assert.match(tag, /\bheight="[1-9]\d*"/);
    }
  }
});

test('breadcrumbs on the service, event and legal pages lead to the canonical page', () => {
  for (const path of ['terms-of-service.html', 'consulenza-aeo-geo.html', 'eventi-ai-aziende/index.html']) {
    const html = readFileSync(new URL(path, root), 'utf8');
    const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
    const nodes = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
      .map(([, json]) => JSON.parse(json)).flatMap(node => node['@graph'] || node);
    const page = nodes.find(node => node['@type'] === 'WebPage');
    assert.equal(page.url, canonical, path);
    assert.equal(page.breadcrumb['@type'], 'BreadcrumbList', path);
    assert.deepEqual(page.breadcrumb.itemListElement.map(item => [item.position, item.item]), [[1, 'https://niuexa.ai/'], [2, canonical]], path);
    assert.match(html, /<nav\b[^>]*aria-label="Percorso"/, path);
  }
});
