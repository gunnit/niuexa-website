// GDPR Cookie Banner Implementation
const COOKIE_CONSENT_VERSION = '3.0';
const COOKIE_BANNER_STRINGS = {
    it: {
        privacyHref: '/privacy-policy.html',
        title: '🍪 Utilizziamo i Cookie',
        intro: 'Usiamo cookie necessari. Con il tuo consenso usiamo anche cookie di marketing e analitici, incluse le registrazioni delle sessioni con Microsoft Clarity.',
        privacyLink: 'Informativa sulla privacy',
        acceptAll: 'Accetta Tutti',
        rejectAll: 'Solo Necessari',
        customize: 'Personalizza',
        manageTitle: 'Gestisci le tue preferenze sui cookie',
        necessaryLabel: 'Cookie Necessari (Obbligatori)',
        necessaryDesc: 'Questi cookie sono essenziali per il funzionamento del sito web e non possono essere disabilitati.',
        analyticsLabel: 'Cookie Analitici',
        analyticsDesc: 'Google Analytics misura le visite. Microsoft Clarity registra clic e scorrimenti per creare mappe di calore e ricostruire le sessioni. Il testo digitato nei moduli viene oscurato.',
        marketingLabel: 'Cookie Marketing',
        marketingDesc: 'Consentono di misurare campagne e conversioni LinkedIn e pubblicitarie. Si attivano solo con il tuo consenso.',
        save: 'Salva Preferenze',
        back: 'Indietro'
    },
    en: {
        privacyHref: '/en/privacy-policy.html',
        title: '🍪 We Use Cookies',
        intro: 'We use necessary cookies. With your consent, we also use marketing and analytics cookies, including Microsoft Clarity session recordings.',
        privacyLink: 'Privacy policy',
        acceptAll: 'Accept All',
        rejectAll: 'Only Necessary',
        customize: 'Customize',
        manageTitle: 'Manage your cookie preferences',
        necessaryLabel: 'Necessary Cookies (Required)',
        necessaryDesc: 'These cookies are essential for the website to function and cannot be disabled.',
        analyticsLabel: 'Analytics Cookies',
        analyticsDesc: 'Google Analytics measures visits. Microsoft Clarity records clicks and scrolling to create heatmaps and replay visits. Text you type in forms is masked.',
        marketingLabel: 'Marketing Cookies',
        marketingDesc: 'These measure LinkedIn and advertising campaigns and conversions. They activate only with your consent.',
        save: 'Save Preferences',
        back: 'Back'
    }
};

class CookieBanner {
    constructor() {
        this.cookieName = 'niuexa_cookie_consent';
        this.consentData = this.getConsentData();
        this.lang = (document.documentElement.lang || 'it').toLowerCase().startsWith('en') ? 'en' : 'it';
        this.t = COOKIE_BANNER_STRINGS[this.lang];
        this.init();
    }

    init() {
        // Apply denied defaults or the saved choice before notifying tag consumers.
        this.loadAcceptedCookies();
        // Earlier analytics choices did not include session replay. Honour prior refusals.
        if (!this.consentData || (this.consentData.analytics && this.consentData.version !== COOKIE_CONSENT_VERSION)) {
            this.showBanner();
        }
    }

    showBanner() {
        const banner = this.createBannerHTML();
        document.body.appendChild(banner);
        this.attachEventListeners();
        // Pages reserve this height so the notice does not cover focused
        // elements. It goes back to 0px when the notice is dismissed.
        if ('ResizeObserver' in window) {
            new ResizeObserver(() => {
                document.documentElement.style.setProperty('--cookie-banner-height', Math.ceil(banner.getBoundingClientRect().height) + 'px');
            }).observe(banner);
        }
    }

