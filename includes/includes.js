// Navigation HTML content
const navigationHTML = `
<!-- Skip Navigation -->
<a href="#main-content" class="skip-link">Vai al contenuto principale</a>
<!-- Navigation -->
<nav class="navbar" aria-label="Navigazione principale">
    <div class="nav-container">
        <a href="/" class="nav-brand" aria-label="NIUEXA, home">
            <img src="/img/pictogram-blue.webp" alt="" width="34" height="34" loading="lazy" decoding="async">NIUEXA
        </a>
        <a href="#footer-placeholder" class="nav-directory">Menu</a>
        <button type="button" class="hamburger" aria-label="Menu di navigazione" aria-expanded="false" aria-controls="nav-menu">
            <span class="bar" aria-hidden="true"></span>
            <span class="bar" aria-hidden="true"></span>
            <span class="bar" aria-hidden="true"></span>
        </button>
        <ul class="nav-menu" id="nav-menu">
            <li class="nav-item">
                <a href="/" class="nav-link" data-page="home">Home</a>
            </li>
            <li class="nav-item">
                <a href="/chi-siamo.html" class="nav-link" data-page="chi-siamo">Chi siamo</a>
            </li>
            <li class="nav-item dropdown">
                <button type="button" class="nav-link dropdown-toggle" data-page="soluzioni" aria-expanded="false" aria-controls="dropdown-soluzioni">Soluzioni <svg class="dropdown-arrow" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><polyline points="6 9 12 15 18 9"/></svg></button>
                <ul class="dropdown-menu" id="dropdown-soluzioni">
                    <li><a href="/consulting.html" class="dropdown-link" data-page="consulting">Consulenza</a></li>
                    <li><a href="/training.html" class="dropdown-link" data-page="training">Formazione</a></li>
                    <li><a href="/products.html" class="dropdown-link" data-page="products">Prodotti</a></li>
                </ul>
            </li>
            <li class="nav-item dropdown">
                <button type="button" class="nav-link dropdown-toggle" data-page="risorse" aria-expanded="false" aria-controls="dropdown-risorse">Risorse <svg class="dropdown-arrow" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><polyline points="6 9 12 15 18 9"/></svg></button>
                <ul class="dropdown-menu" id="dropdown-risorse">
                    <li><a href="/research.html" class="dropdown-link" data-page="research">Guide e articoli</a></li>
                    <li><a href="/corsi-ai-in-pratica.html" class="dropdown-link" data-page="corsi-ai-in-pratica">Videocorsi AI</a></li>
                    <li><a href="/ai-metric-contract.html" class="dropdown-link" data-page="ai-metric-contract">AI Metric Contract</a></li>
                    <li><a href="/ai-outcome-budget.html" class="dropdown-link" data-page="ai-outcome-budget">AI Outcome Budget</a></li>
                    <li><a href="/roi-calculator.html" class="dropdown-link" data-page="roi-calculator">Calcolatore ROI</a></li>
                    <li><a href="/webinar-ai-aziende.html" class="dropdown-link" data-page="webinar-ai-aziende">Webinar AI</a></li>
                    <li><a href="/eventi-ai-aziende/" class="dropdown-link" data-page="eventi">Eventi</a></li>
                </ul>
            </li>
            <li class="nav-item">
                <a href="/contatti.html" class="nav-link" data-page="contatti">Contatti</a>
            </li>
            <li class="nav-item">
                <a href="https://aeo.niuexa.ai" class="nav-link" target="_blank" rel="noopener noreferrer">Piattaforma AEO</a>
            </li>
            <li class="nav-item language-switcher">
                <a href="/en/" class="nav-link" hreflang="en" lang="en">EN · Home</a>
            </li>
            <li class="nav-item">
                <a href="/contatti.html#form-column" class="nav-link nav-call">Richiedi una call</a>
            </li>
        </ul>
    </div>
</nav>
`;

