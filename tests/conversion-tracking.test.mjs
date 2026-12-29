import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';

const read = name => readFileSync(new URL('../' + name, import.meta.url), 'utf8');

// The network and browser DOM are the only substitutes. The real shared script
// and real form handlers run together; no live form endpoint is ever contacted.
function element(name = '', value = '') {
  const listeners = [];
  return {
    name, value, type: 'text', checked: true, dataset: {}, style: {}, className: '',
    textContent: 'Send', innerHTML: 'Send', children: [],
    classList: { add() {}, remove() {}, contains() { return false; } },
    addEventListener(type, fn, options) { listeners.push({ type, fn, capture: options === true }); },
    async fire(type) {
      const event = { defaultPrevented: false, preventDefault() { this.defaultPrevented = true; } };
      const results = listeners.filter(l => l.type === type).sort((a, b) => b.capture - a.capture).map(l => l.fn.call(this, event));
      await Promise.all(results);
      return event;
    },
    setAttribute(key, val) { this[key] = val; },
    getAttribute(key) { return this[key] || null; },
    removeAttribute(key) { delete this[key]; },
    hasAttribute(key) { return this[key] !== undefined; },
    appendChild(child) { this.children.push(child); child.parentNode = this; child.parentElement = this; },
    insertBefore(child) { this.appendChild(child); },
    replaceChild(child, old) { this.children = this.children.map(el => el === old ? child : el); child.parentNode = this; },
    querySelector(selector) { return selector === 'span' ? (this.span ||= element()) : null; },
    querySelectorAll() { return []; },
    matches() { return false; }, focus() {}, scrollIntoView() {}, remove() {},
  };
}

function form(className = 'phase-form', redirect = 'https://niuexa.ai/thank-you-page.html') {
  const f = element();
  f.className = className;
  f.id = 'contact-form';
  f.action = 'https://api.web3forms.com/submit';
  f.method = 'POST';
  f.dataset.formLabel = className === 'simple-signup-form' ? 'Newsletter signup' : 'Contact request';
  f.button = element();
  f.parentNode = f.parentElement = element();
  f.parentNode.appendChild(f);
  for (const [name, value] of Object.entries({ access_key: 'offline-test-key', name: 'Test Person', firstName: 'Test', lastName: 'Person', company: 'Offline Test', service: 'consulting', email: 'test@example.com', message: 'This is an offline fixture.', privacy: 'on', redirect })) {
    const field = element(name, value);
    if (name === 'email') field.type = 'email';
    if (name === 'privacy') field.type = 'checkbox';
    f.appendChild(field);
  }
  f.querySelector = selector => {
    if (selector.includes('button') || selector.includes('.btn-submit')) return f.button;
    const match = /\[name="([^"]+)"\]/.exec(selector);
    if (match) return f.children.find(el => el.name === match[1]) || null;
    if (selector === 'input[type="email"]') return f.children.find(el => el.name === 'email');
    return null;
  };
  f.querySelectorAll = selector => selector === '[required]' || selector === '.error' ? [] : f.children;
  return f;
}

function storage(values = new Map(), blocked = false) {
  return {
    getItem(key) { if (blocked) throw Error('Storage blocked'); return values.get(key) ?? null; },
    setItem(key, value) { if (blocked) throw Error('Storage blocked'); values.set(key, value); },
    removeItem(key) { if (blocked) throw Error('Storage blocked'); values.delete(key); },
  };
}

function browser({ path = '/contatti.html', forms = [], session = new Map(), local = new Map(), blocked = false, fetchImpl, completeTag = true, completeLayer = true, getIds, ctas = [] } = {}) {
  const callbacks = [];
  const windowListeners = [];
  const doc = {
    readyState: 'loading', referrer: '', documentElement: { lang: 'it' }, head: element(), body: element(),
    addEventListener(type, callback) { if (type === 'DOMContentLoaded') callbacks.push(callback); },
    createElement() { return element(); },
    querySelectorAll(selector) {
      if (selector === 'a[data-aeo-plan]') return ctas;
      if (selector === 'a[href], button, [data-track-cta]') return ctas;
      if (selector === 'form[data-niuexa-tracking-bound="1"]') return forms.filter(f => f.dataset.niuexaTrackingBound === '1');
      if (selector.startsWith('form[action')) return forms;
      if (selector === 'form.simple-signup-form') return forms.filter(f => f.className === 'simple-signup-form');
      return [];
    },
    querySelector(selector) {
      if (selector === '.form-column' || selector === '.form-header') return element();
      return forms.find(f => selector === '.' + f.className) || null;
    },
    getElementById() { return null; },
  };
  const calls = [];
  const dataLayer = [];
  dataLayer.push = (...items) => {
    const length = Array.prototype.push.apply(dataLayer, items);
    for (const item of items) {
      if (completeLayer && typeof item.eventCallback === 'function') item.eventCallback('GTM-KG9S42S4');
    }
    return length;
  };
  const timers = new Map();
  let timerId = 0;
  let currentUrl = new URL(path, 'https://niuexa.ai');
  const location = {
    get href() { return currentUrl.href; },
    set href(value) { currentUrl = new URL(value, currentUrl); },
    get origin() { return currentUrl.origin; },
    get pathname() { return currentUrl.pathname; },
    get search() { return currentUrl.search; },
  };
  const ctx = vm.createContext({
    document: doc, location,
    localStorage: storage(local, blocked), sessionStorage: storage(session, blocked),
    URL, URLSearchParams, crypto: { randomUUID }, console: { error() {}, log() {} },
    setTimeout(fn, delay) { timers.set(++timerId, { fn, delay }); return timerId; },
    clearTimeout(id) { timers.delete(id); }, addEventListener(type, fn) { windowListeners.push({ type, fn }); },
    IntersectionObserver: class { observe() {} },
    FormData: class {
      constructor(f) { this.fields = new Map(f.children.map(el => [el.name, el.value])); }
      get(key) { return this.fields.get(key) ?? null; }
      delete(key) { this.fields.delete(key); }
      forEach(fn) { this.fields.forEach(fn); }
    },
    fetch: async (...args) => { calls.push(args); return fetchImpl(...args); },
    dataLayer,
  });
  ctx.window = ctx;
  ctx.gtag = (...args) => {
    ctx.dataLayer.push(args);
    if (args[0] === 'get' && getIds) getIds(args[1], args[2], args[3]);
    if (completeTag && typeof args[2]?.event_callback === 'function') args[2].event_callback();
  };
  ctx.history = { replaceState(_state, _title, url) { ctx.location.href = url; } };
  const run = name => vm.runInContext(read(name), ctx, { filename: name });
  run('conversion-tracking.js');
  ctx.NiuexaTracking.init();
  return { ctx, run, calls, callbacks, timers, consentChanged: () => windowListeners.filter(x => x.type === 'niuexa:consent').forEach(x => x.fn()), events: name => ctx.dataLayer.filter(item => item.event === name) };
}

