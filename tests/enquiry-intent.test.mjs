import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { createIncludeRenderer } from '../build/render-includes.mjs';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const source = read('enquiry-intent.js');
const consent = JSON.stringify({ analytics: true, marketing: false });
const accepted = () => ({ ok: true, json: async () => ({ success: true }) });
const topics = ['webinar-agenti', 'webinar-automazione', 'webinar-chatgpt'];
const offers = [
  ['formazione-ai', 'formazione', /Formazione AI/, /AI training/],
  ['ai-readiness', 'consulenza', /30 minuti/, /30-minute/],
  ['ai-act', 'consulenza', /AI Act/, /EU AI Act/],
  ['aeo', 'aeo', /visibilità/, /visibility/]
];

function control(value = '') {
  const group = { style: {} };
  return {
    value, group, textContent: '', style: {}, dataset: {}, disabled: false, attrs: {},
    closest: selector => selector === '.form-group' ? group : null,
    setAttribute(name, attr) { this.attrs[name] = attr; },
    removeAttribute(name) { delete this.attrs[name]; },
    focus() { this.focused = true; }
  };
}

// Run the shipping script against synthetic fields only. No live provider or browser APIs.
function contact(query, { lang = 'it', service = '', message = '', saved = consent, send = accepted } = {}) {
  const en = lang.startsWith('en');
  const location = new URL('https://niuexa.ai' + (en ? '/en/contact.html' : '/contatti.html') + query);
  const language = { href: new URL(en ? '/contatti.html' : '/en/contact.html', location).href };
  const heading = control(), subtitle = control(), label = control(), button = control();
  const calls = [], events = [], handlers = [];
  const fields = {
    service: control(service), message: control(message), phone: control(), budget: control(),
    newsletter: control(), role: control(), email: control('visitor@example.test'), privacy: control('on'),
    redirect: control('https://example.test/redirect')
  };
  fields.message.required = fields.privacy.required = true;
  const form = {
    ...control(), elements: fields, action: 'https://example.test/form', valid: true,
    reportValidity() { return this.valid; },
    append(input) { fields[input.name] = input; },
    after(element) { this.feedback = element; },
    querySelector(selector) {
      return { 'label[for="message"]': label, 'button[type="submit"]': button }[selector];
    },
    addEventListener(type, fn) { if (type === 'submit') handlers.push(fn); }
  };
  const document = {
    documentElement: { lang },
    querySelector(selector) {
      return { 'form.contact-form': form, '.form-header h2': heading, '.form-header p': subtitle,
        'nav.navbar a[hreflang]': language }[selector];
    },
    createElement: () => control()
  };
  class MockFormData extends Map {
    constructor(target) {
      super(Object.entries(target.elements).filter(([, input]) => !input.disabled)
        .map(([name, input]) => [name, input.value]));
    }
  }
  const context = {
    document, URL, URLSearchParams, location, FormData: MockFormData,
    localStorage: { getItem: key => key === 'niuexa_cookie_consent' ? saved : null },
    NiuexaTracking: {
      track(name, details) { events.push([name, { ...details }]); },
      confirmSubmission() { events.push(['unexpected_lead']); }
    },
    async fetch(url, options) { calls.push({ url, ...options }); return send(); }
  };
  context.window = context;
  runInNewContext(source, context, { filename: 'enquiry-intent.js' });
  async function submit() {
    assert.equal(handlers.length, 1);
    let prevented = false;
    await handlers[0]({ preventDefault() { prevented = true; } });
    assert.ok(prevented);
  }
  return { context, form, fields, heading, subtitle, language, button, label, calls, events, handlers, submit };
}

