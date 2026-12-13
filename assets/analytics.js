(() => {
  const preference = 'digital-pramik-analytics';
  const button = document.querySelector('[data-analytics-consent]');
  if (!button) return;

  function hasConsent() {
    try {
      return localStorage.getItem(preference) === 'granted';
    } catch {
      return false;
    }
  }

  function startAnalytics() {
    if (document.getElementById('digital-pramik-gtm')) return;

    const dataLayer = window.dataLayer = window.dataLayer || [];
    function gtag() {
      dataLayer.push(arguments);
    }

    gtag('consent', 'default', {
      analytics_storage: 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied'
    });
    gtag('set', 'ads_data_redaction', true);
    gtag('consent', 'update', { analytics_storage: 'granted' });
    dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });

    const script = document.createElement('script');
    script.id = 'digital-pramik-gtm';
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtm.js?id=GTM-5KG5V4VL';
    document.head.append(script);
  }

  function clearAnalyticsCookies() {
    const domains = ['', location.hostname, 'pramikmaharjan.com.np'];
    for (const cookie of document.cookie.split(';')) {
      const name = cookie.trim().split('=')[0];
      if (name !== '_ga' && name !== '_ga_HJ3076P70G') continue;

      for (const domain of domains) {
        const scope = domain ? '; Domain=' + domain : '';
        document.cookie = name + '=; Max-Age=0; Path=/' + scope;
      }
    }
  }

  function applyConsent() {
    const granted = hasConsent();
    button.textContent = granted ? 'Turn off Google Analytics' : 'Allow Google Analytics';
    if (granted) {
      startAnalytics();
    } else if (document.getElementById('digital-pramik-gtm')) {
      clearAnalyticsCookies();
      location.reload();
    }
  }

  button.addEventListener('click', () => {
    try {
      localStorage.setItem(preference, hasConsent() ? 'denied' : 'granted');
    } catch {
      button.textContent = 'Google Analytics is off';
      button.disabled = true;
      return;
    }
    applyConsent();
  });

  window.addEventListener('storage', (event) => {
    if (event.key === preference || event.key === null) applyConsent();
  });
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) applyConsent();
  });

  applyConsent();
  button.hidden = false;
})();