// The native thank-you correlation record is measurement storage: it needs analytics consent.
const analyticsConsent = () => new Map([['niuexa_cookie_consent', JSON.stringify({ necessary: true, analytics: true, marketing: false })]]);

test('direct thank-you visits and stale legacy attribution do not become leads', () => {
  for (const path of ['/thank-you-page.html', '/thank-you-ai-readiness.html', '/en/thank-you-page.html']) {
    const page = browser({ path });
    page.ctx.localStorage.setItem('niuexa_attribution_v1', JSON.stringify({ last_submit_at: '2026-10-01', last_form_name: 'old form' }));
    page.ctx.NiuexaTracking.init();
    assert.equal(page.events('generate_lead').length, 0);
    assert.equal(page.events('form_submit').length, 0);
  }
});

test('submission starts an attempt, never a successful submission or lead', async () => {
  const f = form();
  const page = browser({ forms: [f] });
  const event = await f.fire('submit');
  assert.equal(event.defaultPrevented, false, 'native POST must remain native');
  assert.equal(page.events('form_submit_attempt').length, 1);
  assert.equal(page.events('form_submit').length, 0);
  assert.equal(page.events('generate_lead').length, 0);
});

test('native provider callback requires its own recent token and path; reloads cannot recount it', async () => {
  const session = new Map();
  const local = analyticsConsent();
  const f = form();
  const page = browser({ forms: [f], session, local });
  await f.fire('submit');
  const redirect = f.querySelector('[name="redirect"]').value;
  assert.ok(new URL(redirect).searchParams.get('niuexa_submission'));
  const wrongPath = new URL(redirect); wrongPath.pathname = '/thank-you-ai-readiness.html';
  assert.equal(browser({ path: wrongPath.href, session, local }).events('generate_lead').length, 0);
  assert.equal(browser({ path: '/thank-you-page.html?niuexa_submission=wrong', session, local }).events('generate_lead').length, 0);
  const success = browser({ path: redirect, session, local });
  assert.equal(success.events('form_submit').length, 1);
  assert.equal(success.ctx.dataLayer.filter(x => x[0] === 'event' && x[1] === 'form_submit').length, 0,
    'a native redirect must not trigger the same Ads tag again through gtag');
  assert.equal(success.ctx.dataLayer.filter(x => x[0] === 'event' && x[1] === 'generate_lead').length, 1);
  assert.equal(success.events('generate_lead').length, 1);
  assert.equal(success.events('generate_lead')[0].confirmation_method, 'provider_redirect');
  assert.equal(success.ctx.location.search, '', 'one-use callback token is removed from the address');
  success.ctx.NiuexaTracking.init();
  assert.equal(success.events('generate_lead').length, 1);
  assert.equal(browser({ path: redirect, session, local }).events('generate_lead').length, 0);
});

test('pre-deployment callbacks retain one confirmed lead without treating a default as a campaign', () => {
  for (const campaign of ['niuexa_website_conversion', 'ai_readiness_pmi_2026', 'launch']) {
    const saved = { submission_id: randomUUID(), created_at: Date.now(), redirect_path: '/thank-you-page.html', campaign };
    const session = new Map([['niuexa_pending_lead_v1', JSON.stringify(saved)]]);
    const page = browser({ session, local: analyticsConsent(), path: saved.redirect_path + '?niuexa_submission=' + saved.submission_id });
    const leads = page.events('generate_lead');
    assert.equal(leads.length, 1);
    assert.equal(leads[0].campaign, campaign === 'launch' ? campaign : undefined);
    assert.equal(leads[0].site_label, campaign === 'launch' ? undefined : campaign);
  }
});

test('without analytics consent no correlation record is stored and the redirect carries no token', async () => {
  const session = new Map();
  const f = form();
  browser({ forms: [f], session });
  assert.equal((await f.fire('submit')).defaultPrevented, false, 'native POST must remain native');
  assert.equal(session.has('niuexa_pending_lead_v1'), false);
  assert.equal(new URL(f.querySelector('[name="redirect"]').value).searchParams.has('niuexa_submission'), false);
});

test('a correlation record left from an earlier consent is removed once analytics consent is gone', () => {
  const session = new Map([['niuexa_pending_lead_v1', JSON.stringify({ submission_id: 'x', created_at: Date.now() })]]);
  browser({ session, path: '/thank-you-page.html?niuexa_submission=x' });
  assert.equal(session.has('niuexa_pending_lead_v1'), false);
});

test('expired native callback fails closed and storage denial never prevents form submission', async () => {
  const session = new Map();
  const local = analyticsConsent();
  const f = form();
  const page = browser({ forms: [f], session, local });
  await f.fire('submit');
  assert.equal(session.size, 1, 'the record exists before it is aged');
  for (const [key, value] of session) {
    const entry = JSON.parse(value); entry.created_at = Date.now() - 31 * 60 * 1000;
    session.set(key, JSON.stringify(entry));
  }
  assert.equal(browser({ path: f.querySelector('[name="redirect"]').value, session, local }).events('generate_lead').length, 0);
  assert.equal(session.size, 0, 'an expired record is deleted when read');
  const deniedForm = form();
  const denied = browser({ forms: [deniedForm], blocked: true });
  assert.equal((await deniedForm.fire('submit')).defaultPrevented, false);
  assert.equal(deniedForm.querySelector('[name="redirect"]').value, 'https://niuexa.ai/thank-you-page.html');
  assert.equal(denied.events('generate_lead').length, 0);
});

test('a cached older tracking API cannot turn a received signup into a visible error', async () => {
  const f = form('simple-signup-form');
  const page = browser({ forms: [f], fetchImpl: async () => ({ ok: true, json: async () => ({ success: true }) }) });
  page.run('script.js');
  page.ctx.initSimpleSignupForms();
  delete page.ctx.NiuexaTracking.confirmSubmission;
  await f.fire('submit');
  assert.equal(f.parentNode.children[0].className, 'form-success');
});

test('blocked attribution storage does not hide a provider-confirmed signup', async () => {
  const f = form('simple-signup-form');
  const page = browser({ forms: [f], blocked: true, fetchImpl: async () => ({ ok: true, json: async () => ({ success: true }) }) });
  page.run('script.js');
  page.ctx.initSimpleSignupForms();
  await f.fire('submit');
  assert.equal(f.parentNode.children[0].className, 'form-success');
  assert.equal(page.events('generate_lead').length, 1);
});

