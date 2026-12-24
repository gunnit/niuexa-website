import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const guides = [
  ['ai-consulting-milan', 'ai-readiness', 'first-year-cost', '/en/roi-calculator.html'],
  ['why-ai-doesnt-mention-your-company', 'aeo', 'citation-example', '/en/ai-readiness-tool.html#pricing'],
];

for (const [slug, intent, example, tool] of guides) {
  const source = 'en/article-' + slug + '.html';
  const html = readFileSync(new URL(source, root), 'utf8');

  test(slug + ' keeps the article and search previews consistent', () => {
    const article = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]+?)<\/script>/g)]
      .map(([, json]) => JSON.parse(json)).find(obj => obj['@type'] === 'Article');
    const title = html.match(/<title>([^<]+)<\/title>/)[1];
    assert.equal(article.headline, html.match(/<h1>([^<]+)<\/h1>/)[1]);
    assert.equal(article.mainEntityOfPage['@id'], 'https://niuexa.ai/' + source);
    assert.ok(html.includes('<time datetime="' + article.dateModified + '">'));
    for (const key of ['og:title', 'twitter:title']) {
      assert.ok(html.includes('="' + key + '" content="' + title + '"'));
    }
    for (const key of ['description', 'og:description', 'twitter:description']) {
      assert.ok(html.includes('="' + key + '" content="' + article.description + '"'));
    }
  });

  test(slug + ' connects the example and the matching English enquiry form', () => {
    assert.ok(html.includes('href="#' + example + '"'));
    assert.ok(html.includes('id="' + example + '"'));
    assert.ok(html.includes('href="' + tool + '"'));
    assert.equal(html.match(/<script src="[^"]*conversion-tracking\.js/g)?.length, 1);
    const links = [...html.matchAll(/<a [^>]*href="\/en\/contact\.html\?intent=([^"]+)#form-column"[^>]*>/g)];
    assert.ok(links.some(link => link.index < html.indexOf('id="' + example + '"')));
    assert.ok(links.some(link => link.index > html.indexOf('id="' + example + '"')));
    const labels = new Set();
    for (const [anchor, service] of links) {
      assert.equal(service, intent);
      const label = anchor.match(/data-track-cta="([^"]+)"/)?.[1];
      assert.ok(label && !labels.has(label), anchor);
      labels.add(label);
    }
    const form = readFileSync(new URL('en/contact.html', root), 'utf8');
    assert.ok(form.includes('id="form-column"'));
  });
}
