// Real-browser checks for the homepage, Chi siamo and the product catalogue.
// Run locally: node tests/site-usability-browser.mjs  (needs Playwright, so CI
// runs the static half in tests/test_site_usability.py instead).
// Only this repository is served. Every external request is blocked, except the
// form provider, which is answered here so that no enquiry ever leaves.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = resolve(import.meta.dirname, '..');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.mp4': 'video/mp4' };
const server = createServer(async (req, res) => {
  const name = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  const file = resolve(join(root, name.endsWith('/') ? name + 'index.html' : name));
  try {
    if (!file.startsWith(root + sep)) throw Error('outside the site');
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream' }).end(body);
  } catch { res.writeHead(404).end(); }
});
await new Promise(done => server.listen(0, '127.0.0.1', done));
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch();
const refused = JSON.stringify({ necessary: true, analytics: false, marketing: false, version: '3.0' });

async function open(path, { width = 1440, height = 900, consent = false, submissions, ...options } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, ...options });
  await context.route('**/*', route => {
    const url = route.request().url();
    if (url.startsWith(base)) return route.continue();
    if (submissions && url === 'https://api.web3forms.com/submit') {
      submissions.push(route.request().postData());
      return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: '{"success":true}' });
    }
    return route.abort();
  });
  if (consent) await context.addInitScript(value => localStorage.setItem('niuexa_cookie_consent', value), refused);
  const page = await context.newPage();
  await page.goto(base + path, { waitUntil: 'load' });
  return page;
}

// The same pixel a pointer or an eye would land on, once scrolling has settled.
async function settle(page) {
  await page.evaluate(() => new Promise(done => {
    let last = -1, still = 0;
    (function tick() {
      still = scrollY === last ? still + 1 : 0; last = scrollY;
      still > 6 ? done() : requestAnimationFrame(tick);
    })();
  }));
}