for (const kind of ['simple-signup-form', 'contact-form', 'ai-readiness-form', 'contact-page']) {
  for (const result of ['success', 'provider-false', 'provider-string', 'missing', 'http-error', 'invalid-json', 'network-error']) {
    test(`${kind}: ${result} requires provider success before conversion or success UI`, async () => {
      const f = form(kind === 'contact-page' ? 'contact-form' : kind);
      const page = browser({ forms: [f], fetchImpl: async () => {
        if (result === 'network-error') throw Error('offline');
        return { ok: result !== 'http-error', status: result === 'http-error' ? 400 : 200,
          json: async () => {
            if (result === 'invalid-json') throw Error('invalid JSON');
            return result === 'missing' ? {} : { success: result === 'provider-string' ? 'true' : result === 'success' || result === 'http-error' };
          }, text: async () => 'Provider rejected request' };
      } });
      if (kind === 'contact-page') {
        page.run('contatti.js');
        page.callbacks.at(-1)();
      } else if (kind === 'ai-readiness-form') {
        page.run('ai-readiness-tool.js');
        page.ctx.initAIReadinessForm();
      } else {
        page.run('script.js');
        page.ctx[kind === 'simple-signup-form' ? 'initSimpleSignupForms' : 'initContactForm']();
      }
      const originalPath = page.ctx.location.href;
      await f.fire('submit');
      assert.equal(page.calls.length, 1);
      assert.equal(page.calls[0][0], 'https://api.web3forms.com/submit');
      assert.equal(page.calls[0][1].method, 'POST');
      assert.equal(page.calls[0][1].body.get('access_key'), 'offline-test-key');
      assert.equal(page.calls[0][1].body.get('redirect'), null, 'AJAX expects JSON, not the native success redirect');
      assert.equal(page.events('form_submit_attempt').length, 1);
      const expected = result === 'success' ? 1 : 0;
      assert.equal(page.events('form_submit').length, expected);
      assert.equal(page.events('generate_lead').length, expected);
      assert.equal(page.ctx.dataLayer.filter(item => item[0] === 'event' && item[1] === 'form_submit').length, 0,
        'GTM already consumes the confirmed form_submit object');
      assert.equal(page.ctx.dataLayer.filter(item => item[0] === 'event' && item[1] === 'generate_lead').length, expected);
      if (expected) {
        assert.equal(page.events('generate_lead')[0].confirmation_method, 'provider_response');
        if (kind !== 'ai-readiness-form') {
          assert.equal(page.events('form_submit')[0].event_category, kind === 'simple-signup-form' ? 'Lead Capture' : 'Contact');
          assert.equal(page.events('form_submit')[0].event_label, kind === 'simple-signup-form' ? 'Newsletter signup' : kind === 'contact-page' ? 'Contact Form' : 'Contact form /contatti.html');
        }
        page.ctx.NiuexaTracking.confirmSubmission(f);
        assert.equal(page.events('generate_lead').length, 1, 'repeat success callback is idempotent');
        assert.equal(browser({ path: '/thank-you-page.html' }).events('generate_lead').length, 0);
        if (kind === 'simple-signup-form') assert.equal(f.parentNode.children[0].className, 'form-success');
        else assert.notEqual(page.ctx.location.href, originalPath);
      } else {
        assert.equal(page.ctx.location.href, originalPath);
        assert.equal(f.parentNode.children.includes(f), true);
      }
      assert.equal(page.ctx.dataLayer.some(item => item[0] === 'consent'), false, 'tracking does not override consent');
    });
  }
}


const acceptedAnalytics = JSON.stringify({ necessary: true, analytics: true, marketing: false });
function aeoPage({ consent = acceptedAnalytics, fetchImpl, ...options } = {}) {
  const f = form('ai-readiness-form', 'https://niuexa.ai/thank-you-ai-readiness.html');
  f.dataset.formLabel = 'AEO Analyzer';
  f.children = f.children.filter(field => field.name !== 'service');
  const local = new Map();
  if (consent !== null) local.set('niuexa_cookie_consent', consent);
  const page = browser({
    path: '/consulenza-aeo-geo.html?utm_source=google&utm_campaign=aeo_qa#contact',
    forms: [f], local,
    fetchImpl: fetchImpl || (async () => ({ ok: true, json: async () => ({ success: true }) })),
    ...options,
  });
  page.run('ai-readiness-tool.js');
  page.ctx.initAIReadinessForm();
  page.ctx.initAeoEnquiryChoice?.();
  return { ...page, f, leadCalls: () => page.ctx.dataLayer.filter(x => x[0] === 'event' && x[1] === 'generate_lead') };
}
const settleTasks = async () => { for (let i = 0; i < 8; i++) await Promise.resolve(); };

test('AEO provider receipt and one confirmed event share the audit context and original UUID', async () => {
  const page = aeoPage();
  await page.f.fire('submit');
  const payload = page.calls[0][1].body;
  const props = page.leadCalls()[0][2];
  assert.equal(props.site_scope, 'niuexa');
  assert.match(payload.get('submission_id'), /^[a-f0-9-]{36}$/);
  assert.equal(payload.get('submission_id'), props.submission_id);
  for (const [key, value] of Object.entries({ enquiry_type: 'free_audit', service_interest: 'aeo_geo', selected_plan: 'free' })) {
    assert.equal(payload.get(key), value);
    assert.equal(props[key], value);
  }
  assert.equal(page.leadCalls().length, 1);
});

test('Business and Enterprise choices submit project intent and can reset to the free audit', async () => {
  for (const plan of ['business', 'enterprise', 'free']) {
    const cta = element(); cta.dataset.aeoPlan = plan;
    const page = aeoPage({ ctas: [cta] });
    await cta.fire('click');
    assert.match(page.f.button.innerHTML, plan === 'free' ? /analisi gratuita/ : /progetto/);
    await page.f.fire('submit');
    const payload = page.calls[0][1].body;
    assert.equal(payload.get('selected_plan'), plan);
    assert.equal(payload.get('enquiry_type'), plan === 'free' ? 'free_audit' : 'project_enquiry');
    assert.equal(page.leadCalls()[0][2].selected_plan, plan);
  }
});

test('contact service values are allowlisted and agent discovery is a project rather than a free audit', async () => {
  const f = form(); f.dataset.enquiryType = 'project_enquiry';
  f.querySelector('[name="service"]').value = 'aeo';
  const page = browser({ forms: [f] });
  await f.fire('submit');
  await page.ctx.NiuexaTracking.confirmSubmission(f);
  assert.equal(page.events('generate_lead')[0].service_interest, 'aeo_geo');
  f.querySelector('[name="service"]').value = 'private free text@example.com';
  await f.fire('submit');
  await page.ctx.NiuexaTracking.confirmSubmission(f);
  assert.equal(page.events('generate_lead')[1].service_interest, 'unspecified');
  const agent = form(); agent.dataset.enquiryType = 'project_enquiry'; agent.dataset.serviceInterest = 'sales_agent';
  agent.querySelector('[name="service"]').value = 'agente-vendite';
  const agentPage = browser({ forms: [agent], path: '/landing-sales-agent.html' });
  await agent.fire('submit');
  await agentPage.ctx.NiuexaTracking.confirmSubmission(agent);
  assert.equal(agentPage.events('generate_lead')[0].enquiry_type, 'project_enquiry');
  assert.equal(agentPage.events('generate_lead')[0].service_interest, 'sales_agent');
  agent.querySelector('[name="service"]').value = 'formazione';
  await agent.fire('submit');
  await agentPage.ctx.NiuexaTracking.confirmSubmission(agent);
  assert.equal(agentPage.events('generate_lead')[1].service_interest, 'ai_training');
});

