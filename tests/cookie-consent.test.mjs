import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../cookie-banner.js', import.meta.url), 'utf8');
const consentKey = 'niuexa_cookie_consent';

// Browser boundary only: execute the full banner, including its public revoke method.
function browser({ stored, blocked = false, hostname = 'niuexa.ai' } = {}) {
  const local = new Map(stored === undefined ? [] : [[consentKey, stored]]);
  const session = new Map();
  const nodes = new Map();
  const applied = [];
  const events = [];
  const scripts = [];
  const ready = [];
  let reloads = 0;
  function element() {
    return { style: {}, checked: false, dataset: {}, setAttribute() {},
      addEventListener() {}, appendChild(child) { if (child.id) nodes.set(child.id, child); } };
  }
  const storage = values => ({
    get length() { return values.size; }, key(index) { return [...values.keys()][index] ?? null; },
    getItem(key) { if (blocked) throw Error('Storage unavailable'); return values.get(key) ?? null; },
    setItem(key, value) { if (blocked) throw Error('Storage unavailable'); values.set(key, value); },
    removeItem(key) { if (blocked) throw Error('Storage unavailable'); values.delete(key); },
  });
  const document = { documentElement: { lang: 'en' }, body: element(), head: element(),
    createElement: element,
    getElementById(id) { return nodes.get(id) || null; },
    querySelector() { return element(); },
    addEventListener(name, fn) { if (name === 'DOMContentLoaded') ready.push(fn); },
  };
  document.head.appendChild = child => { if (child.src) scripts.push(child); };
  for (const id of ['cookie-accept-all', 'cookie-reject-all', 'cookie-customize', 'cookie-save-preferences', 'cookie-back', 'analytics-cookies', 'marketing-cookies']) nodes.set(id, element());
  const ctx = vm.createContext({ document, localStorage: storage(local), sessionStorage: storage(session),
    dataLayer: [], console,
    addEventListener(name, fn) { if (name === 'storage') this.onstorage = fn; },
    gtag(...args) { applied.push(args); events.push({ type: 'gtag', args }); },
    dispatchEvent(event) { events.push({ type: event.type, detail: event.detail }); },
    CustomEvent: class { constructor(type, options) { this.type = type; this.detail = options.detail; } },
    location: { hostname, reload() { reloads++; } },
  });
  ctx.window = ctx;
  const originalPush = ctx.dataLayer.push.bind(ctx.dataLayer);
  ctx.dataLayer.push = value => { events.push({ type: 'dataLayer', value }); return originalPush(value); };
  vm.runInContext(source, ctx, { filename: 'cookie-banner.js' });
  for (const fn of ready) fn();
  return { ctx, local, session, nodes, applied, events, get reloads() { return reloads; },
    get clarityTags() { return scripts.filter(script => script.src.includes('clarity.ms')); } };
}

test('Clarity stays unloaded for undecided, necessary-only, malformed and marketing-only choices', () => {
  for (const stored of [undefined, '{invalid', JSON.stringify({ analytics: false, marketing: true, version: '3.0' })]) {
    const page = browser({ stored });
    assert.equal(page.ctx.clarity, undefined);
    page.ctx.cookieBanner.acceptOnlyNecessary();
    assert.equal(page.clarityTags.length, 0);
  }
});

test('Clarity loads once on analytics opt-in, restores the choice and keeps ad storage separate', () => {
  const page = browser();
  page.nodes.get('analytics-cookies').checked = true;
  page.ctx.cookieBanner.savePreferences();
  const restored = browser({ stored: page.local.get(consentKey) });
  for (const current of [page, restored]) {
    current.ctx.cookieBanner.loadAcceptedCookies();
    assert.equal(current.clarityTags.length, 1);
    assert.equal(current.clarityTags[0].src, 'https://www.clarity.ms/tag/zs452p6zhm?ref=bwt');
    assert.equal(current.clarityTags[0].async, true);
    const [command, choice] = current.ctx.clarity.q[0];
    assert.equal(command, 'consentv2');
    assert.deepEqual({ ...choice }, { analytics_Storage: 'granted', ad_Storage: 'denied' });
  }
});

test('an older analytics choice asks again before enabling session replay, a refusal stays saved', () => {
  for (const analytics of [true, false]) {
    const page = browser({ stored: JSON.stringify({ analytics, marketing: false, version: '2.0' }) });
    assert.equal(page.clarityTags.length, 0);
    assert.equal(page.nodes.has('cookie-banner'), analytics);
    assert.equal(page.ctx.dataLayer.at(-1).consent_analytics, analytics);
  }
});