const checks = {
  async 'homepage: the cookie notice never covers the element that has keyboard focus'() {
    for (const size of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
      const page = await open('/', { ...size, reducedMotion: 'reduce' });
      await page.locator('#cookie-banner').waitFor();
      const hidden = [];
      let stops = 0;
      for (; stops < 130; stops++) {
        await page.keyboard.press('Tab');
        await settle(page);
        const stop = await page.evaluate(() => {
          const el = document.activeElement, banner = document.getElementById('cookie-banner');
          if (banner.contains(el) || el === document.body) return null;
          const a = el.getBoundingClientRect(), b = banner.getBoundingClientRect();
          return { name: (el.getAttribute('aria-label') || el.textContent || el.name).trim().slice(0, 40), covered: a.bottom > b.top + 1 };
        });
        if (!stop) break;
        if (stop.covered) hidden.push(stop.name);
      }
      assert.ok(stops > 60, `only ${stops} tab stops reached`);
      assert.deepEqual(hidden, [], `covered at ${size.width}px`);
      // Once the visitor has chosen, the reserved space goes away.
      await page.locator('#cookie-reject-all').click();
      await page.waitForFunction(() => parseFloat(getComputedStyle(document.documentElement).scrollPaddingBottom) < 30);
      await page.context().close();
    }
  },

  async 'homepage: both form checkboxes show where the keyboard focus is'() {
    const page = await open('/', { consent: true });
    await page.locator('.contact-form [name=newsletter]').waitFor();
    for (const [before, name] of [['#message', 'privacy'], ['.checkbox-label a', 'newsletter']]) {
      await page.locator(before).focus();
      await page.keyboard.press('Tab');
      const focus = await page.evaluate(() => ({ name: document.activeElement.name, outline: getComputedStyle(document.activeElement).outlineStyle }));
      assert.deepEqual(focus, { name, outline: 'solid' });
    }
    await page.context().close();
  },

  async 'homepage: the form still needs privacy consent and posts every field once'() {
    const submissions = [];
    const page = await open('/', { consent: true, submissions });
    for (const [id, value] of Object.entries({ firstName: 'Prova', lastName: 'Locale', email: 'prova@example.test', company: 'Test', message: 'Ordini via email' })) await page.fill('#' + id, value);
    await page.selectOption('#service', 'automazione');
    await page.locator('.btn-submit').click();
    await page.waitForTimeout(300);
    assert.equal(submissions.length, 0, 'sent without privacy consent');
    await page.locator('[name=privacy]').check();
    await page.locator('.btn-submit').click();
    await page.waitForURL('**/thank-you-page.html');
    assert.equal(submissions.length, 1);
    for (const name of ['access_key', 'firstName', 'lastName', 'email', 'phone', 'company', 'role', 'service', 'budget', 'message', 'privacy']) {
      assert.equal(submissions[0].split(`name="${name}"`).length, 2, name);
    }
    assert.ok(!submissions[0].includes('name="newsletter"'), 'newsletter needs its own opt-in');
    await page.context().close();
  },

  async 'chi siamo: "Conosci i fondatori" goes to the founders, by mouse and by keyboard'() {
    for (const how of ['mouse', 'keyboard']) {
      const page = await open('/chi-siamo.html', { consent: true });
      const link = page.locator('.sw-copy a', { hasText: 'Conosci i fondatori' });
      await link.waitFor();
      if (how === 'mouse') {
        // A raw click: Playwright's own click would refuse a covered target.
        const box = await link.boundingBox();
        await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
      } else { await link.focus(); await page.keyboard.press('Enter'); }
      await page.waitForTimeout(300);
      await settle(page);
      assert.equal(new URL(page.url()).pathname + new URL(page.url()).hash, '/chi-siamo.html#fondatori', how);
      const at = await page.evaluate(() => ({ top: document.getElementById('fondatori').getBoundingClientRect().top,
        header: document.querySelector('.navbar').getBoundingClientRect().bottom, height: innerHeight }));
      assert.ok(at.top >= at.header && at.top < at.height / 2, `${how}: ${JSON.stringify(at)}`);
      await page.context().close();
    }
  },

  async 'chi siamo: buttons of chapters that are not on screen cannot be clicked or focused'() {
    const page = await open('/chi-siamo.html', { consent: true });
    const last = page.locator('.sw-copy a', { hasText: 'Raccontaci la tua esigenza' });
    await page.locator('.sw-copy a', { hasText: 'Conosci i fondatori' }).focus();
    await page.keyboard.press('Tab');
    assert.notEqual(await page.evaluate(() => document.activeElement.textContent.trim()), 'Raccontaci la tua esigenza');
    // The same button works once its own chapter arrives.
    await page.evaluate(() => scrollTo({ top: document.querySelector('.sw-track').offsetHeight - innerHeight - 10, behavior: 'instant' }));
    await settle(page);
    const box = await last.boundingBox();
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await page.waitForURL('**/contatti.html');
    await page.context().close();
  },

  async 'chi siamo: the scroll cue is readable, clear of the cookie notice and works as a button'() {
    for (const size of [{ width: 1440, height: 900 }, { width: 1280, height: 720 }, { width: 900, height: 640 }]) {
      const page = await open('/chi-siamo.html', size);
      await page.locator('#cookie-banner').waitFor();
      const cue = page.getByRole('button', { name: 'Scorri per la nostra storia' });
      const look = await cue.evaluate(el => {
        const r = el.getBoundingClientRect(), s = getComputedStyle(el);
        const copy = document.querySelector('.sw-copy').getBoundingClientRect();
        const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
        return { size: parseFloat(s.fontSize), color: s.color, background: s.backgroundColor, height: r.height,
          onTop: el.contains(top), overCopy: r.top < copy.bottom && r.bottom > copy.top && r.left < copy.right && r.right > copy.left };
      });
      assert.ok(look.size >= 16 && look.height >= 44, JSON.stringify(look));
      assert.equal(look.color, 'rgb(20, 50, 74)');
      assert.equal(look.background, 'rgb(255, 255, 255)');
      assert.ok(look.onTop && !look.overCopy, `${size.width}x${size.height} ${JSON.stringify(look)}`);
      await cue.click();
      await page.waitForFunction(() => scrollY > innerHeight);
      await settle(page);
      await cue.waitFor({ state: 'hidden' });
      await page.context().close();
    }
  },

  async 'products: every problem link lands on its product and nothing overflows'() {
    for (const width of [1440, 768, 390, 320]) {
      const page = await open('/products.html', { width, consent: true, reducedMotion: 'reduce' });
      const links = page.locator('.catalog-needs a');
      assert.equal(await links.count(), 11);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `overflow at ${width}`);
      const heights = await links.evaluateAll(all => all.map(a => a.getBoundingClientRect().height));
      assert.ok(heights.every(h => h >= 44), `small targets at ${width}`);
      if (width === 1440 || width === 390) for (let i = 0; i < 11; i++) {
        const target = (await links.nth(i).getAttribute('href')).slice(1);
        await links.nth(i).focus();
        await page.keyboard.press('Enter');
        await settle(page);
        const top = await page.evaluate(id => document.getElementById(id + '-title').getBoundingClientRect().top, target);
        assert.ok(top >= 0 && top < 900, `${target} at ${width}: ${top}`);
      }
      await page.context().close();
    }
  }
};

let failed = 0;
const only = process.argv[2];
await Promise.all(Object.entries(checks).filter(([name]) => !only || name.includes(only)).map(async ([name, check]) => {
  try { await check(); console.log('ok   ' + name); }
  catch (error) { failed++; console.log('FAIL ' + name + '\n     ' + String(error.message).split('\n').slice(0, 14).join('\n     ')); }
}));
await browser.close();
server.close();
process.exitCode = failed ? 1 : 0;
