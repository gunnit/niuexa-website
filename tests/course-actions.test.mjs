import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const script = read('corsi-in-pratica-azioni.js');
const catalogue = 'corsi-ai-in-pratica.html';
const lessons = Array.from(read(catalogue).matchAll(/<a class="card" href="\/([^"]+)"/g), m => m[1]);
const guide = '/downloads/guida-ai-in-azienda.pdf';
const training = '/contatti.html?intent=formazione-ai#form-column';
const assessment = '/contatti.html?intent=ai-readiness#form-column';

test('the catalogue and all courses provide two independent contact links and the free PDF without JavaScript', () => {
  assert.equal(new Set(lessons).size, 6);
  for (const file of [catalogue, ...lessons]) {
    const html = read(file);
    const section = html.split('id="in-azienda"')[1]?.split('</section>')[0];
    assert.ok(section, file);
    assert.match(html, /<script defer src="\/corsi-in-pratica-azioni\.js\?v=\d+"><\/script>/);
    assert.ok(section.includes('href="' + guide + '" download'), file);
    assert.ok(section.includes('href="' + training + '"'), file);
    assert.ok(section.includes('href="' + assessment + '"'), file);
    assert.match(section, /30 minuti[\s\S]*consulenza gratuita/);
    const lesson = file !== catalogue;
    assert.equal(html.includes('id="lezione-completata"'), lesson, file);
    if (lesson) {
      assert.ok(html.indexOf('id="in-azienda"') > html.indexOf('id="esercizio"'));
      const next = html.match(/href="\/([^"]+)">Prossimo corso/)?.[1];
      assert.ok(lessons.includes(next) && next !== file, file);
    }
  }
});

function control() {
  const listeners = {};
  return {
    addEventListener(type, fn) { (listeners[type] ??= []).push(fn); },
    activate(type = 'click') { for (const fn of listeners[type] ?? []) fn(); }
  };
}

const granted = JSON.stringify({ analytics: true, marketing: false });
function page(consent = granted, hostname = 'niuexa.ai', course = 'chatgpt') {
  const events = [];
  const box = control();
  const links = {
    '.team-jump': control(),
    ['#in-azienda a[href="' + training + '"]']: control(),
    ['#in-azienda a[href="' + assessment + '"]']: control(),
    '#in-azienda a[download]': control(),
    '.hero a[download]': control()
  };
  const window = {
    localStorage: { getItem(key) { return key === 'niuexa_cookie_consent' ? consent : null; } },
    gtag(...args) { events.push(args); }
  };
  const document = {
    querySelector(selector) {
      if (selector === '#in-azienda') return { dataset: { course } };
      if (selector === '#lezione-completata' && course !== 'catalogo') return box;
      return null;
    },
    querySelectorAll(selector) { return links[selector] ? [links[selector]] : []; }
  };
  const location = new URL('https://' + hostname + '/corso-chatgpt-in-pratica.html?email=private@example.com#private');
  runInNewContext(script, { document, window, location });
  return { window, events, box, click: () => Object.values(links).forEach(link => link.activate()) };
}

test('only the first learner confirmation counts, never a view, an unchecked box or a CTA', () => {
  const { events, box, click } = page();
  box.activate('change');
  assert.equal(events.length, 0);
  click();
  for (const checked of [true, false, true]) {
    box.checked = checked;
    box.activate('change');
  }
  assert.deepEqual(events.map(([, name, data]) => [name, data.cta_id ?? data.resource_id ?? data.method]), [
    ['cta_click', 'course_team'], ['cta_click', 'course_training'], ['cta_click', 'course_readiness'],
    ['course_download_click', 'guida_ai_in_azienda'], ['course_download_click', 'dispensa'],
    ['course_complete', 'self_reported']
  ]);
  for (const [action, , data] of events) {
    assert.equal(action, 'event');
    assert.equal(data.course_id, 'chatgpt');
    assert.equal(data.send_to, 'G-8JW0S3PJKM');
    assert.equal(data.page_location, 'https://niuexa.ai/corso-chatgpt-in-pratica.html');
    assert.equal(data.page_referrer, '');
  }
  assert.doesNotMatch(JSON.stringify(events), /private|generate_lead|form_submit/);
});

test('missing, malformed, revoked or blocked consent and preview traffic stay silent', () => {
  for (const p of [
    page(null), page('{'), page('{"analytics":true}'), page('{"analytics":false,"marketing":true}'),
    page(granted, 'preview.niuexa.ai'), page(granted, 'niuexa.ai', 'private@example.com')
  ]) {
    p.click();
    p.box.checked = true;
    p.box.activate('change');
    assert.equal(p.events.length, 0);
  }
  const p = page();
  p.window.cookieBanner = { consentData: { analytics: false, marketing: false } };
  p.click();
  p.window.cookieBanner.consentData.analytics = true;
  p.window.localStorage.getItem = () => { throw Error('blocked'); };
  p.click();
  assert.equal(p.events.length, 0);
});

test('consent is checked on each action and unavailable analytics never blocks links', () => {
  const p = page(null, 'www.niuexa.ai', 'catalogo');
  p.click();
  assert.equal(p.events.length, 0);
  p.window.localStorage.getItem = () => granted;
  p.click();
  assert.ok(p.events.some(([, , data]) => data.course_id === 'catalogo'));
  p.window.gtag = () => { throw Error('blocked'); };
  assert.doesNotThrow(p.click);
});

test('the written sales course uses the same consent and self-report rules as videos', () => {
  const allowed = page(granted, 'niuexa.ai', 'agenti-ai-vendite');
  const blocked = page(null, 'niuexa.ai', 'agenti-ai-vendite');
  for (const p of [allowed, blocked]) {
    p.box.checked = true;
    p.box.activate('change');
  }
  assert.equal(allowed.events.length, 1);
  assert.equal(allowed.events[0][1], 'course_complete');
  assert.equal(allowed.events[0][2].course_id, 'agenti-ai-vendite');
  assert.deepEqual(blocked.events, []);
});
