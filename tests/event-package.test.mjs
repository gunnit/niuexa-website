import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, writeFileSync, unlinkSync } from 'node:fs';
import { EVENTS, MOVED } from '../build/event-content.mjs';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { createIncludeRenderer } from '../build/render-includes.mjs';
const root=resolve(import.meta.dirname,'..');
test('Pages builds the allowlisted artifact with static includes and unchanged standalone assets',async()=>{
 const renderIncludes=createIncludeRenderer(file=>readFileSync(resolve(root,file),'utf8'));
 execFileSync(process.execPath,['build/package-pages.mjs'],{cwd:root});
 const included=['index.html','eventi-ai-aziende/index.html','eventi-ai-aziende/grazie/index.html','event-registration.mjs','assets/event-fonts/hanken-regular.ttf','assets/event-fonts/Hanken-OFL.txt','sitemap.xml','CNAME','en/llms.txt','en/sitemap.xml','en/robots.txt','img/ufficibebitmilano.2jpg','ai-metric-contract.html','img/landing/niuexa-session-milano-800.webp','landing-niuexa-v1.html'];
 const excluded=['qa','tests','build','content','.git','.github','.claude','EVENT-QA.md','EVENT-IMPLEMENTATION-BRIEF.md','linkedin-posts.csv','event-registration.html','roberto-draft.json'];
 for(const output of ['_site','_site-review']) {
  if(output==='_site-review') execFileSync(process.execPath,['build/package-pages.mjs','--review'],{cwd:root});
  for(const f of included) {
   assert.ok(existsSync(resolve(root,output,f)),f);
   if(f.endsWith('.html')) assert.equal(readFileSync(resolve(root,output,f),'utf8'),await renderIncludes(readFileSync(resolve(root,f),'utf8'),f),f);
   else assert.deepEqual(readFileSync(resolve(root,output,f)),readFileSync(resolve(root,f)),f);
  }
  for(const f of excluded) assert.equal(existsSync(resolve(root,output,f)),false,f);
 }
 const workflow=readFileSync(resolve(root,'.github/workflows/github-pages.yml'),'utf8');
 assert.match(workflow,/node build\/package-pages.mjs/);
 assert.match(workflow,/path: '_site'/);
 console.log('Verified release/review packages, deterministic static includes, asset parity and excluded private/QA paths.');
});
test('nested event package allows only known pages, resolves links and rejects private JSON/HTML',()=>{
 const fixtures=['downloads/qa-private.csv','eventi-ai-aziende/qa-private.json','eventi-ai-aziende/qa-private.html','eventi-ai-aziende/seo-in-pensione-aeo-geo/qa-private.json','eventi-ai-aziende/farsi-trovare-era-ai/qa-private.html'];
 try {
  for(const p of fixtures) {assert.ok(!existsSync(resolve(root,p)));writeFileSync(resolve(root,p),'PRIVATE TEST FIXTURE');}
  execFileSync(process.execPath,['build/package-pages.mjs'],{cwd:root});
  for(const p of fixtures) assert.ok(!existsSync(resolve(root,'_site',p)),p);
  for(const topic of ['agenti','automazione','chatgpt']){
   const path='downloads/webinar-'+topic+'.csv';
   assert.deepEqual(readFileSync(resolve(root,'_site',path)),readFileSync(resolve(root,path)),path);
  }
  for(const event of EVENTS){
   const path=`eventi-ai-aziende/${event.slug}/index.html`;
   const html=readFileSync(resolve(root,'_site',path),'utf8');
   assert.equal(html,readFileSync(resolve(root,path),'utf8'));
   for(const [,url] of html.matchAll(/(?:href|src)="([^"]+)"/g)){
    if(!url.startsWith('/')) continue;
    let target=decodeURIComponent(url.split(/[?#]/)[0]);
    if(target.endsWith('/')) target+='index.html';
    assert.ok(existsSync(resolve(root,'_site','.'+target)),`${path} -> ${url}`);
   }
  }
  // Retired slugs must ship as redirects, or old links would 404 on Pages.
  for(const [from,to] of MOVED){
   const path=`eventi-ai-aziende/${from}/index.html`;
   assert.equal(readFileSync(resolve(root,'_site',path),'utf8'),readFileSync(resolve(root,path),'utf8'),path);
   assert.ok(existsSync(resolve(root,'_site',`eventi-ai-aziende/${to}/index.html`)),`${path} -> ${to}`);
  }
 } finally {for(const p of fixtures) if(existsSync(resolve(root,p))) unlinkSync(resolve(root,p));}
});
