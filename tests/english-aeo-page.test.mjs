import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const english = readFileSync(new URL('en/ai-readiness-tool.html', root), 'utf8');
const italian = readFileSync(new URL('consulenza-aeo-geo.html', root), 'utf8');

test('the English AEO page keeps the sections, plans and form fields of the Italian one', () => {
  const sections = html => [...html.matchAll(/<section id="([^"]+)"/g)].map(m => m[1].replace('clienti', 'clients'));
  const plans = html => [...html.matchAll(/data-aeo-plan="([^"]+)"/g)].map(m => m[1]);
  const fields = html => [...html.matchAll(/<(?:input|textarea)\b[^>]*\bname="([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(sections(english), sections(italian));
  assert.deepEqual(plans(english), plans(italian));
  assert.deepEqual(fields(english), fields(italian));
});

test('the English AEO page serves the current demo and its poster from root-relative paths', () => {
  assert.doesNotMatch(english, /Niuexa_Video_New|Niuexa%20Video/);
  const video = english.match(/<video\b[^>]*id="aeo-demo"[^>]*>[\s\S]*?<\/video>/)[0];
  for (const path of [video.match(/poster="([^"]+)"/)[1], video.match(/<source src="([^"]+)"/)[1]]) {
    assert.ok(path.startsWith('/') && existsSync(new URL('.' + path, root)), path);
  }
  assert.doesNotMatch(english, /(?:src|href)="(?:img|assets)\//);
});