for (const lang of ['it', 'en']) {
  const en = lang === 'en';
  test(lang + ' contact page and language switch support every prefill without submitting', async () => {
    const file = en ? 'en/contact.html' : 'contatti.html';
    const html = await createIncludeRenderer(read)(read(file), file);
    const script = html.indexOf('src="/enquiry-intent.js');
    assert.ok(script > html.indexOf('</form>'));
    for (const handler of ['script.js', 'contatti.js', 'conversion-tracking.js']) {
      const position = html.indexOf(handler + '?v=');
      assert.ok(position > script, handler + ' must follow intent handling');
    }
    assert.match(html, /<nav class="navbar[^>]*>[\s\S]*?<a [^>]*hreflang=/);
    for (const [intent, service, itTitle, enTitle] of offers) {
      assert.ok(html.includes('<option value="' + service + '">'));
      const p = contact('?intent=' + intent + '&utm_content=private', { lang });
      assert.equal(p.fields.service.value, service);
      assert.match(p.fields.message.value, en ? /^I would like/ : /^Vorrei/);
      assert.match(p.heading.textContent, en ? enTitle : itTitle);
      assert.equal(p.fields.request_topic.value, intent);
      assert.equal(p.fields.request_topic.type, 'hidden');
      assert.equal(p.handlers.length, 0);
      assert.equal(p.form.dataset.bound, undefined);
      assert.equal(p.language.href, 'https://niuexa.ai' + (en ? '/contatti.html' : '/en/contact.html') +
        '?intent=' + intent + '#form-column');
      assert.deepEqual(p.calls, []);
      assert.deepEqual(p.events, []);
    }
  });

  test(lang + ' webinar interest is a notification request, separate from a lead or a booking', async () => {
    for (const intent of topics) {
      const p = contact('?intent=' + intent + '&email=private@example.test&utm_campaign=private', { lang, message: 'Private question' });
      p.context.cookieBanner = { consentData: { analytics: true, marketing: false } };
      assert.equal(p.form.dataset.bound, '1');
      assert.equal(p.form.dataset.niuexaAsyncForm, '1');
      assert.equal(p.form.dataset.enquiryType, 'resource');
      assert.match(p.subtitle.textContent, en ? /does not reserve/ : /non è ancora prenotato/);
      assert.match(p.label.textContent, en ? /optional/ : /facoltativa/);
      assert.equal(p.fields.message.required, false);
      assert.equal(p.fields.privacy.required, true);
      assert.equal(p.fields.privacy.disabled, false);
      assert.deepEqual(p.events, []);
      await p.submit();
      assert.equal(p.calls.length, 1);
      const { url, method, body } = p.calls[0];
      assert.equal(url, p.form.action);
      assert.equal(method, 'POST');
      assert.equal(body.get('message'), 'Private question');
      assert.equal(body.get('webinar_interest'), intent);
      assert.equal(body.get('request_topic'), intent);
      assert.match(body.get('subject'), /Webinar/);
      assert.ok(!body.has('redirect'));
      for (const name of ['service', 'budget', 'phone', 'role', 'newsletter']) {
        assert.ok(p.fields[name].disabled && !body.has(name), name);
      }
      assert.equal(p.form.style.display, 'none');
      assert.equal(p.form.feedback.attrs.role, 'status');
      assert.ok(p.form.feedback.focused);
      assert.match(p.form.feedback.textContent, en ? /registration opens/ : /apriremo le iscrizioni/);
      assert.equal(p.events.length, 1);
      assert.equal(p.events[0][0], 'webinar_interest');
      assert.equal(p.events[0][1].webinar_topic, intent);
      assert.equal(p.events[0][1].site_scope, 'niuexa');
      assert.equal(p.events[0][1].site_label, 'webinar');
      assert.equal('campaign' in p.events[0][1], false);
      assert.equal(p.events[0][1].page_location, 'https://niuexa.ai' + (en ? '/en/contact.html' : '/contatti.html'));
      assert.equal(p.events[0][1].page_referrer, '');
      assert.doesNotMatch(JSON.stringify(p.events), /private|visitor|@|generate_lead|form_submit/i);
    }
  });
}

test('reject missing, ambiguous, malformed, prototype and mixed demo requests without touching the form', () => {
  for (const search of ['', '?intent=', '?intent=unknown', '?intent=%E0%A4%A', '?intent=__proto__',
    '?intent=constructor', '?intent=aeo%00', '?intent=%3Csvg%3E', '?intent=aeo&intent=aeo',
    '?intent=webinar-agenti&intent=ai-readiness', '?intent=webinar-chatgpt&demo=voice-agent']) {
    const p = contact(search);
    assert.equal(p.fields.service.value, '', search);
    assert.equal(p.fields.message.value, '', search);
    assert.equal(p.fields.request_topic, undefined, search);
    assert.equal(p.language.href, 'https://niuexa.ai/en/contact.html');
    assert.equal(p.handlers.length, 0);
    assert.equal(p.calls.length + p.events.length, 0);
  }
});

test('offer prefill never overwrites a service selection or a typed message', () => {
  for (const [intent] of offers) {
    const p = contact('?intent=' + intent, { service: 'chatbot', message: 'Typed by a visitor' });
    assert.equal(p.fields.request_topic.value, intent, 'source intent stays distinct from the requested service');
    assert.equal(p.fields.service.value, 'chatbot');
    assert.equal(p.fields.message.value, 'Typed by a visitor');
  }
});

test('require validation and provider acceptance, ignore repeat submits during and after success', async () => {
  let release;
  const pending = new Promise(resolve => { release = resolve; });
  const p = contact('?intent=webinar-agenti', { send: () => pending });
  p.form.valid = false;
  await p.submit();
  assert.equal(p.calls.length, 0);
  p.form.valid = true;
  const first = p.submit();
  await p.submit();
  assert.equal(p.calls.length, 1);
  assert.equal(p.events.length, 0);
  assert.equal(p.button.attrs['aria-busy'], 'true');
  release(accepted());
  await first;
  await p.submit();
  assert.equal(p.calls.length, 1);
  assert.equal(p.events.length, 1);
});

test('transport, HTTP, JSON and provider errors preserve the message, allow retries and emit nothing', async () => {
  for (const fail of [
    () => { throw Error('offline'); },
    () => ({ ...accepted(), ok: false }),
    () => ({ ok: true, json() { throw Error('malformed response'); } }),
    ...[false, undefined, 'true', 1].map(success => () => ({ ok: true, json: async () => ({ success }) }))
  ]) {
    let retry = false;
    const p = contact('?intent=webinar-chatgpt', { message: 'Question', send: () => retry ? accepted() : fail() });
    await p.submit();
    assert.equal(p.button.disabled, false);
    assert.equal(p.button.attrs['aria-busy'], undefined);
    assert.equal(p.fields.message.value, 'Question');
    assert.match(p.form.feedback.textContent, /Riprova/);
    assert.equal(p.events.length, 0);
    retry = true;
    await p.submit();
    assert.equal(p.calls.length, 2);
    assert.equal(p.events.length, 1);
  }
});

test('the latest consent governs measurement and blocked analytics never reverses acceptance', async () => {
  for (const saved of [null, '{', '{}', '{"analytics":true}', '{"analytics":"true","marketing":true}',
    '{"analytics":false,"marketing":true}']) {
    const p = contact('?intent=webinar-automazione', { saved });
    await p.submit();
    assert.equal(p.events.length, 0);
    assert.equal(p.form.style.display, 'none');
  }
  for (const mutate of [
    p => { p.context.cookieBanner = { consentData: { analytics: false, marketing: false } }; },
    p => { p.context.cookieBanner = { consentData: null }; },
    p => { p.context.localStorage.getItem = () => null; },
    p => { p.context.localStorage.getItem = () => { throw Error('blocked'); }; },
    p => { p.context.NiuexaTracking = undefined; },
    p => { p.context.NiuexaTracking.track = () => { throw Error('tracker'); }; }
  ]) {
    const p = contact('?intent=webinar-chatgpt');
    const submitted = p.submit();
    mutate(p);
    await submitted;
    assert.equal(p.events.length, 0);
    assert.equal(p.form.style.display, 'none');
    assert.equal(p.calls.length, 1);
  }
});
