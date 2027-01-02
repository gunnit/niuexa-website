// Static Italian product pages. Run with --check to catch drift between the
// players, the visible text, the JSON-LD, the homepage and the video sitemap.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { products, published, catalogUpdated, questions, needs } from '../content/product-videos.mjs';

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

function video(p, film = p) {
  const url = site + watch(p);
  return {
    '@type': 'VideoObject', '@id': url + (film === p ? '#video' : '#' + film.clip), url,
    name: film.title, description: film.summary, inLanguage: 'it-IT',
    thumbnailUrl: site + asset(film, '.webp'), contentUrl: site + asset(film, '.mp4'),
    duration: `PT${film.seconds}S`, uploadDate: p.published || published,
    publisher: org, about: { '@id': catalog + '#' + p.id, name: p.name }
  };
}

function player(p, lazy = false) {
  const label = escape(p.title);
  const videoLabel = p.name ? 'il video di ' + escape(p.name) : '«' + label + '»';
  const track = p.captions ? `
          <track kind="captions" src="${asset(p, '.it.vtt')}" srclang="it" label="Italiano">` : '';
  return `<div class="product-film">
        <video playsinline controls preload="none"${lazy ? ' loading="lazy"' : ''} width="1280" height="720" aria-label="${label}"
               poster="${asset(p, '.webp')}" src="${asset(p, '.mp4')}">${track}
          <a href="${asset(p, '.mp4')}">Guarda ${videoLabel}</a>
        </video>
        <button type="button" class="film-start" hidden aria-label="Riproduci ${videoLabel}, ${p.seconds} secondi">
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
      <figure style="margin:0">
        ${player(p, p !== featured)}
        <figcaption><a class="film-text" href="${watch(p)}">${p.companion ? 'Come funziona · 2 video' : 'Video e testo'}<span class="sr-only"> di ${p.name}</span>${arrow}</a></figcaption>
      </figure>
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

function finder() {
  const link = ([problem, id]) => {
    const p = products.find(p => p.id === id);
    if (!p) throw Error('Unknown product in needs: ' + id);
    return `<li><a href="#${id}">${escape(problem)} <span>${escape(p.name)}</span></a></li>`;
  };
  return `<section class="catalog-needs" aria-labelledby="needs-title">
        <h2 id="needs-title">Da quale problema vuoi partire?</h2>
        <div class="needs-groups">
          ${needs.map(group => `<div>
            <h3>${escape(group.title)}</h3>
            <ul>
              ${group.items.map(link).join('\n              ')}
            </ul>
          </div>`).join('\n          ')}
        </div>
      </section>`;
}

const title = 'Prodotti Niuexa e agenti AI per aziende | Demo video';
const summary = `Confronta i prodotti Niuexa per aziende. Guarda le demo di AEO Analyzer, ChatAziendale, Keel, Liberabot e degli agenti AI per marketing, vendite e assistenza.`;
const featured = products.find(p => p.id === 'aeo-analyzer');
page({
  url: catalog, title, summary, preview: featured,
  extra: `<link rel="preload" as="image" href="/assets/products/aeo-analyzer.webp">
    <link rel="alternate" hreflang="it" href="${catalog}">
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
    ...products.map(p => video(p)),
    { '@type': 'FAQPage', '@id': catalog + '#faq', inLanguage: 'it-IT',
      mainEntity: questions.map(([name, text]) => ({ '@type': 'Question', name, acceptedAnswer: { '@type': 'Answer', text } })) }
  ],
  main: `<div class="catalog-wrap" id="products">
      <header class="catalog-intro">
        <h1>Quale prodotto <span>AI</span> scegliere per la tua azienda?</h1>
        <p>Per rispondere sul sito con i tuoi documenti, prova ChatAziendale. Per capire quali fonti citano gli assistenti AI, usa AEO Analyzer. Se il commerciale riceve richieste di preventivo incomplete, l’Agente Vendite AI segnala i dati mancanti nel CRM. Confronta le ${products.length} soluzioni Niuexa nelle demo qui sotto.</p>
      </header>
      ${finder()}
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

function films(p) {
  return p.companion ? [p, p.companion] : [p];
}

function companionSection(film) {
  if (!film) return '';
  return `
      <section class="watch-story companion" id="${film.clip}" aria-labelledby="${film.clip}-title">
        <h2 id="${film.clip}-title">${escape(film.title)}</h2>
        ${player(film, true)}
        ${film.story.map(text => `<p>${escape(text)}</p>`).join('\n        ')}
      </section>`;
}

for (const p of products) {
  const url = site + watch(p);
  const clips = films(p).map(film => video(p, film));
  const [clip] = clips;
  for (const film of films(p)) {
    const extensions = film.captions ? ['.webp', '.mp4', '.it.vtt'] : ['.webp', '.mp4'];
    for (const ext of extensions) {
      if (!existsSync(path(media(film).slice(1) + ext))) throw Error('Missing media for ' + film.clip + ext);
    }
  }
  page({
    url, title: p.title + ' | Niuexa', summary: p.summary, preview: p, type: 'video.other',
    extra: `<meta property="og:video" content="${clip.contentUrl}">
    <meta property="og:video:type" content="video/mp4">`,
    graph: [
      { '@type': 'WebPage', '@id': url + '#webpage', url, name: p.title, description: p.summary,
        inLanguage: 'it-IT', isPartOf: { '@id': catalog + '#webpage' }, mainEntity: { '@id': clip['@id'] },
        video: p.companion ? clips.map(v => ({ '@id': v['@id'] })) : undefined,
        breadcrumb: { '@id': url + '#breadcrumb' } },
      crumbs(url, p.title), ...clips
    ],
    main: `<article class="watch">
      <a class="catalog-link" href="/products.html#${p.id}">${arrow}Tutti i prodotti AI</a>
      <h1>${escape(p.title)}</h1>${p.companion ? `
      <p class="watch-intro">${escape(p.description)}</p>
      <a class="film-text companion-link" href="#${p.companion.clip}">Secondo video · ${escape(p.companion.title)}${arrow}</a>` : ''}
      ${player(p)}
      <div class="watch-story">
        <h2>${escape(p.storyTitle || 'Il video in breve')}</h2>
        ${p.story.map(text => `<p>${escape(text)}</p>`).join('\n        ')}${partnerCredit(p)}
        <div class="catalog-actions">${actions(p)}</div>
      </div>${companionSection(p.companion)}
    </article>`
  });
}

const home = region(read('index.html'), 'AEO film metadata', '    ' + jsonld(video(featured)));
emit('index.html', region(home, 'AEO film', player(featured, true)));
function sitemapVideo(p, film) {
  const v = video(p, film);
  return `    <video:video>
      <video:thumbnail_loc>${v.thumbnailUrl}</video:thumbnail_loc>
      <video:title>${escape(v.name)}</video:title>
      <video:description>${escape(v.description)}</video:description>
      <video:content_loc>${v.contentUrl}</video:content_loc>
      <video:duration>${film.seconds}</video:duration>
      <video:publication_date>${v.uploadDate}</video:publication_date>
    </video:video>`;
}
const entries = products.map(p => `  <url>
    <loc>${site + watch(p)}</loc>
    <lastmod>${p.watchUpdated || p.published || published}</lastmod>
${films(p).map(film => sitemapVideo(p, film)).join('\n')}
  </url>`);
emit('sitemap.xml', region(read('sitemap.xml'), 'Product videos', entries.join('\n')));
