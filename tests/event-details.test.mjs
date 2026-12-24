import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
const root=resolve(import.meta.dirname,'..');
const read=p=>readFileSync(resolve(root,p),'utf8');
// All three dates fall after the 25 Oct 2026 switch to CET, hence +01:00.
const cases=[['seo-in-pensione-aeo-geo','2026-11-09','La SEO va in pensione, benvenuta AEO/GEO','+01:00'],['ai-agent-processi-aziendali','2026-11-17','AI Agent – Come rendere efficienti i processi aziendali','+01:00'],['ai-marketing-agent','2026-11-25','AI Marketing Agent – Come semplificare ed efficientare i processi di marketing','+01:00']];
const moved=[['farsi-trovare-era-ai','seo-in-pensione-aeo-geo'],['dall-ai-ai-risultati','ai-agent-processi-aziendali'],['agenti-ai-in-azienda','ai-marketing-agent']];
test('three crawlable topic pages lead to the sole signup with correct event metadata',()=>{
 const titles=new Set(), descriptions=new Set(), hub=read('eventi-ai-aziende/index.html');
 const options=[...hub.match(/<select id="event-date" name="event">([\s\S]*?)<\/select>/)[1].matchAll(/<option value="([^"]+)"/g)].map(m=>m[1]);
 // The committed pages are rendered as of some day; whatever that day was, every page
 // is either open (asks for requests) or past (says so), and the hub agrees with it.
 const openDates=[];
 for(const [slug,date,title,offset] of cases){
  const path=`eventi-ai-aziende/${slug}/index.html`;
  assert.ok(existsSync(resolve(root,path)),`Missing topic page ${path}`);
  const html=read(path), url=`https://niuexa.ai/eventi-ai-aziende/${slug}/`;
  assert.ok(html.includes(`<h1 id="event-title">${title}</h1>`));
  titles.add(html.match(/<title>(.*?)<\/title>/)[1]);
  descriptions.add(html.match(/name="description" content="([^"]+)"/)[1]);
  assert.ok(html.includes(`rel="canonical" href="${url}"`));
  assert.ok(html.includes(`property="og:url" content="${url}"`));
  const signup=html.includes(`href="/eventi-ai-aziende/?event=${date}#registration"`), closed=html.includes('Incontro concluso: le richieste di partecipazione sono chiuse.');
  assert.notEqual(signup,closed,`${slug}: must be either open for requests or marked as past`);
  assert.equal(hub.includes(`href="/eventi-ai-aziende/?event=${date}#registration"`),signup,`${slug}: hub signup link disagrees with the page`);
  if(signup) openDates.push(date);
  assert.ok(!/<form\b/.test(html));
  const graph=JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];
  const event=graph.find(n=>n['@type']==='Event');
  assert.equal(event.name,title); assert.equal(event.startDate,`${date}T17:30:00${offset}`);
  assert.equal(event.location.name,'Ufficio Libera'); assert.equal(event.location.address.streetAddress,'Via Rutilia 10/8');
  assert.ok(!/Bebit/.test(html),`${slug}: stale venue`);
  assert.equal(event.organizer.name,'NIUEXA');
  for(const k of ['offers','performer','endDate']) assert.equal(event[k],undefined);
  const abstract=html.match(/<div class="event-abstract">([\s\S]*?)<\/div>/)[1].replace(/<[^>]+>/g,' ').trim();
  assert.ok(abstract.split(/\s+/).length>=100); assert.ok(abstract.split(/\s+/).length<=160);
  assert.equal((html.match(/class="learning-item"/g)||[]).length,3);
  for(const q of graph.find(n=>n['@type']==='FAQPage').mainEntity){assert.ok(html.includes(`<summary>${q.name}</summary>`));assert.ok(html.includes(`<p>${q.acceptedAnswer.text}</p>`));}
  assert.ok(read('sitemap.xml').includes(`<loc>${url}</loc>`));
  assert.ok(hub.includes(`href="/eventi-ai-aziende/${slug}/"`));
 }
 assert.equal(titles.size,3); assert.equal(descriptions.size,3);
 assert.deepEqual(options,openDates,'the hub form offers exactly the dates that are still open');
 const shown=hub.match(/<div class="next-date"><span>([^<]+)<\/span><time datetime="([0-9-]+)T/);
 assert.deepEqual([shown[1],shown[2]],openDates.length?['PROSSIMO APPUNTAMENTO',openDates[0]]:['ULTIMO INCONTRO DEL CICLO',cases.at(-1)[1]]);
});
test('retired topic URLs redirect to their renamed pages and leave the sitemap and hub',()=>{
 const sitemap=read('sitemap.xml'), hub=read('eventi-ai-aziende/index.html');
 for(const [from,to] of moved){
  const html=read(`eventi-ai-aziende/${from}/index.html`);
  assert.match(html,/<meta name="robots" content="noindex, follow">/);
  assert.ok(html.includes(`<link rel="canonical" href="https://niuexa.ai/eventi-ai-aziende/${to}/">`),from);
  assert.ok(html.includes(`<meta http-equiv="refresh" content="0;url=/eventi-ai-aziende/${to}/">`),from);
  assert.ok(html.includes(`<a href="/eventi-ai-aziende/${to}/">`),from);
  assert.ok(!sitemap.includes(`/eventi-ai-aziende/${from}/`),from);
  assert.ok(!hub.includes(`/eventi-ai-aziende/${from}/`),from);
 }
});
test('existing registration transport, config, styling and five-field form remain byte-identical',()=>{
 const hashes={
  // Re-pinned when the form started dropping dates that have passed in Milan, and again when
  // it stopped offering dates the served page has closed and re-checked the date on submit,
  // and again when Roberto's 6 October 2026 email moved its messages from Lei to tu,
  // and again when a received request started reporting event_registration to GTM,
  // and again when a received request started ending on the thank-you page (20 October 2026 email),
  // and for the privacy fix removing URL queries/fragments from that event (PR #305),
  // then for controlled NIUEXA scope and event-registration classification (6 November 2026),
  // and for separating the internal event label from the visitor's campaign (24 December 2026).
  'event-registration.mjs':'14d71974e5ed8c2f6a1fce1d1bd93a08c846be5a724adc8a124de77599e2fafc',
  // Re-pinned for the tu validation messages (6 October 2026 email),
  // then for the fixed event-registration classification in the private provider payload.
  'event-registration-core.mjs':'9fa2885ffd8fd00252b6e2f5b77a60ca760e3b1c1eb839ea49f6da25ee103655',
  // Re-pinned after master commit 3e29f46 moved the final event to 25 November, and again when
  // Roberto's 18 October 2026 email moved the first event to 9 November and the start to 17:30.
  'event-registration-config.mjs':'cc8de534386051053d2129ddc6a15a725b4509a7c116af2f648cd3220de80705',
  // Re-pinned for the styles.css tokens the shared cookie banner needs, and again when the
  // event fonts started loading as WOFF2 (TTF kept as fallback, 29 October 2026).
  'event-registration.css':'e95dfeef2bbcb86041551751eed831c81928859349a141f6bcbe2a59f80c67bf'
 };
 const hash=s=>createHash('sha256').update(s).digest('hex');
 for(const [file,expected] of Object.entries(hashes)) assert.equal(hash(read(file)),expected,file);
 // Re-pinned for the tu copy and the dropped marketing line in the privacy note (6 October 2026 email).
 assert.equal(hash(read('eventi-ai-aziende/index.html').match(/<form[\s\S]*?<\/form>/)[0]),'bc309b1e5e32d0459cbaf563917a738f1e228330ce05cfe62bc9a99a24e38d38');
});