test('browsers without randomUUID still correlate provider and events with an RFC4122 UUID', async () => {
  const page = aeoPage();
  page.ctx.crypto = {};
  await page.f.fire('submit');
  const id = page.calls[0][1].body.get('submission_id');
  assert.match(id, /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/);
  assert.equal(page.leadCalls()[0][2].submission_id, id);
});

test('real commercial form service options preserve the selected interest across languages', async () => {
  const expected = {
    'aeo-enterprise': 'aeo_geo', consulenza: 'ai_consulting', consulting: 'ai_consulting',
    formazione: 'ai_training', training: 'ai_training', sviluppo: 'custom_ai', development: 'custom_ai',
    automazione: 'process_automation', automation: 'process_automation', chatbot: 'chatbot',
    analisi: 'other', analysis: 'other', analytics: 'other', altro: 'other', other: 'other',
    'agente-vendite': 'sales_agent', 'sales-agent': 'sales_agent',
    'agente-marketing': 'marketing_agent', 'marketing-agent': 'marketing_agent',
    'agente-vocale': 'voice_agent', 'voice-agent': 'voice_agent',
  };
  for (const file of ['landing-aeo-geo-enterprise.html', 'landing-sales-agent.html', 'landing-marketing-agent.html', 'landing-voice-agent.html', 'en/landing-sales-agent.html', 'en/landing-marketing-agent.html', 'en/landing-voice-agent.html']) {
    const select = /<select\b[^>]*name="service"[^>]*>([\s\S]*?)<\/select>/.exec(read(file));
    assert.ok(select, 'service selector exists in ' + file);
    for (const match of select[1].matchAll(/<option\b[^>]*value="([^"]+)"/g)) {
      const value = match[1];
      assert.ok(expected[value], 'explicit expected category for ' + file + ' ' + value);
      const f = form(); f.dataset.serviceInterest = 'sales_agent';
      f.querySelector('[name="service"]').value = value;
      const page = browser({ forms: [f] });
      await f.fire('submit');
      await page.ctx.NiuexaTracking.confirmSubmission(f);
      assert.equal(page.events('generate_lead')[0].service_interest, expected[value], file + ' ' + value);
    }
  }
});

test('native callback preserves context but never stores CRM-only analytics identifiers', async () => {
  const f = form(); f.dataset.enquiryType = 'project_enquiry'; f.dataset.serviceInterest = 'voice_agent';
  f.querySelector('[name="service"]').value = 'agente-vocale';
  const session = new Map(); const local = analyticsConsent();
  const page = browser({ forms: [f], session, local, getIds: (_id, field, done) => done(field === 'client_id' ? '123.456' : '789') });
  await f.fire('submit');
  const pending = JSON.parse(session.get('niuexa_pending_lead_v1'));
  assert.equal(pending.enquiry_type, 'project_enquiry');
  for (const key of ['ga_client_id', 'ga_session_id', 'analytics_consent', 'consent_at']) assert.equal(key in pending, false);
  const success = browser({ path: f.querySelector('[name="redirect"]').value, session, local });
  assert.equal(success.events('generate_lead')[0].service_interest, 'voice_agent');
});

test('granted analytics identifiers reach only private provider fields and consent is resampled on submission', async () => {
  const page = aeoPage({ getIds: (id, field, done) => {
    assert.equal(id, 'G-8JW0S3PJKM');
    done(field === 'client_id' ? '123.456' : '789');
  } });
  await page.f.fire('submit');
  const payload = page.calls[0][1].body;
  assert.equal(payload.get('analytics_consent'), 'granted');
  assert.equal(payload.get('ga_client_id'), '123.456');
  assert.equal(payload.get('ga_session_id'), '789');
  assert.ok(Date.now() - Date.parse(payload.get('consent_at')) < 1000);
  const props = page.leadCalls()[0][2];
  for (const key of ['ga_client_id', 'ga_session_id', 'analytics_consent', 'consent_at']) assert.equal(key in props, false);
  page.ctx.localStorage.setItem('niuexa_cookie_consent', JSON.stringify({ analytics: false, marketing: false }));
  page.consentChanged();
  assert.equal(page.f.querySelector('[name="ga_client_id"]').value, '');
  assert.equal(page.f.querySelector('[name="ga_session_id"]').value, '');
});

test('denied or missing consent never requests GA identifiers and an unavailable callback cannot delay submission', async () => {
  for (const consent of [null, '{bad', '{"analytics":false,"marketing":true}']) {
    const page = aeoPage({ consent, getIds: () => assert.fail('no identifier request without consent') });
    await page.f.fire('submit');
    const payload = page.calls[0][1].body;
    assert.equal(payload.get('analytics_consent'), 'denied');
    assert.equal(payload.get('ga_client_id'), '');
    assert.equal(payload.get('ga_session_id'), '');
    assert.equal(page.calls.length, 1);
  }
  const blocked = aeoPage({ getIds: () => {} });
  await blocked.f.fire('submit');
  assert.equal(blocked.calls.length, 1);
  assert.equal(blocked.calls[0][1].body.get('ga_client_id'), '');
  assert.equal(blocked.ctx.location.pathname, '/thank-you-ai-readiness.html');
});

function contactPage(kind, options = {}) {
  const f = form('contact-form');
  const page = browser({ forms: [f],
    fetchImpl: async () => ({ ok: true, json: async () => ({ success: true }) }),
    ...options,
  });
  if (kind === 'contact-page') {
    page.run('contatti.js');
    page.callbacks.at(-1)();
  } else {
    page.run('script.js');
    page.ctx.initContactForm();
  }
  return { ...page, f };
}

