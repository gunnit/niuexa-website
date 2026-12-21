import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadArticles, loadAuthors, loadSite, renderArticle } from '../build/build.mjs';

const original = loadArticles(['due-diligence-fornitori-ai-pmi'])[0];
const authors = loadAuthors();
const editorial = {
  type: 'Organization',
  name: 'Niuexa',
  url: 'https://niuexa.ai/chi-siamo.html',
};
function render(overrides = {}, authorRecords = authors) {
  return renderArticle({ ...original, ...overrides }, { site: loadSite(), authors: authorRecords });
}
function articleSchema(html) {
  return [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
    .map(match => JSON.parse(match[1]))
    .find(schema => ['Article', 'TechArticle', 'NewsArticle', 'BlogPosting'].includes(schema['@type']));
}

test('an editorial organization is attributed visibly and never fabricated as a person or reviewer', () => {
  const html = render({ author: 'editorial', reviewed_by: null }, { ...authors, editorial });
  const schema = articleSchema(html);
  assert.deepEqual(schema.author, {
    '@type': 'Organization', name: 'Niuexa', url: 'https://niuexa.ai/chi-siamo.html',
  });
  assert.equal('reviewedBy' in schema, false);
  assert.match(html, /A cura di <a href="https:\/\/niuexa\.ai\/chi-siamo\.html">Niuexa<\/a>/);
  assert.doesNotMatch(html, /Revisione di/);
});

test('a human author and actual recorded reviewer retain their existing entity data', () => {
  const html = render();
  const schema = articleSchema(html);
  assert.equal(schema.author['@type'], 'Person');
  assert.equal(schema.author.name, 'Gregor Maric');
  assert.equal(schema.author.jobTitle, 'CEO & Co-Fondatore di Niuexa');
  assert.equal(schema.reviewedBy.name, 'Roberto Botto');
  for (const credit of [schema.author, schema.reviewedBy]) {
    assert.ok(html.includes(`<a href="${credit.url}">${credit.name}</a>`));
  }
});

test('an article can omit an inapplicable speakable annotation without losing its visible answer', () => {
  const html = render({ speakable: false });
  assert.equal('speakable' in articleSchema(html), false);
  assert.match(html, /class="content-section quick-answer"/);
});

const root = new URL('../', import.meta.url);
const sitemap = readFileSync(new URL('sitemap.xml', root), 'utf8');
const guides = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)]
  .map(([, url]) => new URL(url).pathname.slice(1))
  .filter(path => /^(?:articolo-|en\/article-|(?:en\/)?tutorial-).*\.html$/.test(path));

test('published guides link their credited authors and reviewers in the introduction', () => {
  assert.ok(guides.some(path => path.startsWith('en/')) && guides.some(path => path.startsWith('articolo-')));
  for (const path of guides) {
    const html = readFileSync(new URL(path, root), 'utf8');
    const header = html.match(/<section class="tutorial-(?:header|hero)">([\s\S]*?)<\/section>/)?.[1];
    assert.ok(header, path);
    const schema = articleSchema(html);
    assert.ok(schema?.author, path);
    for (const credit of [schema.author, schema.reviewedBy].filter(Boolean)) {
      const link = [...header.matchAll(/<a [^>]*href="([^"]+)"[^>]*>([^<]+)<\/a>/g)]
        .find(([, , label]) => label === credit.name);
      assert.ok(link, `${path} is missing a link for ${credit.name}`);
      const url = new URL(link[1], 'https://niuexa.ai/' + path);
      const profile = readFileSync(new URL(url.pathname.slice(1), root), 'utf8');
      if (url.hash) assert.ok(profile.includes(`id="${url.hash.slice(1)}"`), path);
    }
  }
});

test('guide indexes are localized and every section link has exactly one target', () => {
  for (const path of guides) {
    const html = readFileSync(new URL(path, root), 'utf8');
    const indexes = [...html.matchAll(/<nav class="article-toc"[^>]*>([\s\S]*?)<\/nav>/g)];
    assert.equal(indexes.length, 1, path);
    const toc = indexes[0][1];
    const label = path.startsWith('en/') ? 'In this guide' : 'In questa guida';
    assert.ok(toc.includes(`<summary id="article-toc-heading">${label}</summary>`), path);
    const targets = [...html.matchAll(/<[a-z][^<>]*\sid="([^"]+)"/gi)].map(match => match[1]);
    const links = [...toc.matchAll(/href="#([^"]+)"/g)];
    assert.ok(links.length > 1, path);
    for (const [, id] of links) {
      assert.equal(targets.filter(target => target === id).length, 1, `${path}#${id}`);
    }
    if (html.includes('article-visual-hero')) {
      const answer = html.indexOf('class="content-section quick-answer"');
      assert.ok(answer > indexes[0].index && answer < html.indexOf('article-visual-hero'), path);
    }
  }
});