// Footer HTML content
const footerHTML = `
<!-- Footer -->
<footer class="footer">
    <div class="container">
        <div class="footer-content">
            <div class="footer-brand">
                <h2>NIUEXA</h2>
                <p>Consulenza AI per le PMI italiane. Prima misuriamo il processo, poi lo automatizziamo.</p>
            </div>
            <div class="footer-links">
                <div class="footer-column">
                    <h3>Servizi</h3>
                    <ul>
                        <li><a href="/consulting.html">Consulenza AI</a></li>
                        <li><a href="/training.html">Formazione AI</a></li>
                        <li><a href="/products.html">Prodotti AI</a></li>
                    </ul>
                </div>
                <div class="footer-column">
                    <h3>Risorse</h3>
                    <ul>
                        <li><a href="/research.html">Guide e articoli</a></li>
                        <li><a href="/corsi-ai-in-pratica.html">Videocorsi AI</a></li>
                        <li><a href="/ai-metric-contract.html">AI Metric Contract</a></li>
                        <li><a href="/ai-outcome-budget.html">AI Outcome Budget</a></li>
                        <li><a href="/roi-calculator.html">Calcolatore ROI</a></li>
                        <li><a href="/webinar-ai-aziende.html">Webinar AI</a></li>
                        <li><a href="/eventi-ai-aziende/">Eventi</a></li>
                    </ul>
                </div>
                <div class="footer-column">
                    <h3>Azienda</h3>
                    <ul>
                        <li><a href="/chi-siamo.html">Chi Siamo</a></li>
                        <li><a href="/riconoscimenti.html">Riconoscimenti</a></li>
                        <li><a href="/rassegna-stampa.html">Rassegna stampa</a></li>
                        <li><a href="/contatti.html">Contatti</a></li>
                        <li><a href="/ufficio-milano.html">Ufficio di Milano</a></li>
                        <li><a href="/sede-torino.html">Sede di Torino</a></li>
                        <li><a href="/#contact">Raccontaci la tua esigenza</a></li>
                    </ul>
                </div>
                <div class="footer-column">
                    <h3>Social</h3>
                    <ul>
                        <li><a href="https://linkedin.com/company/niuexa" target="_blank" rel="noopener noreferrer">LinkedIn</a></li>
                        <li><a href="https://www.youtube.com/@NiuexaChampion" target="_blank" rel="noopener noreferrer">YouTube</a></li>
                        <li><a href="https://www.instagram.com/niuexa.ai/" target="_blank" rel="noopener noreferrer">Instagram</a></li>
                    </ul>
                </div>
                <div class="footer-column">
                    <h3>Legale</h3>
                    <ul>
                        <li><a href="/privacy-policy.html">Privacy Policy</a></li>
                        <li><a href="/cookie-policy.html">Cookie Policy</a></li>
                        <li><a href="/terms-of-service.html">Termini di Servizio</a></li>
                    </ul>
                </div>
            </div>
        </div>
        <div class="footer-bottom">
            <div class="footer-bottom-content">
                <p class="footer-copyright">&copy; 2024-2026 Niuexa. Tutti i diritti riservati.</p>
                <p class="footer-company">NIUEXA S.R.L. · P.IVA e C.F. 13489560014 · REA TO-1366737 · Startup innovativa dal 4 settembre 2026<br>Sede legale: Via Vittorio Andreis 18, 10152 Torino · Ufficio: Via Rutilia 10, 20141 Milano</p>
            </div>
        </div>
    </div>
</footer>
`;

// Function to load HTML includes
function loadIncludes() {
    // Load navigation with loading state - support both placeholder IDs
    const navPlaceholder = document.getElementById('nav-placeholder') || document.getElementById('navigation-placeholder');
    // Both markup blocks are static strings in this file, so there is nothing
    // to wait for. The old setTimeout(100)/setTimeout(50) only delayed paint
    // and made the swap from the loading box visible as a layout jump.
    if (navPlaceholder && navPlaceholder.getAttribute('data-niuexa-include-ready') !== 'navigation') {
        try {
            // The published package already contains these same template literals.
            // Keep those nodes; only local source previews need the fallback injection.
            if (navPlaceholder.getAttribute('data-niuexa-static-include') !== 'navigation') {
                navPlaceholder.innerHTML = navigationHTML;
                setPreviewLanguageLink();
            }
            setActiveNavItem();
            initNavigationFunctionality();
            navPlaceholder.setAttribute('data-niuexa-include-ready', 'navigation');
        } catch (error) {
            console.error('Failed to load navigation:', error);
            // Keep the static directory and language link usable if initialization fails.
            navPlaceholder.removeAttribute('data-niuexa-include-ready');
        }
    }

    const footerPlaceholder = document.getElementById('footer-placeholder');
    if (footerPlaceholder && footerPlaceholder.getAttribute('data-niuexa-include-ready') !== 'footer') {
        try {
            if (footerPlaceholder.getAttribute('data-niuexa-static-include') !== 'footer') footerPlaceholder.innerHTML = footerHTML;
            footerPlaceholder.setAttribute('data-niuexa-include-ready', 'footer');
        } catch (error) {
            console.error('Failed to load footer:', error);
            footerPlaceholder.innerHTML = '<div class="error-placeholder">Footer failed to load.</div>';
        }
    }
}