for (const kind of ['contact-form', 'contact-page']) {
  for (const defaultDestinations of [[], ['G-OTHERBRAND']]) {
    test(`${kind}: confirmed lead explicitly reaches only NIUEXA with default destinations ${JSON.stringify(defaultDestinations)}`, async () => {
      const page = contactPage(kind);
      const received = [];
      // The GTM generate_lead forwarding tag is paused. A dataLayer object only
      // completes GTM processing; gtag must select the intended GA4 destination.
      page.ctx.gtag = (...args) => {
        page.ctx.dataLayer.push(args);
        const [command, name, props] = args;
        if (command !== 'event') return;
        const destinations = props.send_to ? [props.send_to] : defaultDestinations;
        for (const destination of destinations) received.push({ destination, name, props });
        if (destinations.length && typeof props.event_callback === 'function') props.event_callback();
      };
      const submitted = page.f.fire('submit');
      await settleTasks();
      assert.equal(page.events('form_submit').length, 1, 'one confirmed object for the native Ads tag');
      assert.equal(received.filter(event => event.name === 'form_submit').length, 0);
      assert.equal(received.filter(event => event.name === 'form_submit_attempt').length, 1);
      const leads = received.filter(event => event.destination === 'G-8JW0S3PJKM' && event.name === 'generate_lead');
      assert.equal(leads.length, 1, 'confirmed lead cannot depend on a default gtag group or GTM forwarding');
      assert.ok(received.every(event => event.destination === 'G-8JW0S3PJKM'), 'no event goes to another brand');
      assert.equal(leads[0].props.submission_id, page.events('form_submit')[0].submission_id);
      assert.equal(leads[0].props.submission_status, 'success');
      assert.equal(leads[0].props.confirmation_method, 'provider_response');
      assert.equal(page.events('form_submit')[0].send_to, undefined, 'native Ads dataLayer payload keeps its own routing');
      await submitted;
      assert.equal(page.ctx.location.pathname, '/thank-you-page.html');
      await page.ctx.NiuexaTracking.confirmSubmission(page.f);
      assert.equal(received.filter(event => event.name === 'generate_lead').length, 1);
    });
  }

  test(`${kind}: received enquiry waits for native Ads and GA4 delivery before redirect`, async () => {
    const page = contactPage(kind, { completeTag: false, completeLayer: false });
    const submitted = page.f.fire('submit');
    await settleTasks();
    assert.equal(page.calls.length, 1);
    assert.equal(page.ctx.location.pathname, '/contatti.html', 'provider success alone must not cut tracking short');
    const nativeEvent = page.events('form_submit')[0];
    const googleEvent = page.ctx.dataLayer.find(item => item[0] === 'event' && item[1] === 'generate_lead')[2];
    assert.equal(nativeEvent.submission_id, googleEvent.submission_id);
    assert.equal(nativeEvent.submission_status, 'success');
    assert.equal(nativeEvent.confirmation_method, 'provider_response');
    googleEvent.event_callback();
    await settleTasks();
    assert.equal(page.ctx.location.pathname, '/contatti.html', 'GA4 completion must not bypass the pending Ads tag');
    nativeEvent.eventCallback('GTM-ANOTHER-CONTAINER');
    await settleTasks();
    assert.equal(page.ctx.location.pathname, '/contatti.html', 'another container cannot finish the NIUEXA Ads wait');
    nativeEvent.eventCallback('GTM-KG9S42S4');
    nativeEvent.eventCallback('GTM-KG9S42S4');
    await submitted;
    assert.equal(page.ctx.location.pathname, '/thank-you-page.html');
    assert.equal(page.events('form_submit').length, 1);
    assert.equal(page.events('generate_lead').length, 1);
    await page.ctx.NiuexaTracking.confirmSubmission(page.f);
    assert.equal(page.events('generate_lead').length, 1, 'repeated success does not resend the lead');
  });

  for (const pending of ['both', 'google', 'tag-manager']) {
    test(`${kind}: a missing ${pending} callback cannot trap a received enquiry`, async () => {
      const page = contactPage(kind, { completeTag: pending === 'tag-manager', completeLayer: pending === 'google' });
      const previousTimers = new Set(page.timers.keys());
      const submitted = page.f.fire('submit');
      await settleTasks();
      assert.equal(page.ctx.location.pathname, '/contatti.html');
      const deadline = [...page.timers].find(([id, timer]) => !previousTimers.has(id) && timer.delay > 0 && timer.delay <= 1500)?.[1];
      assert.ok(deadline, 'delivery must have an independent bounded deadline');
      deadline.fn();
      await submitted;
      assert.equal(page.ctx.location.pathname, '/thank-you-page.html');
    });
  }

  for (const mode of ['old-api', 'throwing-api', 'rejecting-api']) {
    test(`${kind}: ${mode} does not turn provider success into a form error`, async () => {
      const page = contactPage(kind);
      page.ctx.NiuexaTracking.confirmSubmission = mode === 'old-api' ? () => undefined
        : mode === 'throwing-api' ? () => { throw Error('tracking failed'); }
          : () => Promise.reject(Error('tracking failed'));
      await page.f.fire('submit');
      assert.equal(page.calls.length, 1);
      assert.equal(page.ctx.location.pathname, '/thank-you-page.html');
    });
  }
}

test('AEO confirmed enquiry routes once to its GA4 property with original landing metadata', async () => {
  const page = aeoPage();
  await page.f.fire('submit');
  assert.equal(page.leadCalls().length, 1);
  const props = page.leadCalls()[0][2];
  assert.equal(props.send_to, 'G-8JW0S3PJKM');
  assert.equal(props.page_location, 'https://niuexa.ai/consulenza-aeo-geo.html?utm_source=google&utm_campaign=aeo_qa#contact');
  assert.equal(props.form_name, 'AEO Analyzer');
  assert.equal(props.submission_status, 'success');
  assert.equal(props.confirmation_method, 'provider_response');
  assert.match(props.submission_id, /^[a-f0-9-]{36}$/);
  assert.equal(page.events('generate_lead').length, 0, 'no parallel GTM custom event owner');
  assert.equal(page.events('form_submit').length, 0, 'no second success event for this scoped route');
  assert.equal(page.ctx.location.pathname, '/thank-you-ai-readiness.html');
  assert.equal(page.ctx.dataLayer.some(x => x[0] === 'config' || x[0] === 'consent'), false);
  for (const key of ['name', 'firstName', 'lastName', 'email', 'company', 'message', 'privacy']) assert.equal(key in props, false);
  await page.ctx.NiuexaTracking.confirmSubmission(page.f);
  assert.equal(page.leadCalls().length, 1);
});

for (const consent of [null, '{bad', 'null', 'true', '{}', '{"analytics":"true","marketing":false}', '{"analytics":true}', '{"analytics":false,"marketing":true}']) {
  test(`AEO consent ${consent}: successful form is delivered without analytics or later replay`, async () => {
    const page = aeoPage({ consent });
    await page.f.fire('submit');
    assert.equal(page.calls.length, 1);
    assert.equal(page.ctx.location.pathname, '/thank-you-ai-readiness.html');
    assert.equal(page.leadCalls().length, 0);
    assert.equal(page.events('generate_lead').length, 0);
    page.ctx.localStorage.setItem('niuexa_cookie_consent', acceptedAnalytics);
    await page.ctx.NiuexaTracking.confirmSubmission(page.f);
    assert.equal(page.leadCalls().length, 0, 'later consent never replays an earlier denied lead');
  });
}

test('AEO blocked consent storage keeps the successful form usable without a lead event', async () => {
  const page = aeoPage({ blocked: true });
  await page.f.fire('submit');
  assert.equal(page.ctx.location.pathname, '/thank-you-ai-readiness.html');
  assert.equal(page.leadCalls().length, 0);
});

for (const failure of ['http', 'provider-false', 'provider-string', 'json', 'network']) {
  test(`AEO ${failure} failure does not send a lead and permits a retry`, async () => {
    let succeed = false;
    const page = aeoPage({ fetchImpl: async () => {
      if (succeed) return { ok: true, json: async () => ({ success: true }) };
      if (failure === 'network') throw Error('offline');
      return { ok: failure !== 'http', json: async () => {
        if (failure === 'json') throw Error('invalid JSON');
        return { success: failure === 'provider-string' ? 'true' : failure === 'http' };
      } };
    } });
    await page.f.fire('submit');
    assert.equal(page.leadCalls().length, 0);
    assert.equal(page.ctx.location.pathname, '/consulenza-aeo-geo.html');
    assert.equal(page.f.button.disabled, false);
    succeed = true;
    await page.f.fire('submit');
    assert.equal(page.calls.length, 2);
    assert.equal(page.leadCalls().length, 1);
  });
}

