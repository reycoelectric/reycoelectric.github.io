// Load only on the public site, after a visitor opts in. No noscript beacon.
(() => {
  'use strict';

  if (!['https://www.reycoelectric.com', 'https://reycoelectric.com'].includes(location.origin)) return;

  const pixelId = '3179272768928563';
  const key = 'reyco.meta.v1';
  const root = document.getElementById('meta-preferences');
  if (!root || root.dataset.ready) return;
  root.dataset.ready = 'true';
  const settings = document.getElementById('meta-settings');
  const choice = document.getElementById('meta-choice');
  const decline = document.getElementById('meta-decline');
  const allow = document.getElementById('meta-allow');
  let active = false;

  function readChoice() {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  function showChoice(show) {
    choice.hidden = !show;
    settings.setAttribute('aria-expanded', String(show));
  }

  function start() {
    if (active || navigator.globalPrivacyControl || window.fbq || window._fbq) return;

    // Queue events while Meta's library loads.
    function fbq(...args) {
      if (fbq.callMethod) fbq.callMethod(...args);
      else fbq.queue.push(args);
    }
    window.fbq = window._fbq = fbq;
    fbq.queue = [];
    fbq.push = fbq;
    fbq.loaded = true;
    fbq.version = '2.0';

    fbq('set', 'autoConfig', false, pixelId);
    fbq('init', pixelId);
    fbq('trackSingle', pixelId, 'PageView');
    active = true;
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://connect.facebook.net/en_US/fbevents.js';
    document.head.appendChild(script);
  }

  function apply(value) {
    const blocked = navigator.globalPrivacyControl === true;
    root.hidden = blocked;
    showChoice(!blocked && value !== 'yes' && value !== 'no');
    if (!blocked && value === 'yes') {
      start();
    } else if (active) {
      active = false;
      window.fbq('consent', 'revoke');
      // Unload the library after withdrawal, including in other open tabs.
      location.reload();
    }
  }

  function choose(value) {
    try {
      localStorage.setItem(key, value);
    } catch {
      // Restrict the choice to this page when storage is unavailable.
    }
    apply(value);
  }

  settings.addEventListener('click', () => {
    showChoice(choice.hidden);
    if (!choice.hidden) decline.focus();
  });
  decline.addEventListener('click', () => choose('no'));
  allow.addEventListener('click', () => choose('yes'));
  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) apply(readChoice());
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted) apply(readChoice());
  });

  document.addEventListener('click', event => {
    if (!active || navigator.globalPrivacyControl || event.defaultPrevented) return;
    const link = event.target.closest?.('a[href]');
    if (!link || !['https://jobs.dover.com', 'https://app.dover.com'].includes(link.origin)) return;
    // This records only the handoff. A completed application happens on Dover.
    window.fbq('trackSingleCustom', pixelId, 'DoverClick');
  });

  apply(readChoice());
})();
