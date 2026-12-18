// Static Italian product pages. Run with --check to catch drift between the
// players, the visible text, the JSON-LD, the homepage and the video sitemap.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { products, published, catalogUpdated, questions } from '../content/product-videos.mjs';

const path = name => resolve(import.meta.dirname, '..', name);
const read = name => readFileSync(path(name), 'utf8').replaceAll('\r\n', '\n');
const template = read('templates/product.html');
const site = 'https://niuexa.ai';
const catalog = site + '/products.html';
const org = { '@type': 'Organization', '@id': site + '/#organization', name: 'Niuexa', url: site + '/' };
const watch = p => `/video-${p.clip}.html`;
const media = p => `/assets/products/${p.clip}`;
const asset = (p, ext) => media(p) + ext + (p.revision ? '?v=' + p.revision : '');
const escape = s => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const jsonld = data => `<script type="application/ld+json">\n${JSON.stringify({ '@context': 'https://schema.org', ...data }, null, 2).replaceAll('<', '\\u003c')}\n    </script>`;

function emit(file, value) {
  if (existsSync(path(file)) && read(file) === value) return;
  if (process.argv.includes('--check')) throw Error(`${file} is stale. Run node build/product-videos.mjs`);
  writeFileSync(path(file), value);
}

function region(text, name, value) {
  const start = `<!-- ${name} -->`;
  const end = `<!-- End ${name} -->`;
  const i = text.indexOf(start), j = text.indexOf(end);
  if (i < 0 || j <= i) throw Error(`Missing markers for ${name}`);
  return text.slice(0, i + start.length) + '\n' + value + '\n' + text.slice(text.lastIndexOf('\n', j) + 1);
}

function video(p) {
  const url = site + watch(p);
  return {
    '@type': 'VideoObject', '@id': url + '#video', url,
    name: p.title, description: p.summary, inLanguage: 'it-IT',
    thumbnailUrl: site + asset(p, '.webp'), contentUrl: site + asset(p, '.mp4'),
    duration: `PT${p.seconds}S`, uploadDate: published,
    publisher: org, about: { '@id': catalog + '#' + p.id, name: p.name }
  };
}

function player(p, lazy = false) {
  const label = escape(p.title);
  return `<div class="product-film">
        <video playsinline controls preload="none"${lazy ? ' loading="lazy"' : ''} width="1280" height="720" aria-label="${label}"
               poster="${asset(p, '.webp')}" src="${asset(p, '.mp4')}">
          <a href="${asset(p, '.mp4')}">Guarda il video di ${escape(p.name)}</a>
        </video>
        <button type="button" class="film-start" hidden aria-label="Riproduci il video di ${escape(p.name)}, ${p.seconds} secondi">
          <svg width="48" height="48" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="24" fill="white"/><path d="M19 14.5 35 24 19 33.5Z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>
          <span>${Math.floor(p.seconds / 60)}:${String(p.seconds % 60).padStart(2, '0')}</span>
        </button>
      </div>`;
}

const arrow = `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h16m-7-7 7 7-7 7"/></svg>`;
function actions(p) {
  const links = [...p.links];
  if (p.guide) links.splice(1, 0, ['Come funziona', p.guide]);
  return links.map(([text, href], i) => {
    const external = href.startsWith('https:');
    const style = href === p.guide ? 'catalog-action guide-action' : i ? 'catalog-link' : 'catalog-action';
    return `<a class="${style}" href="${escape(href)}"${external ? ' target="_blank" rel="noopener"' : ''}>${escape(text)}${arrow}${external ? '<span class="sr-only"> (nuova scheda)</span>' : ''}</a>`;
  }).join('\n          ');
}

function page({ title, summary, url, graph, main, preview, extra = '', type = 'website' }) {
  const head = `<title>${escape(title)}</title>
    <meta name="description" content="${escape(summary)}">
    <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">
    <meta name="author" content="Niuexa">
    <link rel="canonical" href="${url}">
    ${extra}
    <meta property="og:type" content="${type}">
    <meta property="og:locale" content="it_IT">
    <meta property="og:site_name" content="Niuexa">
    <meta property="og:url" content="${url}">
    <meta property="og:title" content="${escape(title)}">
    <meta property="og:description" content="${escape(summary)}">
    <meta property="og:image" content="${site + asset(preview, '.webp')}">
    <meta property="og:image:alt" content="${escape(preview.title)}">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:site" content="@niuexa">
    <meta name="twitter:title" content="${escape(title)}">
    <meta name="twitter:description" content="${escape(summary)}">
    <meta name="twitter:image" content="${site + asset(preview, '.webp')}">
    ${jsonld({ '@graph': [org, ...graph] })}`;
  emit(url.slice(site.length + 1), template.replace('{{head}}', () => head).replace('{{main}}', () => main));
}