test('AEO request lock prevents concurrent provider requests and keeps the original submission token', async () => {
  let finish;
  const page = aeoPage({ fetchImpl: () => new Promise(resolve => { finish = resolve; }) });
  const first = page.f.fire('submit');
  const originalId = page.events('form_submit_attempt')[0].submission_id;
  assert.equal(page.f.button.disabled, true);
  const duplicate = page.f.fire('submit');
  assert.equal(page.calls.length, 1);
  assert.equal(page.events('form_submit_attempt').length, 1);
  finish({ ok: true, json: async () => ({ success: true }) });
  await Promise.all([first, duplicate]);
  assert.equal(page.leadCalls().length, 1);
  assert.equal(page.leadCalls()[0][2].submission_id, originalId);
});

test('AEO waits for the Google event callback before navigating and repeated callbacks are harmless', async () => {
  const page = aeoPage({ completeTag: false });
  const submitted = page.f.fire('submit');
  await settleTasks();
  assert.equal(page.ctx.location.pathname, '/consulenza-aeo-geo.html');
  const props = page.leadCalls()[0][2];
  assert.equal(typeof props.event_callback, 'function');
  assert.ok(props.event_timeout > 0 && props.event_timeout <= 2000);
  props.event_callback(); props.event_callback();
  await submitted;
  assert.equal(page.ctx.location.pathname, '/thank-you-ai-readiness.html');
  assert.equal(page.leadCalls().length, 1);
});

test('AEO navigates after a bounded independent timeout if the Google callback never arrives', async () => {
  const page = aeoPage({ completeTag: false });
  const submitted = page.f.fire('submit');
  await settleTasks();
  assert.equal(page.ctx.location.pathname, '/consulenza-aeo-geo.html');
  const deadline = [...page.timers.values()].find(timer => timer.delay > 0 && timer.delay <= 2000);
  assert.ok(deadline, 'independent navigation deadline exists');
  deadline.fn();
  await submitted;
  assert.equal(page.ctx.location.pathname, '/thank-you-ai-readiness.html');
});

for (const mode of ['absent-gtag', 'throwing-gtag', 'old-api', 'throwing-api', 'absent-api']) {
  test(`AEO ${mode} does not turn provider success into a form error`, async () => {
    const page = aeoPage();
    if (mode === 'absent-gtag') delete page.ctx.gtag;
    if (mode === 'throwing-gtag') page.ctx.gtag = () => { throw Error('blocked'); };
    if (mode === 'old-api') page.ctx.NiuexaTracking.confirmSubmission = () => undefined;
    if (mode === 'throwing-api') page.ctx.NiuexaTracking.confirmSubmission = () => { throw Error('tracking failed'); };
    if (mode === 'absent-api') delete page.ctx.NiuexaTracking;
    await page.f.fire('submit');
    assert.equal(page.ctx.location.pathname, '/thank-you-ai-readiness.html');
    assert.equal(page.f.children.some(el => el.className === 'form-message form-message--error'), false);
  });
}

test('AEO invalid required field produces neither provider request nor success event', async () => {
  const page = aeoPage();
  const missing = element('website', ''); missing.type = 'url';
  const originalQuery = page.f.querySelectorAll;
  page.f.querySelectorAll = selector => selector === '[required]' ? [missing] : originalQuery(selector);
  await page.f.fire('submit');
  assert.equal(page.calls.length, 0);
  assert.equal(page.leadCalls().length, 0);
  assert.equal(page.ctx.location.pathname, '/consulenza-aeo-geo.html');
});

test('native AEO fallback records do not gain landing URLs from the scoped AJAX repair', async () => {
  const f = form();
  f.dataset.formLabel = 'AEO Analyzer';
  const session = new Map();
  const page = browser({ forms: [f], session, local: analyticsConsent(), path: '/consulenza-aeo-geo.html?gclid=private-click' });
  await f.fire('submit');
  const pending = JSON.parse(session.get('niuexa_pending_lead_v1'));
  assert.equal('page_location' in pending, false);
  assert.equal('page_path' in pending, false);
});

for (const marketing of [false, true]) {
  test(`AEO marketing consent ${marketing}: explicit GA4 route preserves the source without leaking denied click IDs`, async () => {
    const page = aeoPage({
      consent: JSON.stringify({ necessary: true, analytics: true, marketing }),
      path: '/consulenza-aeo-geo.html?utm_source=google&gclid=click-a&gbraid=click-b&wbraid=click-c#contact',
    });
    await page.f.fire('submit');
    const location = new URL(page.leadCalls()[0][2].page_location);
    assert.equal(location.pathname, '/consulenza-aeo-geo.html');
    assert.equal(location.searchParams.get('utm_source'), 'google');
    for (const key of ['gclid', 'gbraid', 'wbraid']) assert.equal(location.searchParams.has(key), marketing);
    assert.equal(page.ctx.dataLayer.some(x => x[0] === 'config' || x[0] === 'consent'), false);
  });
}

for (const marketing of [false, true]) {
  test(`marketing consent ${marketing}: attribution storage and click-ID form fields follow the choice`, () => {
    const local = new Map([['niuexa_cookie_consent', JSON.stringify({ necessary: true, analytics: true, marketing })]]);
    if (!marketing) local.set('niuexa_attribution_v1', JSON.stringify({ gclid: 'old', updated_at: new Date().toISOString() }));
    const f = form();
    browser({ forms: [f], local, path: '/contatti.html?utm_source=google&gclid=click-a' });
    assert.equal(local.has('niuexa_attribution_v1'), marketing, 'stored only with marketing consent; earlier records deleted');
    assert.equal(f.querySelector('[name="gclid"]')?.value, marketing ? 'click-a' : undefined);
    assert.equal(f.querySelector('[name="utm_source"]').value, 'google', 'UTMs still reach the form for this page');
    assert.equal(new URL(f.querySelector('[name="current_page"]').value).searchParams.has('gclid'), marketing);
  });
}

