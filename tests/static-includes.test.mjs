import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, copyFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve, join, dirname } from 'node:path';
import { execFileSync } from 'node:child_process';
import vm from 'node:vm';
import { createHash } from 'node:crypto';
import { createIncludeRenderer, extractIncludeTemplates } from '../build/render-includes.mjs';

const root = resolve(import.meta.dirname, '..');
const put = (dir, file, body) => { mkdirSync(dirname(join(dir, file)), { recursive: true }); writeFileSync(join(dir, file), body); };
const markup = lang => `<!doctype html><html lang="${lang}"><head><script>window.dataLayer=[];</script></head><body><div id="nav-placeholder"></div><main id="main-content"><h1>Unchanged article</h1></main><div id="footer-placeholder"></div><script src="${lang === 'en' ? '/en/includes/navigation-en.js' : '/includes/includes.js'}?v=old"></script></body></html>`;
function fixture() {
  const dir = mkdtempSync(join(tmpdir(), 'niuexa-static-includes-'));
  for (const file of ['package-pages.mjs', 'package-cloudflare.mjs', 'event-content.mjs', 'render-includes.mjs']) {
    const source = join(root, 'build', file);
    if (existsSync(source)) { mkdirSync(join(dir, 'build'), { recursive: true }); copyFileSync(source, join(dir, 'build', file)); }
  }
  for (const [lang, file] of [['it', 'includes/includes.js'], ['en', 'en/includes/navigation-en.js']]) {
    put(dir, file, `const navigationHTML = \`<nav class="navbar" aria-label="${lang}"><a href="/${lang === 'en' ? 'en/' : ''}">${lang}</a></nav>\`;\nconst footerHTML = \`<footer class="footer"><a href="/${lang === 'en' ? 'en/' : ''}privacy-policy.html">${lang} privacy</a></footer>\`;\nthrow new Error('Never execute a browser include while packaging');\n`);
  }
  return dir;
}