    createBannerHTML() {
        const banner = document.createElement('div');
        banner.id = 'cookie-banner';
        banner.setAttribute('role', 'region');
        banner.setAttribute('aria-labelledby', 'cookie-banner-title');
        const t = this.t;
        banner.innerHTML = `
            <div class="cookie-banner-content">
                <div class="cookie-banner-text">
                    <h2 id="cookie-banner-title">${t.title}</h2>
                    <p>${t.intro} <a href="${t.privacyHref}" target="_blank" rel="noopener noreferrer">${t.privacyLink}</a>.</p>
                </div>
                <div class="cookie-banner-buttons">
                    <button id="cookie-accept-all" class="cookie-btn cookie-btn-primary">
                        ${t.acceptAll}
                    </button>
                    <button id="cookie-reject-all" class="cookie-btn cookie-btn-secondary">
                        ${t.rejectAll}
                    </button>
                    <button id="cookie-customize" class="cookie-btn cookie-btn-text">
                        ${t.customize}
                    </button>
                </div>
            </div>
            <div id="cookie-settings-panel" class="cookie-settings-panel" style="display: none;">
                <h4>${t.manageTitle}</h4>
                <div class="cookie-category">
                    <div class="cookie-category-header">
                        <input type="checkbox" id="necessary-cookies" checked disabled>
                        <label for="necessary-cookies"><strong>${t.necessaryLabel}</strong></label>
                    </div>
                    <p>${t.necessaryDesc}</p>
                </div>
                <div class="cookie-category">
                    <div class="cookie-category-header">
                        <input type="checkbox" id="analytics-cookies">
                        <label for="analytics-cookies"><strong>${t.analyticsLabel}</strong></label>
                    </div>
                    <p>${t.analyticsDesc}</p>
                </div>
                <div class="cookie-category">
                    <div class="cookie-category-header">
                        <input type="checkbox" id="marketing-cookies">
                        <label for="marketing-cookies"><strong>${t.marketingLabel}</strong></label>
                    </div>
                    <p>${t.marketingDesc}</p>
                </div>
                <div class="cookie-settings-buttons">
                    <button id="cookie-save-preferences" class="cookie-btn cookie-btn-primary">
                        ${t.save}
                    </button>
                    <button id="cookie-back" class="cookie-btn cookie-btn-secondary">
                        ${t.back}
                    </button>
                </div>
            </div>
        `;
        return banner;
    }

    attachEventListeners() {
        document.getElementById('cookie-accept-all').addEventListener('click', () => {
            this.acceptAllCookies();
        });

        document.getElementById('cookie-reject-all').addEventListener('click', () => {
            this.acceptOnlyNecessary();
        });

        document.getElementById('cookie-customize').addEventListener('click', () => {
            this.showCustomizePanel();
        });

        document.getElementById('cookie-save-preferences').addEventListener('click', () => {
            this.savePreferences();
        });

        document.getElementById('cookie-back').addEventListener('click', () => {
            this.hideCustomizePanel();
        });
    }

    acceptAllCookies() {
        const consent = {
            necessary: true,
            analytics: true,
            marketing: true,
            timestamp: Date.now(),
            version: COOKIE_CONSENT_VERSION
        };
        this.saveConsent(consent);
        this.loadAcceptedCookies();
        this.hideBanner();
    }

    acceptOnlyNecessary() {
        const consent = {
            necessary: true,
            analytics: false,
            marketing: false,
            timestamp: Date.now(),
            version: COOKIE_CONSENT_VERSION
        };
        this.saveConsent(consent);
        this.loadAcceptedCookies();
        this.hideBanner();
    }

    showCustomizePanel() {
        document.querySelector('.cookie-banner-content').style.display = 'none';
        document.getElementById('cookie-settings-panel').style.display = 'block';
    }

    hideCustomizePanel() {
        document.querySelector('.cookie-banner-content').style.display = 'block';
        document.getElementById('cookie-settings-panel').style.display = 'none';
    }

    savePreferences() {
        const analyticsConsent = document.getElementById('analytics-cookies').checked;
        const marketingConsent = document.getElementById('marketing-cookies').checked;
        const consent = {
            necessary: true,
            analytics: analyticsConsent,
            marketing: marketingConsent,
            timestamp: Date.now(),
            version: COOKIE_CONSENT_VERSION
        };
        this.saveConsent(consent);
        this.loadAcceptedCookies();
        this.hideBanner();
    }

    saveConsent(consent) {
        try {
            localStorage.setItem(this.cookieName, JSON.stringify(consent));
        } catch (e) {
            // The choice still applies to this page when browser storage is unavailable.
        }
        this.consentData = consent;
    }

    getConsentData() {
        try {
            const consent = JSON.parse(localStorage.getItem(this.cookieName) || 'null');
            if (!consent || typeof consent.analytics !== 'boolean' || typeof consent.marketing !== 'boolean') return null;
            return consent;
        } catch (e) {
            return null;
        }
    }

    clearUnconsentedStorage(analyticsGranted, marketingGranted) {
        if (!marketingGranted) {
            try { localStorage.removeItem('niuexa_attribution_v1'); } catch (e) { /* storage unavailable */ }
        }
        if (!analyticsGranted) {
            try {
                sessionStorage.removeItem('_cltk');
                sessionStorage.removeItem('niuexa_pending_lead_v1');
                for (let i = sessionStorage.length - 1; i >= 0; i--) {
                    const key = sessionStorage.key(i);
                    if (key && key.startsWith('niuexa_lead_event_')) sessionStorage.removeItem(key);
                }
            } catch (e) { /* storage unavailable */ }
        }
    }