// Published pages already receive this destination from build/render-includes.mjs.
// Keep unbuilt previews consistent without depending on the preview server's origin.
function setPreviewLanguageLink() {
    const link = document.querySelector('.language-switcher a');
    if (!link) return;
    const alternate = document.querySelector('head link[rel~="alternate"][hreflang="' + link.hreflang + '"]');
    const href = alternate && alternate.getAttribute('href');
    if (!href) return;
    let url;
    try { url = new URL(href, 'https://niuexa.ai' + window.location.pathname); } catch { return; }
    if (url.origin !== 'https://niuexa.ai' || url.protocol !== 'https:' || url.pathname.startsWith('//')) return;
    link.href = url.pathname;
    link.textContent = link.hreflang.toUpperCase();
}

// Both navigation levels are disclosures. CSS removes closed lists from the
// layout and tab sequence, including before the script has initialized.
function initNavigationFunctionality() {
    const hamburger = document.querySelector('.hamburger');
    const navMenu = document.querySelector('.nav-menu');
    if (!hamburger || !navMenu) return;
    const mobile = window.matchMedia('(max-width: 1080px)');
    const dropdowns = navMenu.querySelectorAll('.nav-item.dropdown');

    function setDropdown(dropdown, open) {
        const toggle = dropdown.querySelector('.dropdown-toggle');
        if (toggle.getAttribute('aria-expanded') !== String(open)) toggle.setAttribute('aria-expanded', String(open));
    }

    function closeDropdowns(except) {
        dropdowns.forEach(dropdown => {
            if (dropdown !== except) setDropdown(dropdown, false);
        });
    }

    function setMenu(open) {
        closeDropdowns();
        if (navMenu.classList.contains('active') === open) return;
        hamburger.classList.toggle('active', open);
        hamburger.setAttribute('aria-expanded', String(open));
        navMenu.classList.toggle('active', open);
        if (open) navMenu.querySelector('a').focus();
    }

    hamburger.addEventListener('click', () => setMenu(!navMenu.classList.contains('active')));
    dropdowns.forEach(dropdown => {
        const toggle = dropdown.querySelector('.dropdown-toggle');
        toggle.addEventListener('click', () => {
            closeDropdowns(dropdown);
            setDropdown(dropdown, toggle.getAttribute('aria-expanded') !== 'true');
        });
        dropdown.addEventListener('keydown', event => {
            if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
                event.stopPropagation();
                setDropdown(dropdown, false);
                toggle.focus();
            }
        });
        dropdown.addEventListener('focusout', event => {
            if (!dropdown.contains(event.relatedTarget)) setDropdown(dropdown, false);
        });
    });

    document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && navMenu.classList.contains('active')) {
            setMenu(false);
            hamburger.focus();
        }
    });
    // This is a non-modal disclosure. Tab can continue into the page.
    function closeOutside(event) {
        if (!navMenu.contains(event.target) && !hamburger.contains(event.target)) setMenu(false);
    }
    document.addEventListener('focusin', closeOutside);
    document.addEventListener('click', closeOutside);
    navMenu.querySelectorAll('a').forEach(link => link.addEventListener('click', () => setMenu(false)));

    function handleBreakpoint(event) {
        const focusInMenu = navMenu.contains(document.activeElement);
        const focusOnButton = hamburger === document.activeElement;
        setMenu(false);
        if (event.matches && focusInMenu) hamburger.focus();
        if (!event.matches && focusOnButton) navMenu.querySelector('a').focus();
    }
    if (mobile.addEventListener) mobile.addEventListener('change', handleBreakpoint);
    else if (mobile.addListener) mobile.addListener(handleBreakpoint);
}

