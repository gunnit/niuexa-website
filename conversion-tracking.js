// Niuexa conversion tracking and UTM standardization
// - Captures UTM parameters into Web3Forms hidden fields
// - Separates form_submit_attempt from acknowledged form_submit / generate_lead
// - Correlates native provider redirects with one recent, single-use submission
// - Persists attribution for redirects and thank-you pages, only with marketing consent
//
// Consent is the choice cookie-banner.js saves in localStorage (niuexa_cookie_consent)
// and announces with the 'niuexa:consent' event. The privacy and cookie policies describe
// this behaviour, so keep them in step with it:
// - without marketing consent, nothing is written to localStorage, the Google Ads click IDs
//   (gclid, gbraid, wbraid) never enter form fields, and UTMs and the referrer are used only
//   in memory for the current page;
// - with marketing consent, attribution is stored for at most 90 days after its last update;
// - native thank-you correlation (niuexa_pending_lead_v1) is kept for at most 30 minutes in
//   sessionStorage, only with analytics consent, and holds no contact fields; old dedupe
//   markers are removed on rejection.
(function () {
  'use strict';

  var UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
  var CLICK_ID_KEYS = ['gclid', 'gbraid', 'wbraid'];
  var ATTRIBUTION_KEYS = UTM_KEYS.concat(CLICK_ID_KEYS);
  var DEFAULT_SITE_LABEL = 'niuexa_website_conversion';
  var STORAGE_KEY = 'niuexa_attribution_v1';
  var CONSENT_KEY = 'niuexa_cookie_consent';
  var MAX_AGE_MS = 90 * 24 * 60 * 60 * 1000;
  var PENDING_LEAD_KEY = 'niuexa_pending_lead_v1';
  var CALLBACK_PARAM = 'niuexa_submission';
  var CALLBACK_MAX_AGE = 30 * 60 * 1000;
  var NIUEXA_MEASUREMENT_ID = 'G-8JW0S3PJKM';
  var GTM_CONTAINER_ID = 'GTM-KG9S42S4';
  var LEAD_DELIVERY_TIMEOUT = 1500;
  var submissions = new WeakMap();
  var analyticsIds = {};
  var analyticsIdsRequest = 0;
  var analyticsIdsRequestedAt = 0;
  var ENQUIRY_TYPES = ['free_audit', 'project_enquiry', 'event_registration', 'newsletter', 'resource', 'general_enquiry'];
  var SERVICE_INTERESTS = ['aeo_geo', 'ai_consulting', 'ai_training', 'custom_ai', 'process_automation', 'chatbot', 'marketing_agent', 'sales_agent', 'voice_agent', 'ai_readiness', 'other', 'unspecified'];
  var SELECTED_PLANS = ['free', 'business', 'enterprise', 'unspecified'];

  function nowIso() {
    return new Date().toISOString();
  }

  function safeJsonParse(value) {
    try { return JSON.parse(value || '{}') || {}; } catch (e) { return {}; }
  }

  // No saved choice, or storage that cannot be read, means no consent.
  function hasConsent(purpose) {
    try {
      var consent = safeJsonParse(window.localStorage.getItem(CONSENT_KEY));
      return typeof consent.analytics === 'boolean' && typeof consent.marketing === 'boolean' && consent[purpose] === true;
    } catch (e) {
      return false;
    }
  }

  function forgetAttribution() {
    try { window.localStorage.removeItem(STORAGE_KEY); } catch (e) { /* storage blocked: nothing was stored */ }
  }

  // Stored attribution is read only with marketing consent and while it is younger than
  // 90 days; anything stale or undated is deleted.
  function getStoredAttribution() {
    if (!hasConsent('marketing')) return {};
    var data;
    try { data = safeJsonParse(window.localStorage.getItem(STORAGE_KEY)); } catch (e) { return {}; }
    var updated = Date.parse(data.updated_at);
    var age = Date.now() - updated;
    if (Number.isFinite(updated) && age >= 0 && age < MAX_AGE_MS) return data;
    forgetAttribution();
    return {};
  }

  function saveAttribution(data) {
    if (!hasConsent('marketing')) return;
    // Replace the whole visit. A prior campaign's click IDs must never fill gaps in a new one.
    var visit = Object.assign({}, data, { updated_at: nowIso() });
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(visit)); } catch (e) {
      // Even if the new visit cannot be saved, avoid reusing the old one on the next page.
      forgetAttribution();
    }
  }

  // Page addresses sent with a form must not smuggle a click ID in their query string.
  function withoutClickIds(url) {
    if (!url) return '';
    try {
      var parsed = new URL(url, window.location.href);
      var found = CLICK_ID_KEYS.filter(function (key) { return parsed.searchParams.has(key); });
      if (!found.length) return url;
      found.forEach(function (key) { parsed.searchParams.delete(key); });
      return parsed.href;
    } catch (e) {
      return '';
    }
  }

  function currentTags() {
    var params = new URLSearchParams(window.location.search);
    var data = {};
    ATTRIBUTION_KEYS.forEach(function (key) {
      var value = params.get(key);
      if (value) data[key] = value;
    });
    return Object.keys(data).length ? data : null;
  }

  function captureAttribution() {
    if (!hasConsent('marketing')) {
      // Also removes attribution saved before consent was asked for or after it was withdrawn.
      forgetAttribution();
      return;
    }
    var tags = currentTags();
    if (!tags && getStoredAttribution().landing_page) return;
    var data = tags || {};
    if (document.referrer) data.referrer = document.referrer;
    data.landing_page = window.location.href;
    saveAttribution(data);
  }

  // Without marketing consent this is built in memory from the current address and referrer
  // only (nothing is stored), and it carries no click IDs.
  function attribution() {
    var data = currentTags() || getStoredAttribution();
    data.landing_page = data.landing_page || window.location.href;
    data.current_page = window.location.href;
    data.referrer = data.referrer || document.referrer || '';
    if (!hasConsent('marketing')) {
      CLICK_ID_KEYS.forEach(function (key) { delete data[key]; });
      data.landing_page = withoutClickIds(data.landing_page);
      data.current_page = withoutClickIds(data.current_page);
      data.referrer = withoutClickIds(data.referrer);
    }
    return data;
  }

  function ensureHidden(form, name, value) {
    var field = form.querySelector('[name="' + name + '"]');
    if (!field) {
      field = document.createElement('input');
      field.type = 'hidden';
      field.name = name;
      form.appendChild(field);
    }
    if (value !== undefined && value !== null && String(value) !== '') field.value = String(value);
    return field;
  }

  function formName(form) {
    return form.dataset.formLabel || form.getAttribute('aria-label') || form.id || form.getAttribute('name') || form.querySelector('[name="formSource"]')?.value || form.className || 'website_form';
  }

  // Two offers share the word "readiness": the AI Readiness Assessment (consulting) and the
  // AEO Analyzer sold on consulenza-aeo-geo.html. Match exact paths and label prefixes, never a
  // substring, so neither offer's forms or thank-you page are counted as the other's.
  var OFFERS = [
    {
      campaign: 'aeo_analyzer_2026', formName: 'AEO Analyzer',
      thankYou: 'https://niuexa.ai/thank-you-ai-readiness.html',
      paths: ['/consulenza-aeo-geo.html', '/en/ai-readiness-tool.html', '/thank-you-ai-readiness.html'],
      labels: ['aeo analyzer', 'ai readiness tool']
    },
    {
      campaign: 'ai_readiness_pmi_2026', formName: 'AI Readiness Assessment',
      thankYou: 'https://niuexa.ai/thank-you-ai-readiness-assessment.html',
      paths: ['/ai-readiness-assessment.html', '/ai-readiness-assessment-lp.html', '/thank-you-ai-readiness-assessment.html'],
      labels: ['ai readiness assessment']
    }
  ];

  function offerFor(label) {
    var path = window.location.pathname;
    label = (label || '').toLowerCase();
    for (var i = 0; i < OFFERS.length; i++) {
      var offer = OFFERS[i];
      if (offer.paths.indexOf(path) !== -1) return offer;
      for (var j = 0; j < offer.labels.length; j++) {
        if (label.indexOf(offer.labels[j]) === 0) return offer;
      }
    }
    return null;
  }

  function siteLabel(form) {
    var name = formName(form).toLowerCase();
    var offer = offerFor(name);
    if (offer) return offer.campaign;
    if (name.indexOf('newsletter') !== -1) return 'newsletter_growth_2026';
    if (window.location.pathname.indexOf('/books/') !== -1) return 'book_lead_magnet_2026';
    return DEFAULT_SITE_LABEL;
  }

  // The provider still expects its legacy campaign field. Analytics labels describe
  // the site action independently, and only a supplied UTM can set a campaign.
  function eventAttribution(label, campaign) {
    var fields = { site_label: label };
    if (typeof campaign === 'string' && campaign.trim()) fields.campaign = campaign.trim();
    return fields;
  }

  function inferRedirect(form) {
    if (form.querySelector('[name="redirect"]')) return null;
    var offer = offerFor(formName(form));
    return offer ? offer.thankYou : 'https://niuexa.ai/thank-you-page.html';
  }

  function leadContext(form) {
    var name = formName(form).toLowerCase();
    var offer = offerFor(name);
    var label = siteLabel(form);
    var type = form.dataset.enquiryType;
    if (ENQUIRY_TYPES.indexOf(type) === -1) {
      type = label === 'newsletter_growth_2026' ? 'newsletter'
        : label === 'book_lead_magnet_2026' ? 'resource'
          : offer && offer.campaign === 'aeo_analyzer_2026' ? 'free_audit'
            : offer ? 'project_enquiry' : 'general_enquiry';
    }
    var service = form.dataset.serviceInterest;
    var field = form.querySelector('[name="service"]');
    var services = { consulenza: 'ai_consulting', consulting: 'ai_consulting', development: 'custom_ai', automation: 'process_automation', analysis: 'other', analytics: 'other', other: 'other', 'aeo-enterprise': 'aeo_geo', formazione: 'ai_training', training: 'ai_training', sviluppo: 'custom_ai', automazione: 'process_automation', chatbot: 'chatbot', aeo: 'aeo_geo', analisi: 'other', altro: 'other', 'agente-vendite': 'sales_agent', 'agente-marketing': 'marketing_agent', 'agente-vocale': 'voice_agent', 'sales-agent': 'sales_agent', 'marketing-agent': 'marketing_agent', 'voice-agent': 'voice_agent' };
    // The visitor's explicit choice takes precedence over the landing-page topic.
    if (field && field.value) service = services[field.value] || 'unspecified';
    if (SERVICE_INTERESTS.indexOf(service) === -1) service = offer
      ? (offer.campaign === 'aeo_analyzer_2026' ? 'aeo_geo' : 'ai_readiness') : 'unspecified';
    var plan = form.dataset.selectedPlan;
    if (SELECTED_PLANS.indexOf(plan) === -1) plan = type === 'free_audit' ? 'free' : 'unspecified';
    return { enquiry_type: type, service_interest: service, selected_plan: plan };
  }

  function isWeb3Form(form) {
    try {
      var provider = new URL(form.action, window.location.href);
      return provider.origin === 'https://api.web3forms.com' && provider.pathname === '/submit';
    } catch (e) { return false; }
  }

  // Anonymous identifiers belong only to the private provider/CRM transport.
  // No cookies are parsed and no form submission ever waits for these callbacks.
  function populatePrivateMeasurement(form, submittedAt) {
    if (!isWeb3Form(form)) return;
    var granted = hasConsent('analytics');
    ensureHidden(form, 'analytics_consent').value = granted ? 'granted' : 'denied';
    ensureHidden(form, 'ga_client_id').value = granted ? (analyticsIds.client_id || '') : '';
    ensureHidden(form, 'ga_session_id').value = granted ? (analyticsIds.session_id || '') : '';
    if (submittedAt) ensureHidden(form, 'consent_at').value = submittedAt;
  }

  function requestAnalyticsIds() {
    if (!hasConsent('analytics')) {
      analyticsIds = {};
      analyticsIdsRequest++;
      analyticsIdsRequestedAt = 0;
      return;
    }
    if (typeof window.gtag !== 'function') return;
    if (analyticsIdsRequestedAt && Date.now() - analyticsIdsRequestedAt < 1500) return;
    if (analyticsIds.client_id && analyticsIds.session_id) return;
    var request = ++analyticsIdsRequest;
    var requestedAt = analyticsIdsRequestedAt = Date.now();
    ['client_id', 'session_id'].forEach(function (field) {
      try {
        window.gtag('get', NIUEXA_MEASUREMENT_ID, field, function (value) {
          if (request !== analyticsIdsRequest || !hasConsent('analytics') || Date.now() - requestedAt > 1500) return;
          value = String(value || '');
          if (!(field === 'client_id' ? /^\d+\.\d+$/ : /^\d+$/).test(value) || value.length > 128) return;
          analyticsIds[field] = value;
          document.querySelectorAll('form[data-niuexa-tracking-bound="1"]').forEach(function (form) {
            // Do not change an already-sent payload or its consent snapshot.
            if (form.dataset.niuexaSubmitting !== '1') populatePrivateMeasurement(form);
          });
        });
      } catch (e) { /* blocked Google tag must never disable a provider submission */ }
    });
  }

  function populateForm(form) {
    var data = attribution();
    var marketing = hasConsent('marketing');
    UTM_KEYS.forEach(function (key) {
      ensureHidden(form, key).value = data[key] || '';
    });
    CLICK_ID_KEYS.forEach(function (key) {
      if (marketing) {
        ensureHidden(form, key).value = data[key] || '';
        return;
      }
      var field = form.querySelector('[name="' + key + '"]');
      if (field) field.remove();
    });
    ensureHidden(form, 'landing_page', data.landing_page);
    ensureHidden(form, 'current_page', data.current_page);
    ensureHidden(form, 'referrer', data.referrer || '');
    ensureHidden(form, 'campaign', data.utm_campaign || siteLabel(form));
    ensureHidden(form, 'form_name', formName(form));
    var context = leadContext(form);
    Object.keys(context).forEach(function (key) { ensureHidden(form, key, context[key]); });
    if (isWeb3Form(form)) {
      requestAnalyticsIds();
      populatePrivateMeasurement(form);
    }
    if (!form.querySelector('[name="from_name"]')) ensureHidden(form, 'from_name', 'Niuexa Website');
    if (!form.querySelector('[name="subject"]')) ensureHidden(form, 'subject', 'Nuova richiesta dal sito Niuexa');
    var redirect = inferRedirect(form);
    if (redirect) ensureHidden(form, 'redirect', redirect);
  }

  function track(eventName, props, callbacks) {
    props = props || {};
    callbacks = callbacks || {};
    var data = Object.assign({
      event: eventName,
      page_path: window.location.pathname,
      page_location: window.location.href
    }, props);
    if (!hasConsent('marketing')) {
      CLICK_ID_KEYS.forEach(function (key) { delete data[key]; });
      ['page_location', 'page_referrer', 'cta_url', 'landing_page', 'current_page', 'referrer'].forEach(function (key) {
        if (data[key]) data[key] = withoutClickIds(data[key]);
      });
    }
    try {
      // Consent defaults and updates remain owned by the consent code.
      window.dataLayer = window.dataLayer || [];
      var layerData = Object.assign({}, data);
      if (callbacks.gtm) {
        layerData.eventCallback = callbacks.gtm;
        layerData.eventTimeout = LEAD_DELIVERY_TIMEOUT;
      }
      window.dataLayer.push(layerData);
      // GTM consumes form_submit here. A second copy via gtag fires the same Ads
      // conversion twice, even when directed to GA4. GA4 gets generate_lead separately.
      if (eventName !== 'form_submit' && typeof window.gtag === 'function') {
        // GTM's Google tag may not join gtag's default group. Route these site
        // analytics events explicitly, independently of the native Ads tag.
        var gtagProps = Object.assign({}, data, { send_to: NIUEXA_MEASUREMENT_ID });
        delete gtagProps.event;
        if (callbacks.google) {
          gtagProps.event_callback = callbacks.google;
          gtagProps.event_timeout = LEAD_DELIVERY_TIMEOUT;
        }
        window.gtag('event', eventName, gtagProps);
      } else if (callbacks.google) {
        callbacks.google();
      }
    } catch (e) {
      // An analytics failure must never turn a received request into a form error.
    }
  }

  function newSubmission(form) {
    var data = attribution();
    var source = typeof data.utm_source === 'string' ? data.utm_source.trim() : '';
    var medium = typeof data.utm_medium === 'string' ? data.utm_medium.trim() : '';
    // attribution() strips click IDs without marketing consent. Use only their presence
    // to fill compatible gaps, never infer organic traffic from missing campaign tags.
    var googleClick = (!source || /^google$/i.test(source)) &&
      (!medium || /^(cpc|ppc|paid[-_ ]?search)$/i.test(medium)) &&
      CLICK_ID_KEYS.some(function (key) {
        var id = data[key];
        return typeof id === 'string' && /^[a-z0-9._~-]+={0,2}$/i.test(id) && !/^(null|undefined)$/i.test(id);
      });
    var submission = Object.assign({
      submission_id: window.crypto && typeof window.crypto.randomUUID === 'function'
        ? window.crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (letter) {
          var random = Math.floor(Math.random() * 16);
          return (letter === 'x' ? random : (random & 3) | 8).toString(16);
        }),
      created_at: Date.now(),
      form_name: formName(form),
      lead_source: source || (googleClick ? 'google' : 'unassigned'),
      lead_medium: medium || (googleClick ? 'cpc' : 'unassigned')
    }, leadContext(form), eventAttribution(siteLabel(form), data.utm_campaign));
    // Only this AJAX offer needs the original address for its GA4 rule. Do not add
    // page URLs to the native forms' persisted callback-correlation records.
    if (form.dataset.niuexaAsyncForm === '1' && submission.form_name === 'AEO Analyzer' &&
        window.location.pathname === '/consulenza-aeo-geo.html') {
      submission.page_location = window.location.href;
      submission.page_path = window.location.pathname;
    }
    return submission;
  }

  function aeoAnalyticsConsent() {
    try {
      var consent = JSON.parse(window.localStorage.getItem('niuexa_cookie_consent') || 'null');
      return consent && consent.analytics === true && typeof consent.marketing === 'boolean' ? consent : null;
    } catch (e) {
      return null;
    }
  }

  // The AEO campaign derives its enquiry key event from this exact provider-confirmed
  // event. Own its delivery here, without a second GTM custom-event forwarding path.
  // Never configure another Google tag/pageview or replay a lead after later consent.
  function deliverAeoLead(props) {
    var consent = aeoAnalyticsConsent();
    if (!consent || typeof window.gtag !== 'function') return Promise.resolve();
    if (!consent.marketing) {
      var page = new URL(props.page_location);
      CLICK_ID_KEYS.forEach(function (key) { page.searchParams.delete(key); });
      props.page_location = page.href;
    }
    return new Promise(function (resolve) {
      var finished = false;
      var timer;
      function finish() {
        if (finished) return;
        finished = true;
        window.clearTimeout(timer);
        resolve();
      }
      // Independent of Google's event_timeout, so blocked analytics never traps a
      // visitor after their enquiry has already been accepted by the provider.
      timer = window.setTimeout(finish, LEAD_DELIVERY_TIMEOUT);
      try {
        window.gtag('event', 'generate_lead', Object.assign({}, props, {
          send_to: NIUEXA_MEASUREMENT_ID,
          event_callback: finish,
          event_timeout: LEAD_DELIVERY_TIMEOUT
        }));
      } catch (e) {
        finish();
      }
    });
  }

  function deliverGenericLead(props) {
    return new Promise(function (resolve) {
      var finished = false;
      var gtmComplete = false;
      var googleComplete = false;
      var timer;
      function finish() {
        if (finished) return;
        finished = true;
        window.clearTimeout(timer);
        resolve();
      }
      function checkComplete() {
        if (gtmComplete && googleComplete) finish();
      }
      // The Ads tag consumes form_submit in GTM; GA4 owns generate_lead through
      // gtag. Give both time to process before AJAX handlers leave this page.
      timer = window.setTimeout(finish, LEAD_DELIVERY_TIMEOUT);
      track('form_submit', props, { gtm: function (containerId) {
        if (containerId !== GTM_CONTAINER_ID) return;
        gtmComplete = true;
        checkComplete();
      } });
      track('generate_lead', props, { google: function () {
        googleComplete = true;
        checkComplete();
      } });
    });
  }

  function emitSuccess(submission, method, details) {
    if (submission.confirmed) return submission.delivery;
    submission.confirmed = true;
    var props = Object.assign({
      submission_id: submission.submission_id,
      form_name: submission.form_name,
      lead_source: submission.lead_source,
      lead_medium: submission.lead_medium,
      submission_status: 'success',
      site_scope: 'niuexa',
      confirmation_method: method
    }, eventAttribution(submission.site_label, submission.campaign));
    // Only the controlled, non-identifying context joins confirmed GA4 events.
    ['enquiry_type', 'service_interest', 'selected_plan'].forEach(function (key) {
      if (submission[key]) props[key] = submission[key];
    });
    if (method === 'provider_response' && submission.form_name === 'AEO Analyzer' &&
        submission.page_path === '/consulenza-aeo-geo.html') {
      props.page_location = submission.page_location;
      props.page_path = submission.page_path;
      submission.delivery = deliverAeoLead(props);
      return submission.delivery;
    }
    if (details) {
      props.event_category = details.event_category;
      props.event_label = details.event_label;
    }
    submission.delivery = deliverGenericLead(props);
    return submission.delivery;
  }

  // Call only after the form handler has checked HTTP success and JSON success:true.
  // AJAX forms report here, before their existing redirect or inline success UI.
  function confirmSubmission(form, details) {
    var submission = submissions.get(form) || newSubmission(form);
    submissions.set(form, submission);
    return emitSuccess(submission, 'provider_response', details);
  }

  function prepareNativeRedirect(form, submission) {
    if (form.dataset.niuexaAsyncForm === '1') return;
    var field = form.querySelector('[name="redirect"]');
    if (!field) return;
    try {
      var target = new URL(field.value, window.location.href);
      if (!hasConsent('analytics')) {
        target.searchParams.delete(CALLBACK_PARAM);
        field.value = target.href;
        return;
      }
      var provider = new URL(form.action, window.location.href);
      if (provider.origin !== 'https://api.web3forms.com' || provider.pathname !== '/submit') return;
      if (target.origin !== window.location.origin || !/^\/(en\/)?thank-you[^/]*\.html$/.test(target.pathname)) return;
      submission.redirect_path = target.pathname;
      // Analytics-only, tab-scoped correlation: no contact fields enter this record.
      window.sessionStorage.setItem(PENDING_LEAD_KEY, JSON.stringify(submission));
      target.searchParams.set(CALLBACK_PARAM, submission.submission_id);
      field.value = target.href;
    } catch (e) {
      // Native POST still works without storage; its uncorrelated return is not a lead.
    }
  }

  function bindFormTracking(form) {
    if (form.dataset.niuexaTrackingBound === '1') return;
    form.dataset.niuexaTrackingBound = '1';
    populateForm(form);
    var started = false;
    var startHandler = function () {
      if (started) return;
      started = true;
      populateForm(form);
      track('form_start', Object.assign({ form_name: formName(form) }, eventAttribution(siteLabel(form), attribution().utm_campaign)));
    };
    form.querySelectorAll('input, select, textarea').forEach(function (el) {
      el.addEventListener('focus', startHandler, { once: true });
      el.addEventListener('input', startHandler, { once: true });
    });
    form.addEventListener('submit', function () {
      // The async handler owns this lock. Ignore repeated clicks while its provider
      // request is pending, preserving the first attempt's correlation token.
      if (form.dataset.niuexaSubmitting === '1') return;
      populateForm(form);
      var submission = newSubmission(form);
      submissions.set(form, submission);
      if (isWeb3Form(form)) {
        ensureHidden(form, 'submission_id', submission.submission_id);
        populatePrivateMeasurement(form, nowIso());
      }
      track('form_submit_attempt', Object.assign({
        form_name: submission.form_name,
        submission_id: submission.submission_id,
        submission_status: 'attempt'
      }, eventAttribution(submission.site_label, submission.campaign)));
      prepareNativeRedirect(form, submission);
    }, true);
  }

  function bindCtaTracking() {
    document.querySelectorAll('a[href], button, [data-track-cta]').forEach(function (el) {
      if (el.dataset && el.dataset.niuexaCtaBound === '1') return;
      var label = (el.getAttribute('data-track-cta') || el.textContent || el.getAttribute('aria-label') || '').trim();
      var href = el.getAttribute('href') || '';
      if (!label && !href) return;
      if (el.dataset) el.dataset.niuexaCtaBound = '1';
      el.addEventListener('click', function () {
        if (el.matches('a[href], [data-track-cta]')) {
          track('cta_click', Object.assign({
            cta_id: el.getAttribute('data-track-cta') || label.slice(0, 80) || href,
            cta_text: label.slice(0, 120),
            cta_url: href
          }, eventAttribution(DEFAULT_SITE_LABEL, attribution().utm_campaign)));
        }
      });
    });
  }

  function trackThankYouPage() {
    var path = window.location.pathname;
    if (!/^\/(en\/)?thank-you[^/]*\.html$/.test(path)) return;
    var callback = new URL(window.location.href);
    var id = callback.searchParams.get(CALLBACK_PARAM);
    if (!id) return;
    callback.searchParams.delete(CALLBACK_PARAM);
    try {
      window.history.replaceState(null, '', callback.href);
    } catch (e) {
      // Removing the non-sensitive correlation ID is only URL hygiene.
    }
    if (!hasConsent('analytics')) return;
    try {
      var pending = safeJsonParse(window.sessionStorage.getItem(PENDING_LEAD_KEY));
      var age = Date.now() - pending.created_at;
      if (!(age >= 0 && age <= CALLBACK_MAX_AGE)) {
        window.sessionStorage.removeItem(PENDING_LEAD_KEY);
        return;
      }
      if (pending.submission_id !== id || pending.redirect_path !== path) return;
      // Consume before emitting; direct visits, reloads, old tokens and other tabs
      // cannot reuse this callback. It is a client correlation, not a signed receipt.
      window.sessionStorage.removeItem(PENDING_LEAD_KEY);
      // A form sent just before deployment may still return with the previous
      // record format. Keep its receipt and separate the old default labels.
      if (!pending.site_label && ([DEFAULT_SITE_LABEL, 'newsletter_growth_2026', 'book_lead_magnet_2026'].includes(pending.campaign) ||
          OFFERS.some(function (offer) { return offer.campaign === pending.campaign; }))) {
        pending.site_label = pending.campaign;
        delete pending.campaign;
      }
      emitSuccess(pending, 'provider_redirect');
    } catch (e) {
      // Fail closed if the callback cannot be consumed safely.
    }
  }

  function clearUnconsentedMeasurement() {
    if (hasConsent('analytics')) return;
    try {
      window.sessionStorage.removeItem(PENDING_LEAD_KEY);
      for (var i = window.sessionStorage.length - 1; i >= 0; i--) {
        var key = window.sessionStorage.key(i);
        if (key && key.indexOf('niuexa_lead_event_') === 0) window.sessionStorage.removeItem(key);
      }
    } catch (e) { /* storage unavailable */ }
  }

  function init() {
    clearUnconsentedMeasurement();
    trackThankYouPage();
    captureAttribution();
    document.querySelectorAll('form[action*="api.web3forms.com/submit"], form.contact-form, form.simple-signup-form, form.ai-readiness-form, form.phase-form').forEach(bindFormTracking);
    bindCtaTracking();
  }

  // A choice made in the banner applies at once: consent stores what this page captured and
  // adds the click IDs to the forms; a refusal deletes stored attribution and removes them.
  window.addEventListener('niuexa:consent', function () {
    analyticsIds = {};
    analyticsIdsRequestedAt = 0;
    analyticsIdsRequest++;
    clearUnconsentedMeasurement();
    captureAttribution();
    document.querySelectorAll('form[data-niuexa-tracking-bound="1"]').forEach(populateForm);
  });

  window.NiuexaTracking = {
    init: init,
    track: track,
    populateForm: populateForm,
    confirmSubmission: confirmSubmission,
    attribution: attribution
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