test('packaging delivers localized navigation and footer in initial HTML without executing browser scripts', () => {
  const dir = fixture();
  try {
    for (const [file, lang] of [['index.html', 'it'], ['en/index.html', 'en'], ['books/example/page.html', 'en']]) put(dir, file, markup(lang));
    const standalone = '<html lang="it"><body><nav>Standalone event navigation</nav><h1>Event</h1></body></html>';
    put(dir, 'standalone.html', standalone);
    execFileSync(process.execPath, ['build/package-pages.mjs'], { cwd: dir, stdio: 'pipe' });
    for (const [file, lang] of [['index.html', 'it'], ['en/index.html', 'en'], ['books/example/page.html', 'en']]) {
      const result = readFileSync(join(dir, '_site', file), 'utf8');
      assert.match(result, /<nav class="navbar"/);
      assert.ok(result.includes(`>${lang} privacy</a>`), file);
      assert.ok(result.includes(`href="/${lang === 'en' ? 'en/' : ''}privacy-policy.html"`), file);
      assert.match(result, /data-niuexa-static-include="navigation"/);
      assert.match(result, /data-niuexa-static-include="footer"/);
      assert.match(result, /<main id="main-content"><h1>Unchanged article<\/h1><\/main>/);
      assert.match(result, /<script>window.dataLayer=\[\];<\/script>/);
      assert.equal(readFileSync(join(dir, file), 'utf8'), markup(lang), 'source HTML must remain unchanged');
    }
    assert.equal(readFileSync(join(dir, '_site/standalone.html'), 'utf8'), standalone);
    assert.ok(!existsSync(join(dir, '_site/build')), 'build-only code stays out of the public package');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('the public package includes VTT captions but excludes raw SRT working files', () => {
  const dir = fixture();
  try {
    put(dir, 'index.html', '<h1>Standalone</h1>');
    put(dir, 'assets/video/captions.it.vtt', 'WEBVTT\n\n00:00.000 --> 00:01.000\nExample\n');
    put(dir, 'assets/video/captions.srt', '1\n00:00:00,000 --> 00:00:01,000\nWorking source\n');
    execFileSync(process.execPath, ['build/package-pages.mjs'], { cwd: dir, stdio: 'pipe' });
    assert.ok(existsSync(join(dir, '_site/assets/video/captions.it.vtt')));
    assert.ok(!existsSync(join(dir, '_site/assets/video/captions.srt')));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('literal extraction rejects interpolation and escapes without running any historical JavaScript', () => {
  const source = 'throw new Error("Do not run");\nconst navigationHTML = `<nav>Menu</nav>`;\nconst footerHTML = `<footer>Legal</footer>`;';
  assert.deepEqual(extractIncludeTemplates(source), { navigation: '<nav>Menu</nav>', footer: '<footer>Legal</footer>' });
  assert.throws(() => extractIncludeTemplates(source.replace('Menu', '${globalThis.sideEffect()}')), /without interpolation or escapes/);
  assert.throws(() => extractIncludeTemplates(source.replace('Menu', 'A\\nB')), /without interpolation or escapes/);
  assert.throws(() => extractIncludeTemplates(source + '\nconst footerHTML = `<footer>Duplicate</footer>`;'), /expected one static footerHTML/);
});

test('comments and other strings cannot supply a missing or unsupported live include declaration', () => {
  const fake = 'const navigationHTML = `<nav>Obsolete</nav>`;';
  const footer = 'const footerHTML = `<footer>Legal</footer>`;';
  for (const hidden of [`// ${fake}\n`, `/* ${fake} */\n`, `const example = ${JSON.stringify(fake)};\n`, `const example = \`const navigationHTML = "Obsolete";\`;\n`, `const example = /${fake.replaceAll('/', '\\/')}/;\n`]) {
    assert.throws(() => extractIncludeTemplates(hidden + 'const navigationHTML = buildNavigation();\n' + footer), /static navigationHTML/);
    assert.throws(() => extractIncludeTemplates(hidden + footer), /static navigationHTML/);
    const valid = extractIncludeTemplates(hidden + 'const navigationHTML = `<nav>Current</nav>`;\n' + footer);
    assert.equal(valid.navigation, '<nav>Current</nav>');
  }
  assert.throws(() => extractIncludeTemplates('const navigationHTML = `<nav>One</nav>`;\nconst navigationHTML = buildNavigation();\n' + footer), /static navigationHTML/);
});

test('unquoted script sources and preceding data-src attributes are stamped consistently', async () => {
  const source = 'const navigationHTML = `<nav>Menu</nav>`; const footerHTML = `<footer>Legal</footer>`;';
  const render = createIncludeRenderer(() => source);
  const stamp = createHash('sha256').update(source).digest('hex').slice(0, 12);
  for (const tag of ['<script src=/includes/includes.js?v=old></script>', '<script data-src="/example.js" src="/includes/includes.js?v=old"></script>', '<script data-note=" src=/example.js" src="/includes/includes.js?v=old"></script>']) {
    const result = await render(markup('it').replace('<script src="/includes/includes.js?v=old"></script>', tag), 'index.html');
    assert.match(result, new RegExp(`\\ssrc=["']?/includes/includes\\.js\\?v=${stamp}["']?(?:>|\\s)`));
    if (tag.includes('data-src')) assert.ok(result.includes('data-src="/example.js"'));
    if (tag.includes('data-note')) assert.ok(result.includes('data-note=" src=/example.js"'));
  }
});

test('unrelated pages, comments and code examples do not load or inject include templates', async () => {
  const html = '<html lang="it"><body><!-- <div id="nav-placeholder"></div> --><script>const example = "<div id=\'footer-placeholder\'></div>";</script><h1>Standalone</h1></body></html>';
  const render = createIncludeRenderer(() => { throw new Error('No include dependency for this page'); });
  assert.equal(await render(html, 'standalone.html'), html);
});

test('template language mismatches and duplicate navigation containers fail the build', async () => {
  const render = createIncludeRenderer(() => 'const navigationHTML = `<nav>IT</nav>`; const footerHTML = `<footer>IT</footer>`;');
  await assert.rejects(render(markup('en').replace('/en/includes/navigation-en.js', '/includes/includes.js'), 'books/example/page.html'), /does not match en/);
  await assert.rejects(render(markup('it').replace('<main', '<div id="navigation-placeholder"></div><main'), 'index.html'), /duplicate navigation/);
});

test('the published include version follows its source and rendering is idempotent', async () => {
  const source = 'const navigationHTML = `<nav class="navbar">Menu</nav>`; const footerHTML = `<footer>Legal</footer>`;';
  const render = createIncludeRenderer(() => source);
  const html = markup('en').replace('/en/includes/navigation-en.js?v=old', '../../en/includes/navigation-en.js?v=old&amp;preview=1');
  const result = await render(html, 'books/example/page.html');
  const stamp = createHash('sha256').update(source).digest('hex').slice(0, 12);
  assert.ok(result.includes(`src="../../en/includes/navigation-en.js?v=${stamp}&amp;preview=1"`));
  assert.equal(await render(result, 'books/example/page.html'), result);
});

test('published selectors follow each trusted locale alternate and label a homepage fallback', async () => {
  const render = createIncludeRenderer(file => readFileSync(join(root, file), 'utf8'));
  for (const [lang, targetLang, href] of [
    ['it', 'en', '/en/contact.html'],
    ['it', 'en', '/en/consulting.html'],
    ['en', 'it', '/contatti.html'],
    ['en', 'it', '/eventi-ai-aziende/'],
  ]) {
    const alternate = '<link href="https://niuexa.ai' + href + '" rel="alternate" hreflang="' + targetLang + '">';
    const output = await render(markup(lang).replace('</head>', alternate + '</head>'), 'example.html');
    assert.ok(output.includes('<a href="' + href + '" class="nav-link" hreflang="' + targetLang + '" lang="' + targetLang + '">' + targetLang.toUpperCase() + '</a>'));
    assert.ok(output.includes('href="#footer-placeholder" class="nav-directory"'));
    assert.ok(output.indexOf('class="hamburger"') < output.indexOf('id="nav-menu"'), 'trigger before mobile links');
    assert.ok(output.includes('href="' + (lang === 'it' ? '/contatti.html' : '/en/contact.html') + '#form-column" class="nav-link nav-call"'));
  }
  for (const fallback of [
    '<!-- <link rel="alternate" hreflang="en" href="/en/unused.html"> -->',
    '<link rel="alternate" hreflang="en" href="https://example.test/en/">',
    '<link rel="alternate" hreflang="en" href="https://niuexa.ai//example.test/">',
    '<link rel="alternate" hreflang="x-default" href="/untranslated.html">',
  ]) {
    const output = await render(markup('it').replace('</head>', fallback + '</head>'), 'example.html');
    assert.ok(output.includes('href="/en/" class="nav-link" hreflang="en" lang="en">EN · Home</a>'));
  }
});

test('tracking versions follow the shipped scripts on standalone and localized pages', async () => {
  const render = createIncludeRenderer(file => readFileSync(join(root, file), 'utf8'));
  const external = '<script src="https://example.test/conversion-tracking.js?v=old"></script>';
  const standalone = '<script src="../conversion-tracking.js?v=old" defer></script>';
  for (const script of ['conversion-tracking.js', 'claude-code-clicks.js', 'enquiry-intent.js', 'gioca-registration-ui.mjs']) {
    const stamp = createHash('sha256').update(readFileSync(join(root, script))).digest('hex').slice(0, 12);
    const tag = standalone.replace('conversion-tracking.js', script);
    for (const html of [tag, markup('en').replace('</body>', tag + '</body>')]) {
      const output = await render(html + external, 'en/example.html');
      assert.ok(output.includes(tag.replace('v=old', 'v=' + stamp)));
      assert.ok(output.includes(external));
      assert.equal(await render(output, 'en/example.html'), output);
    }
  }
});

test('the navigation stylesheet is stamped once per source and preserves unrelated links', async () => {
  let reads = 0;
  const css = '.nav-menu {display: none}';
  const stamp = createHash('sha256').update(css).digest('hex').slice(0, 12);
  const render = createIncludeRenderer(file => {
    if (file !== 'styles.css') return readFileSync(join(root, file), 'utf8');
    reads++;
    return css;
  });
  const external = '<link rel="stylesheet" href="https://example.test/styles.css?v=old">';
  const shared = '<link rel="stylesheet" href="../styles.css?v=old&amp;x=1">';
  for (const lang of ['it', 'en']) {
    const file = lang + '/example.html';
    const output = await render(markup(lang).replace('</head>', shared + external + '</head>'), file);
    assert.ok(output.includes('href="../styles.css?v=' + stamp + '&amp;x=1"'));
    assert.ok(output.includes(external));
    assert.equal(await render(output, file), output);
  }
  assert.equal(reads, 1);
});

function element(attributes = {}) {
  const attrs = new Map(Object.entries(attributes)), classes = new Set(), listeners = new Map();
  return {
    writes: 0,
    getAttribute: key => attrs.get(key) ?? null,
    hasAttribute: key => attrs.has(key),
    setAttribute: (key, value) => attrs.set(key, String(value)),
    classList: { add: x => classes.add(x), remove: x => classes.delete(x), contains: x => classes.has(x), toggle(x, force) { const next = force ?? !classes.has(x); if (next) classes.add(x); else classes.delete(x); return next; } },
    addEventListener(type, fn) { if (!listeners.has(type)) listeners.set(type, []); listeners.get(type).push(fn); },
    fire(type, props = {}) { for (const fn of listeners.get(type) ?? []) fn.call(this, { preventDefault() {}, stopPropagation() {}, target: this, ...props }); },
    set innerHTML(value) { this.writes++; this.html = value; },
    contains(target) { return target === this; }, focus() {}, closest() { return null; }, querySelector() { return null; }, querySelectorAll() { return []; },
  };
}

for (const script of ['includes/includes.js', 'en/includes/navigation-en.js']) {
 for (const staticMarkup of [true, false]) {
  test(`${script} initializes ${staticMarkup ? 'published static markup' : 'local fallback markup'} only once`, () => {
    const nav = element(staticMarkup ? { 'data-niuexa-static-include': 'navigation' } : {}), footer = element(staticMarkup ? { 'data-niuexa-static-include': 'footer' } : {});
    const en = script.startsWith('en/');
    const home = en ? '/en/' : '/';
    const hamburger = element(), menu = element(), link = element({ 'data-page': 'home', href: home });
    const dropdown = element(), toggle = element({ 'aria-expanded': 'false' }), media = element();
    const switcher = element(), alternate = element({ href: en ? 'https://niuexa.ai/contatti.html' : 'https://niuexa.ai/en/contact.html' });
    switcher.hreflang = en ? 'it' : 'en';
    dropdown.querySelector = () => toggle;
    menu.querySelector = () => link;
    menu.querySelectorAll = selector => selector === 'a' ? [link] : [dropdown];
    menu.contains = el => [menu, link, toggle].includes(el);
    const document = element();
    for (const el of [link, toggle, hamburger]) el.focus = () => { document.activeElement = el; };
    document.getElementById = id => ({ 'nav-placeholder': nav, 'footer-placeholder': footer }[id] ?? null);
    document.querySelector = selector => ({
      '.hamburger': hamburger,
      '.nav-menu': menu,
      '.language-switcher a': switcher,
      ['head link[rel~="alternate"][hreflang="' + switcher.hreflang + '"]']: alternate,
    }[selector] ?? null);
    document.querySelectorAll = selector => selector.includes('[data-page]') ? [link] : [];
    const window = element();
    window.location = { pathname: home };
    window.matchMedia = () => media;
    const context = vm.createContext({ document, window, console, URL, setTimeout() {}, clearTimeout() {} });
    vm.runInContext(readFileSync(join(root, script), 'utf8'), context);
    context.loadIncludes(); context.loadIncludes();
    assert.equal(nav.writes, staticMarkup ? 0 : 1, 'preserve published nodes and initialize a local source preview once');
    assert.equal(footer.writes, staticMarkup ? 0 : 1, 'preserve published nodes and initialize a local source preview once');
    hamburger.fire('click');
    assert.equal(menu.classList.contains('active'), true, 'a repeated initialization must not toggle the menu twice');
    assert.equal(hamburger.getAttribute('aria-expanded'), 'true');
    if (!staticMarkup) assert.equal(switcher.href, en ? '/contatti.html' : '/en/contact.html');
    assert.equal(link.getAttribute('aria-current'), 'page');
    assert.equal(document.activeElement, link);
    toggle.fire('click');
    assert.equal(toggle.getAttribute('aria-expanded'), 'true');
    dropdown.fire('keydown', { key: 'Escape' });
    assert.equal(toggle.getAttribute('aria-expanded'), 'false');
    assert.equal(document.activeElement, toggle);
    assert.equal(hamburger.getAttribute('aria-expanded'), 'true');
    document.fire('keydown', { key: 'Escape' });
    assert.equal(document.activeElement, hamburger);
    assert.equal(hamburger.getAttribute('aria-expanded'), 'false');
    hamburger.fire('click');
    document.fire('focusin', { target: footer });
    assert.equal(menu.classList.contains('active'), false, 'tabbing outside closes the panel');
    hamburger.fire('click');
    media.fire('change', { matches: true });
    assert.equal(menu.classList.contains('active'), false);
    assert.equal(document.activeElement, hamburger);
    media.fire('change', { matches: false });
    assert.equal(document.activeElement, link);
    hamburger.fire('click');
    link.fire('click');
    assert.equal(menu.classList.contains('active'), false);
  });
 }
}

test('public pages keep one canonical, a coherent outline and sized images with shared navigation included', async () => {
  const render = createIncludeRenderer(file => readFileSync(join(root, file), 'utf8'));
  const paths = [
    'index.html', 'terms-of-service.html', 'products.html', 'consulting.html', 'training.html',
    'chi-siamo.html', 'consulenza-aeo-geo.html', 'research.html', 'eventi-ai-aziende/index.html',
    'articolo-costi-automazione-guida.html', 'articolo-ai-seo-ecommerce.html',
    'articolo-monitoraggio-visibilita-ai.html', 'articolo-visibilita-chatgpt-perplexity-claude.html',
    'articolo-seo-aeo-geo-guida-completa.html', 'en/products.html', 'en/about-us.html', 'en/contact.html',
    'en/article-ai-consulting-milan.html', 'en/article-prepare-ai-workshop.html',
    'en/article-first-ai-projects-smb.html', 'en/article-ai-email-pdf-crm-automation.html',
    'en/article-why-ai-doesnt-mention-your-company.html',
  ];
  for (const path of paths) {
    const source = await render(readFileSync(join(root, path), 'utf8'), path);
    const html = source.replace(/<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, '');
    const url = 'https://niuexa.ai/' + path.replace(/index\.html$/, '');
    assert.deepEqual([...html.matchAll(/<link rel="canonical" href="([^"]+)"/g)].map(m => m[1]), [url], path);
    assert.equal(html.match(/<main\b/g)?.length, 1, path);
    assert.match(html, /<main\b[^>]*>[\s\S]*?<h1\b[^>]*>[\s\S]*?<\/main>/, path);
    const levels = [...html.matchAll(/<h([1-6])\b/g)].map(m => Number(m[1]));
    assert.equal(levels.filter(n => n === 1).length, 1, path);
    levels.forEach((level, i) => assert.ok(level <= (levels[i - 1] ?? 0) + 1, path + ' skips to h' + level));
    for (const [img] of html.matchAll(/<img\b[^>]*>/g)) {
      for (const attr of ['width', 'height']) assert.match(img, new RegExp(' ' + attr + '="[1-9][0-9]*"'), path);
      assert.match(img, /\salt="/, path);
      if (img.includes('/pictogram-blue.webp') && path !== 'index.html') {
        assert.match(img, /loading="lazy"/, path);
      }
      if (img.includes('fetchpriority="high"')) assert.doesNotMatch(img, /loading="lazy"/, path);
    }
  }
});
