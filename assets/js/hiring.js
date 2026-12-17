// GA4 measures intent on Reyco. Only Dover can confirm a submitted application.
(() => {
  'use strict';

  if (!['https://www.reycoelectric.com', 'https://reycoelectric.com'].includes(location.origin)) return;

  // Never send link text, query strings, contact fields or arbitrary data attributes.
  const roles = ['electrical-foreman', 'service-technician', 'electrical-apprentice', 'helper', 'electrical-estimator'];
  const placements = ['home', 'nav', 'footer', 'careers', 'more_jobs', 'field', 'office', 'job_top', 'job_sidebar', 'breadcrumb', 'page_cta'];

  document.addEventListener('click', event => {
    if (event.defaultPrevented || navigator.globalPrivacyControl || typeof window.gtag !== 'function') return;
    const link = event.target.closest?.('a[href][data-hiring-action]');
    if (!link) return;
    const { hiringAction, role, placement } = link.dataset;
    if (!['details', 'apply', 'openings'].includes(hiringAction) || !placements.includes(placement)) return;
    if (hiringAction !== 'openings' && !roles.includes(role)) return;

    window.gtag('event', 'hiring_click', {
      hiring_action: hiringAction,
      job_role: hiringAction === 'openings' ? 'all' : role,
      link_placement: placement
    });
  });
})();
