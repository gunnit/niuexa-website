import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,copyFileSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {EVENTS} from '../build/event-content.mjs';
import {renderEventCards} from '../build/render-event-cards.mjs';
import {refreshDispatch} from '../build/dispatch-event-refresh.mjs';
const root=resolve(import.meta.dirname,'..');
const head='a'.repeat(40), parent='b'.repeat(40), live='c'.repeat(40);
const refresh={head, parent, author:'github-actions[bot]', subject:'Refresh SIGNALS event pages for 2026-11-26'};
const run=(headSha,overrides={})=>({headSha,event:'push',status:'completed',conclusion:'success',...overrides});
const jobs=(outcome='success')=>[
 {name:'deploy',conclusion:'success'},
 {name:'cloudflare',conclusion:'success',steps:[{name:'Deploy to Cloudflare',conclusion:outcome}]},
];
const dispatch=before=>['workflow','run','github-pages.yml','--ref','master','-f','indexnow_mode=changed','-f','indexnow_before='+before,'-f','indexnow_expected='+head];

test('scheduled refresh retries span failed deploys and ignore previews and skipped production uploads',()=>{
 const runs=[run(head,{event:'pull_request'}),run(head,{conclusion:'failure'}),run(parent,{databaseId:2}),run(live,{databaseId:1,event:'workflow_dispatch'})];
 assert.deepEqual(refreshDispatch(refresh,runs,id=>jobs(id===2?'skipped':'success')),dispatch(live));
 assert.deepEqual(refreshDispatch(refresh,[run(parent),run(live)],()=>jobs()),dispatch(parent));
});
test('new deployment history uses the parent, never a full IndexNow backfill',()=>{
 assert.deepEqual(refreshDispatch(refresh,[],()=>jobs()),dispatch(parent));
 assert.deepEqual(refreshDispatch({...refresh,parent:''},[],()=>jobs()),['workflow','run','github-pages.yml','--ref','master','-f','indexnow_expected='+head]);
});
test('never redispatch a live or pending refresh, a human push, or another bot task',()=>{
 for(const runs of [[run(head)],[run(head,{status:'in_progress',conclusion:null})],[run(head,{status:'queued',conclusion:null})]])
  assert.equal(refreshDispatch(refresh,runs,()=>jobs()),null);
 for(const change of [{author:'human'},{subject:'Update a dependency'}])
  assert.equal(refreshDispatch({...refresh,...change},[],()=>jobs()),null);
});
test('scheduled dispatch is pinned to the checked SHA even if master moves',()=>{
 const workflow=file=>readFileSync(join(root,'.github/workflows',file),'utf8');
 assert.match(workflow('event-pages-refresh.yml'),/node build\/dispatch-event-refresh\.mjs/);
 assert.match(workflow('github-pages.yml'),/if: .*inputs\.indexnow_expected == '' \|\| inputs\.indexnow_expected == github\.sha/);
 assert.match(workflow('github-pages.yml'),/inputs\.indexnow_expected != github\.sha && format\('stale-refresh-\{0\}', github\.run_id\)/);
});
const cardPages=['en/index.html','riconoscimenti.html','en/recognition.html'];
// Render the event pages as of a given day into a scratch copy; the committed pages are never touched.
function renderAs(today,{hub}={}){
 const dir=mkdtempSync(join(tmpdir(),'events-'));
 try {
  mkdirSync(join(dir,'eventi-ai-aziende'));
  copyFileSync(join(root,'eventi-ai-aziende/index.html'),join(dir,'eventi-ai-aziende/index.html'));
  if(hub) writeFileSync(join(dir,'eventi-ai-aziende/index.html'),hub(readFileSync(join(dir,'eventi-ai-aziende/index.html'),'utf8')));
  mkdirSync(join(dir,'en'));
  for(const f of ['sitemap.xml','llms.txt',...cardPages]) copyFileSync(join(root,f),join(dir,f));
  execFileSync(process.execPath,['build/render-events.mjs',`--today=${today}`],{cwd:root,env:{...process.env,EVENTS_ROOT:dir},stdio:'pipe'});
 } catch(error) {rmSync(dir,{recursive:true,force:true});throw error;} // a failed render leaves nothing behind
 const read=p=>readFileSync(join(dir,p),'utf8');
 return {dir,read,hub:read('eventi-ai-aziende/index.html'),page:e=>read(`eventi-ai-aziende/${e.slug}/index.html`)};
}
const faqParity=html=>{
 const graph=JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];
 for(const q of graph.find(n=>n['@type']==='FAQPage').mainEntity) assert.ok(html.includes(`<summary>${q.name}</summary><p>${q.acceptedAnswer.text}</p>`),q.name);
};
// [today, dates still open]: an event stays open for the whole of its day in Milan.
const states=[
 ['2026-09-29',['2026-11-09','2026-11-17','2026-11-25']],
 ['2026-11-09',['2026-11-09','2026-11-17','2026-11-25']],
 ['2026-11-10',['2026-11-17','2026-11-25']],
 ['2026-11-18',['2026-11-25']],
 ['2026-11-26',[]],
];
for(const [today,openDates] of states) test(`as of ${today} the pages offer exactly ${openDates.join(', ')||'no dates'}`,()=>{
 const r=renderAs(today);
 try {
  const options=[...r.hub.match(/<select id="event-date" name="event">([\s\S]*?)<\/select>/)[1].matchAll(/<option value="([^"]+)"/g)].map(m=>m[1]);
  assert.deepEqual(options,openDates);
  const next=EVENTS.find(e=>e.date===openDates[0]);
  const shown=next??EVENTS.at(-1);
  assert.ok(r.hub.includes(`<div class="next-date"><span>${next?'PROSSIMO APPUNTAMENTO':'ULTIMO INCONTRO DEL CICLO'}</span><time datetime="${shown.date}T17:30:00${shown.offset}">${shown.label}</time>`));
  assert.ok(r.hub.includes(`<span id="selected-date">${next?next.label:'Richieste chiuse'}</span>`));
  assert.equal(r.hub.includes('Gli incontri d’autunno<br>si sono conclusi.'),!next);
  assert.equal(r.hub.includes('Il ciclo si è concluso.'),!next);
  // Once no date is open, nothing on the hub or in llms.txt may still invite a request.
  for(const invite of ['Invia la tua richiesta di partecipazione.','Richiedi la partecipazione ↗','Nel modulo di questa pagina puoi scegliere','Scegli una data e inserisci','PRIMA DI INCONTRARCI','Dove si svolgono gli incontri','La tua partecipazione','LA TUA PARTECIPAZIONE','Vai al modulo','Questa pagina raccoglie richieste'])
   assert.equal(r.hub.includes(invite),Boolean(next),invite);
  assert.equal(r.read('llms.txt').includes('modulo unico per richiedere la partecipazione'),Boolean(next));
  assert.equal(r.hub.includes('Dove si sono svolti gli incontri e a che ora?'),!next);
  // Closed: the pinned form stays in the markup but is hidden (event-details.css), and navigation distinguishes webinars from the archive.
  assert.equal(r.hub.includes('<section class="registration is-closed" id="registration"'),!next);
  assert.equal(r.hub.includes('<a class="skip" href="#webinar">Vai ai webinar</a>'),!next);
  assert.equal(r.hub.includes('<a class="header-link" href="#calendar">Archivio 2026'),!next);
  // Every date written on the hub is one of the events, so a moved date cannot linger in its text.
  const dayMonths=new Set(EVENTS.map(e=>e.label.replace(/ \d{4}$/,'')));
  for(const [m] of r.hub.matchAll(/\b\d{1,2} (?:gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre)\b/g))
   assert.ok(dayMonths.has(m),`hub mentions ${m}, which is not an event date`);
  if (!next) {
   const summary=r.hub.match(/<meta name="description" content="([^"]+)"/)[1];
   assert.match(summary,/Webinar 2027/);
   const page=JSON.parse(r.hub.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'].find(n=>n['@type']==='WebPage');
   assert.equal(page.description,summary);
   assert.equal(page.name,r.hub.match(/<title>([^<]+)<\/title>/)[1]);
   assert.ok(r.hub.indexOf('id="webinar"') < r.hub.indexOf('id="registration"'));
   for(const topic of ['aziende','agenti','automazione','chatgpt'])
    assert.ok(r.hub.includes('href="/webinar-ai-'+topic+'.html"'));
   assert.ok(r.hub.includes('La richiesta non riserva un posto.'));
  }
  faqParity(r.hub);
  for(const e of EVENTS){
   const open=openDates.includes(e.date), html=r.page(e);
   assert.equal(html.includes(`href="/eventi-ai-aziende/?event=${e.date}#registration"`),open,`${e.slug} signup`);
   assert.equal(r.hub.includes(`href="/eventi-ai-aziende/?event=${e.date}#registration"`),open,`${e.slug} hub signup`);
   assert.equal(html.includes('Incontro concluso: le richieste di partecipazione sono chiuse.'),!open,`${e.slug} past note`);
   assert.ok(r.hub.includes(`<time datetime="${e.date}">${e.label}</time> · 17:30 · Libera · Milano${open?'':' · concluso'}</small>`),`${e.slug} calendar row`);
   assert.ok(r.read('llms.txt').includes(`: ${e.label}${open?'':', incontro concluso'}. `),`${e.slug} llms.txt`);
   if(!open) assert.ok(html.includes(next?`<a class="event-cta" href="/eventi-ai-aziende/${next.slug}/">Il prossimo incontro: ${next.label}`:'<a class="event-cta" href="/eventi-ai-aziende/">Tutti gli incontri'),`${e.slug} onward link`);
   // The event itself and its date never change: only the invitation to join does.
   const event=JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'].find(n=>n['@type']==='Event');
   assert.equal(event.startDate,`${e.date}T17:30:00${e.offset}`);
   faqParity(html);
  }
  assert.equal(r.read('llm.txt'),r.read('llms.txt'));
 } finally {rmSync(r.dir,{recursive:true,force:true});}
});
test('dated cards roll over after the last day in Milan in the HTML published by the refresh',()=>{
 const onDate=renderAs('2027-01-09'), after=renderAs('2027-01-10');
 try {
  for(const file of cardPages){
   const label=file.startsWith('en/')?'Upcoming':'Prossimo';
   const committed=readFileSync(join(root,file),'utf8');
   for(const card of committed.matchAll(/data-until="2026-[^"]+"[\s\S]*?<\/a>/g)) assert.ok(!card[0].includes(label),file);
   for(const [render,date] of [[onDate,'2027-01-09'],[after,'2027-01-10']]){
    const html=render.read(file);
    const cards=[...html.matchAll(/<a class="event-card( is-upcoming)?" [^>]*data-until="([^"]+)"[\s\S]*?<\/a>/g)];
    assert.ok(cards.some(m=>m[2]==='2027-01-09'),file);
    for(const [card,active,until] of cards){
     assert.equal(!!active,until>=date,`${file} ${until}`);
     assert.equal(card.includes(`<span class="event-card__status">${label}</span>`),until>=date,`${file} ${until}`);
    }
    assert.equal(renderEventCards(html,date,file),html,'a second render must not change the page');
   }
   assert.throws(()=>renderEventCards(committed.replace('event-card__status','missing-status'),'2027-01-10',file),/missing event badge/);
  }
 } finally {rmSync(onDate.dir,{recursive:true,force:true});rmSync(after.dir,{recursive:true,force:true});}
});
test('closed series and Code Week give visitors useful next steps with JavaScript off',()=>{
 const page=file=>readFileSync(join(root,file),'utf8');
 assert.doesNotMatch(page('index.html'),/Vedi le prossime date/);
 assert.doesNotMatch(page('en/index.html'),/See the dates/);
 const archive=page('en/events.html');
 assert.match(archive,/registration is closed/);
 assert.doesNotMatch(archive,/Pick a date|Request a place|#registration|signals-register/i);
 for(const {slug} of EVENTS) assert.ok(archive.includes(`href="/eventi-ai-aziende/${slug}/"`),slug);
 assert.match(page('eventi-ai-aziende/index.html'),/href="\/code-week-ai-2026\.html/);
 const workshop=page('code-week-ai-2026.html');
 assert.match(workshop,/ISCRIZIONI CHIUSE/);
 assert.doesNotMatch(workshop,/<form\b|code-week-registration\.mjs|EventScheduled/);
 assert.match(workshop,/href="#scheda"[\s\S]*id="scheda"/);
 assert.match(workshop,/href="\/corsi-ai-in-pratica\.html"/);
});
test('the render fails instead of skipping a hub block it can no longer find',()=>{
 assert.throws(()=>renderAs('2026-10-07',{hub:h=>h.replace('<div class="next-date">','<div class="next-dates">')}),/no match/);
 assert.throws(()=>renderAs('7 ottobre'),/YYYY-MM-DD/);
});
test('the committed pages are exactly what the renderer produces for the state they are in',()=>{
 // Independent of today's date: find which events the committed pages treat as past, render as of
 // a day in that same state, and require identical output. Catches edits to event-content.mjs that
 // were never rendered, and hand edits to generated pages that the next nightly render would undo.
 const committed=p=>readFileSync(join(root,p),'utf8');
 const past=EVENTS.filter(e=>!committed(`eventi-ai-aziende/${e.slug}/index.html`).includes(`href="/eventi-ai-aziende/?event=${e.date}#registration"`));
 assert.deepEqual(past,EVENTS.slice(0,past.length),'only the earliest dates can be past');
 const dayAfter=d=>new Date(Date.parse(`${d}T12:00:00Z`)+864e5).toISOString().slice(0,10);
 const r=renderAs(past.length?dayAfter(past.at(-1).date):EVENTS[0].date);
 try {
  for(const e of EVENTS) assert.equal(r.page(e),committed(`eventi-ai-aziende/${e.slug}/index.html`),e.slug);
  assert.equal(r.hub,committed('eventi-ai-aziende/index.html'));
  assert.equal(r.read('llms.txt'),committed('llms.txt'));
  assert.equal(r.read('sitemap.xml'),committed('sitemap.xml'));
  assert.equal(r.read('eventi-ai-aziende/grazie/index.html'),committed('eventi-ai-aziende/grazie/index.html'));
 } finally {rmSync(r.dir,{recursive:true,force:true});}
});
