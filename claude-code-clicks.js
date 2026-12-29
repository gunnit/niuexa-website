// Count outbound clicks for this book only. Keep the direct Amazon links usable
// without JavaScript, storage, consent or an available Google tag.
(() => {
  if (!['niuexa.ai', 'www.niuexa.ai'].includes(location.hostname)) return;

  function record(event) {
    if (event.defaultPrevented || event.button !== (event.type === 'auxclick' ? 1 : 0)) return;

    const link = event.target.closest?.('a[href]');
    if (!link) return;
    try {
      const url = new URL(link.href);
      const market = /^www\.amazon\.(com|it)$/.exec(url.host)?.[1];
      const asin = /^\/dp\/(B0G5739K5S|B0H7QBVD8Y)\/?$/.exec(url.pathname)?.[1];
      if (url.protocol !== 'https:' || url.username || url.password || !market || !asin) return;

      // Check both for changes in other tabs and for revocation if storage failed.
      const consent = JSON.parse(window.localStorage.getItem('niuexa_cookie_consent'));
      if (consent?.analytics !== true || typeof consent.marketing !== 'boolean' ||
          window.cookieBanner?.consentData?.analytics !== true) return;

      const format = asin === 'B0G5739K5S' ? 'kindle' : 'paperback';
      const store = 'amazon.' + market;
      window.gtag('event', 'claude_code_amazon_click', {
        send_to: 'G-8JW0S3PJKM',
        page_location: location.origin + location.pathname,
        page_referrer: '',
        link_url: url.origin + '/dp/' + asin,
        link_domain: store,
        link_id: 'claude_code_' + format + '_' + market,
        content_group: 'Claude Code Mastery | ' + format + ' | ' + store,
        outbound: true
      });
    } catch {
      // A blocked tag or storage must never interfere with navigation.
    }
  }

  document.addEventListener('click', record);
  document.addEventListener('auxclick', record);
})();