for (const [query, marketing, source, medium] of [
  ['', true, 'unassigned', 'unassigned'],
  ['utm_campaign=guides', true, 'unassigned', 'unassigned'],
  ['utm_source=google', true, 'google', 'unassigned'],
  ['utm_medium=cpc', true, 'unassigned', 'cpc'],
  ['gclid=click', true, 'google', 'cpc'],
  ['gbraid=click&utm_source=Google', true, 'Google', 'cpc'],
  ['wbraid=click&utm_medium=CPC', true, 'google', 'CPC'],
  ['gclid=click&utm_source=linkedin', true, 'linkedin', 'unassigned'],
  ['gbraid=click&utm_medium=organic', true, 'unassigned', 'organic'],
  ['wbraid=click&utm_source=partner&utm_medium=referral', true, 'partner', 'referral'],
  ['gclid=click&utm_source=google', false, 'google', 'unassigned'],
  ['gclid=click&utm_source=google&utm_medium=cpc', false, 'google', 'cpc'],
  ['wbraid=click', false, 'unassigned', 'unassigned'],
  ['gclid=%20', true, 'unassigned', 'unassigned'],
  ['gclid=%7Bgclid%7D', true, 'unassigned', 'unassigned'],
]) {
  test(`confirmed attribution with marketing ${marketing} and ${query || 'no tags'}`, async () => {
    const local = new Map([['niuexa_cookie_consent', JSON.stringify({ analytics: true, marketing })]]);
    const page = contactPage('contact-page', { local, path: '/contatti.html?' + query });
    await page.f.fire('submit');
    const ads = page.events('form_submit');
    const ga = page.ctx.dataLayer.filter(item => item[0] === 'event' && item[1] === 'generate_lead');
    assert.equal(ads.length, 1);
    assert.equal(ga.length, 1);
    assert.equal(ads[0].submission_id, ga[0][2].submission_id);
    for (const props of [ads[0], ga[0][2]]) {
      assert.equal(props.lead_source, source);
      assert.equal(props.lead_medium, medium);
      for (const key of ['gclid', 'gbraid', 'wbraid']) assert.equal(key in props, false);
    }
  });
}

for (const tagged of [false, true]) {
  test(`form start, attempt, confirmed lead and CTA separate the site label from ${tagged ? 'a real UTM' : 'an untagged visit'}`, async () => {
    const cta = element();
    cta.matches = () => true;
    cta.href = '/contatti.html';
    const query = tagged ? '?utm_campaign=serviziia&utm_source=google&utm_medium=cpc' : '';
    const page = contactPage('contact-page', { path: '/contatti.html' + query, ctas: [cta] });
    await cta.fire('click');
    await page.f.querySelector('[name="firstName"]').fire('focus');
    await page.f.fire('submit');
    const body = page.calls[0][1].body;
    assert.equal(body.get('campaign'), tagged ? 'serviziia' : 'niuexa_website_conversion', 'legacy CRM field');
    assert.equal(body.get('utm_campaign'), tagged ? 'serviziia' : '');
    for (const event of ['cta_click', 'form_start', 'form_submit_attempt', 'form_submit', 'generate_lead']) {
      const payloads = [...page.events(event), ...page.ctx.dataLayer.filter(x => x[0] === 'event' && x[1] === event).map(x => x[2])];
      assert.equal(payloads.length, event === 'form_submit' ? 1 : 2, event);
      for (const payload of payloads) {
        assert.equal(payload.site_label, 'niuexa_website_conversion', event);
        assert.equal('campaign' in payload, tagged, event);
        if (tagged) assert.equal(payload.campaign, 'serviziia', event);
      }
    }
  });
  test(`AEO and native redirects keep the original ${tagged ? 'campaign' : 'untagged context'}`, async () => {
    const query = tagged ? '?utm_campaign=launch&utm_source=newsletter&utm_medium=email' : '';
    const aeo = aeoPage({ path: '/consulenza-aeo-geo.html' + query });
    await aeo.f.fire('submit');
    const f = form('simple-signup-form');
    const session = new Map(), local = analyticsConsent();
    browser({ forms: [f], session, local, path: '/newsletter.html' + query });
    await f.fire('submit');
    const redirected = browser({ path: f.querySelector('[name="redirect"]').value + '&utm_campaign=unrelated', session, local });
    for (const [payload, label] of [[aeo.leadCalls()[0][2], 'aeo_analyzer_2026'], [redirected.events('generate_lead')[0], 'newsletter_growth_2026']]) {
      assert.equal(payload.site_label, label);
      assert.equal('campaign' in payload, tagged);
      if (tagged) assert.equal(payload.campaign, 'launch');
    }
  });
}

test('consented ad click survives internal navigation but never becomes an explicit lead parameter', async () => {
  const local = new Map([['niuexa_cookie_consent', JSON.stringify({ analytics: true, marketing: true })]]);
  browser({ local, path: '/training.html?wbraid=origin-click' });
  const page = contactPage('contact-form', { local, path: '/?service=formazione#contact' });
  await page.f.fire('submit');
  const [lead] = page.events('generate_lead');
  assert.equal(lead.lead_source, 'google');
  assert.equal(lead.lead_medium, 'cpc');
  assert.ok(!JSON.stringify(lead).includes('origin-click'));
});

test('AEO retains its single GA4 confirmation path for a consented click without manual UTMs', async () => {
  const page = aeoPage({
    consent: JSON.stringify({ analytics: true, marketing: true }),
    path: '/consulenza-aeo-geo.html?gbraid=aeo-click#contact',
  });
  await page.f.fire('submit');
  assert.equal(page.events('form_submit').length, 0);
  assert.equal(page.leadCalls().length, 1);
  const props = page.leadCalls()[0][2];
  assert.equal(props.lead_source, 'google');
  assert.equal(props.lead_medium, 'cpc');
  assert.equal(props.page_location, 'https://niuexa.ai/consulenza-aeo-geo.html?gbraid=aeo-click#contact');
  assert.equal('gbraid' in props, false);
});

test('a tagged landing replaces the entire prior visit before untagged navigation to a form', async () => {
  const local = new Map([['niuexa_cookie_consent', JSON.stringify({ analytics: true, marketing: true })]]);
  browser({ local, path: '/consulting.html?utm_campaign=old&utm_term=old&gclid=old&gbraid=old&wbraid=old' });
  const path = '/training.html?utm_source=google&utm_medium=cpc&utm_campaign=training';
  browser({ local, path });
  const saved = local.get('niuexa_attribution_v1');
  const f = form('contact-form');
  const page = browser({ local, forms: [f], path: '/?service=formazione#contact' });
  assert.equal(local.get('niuexa_attribution_v1'), saved, 'an internal link must not refresh or replace the visit');
  for (const key of ['gclid', 'gbraid', 'wbraid', 'utm_term']) {
    assert.equal(JSON.parse(saved)[key], undefined, key);
    assert.equal(f.querySelector('[name="' + key + '"]').value, '', key);
  }
  assert.equal(f.querySelector('[name="landing_page"]').value, 'https://niuexa.ai' + path);
  await f.fire('submit');
  await page.ctx.NiuexaTracking.confirmSubmission(f);
  const [lead] = page.events('generate_lead');
  assert.equal(lead.campaign, 'training');
  assert.equal(lead.lead_source, 'google');
  assert.equal(lead.lead_medium, 'cpc');
});

test('a new click ID alone drops the earlier campaign and reaches an untagged enquiry', () => {
  const local = new Map([['niuexa_cookie_consent', JSON.stringify({ analytics: true, marketing: true })]]);
  browser({ local, path: '/training.html?utm_campaign=training&gclid=old' });
  browser({ local, path: '/consulting.html?wbraid=current' });
  const f = form('contact-form');
  const page = browser({ local, forms: [f], path: '/contatti.html?intent=ai-readiness#form-column' });
  assert.equal(page.ctx.NiuexaTracking.attribution().utm_campaign, undefined);
  assert.equal(f.querySelector('[name="gclid"]').value, '');
  assert.equal(f.querySelector('[name="wbraid"]').value, 'current');
});