    loadAcceptedCookies() {
        const analyticsGranted = Boolean(this.consentData && this.consentData.analytics === true);
        const marketingGranted = Boolean(this.consentData && this.consentData.marketing === true);
        this.clearUnconsentedStorage(analyticsGranted, marketingGranted);
        this.updateConsentMode(analyticsGranted, marketingGranted);
        this.updateClarityConsent(this.consentData);
        // Lets scripts that store data only with consent (conversion-tracking.js)
        // apply the choice on this page, without waiting for a reload.
        window.dispatchEvent(new CustomEvent('niuexa:consent', {
            detail: { analytics: analyticsGranted, marketing: marketingGranted }
        }));
        if (marketingGranted) this.loadLinkedInInsightTag();
    }

    // Sync Google Consent Mode with separate analytics and marketing choices.
    // The same choice is pushed to the dataLayer as niuexa_consent_update so
    // that non-Google tags in GTM (HubSpot, Apollo.io) fire only on a trigger
    // bound to that event with consent_marketing === true, never on page load:
    // the cookie and privacy policies list both as marketing tools. It is
    // pushed after the Consent Mode update, so a tag it triggers sees the new state.
    updateConsentMode(analyticsGranted, marketingGranted) {
        if (typeof gtag === 'function') {
            const analyticsState = analyticsGranted ? 'granted' : 'denied';
            const marketingState = marketingGranted ? 'granted' : 'denied';
            gtag('consent', 'update', {
                analytics_storage: analyticsState,
                ad_storage: marketingState,
                ad_user_data: marketingState,
                ad_personalization: marketingState
            });
        }
        window.dataLayer = window.dataLayer || [];
        window.dataLayer.push({
            event: 'niuexa_consent_update',
            consent_analytics: analyticsGranted,
            consent_marketing: marketingGranted
        });
    }

    updateClarityConsent(choice) {
        if (window.location.hostname !== 'niuexa.ai') return;
        const analyticsGranted = choice?.analytics === true && choice.version === COOKIE_CONSENT_VERSION;
        // Clarity can collect cookieless metrics even when denied. Wait for opt-in
        // before adding the script and queue the choice while it downloads.
        if (analyticsGranted && !window.clarity) {
            window.clarity = function () {
                (window.clarity.q = window.clarity.q || []).push(arguments);
            };
            const script = document.createElement('script');
            script.async = true;
            script.src = 'https://www.clarity.ms/tag/zs452p6zhm?ref=bwt';
            document.head.appendChild(script);
            // The cookie policy can be opened in a separate tab. Stop this
            // recording too if consent is withdrawn there, without reloading a form.
            window.addEventListener('storage', event => {
                if (event.key === this.cookieName || event.key === null) this.updateClarityConsent(this.getConsentData());
            });
        }
        if (typeof window.clarity === 'function') {
            window.clarity('consentv2', {
                analytics_Storage: analyticsGranted ? 'granted' : 'denied',
                ad_Storage: analyticsGranted && choice.marketing ? 'granted' : 'denied'
            });
            if (!analyticsGranted) {
                window.clarity('stop');
                try { sessionStorage.removeItem('_cltk'); } catch (e) { /* storage unavailable */ }
            }
        }
    }

    loadLinkedInInsightTag() {
        if (window._linkedin_partner_id === '10532561') return;
        window._linkedin_partner_id = '10532561';
        window._linkedin_data_partner_ids = window._linkedin_data_partner_ids || [];
        if (!window._linkedin_data_partner_ids.includes(window._linkedin_partner_id)) {
            window._linkedin_data_partner_ids.push(window._linkedin_partner_id);
        }
        const script = document.createElement('script');
        script.async = true;
        script.src = 'https://snap.licdn.com/li.lms-analytics/insight.min.js';
        document.head.appendChild(script);
    }


    hideBanner() {
        const banner = document.getElementById('cookie-banner');
        if (banner) {
            banner.style.display = 'none';
        }
    }

    // Public method to revoke consent
    revokeConsent() {
        try { localStorage.removeItem(this.cookieName); } catch (e) { /* storage unavailable */ }
        this.consentData = null;
        this.loadAcceptedCookies();
        // Unload previously started third-party scripts; existing cookies can be
        // removed through browser settings, as explained in the cookie policy.
        window.location.reload();
    }
}