// Highlight only actual destinations. A section heading in an article must
// never switch the active item back to Home when a reader scrolls.
function setActiveNavItem() {
    const path = window.location.pathname.replace(/\/index\.html$/, '/');
    document.querySelectorAll('.nav-link[data-page], .dropdown-link[data-page]').forEach(link => {
        if (link.getAttribute('href') !== path) return;
        link.setAttribute('aria-current', 'page');
        const parent = link.closest('.nav-item.dropdown');
        if (parent) parent.querySelector('.dropdown-toggle').classList.add('current-section');
    });
}

// Reveal-on-scroll animations.
// Sets `js-animations` on <html> so the CSS opt-in fade rules apply, then
// observes cards and reveals them as they enter the viewport. A safety
// timer forces any still-hidden card visible after 2.5s so a flaky observer
// or hidden parent (e.g. tab content) can never strand content invisible.
function initRevealAnimations() {
    document.documentElement.classList.add('js-animations');

    const selector = '.service-card, .program-card, .product-card, .use-case, .stat';
    const targets = document.querySelectorAll(selector);
    if (!targets.length) return;

    if ('IntersectionObserver' in window) {
        const observer = new IntersectionObserver(function(entries) {
            entries.forEach(function(entry) {
                if (entry.isIntersecting) {
                    entry.target.classList.add('animate-in');
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.05, rootMargin: '0px 0px -40px 0px' });

        targets.forEach(function(el) { observer.observe(el); });
    } else {
        targets.forEach(function(el) { el.classList.add('animate-in'); });
    }

    // Fail-safe: never leave cards stuck invisible.
    setTimeout(function() {
        document.querySelectorAll(selector).forEach(function(el) {
            if (!el.classList.contains('animate-in')) {
                el.classList.add('animate-in');
            }
        });
    }, 2500);
}

// Load includes when DOM is ready
document.addEventListener('DOMContentLoaded', function() {
    loadIncludes();
    initRevealAnimations();
    makeScrollRegionsFocusable();
});

var SCROLL_REGION_LABELS = { code: 'Blocco di codice scorrevole', table: 'Tabella scorrevole', block: 'Contenuto scorrevole' };

// Horizontally scrollable code blocks and wide tables are reachable with a
// mouse or a finger but not with a keyboard, which fails WCAG 2.1.1. Whether
// an element actually scrolls depends on the viewport, so this is decided at
// runtime and re-checked on resize rather than hard-coded into the markup.
function makeScrollRegionsFocusable() {
    var scrollRegionCounts = {};
    var candidates = document.querySelectorAll(
        'pre, table, figure, [class*="table-wrapper"], [class*="-scroll"], [class*="scroll-"]');
    Array.prototype.forEach.call(candidates, function (el) {
        // A table inside a scrolling wrapper is not itself the scroller.
        var scroller = el;
        var style = window.getComputedStyle(scroller);
        var scrolls = /(auto|scroll)/.test(style.overflowX) && scroller.scrollWidth > scroller.clientWidth + 1;

        if (scrolls) {
            if (!scroller.hasAttribute('tabindex')) scroller.setAttribute('tabindex', '0');
            // <figure> restricts which roles may override its implicit one, so
            // it gets focus and a name without a role; tabindex alone is what
            // WCAG 2.1.1 actually needs here.
            if (!scroller.hasAttribute('role') && scroller.tagName !== 'FIGURE') {
                scroller.setAttribute('role', 'region');
            }
            if (!scroller.hasAttribute('aria-label')) {
                // Landmarks of the same role must have distinct names, so the
                // label is numbered — a page with six scrollable code blocks
                // would otherwise expose six identically-named regions.
                var kind = scroller.tagName === 'PRE' ? 'code'
                    : (scroller.tagName === 'TABLE' || scroller.querySelector('table')) ? 'table'
                    : 'block';
                scrollRegionCounts[kind] = (scrollRegionCounts[kind] || 0) + 1;
                scroller.setAttribute('aria-label',
                    SCROLL_REGION_LABELS[kind] + ' ' + scrollRegionCounts[kind]);
            }
        } else if (scroller.getAttribute('data-scroll-region') === 'auto') {
            scroller.removeAttribute('tabindex');
            scroller.removeAttribute('role');
            scroller.removeAttribute('aria-label');
        }
        if (scrolls) scroller.setAttribute('data-scroll-region', 'auto');
    });
}

var scrollRegionTimer;
window.addEventListener('resize', function () {
    clearTimeout(scrollRegionTimer);
    scrollRegionTimer = setTimeout(makeScrollRegionsFocusable, 200);
});