test('a form already open on an untagged page clears obsolete fields at submission', async () => {
  const local = new Map([['niuexa_cookie_consent', JSON.stringify({ analytics: true, marketing: true })]]);
  browser({ local, path: '/training.html?utm_campaign=training&gclid=old&utm_term=old' });
  const f = form('contact-form');
  browser({ local, forms: [f] });
  assert.equal(f.querySelector('[name="gclid"]').value, 'old');
  browser({ local, path: '/consulting.html?utm_campaign=consulting' });
  await f.fire('submit');
  assert.equal(f.querySelector('[name="campaign"]').value, 'consulting');
  assert.equal(f.querySelector('[name="gclid"]').value, '');
  assert.equal(f.querySelector('[name="utm_term"]').value, '');
});

test('a tagged visit without a marketing choice stays on the current page until consent', () => {
  const local = new Map();
  const path = '/training.html?utm_campaign=training&gclid=current';
  const page = browser({ local, path });
  assert.equal(local.size, 0);
  assert.equal(page.ctx.NiuexaTracking.attribution().gclid, undefined);
  assert.equal(browser({ local, path: '/?service=formazione#contact' }).ctx.NiuexaTracking.attribution().utm_campaign, undefined);
  assert.equal(local.size, 0);
  local.set('niuexa_cookie_consent', JSON.stringify({ analytics: true, marketing: true }));
  page.consentChanged();
  assert.equal(JSON.parse(local.get('niuexa_attribution_v1')).gclid, 'current');
});

test('failed replacement cannot mix a previous click with the current form or the next page', () => {
  const local = new Map([['niuexa_cookie_consent', JSON.stringify({ analytics: true, marketing: true })]]);
  browser({ local, path: '/consulting.html?gclid=old' });
  local.set = () => { throw Error('Quota exceeded'); };
  const f = form('contact-form');
  browser({ local, forms: [f], path: '/contatti.html?utm_campaign=training' });
  assert.equal(f.querySelector('[name="campaign"]').value, 'training');
  assert.equal(f.querySelector('[name="gclid"]').value, '');
  assert.equal(browser({ local }).ctx.NiuexaTracking.attribution().gclid, undefined);
});

test('stored attribution older than 90 days is dropped', () => {
  const old = new Date(Date.now() - 91 * 24 * 60 * 60 * 1000).toISOString();
  const local = new Map([
    ['niuexa_cookie_consent', JSON.stringify({ necessary: true, analytics: true, marketing: true })],
    ['niuexa_attribution_v1', JSON.stringify({ utm_source: 'stale', updated_at: old })],
  ]);
  const page = browser({ local });
  assert.equal(page.ctx.NiuexaTracking.attribution().utm_source, undefined);
  assert.equal(JSON.parse(local.get('niuexa_attribution_v1')).utm_source, undefined, 'the stale record is replaced, not merged');
});

// Do not send a test click to Analytics. Use the actual page anchors with a local tag spy.
function amazonClicks(hostname = 'niuexa.ai') {
  const events = [], handlers = {};
  const document = { addEventListener(type, fn) { (handlers[type] ??= []).push(fn); } };
  const consentData = { analytics: true, marketing: false };
  const window = {
    cookieBanner: { consentData },
    localStorage: { getItem: k => k === 'niuexa_cookie_consent' && JSON.stringify(consentData) },
    gtag(...args) { events.push(args); }
  };
  const location = new URL('https://' + hostname + '/books/claude-code-mastery/?private=1#private');
  vm.runInNewContext(read('claude-code-clicks.js'), { window, document, location, URL });
  function click(href, type = 'click', button = 0, defaultPrevented = false) {
    const target = { closest: selector => selector === 'a[href]' ? { href } : null };
    for (const fn of handlers[type] || []) fn({ target, type, button, defaultPrevented });
  }
  return { click, events, window };
}

test('every Claude Code placement emits one dedicated GA4 click per Amazon link, with clean URLs', () => {
  const placements = {
    'gregor-maric.html': 2, 'en/gregor-maric.html': 3,
    'corso-claude-in-pratica.html': 2, 'ai-operator-series.html': 3,
    'books/ai-agents-field-guide/frameworks.html': 3, 'books/claude-code-mastery/index.html': 4
  };
  for (const [file, expected] of Object.entries(placements)) {
    const html = read(file);
    assert.equal(html.match(/<script defer src="\/claude-code-clicks\.js\?v=\d+"><\/script>/g)?.length, 1, file);
    assert.match(html, /cookie-banner\.js/);
    const { events, click } = amazonClicks();
    for (const [, href] of html.matchAll(/<a\b[^>]*href="(https:\/\/www\.amazon\.[^"]+)"/g)) {
      const before = events.length;
      click(href + '?private=1#private');
      if (!/\/dp\/(B0G5739K5S|B0H7QBVD8Y)$/.test(href)) {
        assert.equal(events.length, before);
        continue;
      }
      assert.equal(events.length, before + 1);
      const [action, name, params] = events.at(-1);
      assert.deepEqual([action, name, params.send_to], ['event', 'claude_code_amazon_click', 'G-8JW0S3PJKM']);
      assert.equal(params.link_url, href);
      assert.equal(params.link_domain, new URL(href).hostname.slice(4));
      assert.equal(params.link_id, 'claude_code_' + (href.endsWith('K5S') ? 'kindle' : 'paperback') + '_' + params.link_domain.split('.')[1]);
      assert.equal(params.page_location, 'https://niuexa.ai/books/claude-code-mastery/');
      assert.doesNotMatch(JSON.stringify(params), /private/);
    }
    assert.equal(events.length, expected, file);
  }
});

test('Amazon measurement respects consent and navigation and ignores impostors and previews', () => {
  const href = 'https://www.amazon.it/dp/B0G5739K5S';
  const preview = amazonClicks('localhost');
  preview.click(href);
  assert.equal(preview.events.length, 0);
  const { click, window, events } = amazonClicks();
  click(href, 'auxclick', 1);
  click(href, 'auxclick', 2);
  click(href, 'click', 0, true);
  click(href.replace('.it/', '.it.fake/'));
  click(href + '0');
  click(href.replace('https:', 'http:'));
  assert.equal(events.length, 1);
  window.cookieBanner.consentData = null;
  click(href);
  window.cookieBanner.consentData = { analytics: true, marketing: false };
  for (const value of [null, '{', '{}', '{"analytics":false,"marketing":true}', '{"analytics":true}']) {
    window.localStorage.getItem = () => value;
    click(href);
  }
  window.localStorage.getItem = () => { throw Error('blocked'); };
  click(href);
  assert.equal(events.length, 1);
  window.localStorage.getItem = () => JSON.stringify(window.cookieBanner.consentData);
  window.gtag = undefined;
  assert.doesNotThrow(() => click(href));
});