// CSS for Cookie Banner
const cookieBannerCSS = `
#cookie-banner {
    position: fixed;
    max-height: 100vh;
    max-height: 100dvh;
    box-sizing: border-box;
    overflow-y: auto;
    bottom: 0;
    left: 0;
    right: 0;
    background: rgba(52, 58, 64, 0.98);
    backdrop-filter: blur(10px);
    color: var(--white);
    padding: 1.5rem;
    z-index: 9999;
    box-shadow: 0 -4px 20px rgba(0, 0, 0, 0.3);
    border-top: 2px solid var(--primary-blue);
}

.cookie-banner-content {
    max-width: 1200px;
    margin: 0 auto;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 2rem;
}

.cookie-banner-text h2 {
    margin: 0 0 0.5rem 0;
    color: var(--green-on-dark);
    font-size: 1.1rem;
}

.cookie-banner-text p {
    margin: 0;
    font-size: 0.9rem;
    line-height: 1.4;
}

.cookie-banner-text a {
    color: var(--green-on-dark);
    text-decoration: underline;
}

.cookie-banner-buttons {
    display: flex;
    gap: 1rem;
    flex-shrink: 0;
}

.cookie-btn {
    /* WCAG 2.5.5 minimum target size */
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: 44px;
    padding: 0.7rem 1.5rem;
    border: none;
    border-radius: 6px;
    font-weight: 600;
    font-size: 0.9rem;
    cursor: pointer;
    transition: all 0.3s ease;
    white-space: nowrap;
}

.cookie-btn-primary {
    /* Both gradient ends must carry white text: the old #00CC66 end sat at
       2.14:1 and its #009944 hover at 3.72:1. These brand tokens clear AA
       across the whole sweep (--dark-blue 6.01:1, --green-text 5.28:1). */
    background: linear-gradient(135deg, var(--dark-blue), var(--green-text));
    color: var(--white);
}

.cookie-btn-primary:hover {
    background: linear-gradient(135deg, #17518C, #236438);
    transform: translateY(-1px);
}

.cookie-btn-secondary {
    background: transparent;
    color: var(--white);
    border: 2px solid var(--medium-gray);
}

.cookie-btn-secondary:hover {
    background: var(--medium-gray);
    border-color: var(--medium-gray);
}

.cookie-btn-text {
    background: transparent;
    color: var(--green-on-dark);
    text-decoration: underline;
}

.cookie-btn-text:hover {
    color: var(--white);
}

.cookie-settings-panel {
    max-width: 1200px;
    margin: 0 auto;
}

.cookie-settings-panel h4 {
    color: var(--green-on-dark);
    margin-bottom: 1.5rem;
    font-size: 1.1rem;
}

.cookie-category {
    margin-bottom: 1.5rem;
    padding-bottom: 1rem;
    border-bottom: 1px solid var(--medium-gray);
}

.cookie-category:last-of-type {
    border-bottom: none;
}

.cookie-category-header {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    margin-bottom: 0.5rem;
}

.cookie-category-header input[type="checkbox"] {
    width: 18px;
    height: 18px;
    accent-color: var(--primary-blue);
}

.cookie-category-header label {
    color: var(--white);
    font-size: 0.95rem;
}

.cookie-category p {
    margin: 0;
    font-size: 0.85rem;
    color: var(--muted-on-dark);
    line-height: 1.4;
}

.cookie-settings-buttons {
    display: flex;
    gap: 1rem;
    margin-top: 1.5rem;
}

/* Mobile Responsive */
@media (max-width: 768px) {
    .cookie-banner-content {
        flex-direction: column;
        text-align: center;
        gap: 1.5rem;
    }

    .cookie-banner-buttons {
        flex-direction: column;
        width: 100%;
    }

    .cookie-btn {
        width: 100%;
        padding: 0.8rem;
    }

    .cookie-settings-buttons {
        flex-direction: column;
    }
}

@media (max-width: 480px) {
    #cookie-banner {
        padding: 1rem;
    }

    .cookie-banner-text h2 {
        font-size: 1rem;
    }

    .cookie-banner-text p {
        font-size: 0.85rem;
    }
}
`;

// Inject CSS
const style = document.createElement('style');
style.textContent = cookieBannerCSS;
document.head.appendChild(style);

// Initialize Cookie Banner when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    window.cookieBanner = new CookieBanner();
});

// Global function to revoke consent
window.revokeCookieConsent = function() {
    if (window.cookieBanner) {
        window.cookieBanner.revokeConsent();
    }
};