function crumbs(url, name) {
  const links = [['Home', site + '/'], ['Prodotti AI', catalog]];
  if (url !== catalog) links.push([name, url]);
  return { '@type': 'BreadcrumbList', '@id': url + '#breadcrumb', itemListElement:
    links.map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })) };
}

function partnerCredit({ partner }) {
  if (!partner) return '';
  return `
        <p class="product-partner">
          <img src="${escape(partner.logo)}" width="90" height="30" loading="lazy" alt="">
          <span>In partnership con ${escape(partner.name)}</span>
        </p>`;
}

function row(p) {
  return `<article class="solution" id="${p.id}" aria-labelledby="${p.id}-title">
      <div>
        ${player(p, p !== featured)}
        <a class="film-text" href="${watch(p)}">Video e testo<span class="sr-only"> di ${p.name}</span>${arrow}</a>
      </div>
      <div class="solution-description">
        <p class="solution-category">${escape(p.category)}</p>
        <h2 id="${p.id}-title">${escape(p.name)}</h2>
        <p>${escape(p.description)}</p>${partnerCredit(p)}
        <div class="catalog-actions">
          ${actions(p)}
        </div>
      </div>
    </article>`;
}

const title = 'Prodotti e agenti AI per aziende | Video e soluzioni Niuexa';
const summary = `Scopri le ${products.length} soluzioni AI di Niuexa. Guarda come funzionano AEO Analyzer, ChatAziendale, Retail Intelligence e gli agenti per marketing, vendite e telefonia.`;
const featured = products.find(p => p.id === 'aeo-analyzer');
page({
  url: catalog, title, summary, preview: featured,
  extra: `<link rel="alternate" hreflang="it" href="${catalog}">
    <link rel="alternate" hreflang="it-IT" href="${catalog}">
    <link rel="alternate" hreflang="en" href="${site}/en/products.html">
    <link rel="alternate" hreflang="x-default" href="${catalog}">`,
  graph: [
    { '@type': 'CollectionPage', '@id': catalog + '#webpage', name: title, url: catalog,
      description: summary, publisher: { '@id': org['@id'] }, inLanguage: 'it-IT', dateModified: catalogUpdated,
      breadcrumb: { '@id': catalog + '#breadcrumb' }, mainEntity: { '@id': catalog + '#products' },
      hasPart: { '@id': catalog + '#faq' } },
    crumbs(catalog),
    { '@type': 'ItemList', '@id': catalog + '#products', name: 'Prodotti AI per le aziende', numberOfItems: products.length,
      itemListElement: products.map((p, i) => ({
        '@type': 'ListItem', position: i + 1,
        item: { '@type': 'Service', '@id': catalog + '#' + p.id, name: p.name, url: p.guide ? site + p.guide : catalog + '#' + p.id,
          serviceType: p.category, description: p.description, provider: { '@id': org['@id'] },
          subjectOf: { '@id': video(p)['@id'] } }
      })) },
    ...products.map(video),
    { '@type': 'FAQPage', '@id': catalog + '#faq', inLanguage: 'it-IT',
      mainEntity: questions.map(([name, text]) => ({ '@type': 'Question', name, acceptedAnswer: { '@type': 'Answer', text } })) }
  ],
  main: `<div class="catalog-wrap" id="products">
      <header class="catalog-intro">
        <h1>Prodotti <span>AI</span> per le aziende</h1>
        <p>Scopri le ${products.length} soluzioni Niuexa. Scegli un prodotto per vedere come funziona.</p>
      </header>
      <nav class="catalog-index" aria-label="Vai al prodotto">
        ${products.map(p => `<a href="#${p.id}">${escape(p.short || p.name)}</a>`).join('\n        ')}
      </nav>
      ${products.map(row).join('\n      ')}
    </div>

    <section class="catalog-pilot" id="custom-agents" aria-labelledby="pilot-title">
      <div class="catalog-wrap">
        <div>
          <h2 id="pilot-title">Agenti AI su misura</h2>
          <p>Se il tuo processo richiede regole particolari, progettiamo un agente insieme a chi lo userà. Prima lo proviamo su un campione di lavoro reale.</p>
          <a class="catalog-link" href="/articolo-processo-prima-ai-agent.html">Come scegliamo il primo processo${arrow}</a>
        </div>
        <ol>
          <li><h3>Misuriamo il lavoro di oggi</h3>Contiamo le pratiche, i minuti per pratica e gli errori.</li>
          <li><h3>Definiamo il risultato</h3>Concordiamo cosa deve produrre l’agente e chi lo approva.</li>
          <li><h3>Proviamo anche le eccezioni</h3>Verifichiamo quando l’agente deve fermarsi e coinvolgere una persona.</li>
          <li><h3>Confrontiamo i risultati</h3>Rimisuriamo tempi, costi ed errori e decidiamo se estendere la prova.</li>
        </ol>
      </div>
    </section>
    <section class="catalog-wrap catalog-faq" id="faq" aria-labelledby="products-faq-title">
      <div id="demo">
        <h2 id="products-faq-title">Domande frequenti</h2>
        <p>Vuoi capire quale soluzione provare sul tuo lavoro? La prima chiamata di 30 minuti è gratuita.</p>
        <a class="catalog-action" href="/contatti.html#form-column">Parliamone${arrow}</a>
      </div>
      <div>
        ${questions.map(([q, a], i) => `<details${i === 0 ? ' open' : ''}>
          <summary>${escape(q)}</summary>
          <p>${escape(a)}</p>
        </details>`).join('\n        ')}
      </div>
    </section>
    <p class="page-meta">Team Niuexa · Aggiornato il <time datetime="${catalogUpdated}">${new Date(catalogUpdated).toLocaleDateString('it-IT', { dateStyle: 'long', timeZone: 'UTC' })}</time></p>`
});