test('Clarity receives both choices on accept-all and withdrawal before reload', () => {
  const page = browser();
  page.ctx.cookieBanner.acceptAllCookies();
  assert.deepEqual({ ...page.ctx.clarity.q.at(-1)[1] }, { analytics_Storage: 'granted', ad_Storage: 'granted' });
  page.session.set('_cltk', 'old');
  page.ctx.revokeCookieConsent();
  assert.deepEqual({ ...page.ctx.clarity.q.at(-2)[1] }, { analytics_Storage: 'denied', ad_Storage: 'denied' });
  assert.equal(page.ctx.clarity.q.at(-1)[0], 'stop');
  assert.equal(page.session.has('_cltk'), false);
  assert.equal(page.reloads, 1);
  assert.equal(page.clarityTags.length, 1);
});

test('withdrawing through another tab stops the active recording without reloading the current page', () => {
  const page = browser();
  page.ctx.cookieBanner.acceptAllCookies();
  page.session.set('_cltk', 'old');
  page.local.delete(consentKey);
  page.ctx.onstorage({ key: consentKey });
  assert.equal(page.ctx.clarity.q.at(-2)[1].analytics_Storage, 'denied');
  assert.equal(page.ctx.clarity.q.at(-1)[0], 'stop');
  assert.equal(page.session.has('_cltk'), false);
  assert.equal(page.reloads, 0);
});

test('development and preview sites do not send sessions to the production Clarity project', () => {
  for (const hostname of ['127.0.0.1', 'preview.workers.dev']) {
    const page = browser({ hostname });
    page.ctx.cookieBanner.acceptAllCookies();
    assert.equal(page.clarityTags.length, 0);
  }
});

test('a restored choice updates Google before exposing a boolean GTM consent event', () => {
  const page = browser({ stored: JSON.stringify({ analytics: false, marketing: true }) });
  const consent = page.ctx.dataLayer.find(item => item.event === 'niuexa_consent_update');
  assert.ok(consent);
  assert.equal(consent.consent_analytics, false);
  assert.equal(consent.consent_marketing, true);
  assert.deepEqual(Object.keys(consent).sort(), ['consent_analytics', 'consent_marketing', 'event']);
  const mode = page.events.findIndex(e => e.type === 'gtag' && e.args[0] === 'consent');
  const trigger = page.events.findIndex(e => e.type === 'dataLayer');
  assert.ok(mode >= 0 && trigger > mode);
  assert.equal(page.applied[0][2].ad_storage, 'granted');
});

test('new preferences apply the consent update before either event notifies consumers', () => {
  const page = browser();
  page.events.length = 0;
  page.ctx.cookieBanner.acceptAllCookies();
  const mode = page.events.findIndex(e => e.type === 'gtag');
  assert.ok(mode >= 0);
  assert.ok(page.events.findIndex(e => e.type === 'niuexa:consent') > mode);
  assert.ok(page.events.findIndex(e => e.type === 'dataLayer') > mode);
  assert.equal(page.ctx.dataLayer.at(-1).consent_marketing, true);
});

test('revocation purges first-party measurement immediately even on a policy page without tracking.js', () => {
  const page = browser({ stored: JSON.stringify({ analytics: true, marketing: true }) });
  page.local.set('niuexa_attribution_v1', 'old');
  page.local.set('unrelated', 'keep');
  page.session.set('niuexa_pending_lead_v1', 'old');
  page.session.set('niuexa_lead_event_old', 'old');
  page.session.set('unrelated', 'keep');
  page.ctx.cookieBanner.revokeConsent();
  assert.deepEqual([...page.local], [['unrelated', 'keep']]);
  assert.deepEqual([...page.session], [['unrelated', 'keep']]);
  assert.equal(page.ctx.dataLayer.at(-1).consent_marketing, false);
  assert.equal(page.ctx.dataLayer.at(-1).consent_analytics, false);
  assert.equal(page.reloads, 1);
});

for (const stored of ['{bad JSON', 'null', '[]', '{"analytics":"true","marketing":"true"}']) {
  test('malformed or non-boolean saved consent fails closed: ' + stored, () => {
    const page = browser({ stored });
    assert.ok(page.nodes.has('cookie-banner'));
    assert.equal(page.ctx.dataLayer.at(-1).consent_marketing, false);
    assert.equal(page.ctx.dataLayer.at(-1).consent_analytics, false);
    assert.equal(page.ctx._linkedin_partner_id, undefined);
  });
}

test('blocked browser storage leaves a usable necessary-only banner', () => {
  const page = browser({ blocked: true });
  assert.ok(page.nodes.has('cookie-banner'));
  assert.doesNotThrow(() => page.ctx.cookieBanner.acceptOnlyNecessary());
  assert.equal(page.ctx.dataLayer.at(-1).consent_marketing, false);
});
