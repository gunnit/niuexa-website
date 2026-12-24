import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createIncludeRenderer } from '../build/render-includes.mjs';
import { consentGuardScript } from '../build/inline-consent-guard.mjs';

const base = 'https://niuexa.ai/';
const topics = ['agenti', 'automazione', 'chatgpt'];
const read = path => readFileSync(new URL(path, new URL('../', import.meta.url)), 'utf8');
const file = slug => 'webinar-ai-' + slug + '.html';
const html = slug => read(file(slug));
const schema = slug => JSON.parse(html(slug).match(/<script type="application\/ld\+json">([\s\S]+?)<\/script>/)[1]);

test('Webinar index links its three topics in the same order as the structured list', () => {
  const index = html('aziende');
  const list = schema('aziende').mainEntity;
  assert.equal(list.numberOfItems, topics.length);
  assert.deepEqual(list.itemListElement.map(entry => entry.url), topics.map(slug => base + file(slug)));
  const paths = [...index.matchAll(/data-track-cta="webinar_scegli_\w+" href="([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(paths, topics.map(slug => '/' + file(slug)));
  assert.ok(index.includes('id="programma"'));
});

test('Webinar pages preserve static navigation, consent defaults and local targets', async () => {
  const render = createIncludeRenderer(read);
  for (const slug of ['aziende', ...topics]) {
    const source = html(slug);
    assert.equal(schema(slug).url, base + file(slug));
    assert.ok(source.includes('<link rel="canonical" href="' + base + file(slug) + '">'));
    assert.equal(source.match(/<h1>/g)?.length, 1);
    const gtm = source.indexOf("'gtm.start'");
    assert.ok(gtm > 0 && source.slice(0, gtm).includes(consentGuardScript()));
    assert.match(source.slice(0, gtm), /analytics_storage:'denied'/);
    assert.match(source, /src="cookie-banner\.js\?v=/);
    assert.match(source, /src="conversion-tracking\.js\?v=/);
    const rendered = await render(source, file(slug));
    assert.match(rendered, /data-niuexa-static-include="navigation"/);
    assert.match(rendered, /data-niuexa-static-include="footer"/);
    for (const [, target] of source.matchAll(/(?:href|src)="([^"]+)"/g)) {
      const url = new URL(target, base + file(slug));
      if (url.origin !== new URL(base).origin) continue;
      const page = read(url.pathname.substring(1));
      if (url.hash) assert.ok(page.includes('id="' + url.hash.substring(1) + '"'), target);
    }
  }
});

test('Invitation requests carry the right topic and distinguish the two calls to action', () => {
  for (const slug of topics) {
    const source = html(slug);
    assert.equal(schema(slug).isPartOf['@id'], base + file('aziende'));
    const invitations = [...source.matchAll(/data-track-cta="([^"]+)" href="(\/contatti\.html\?intent=webinar-[^"]+)"/g)];
    assert.deepEqual(invitations.map(m => m[1]), ['webinar_' + slug + '_inizio', 'webinar_' + slug + '_materiali']);
    for (const [, , destination] of invitations) {
      assert.equal(destination, '/contatti.html?intent=webinar-' + slug + '#form-column');
    }
    assert.doesNotMatch(source, /<form\b|generate_lead|event_registration|<video\b/);
    const followUp = slug === 'chatgpt' ? 'aeo' : 'ai-readiness';
    assert.ok(source.includes('data-track-cta="webinar_' + slug + '_consulenza" href="/contatti.html?intent=' + followUp + '#form-column"'));
    assert.match(source, /registrazione, se disponibile/);
    assert.match(source, /non riserva un posto/);
  }
});