const retail = products.find(p => p.id === 'retail-intelligence');
const guideUrl = site + retail.guide;
const guideTitle = 'Come funziona Retail Intelligence';
const guideSummary = 'Scopri come Retail Intelligence confronta scorte e vendite, crea guide per il tuo negozio e misura le citazioni nelle risposte AI. Prova la simulazione.';
page({
  url: guideUrl, title: guideTitle + ' | Niuexa', summary: guideSummary, preview: retail,
  extra: `<link rel="stylesheet" href="/retail-intelligence.css?v=2026121701">
    <script defer src="/retail-intelligence.js?v=2026121701"></script>`,
  graph: [
    { '@type': 'WebPage', '@id': guideUrl + '#webpage', url: guideUrl, name: guideTitle,
      description: guideSummary, inLanguage: 'it-IT', isPartOf: { '@id': catalog + '#webpage' },
      breadcrumb: { '@id': guideUrl + '#breadcrumb' }, video: { '@id': video(retail)['@id'] },
      mainEntity: { '@type': 'Service', '@id': catalog + '#' + retail.id, name: retail.name, url: guideUrl,
        serviceType: retail.category, provider: { '@id': org['@id'] } } },
    crumbs(guideUrl, retail.name), video(retail)
  ],
  main: read('templates/retail-intelligence.html').trim()
    .replace('{{player}}', player(retail)).replace('{{watch}}', watch(retail))
    .replaceAll('{{arrow}}', arrow).replaceAll('{{demo}}', retail.links[0][1])
});

for (const p of products) {
  const url = site + watch(p);
  const clip = video(p);
  for (const ext of ['.webp', '.mp4']) {
    if (!existsSync(path(media(p).slice(1) + ext))) throw Error('Missing media for ' + p.name);
  }
  page({
    url, title: p.title + ' | Niuexa', summary: p.summary, preview: p, type: 'video.other',
    extra: `<meta property="og:video" content="${clip.contentUrl}">
    <meta property="og:video:type" content="video/mp4">`,
    graph: [
      { '@type': 'WebPage', '@id': url + '#webpage', url, name: p.title, description: p.summary,
        inLanguage: 'it-IT', isPartOf: { '@id': catalog + '#webpage' }, mainEntity: { '@id': clip['@id'] },
        breadcrumb: { '@id': url + '#breadcrumb' } },
      crumbs(url, p.title), clip
    ],
    main: `<article class="watch">
      <a class="catalog-link" href="/products.html#${p.id}">${arrow}Tutti i prodotti AI</a>
      <h1>${escape(p.title)}</h1>
      ${player(p)}
      <div class="watch-story">
        <h2>Il video in breve</h2>
        ${p.story.map(text => `<p>${escape(text)}</p>`).join('\n        ')}${partnerCredit(p)}
        <div class="catalog-actions">${actions(p)}</div>
      </div>
    </article>`
  });
}

const home = region(read('index.html'), 'AEO film metadata', '    ' + jsonld(video(featured)));
emit('index.html', region(home, 'AEO film', player(featured, true)));
const entries = products.map(p => {
  const v = video(p);
  return `  <url>
    <loc>${v.url}</loc>
    <lastmod>${p.watchUpdated || published}</lastmod>
    <video:video>
      <video:thumbnail_loc>${v.thumbnailUrl}</video:thumbnail_loc>
      <video:title>${escape(v.name)}</video:title>
      <video:description>${escape(v.description)}</video:description>
      <video:content_loc>${v.contentUrl}</video:content_loc>
      <video:duration>${p.seconds}</video:duration>
      <video:publication_date>${published}</video:publication_date>
    </video:video>
  </url>`;
});
emit('sitemap.xml', region(read('sitemap.xml'), 'Product videos', entries.join('\n')));
