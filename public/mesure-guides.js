/* Même décision adulte que dans l'application. Aucun profil ni contenu saisi. */
(() => {
  const panel = document.getElementById('mesure-guides');
  if (!panel || window.__guidesLoaded) return;
  window.__guidesLoaded = true;
  const id = 'G-0XBCSQCE21';
  const adult = 'adultAnalyticsConsentV1';
  const choice = 'cookieConsent';
  const params = new URLSearchParams(location.search);
  if (!['www.audeladesdys.fr','audeladesdys.fr'].includes(location.hostname) ||
      params.has('session_id')) return;
  const check = panel.querySelector('input');
  const yes = panel.querySelector('[data-accept]');
  const no = panel.querySelector('[data-refuse]');
  const status = panel.querySelector('[role=status]');
  let started = false;
  function allowed() {
    try {
      return sessionStorage.getItem('qaAnalyticsSession') !== '1' &&
        localStorage.getItem(adult) === 'confirmed' &&
        ['accepted','analytics-granted'].includes(localStorage.getItem(choice));
    } catch { return false; }
  }
  function tag() { (window.dataLayer = window.dataLayer || []).push(arguments); }
  const context = {page_location:location.origin + location.pathname, page_referrer:''};
  try {
    const ref = new URL(document.referrer);
    if (/^https?:$/.test(ref.protocol)) context.page_referrer = ref.origin + '/';
  } catch { /* Accès direct */ }
  function send(name) {
    if (started && !window['ga-disable-'+id] && allowed()) tag('event',name,{...context});
  }
  function sync() {
    const ok = allowed();
    check.checked = ok;
    yes.disabled = !ok;
    status.textContent = ok ? 'Mesure autorisée.' : 'Mesure inactive.';
    window['ga-disable-'+id] = !ok;
    if (!ok) {
      if (started) tag('consent','update',{analytics_storage:'denied'});
      return;
    }
    const consent = {analytics_storage:'granted',ad_storage:'denied',
      ad_user_data:'denied',ad_personalization:'denied'};
    tag('consent',started?'update':'default',consent);
    if (started) return;
    started = true;
    tag('js',new Date());
    tag('config',id,{...context,send_page_view:false,allow_google_signals:false,
      allow_ad_personalization_signals:false});
    send('page_view');
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id='+id;
    document.head.appendChild(script);
  }
  function save(grant) {
    if (grant && !check.checked) return;
    try {
      if (grant) {
        localStorage.setItem(adult,'confirmed');
        localStorage.setItem(choice,'analytics-granted');
      } else {
        localStorage.setItem(choice,'refused');
        localStorage.removeItem(adult);
        localStorage.removeItem('commercialTrialMetricsV1');
        sessionStorage.removeItem('addysMeasuredCheckout');
        window['ga-disable-'+id] = true;
        for (const pair of document.cookie.split(';')) {
          const key = pair.trim().split('=')[0];
          if (/^_ga(?:_\w+)?$/.test(key)) {
            for (const domain of ['','; Domain=audeladesdys.fr','; Domain='+location.hostname])
              document.cookie = key+'=; Max-Age=0; Path=/; SameSite=Lax'+domain;
          }
        }
      }
      sync();
    } catch {
      window['ga-disable-'+id] = true;
      status.textContent = 'Préférence non enregistrée. Mesure inactive.';
    }
  }
  try {
    if (params.get('qa')==='1' || params.get('audit')==='1') sessionStorage.setItem('qaAnalyticsSession','1');
    else if (params.get('qa')==='0') sessionStorage.removeItem('qaAnalyticsSession');
    if (sessionStorage.getItem('qaAnalyticsSession')==='1') return;
    panel.hidden = false;
    panel.open = !localStorage.getItem(choice);
    sync();
  } catch { return; }
  check.addEventListener('change',()=>{yes.disabled=!check.checked;});
  yes.addEventListener('click',()=>save(true));
  no.addEventListener('click',()=>save(false));
  window.addEventListener('storage',e=>{if (!e.key || [adult,choice].includes(e.key)) sync();});
  window.addEventListener('pageshow',e=>{if(e.persisted)sync();});
  document.addEventListener('click',e=>{
    const a=e.target.closest('a[href]');
    if (!a || e.defaultPrevented) return;
    const href=a.getAttribute('href');
    if (href==='/#root') send('article_to_app');
    if (href==='/') send('article_to_home');
    if (/^\/fiches-dyslexie\/[a-z0-9-]+\.pdf$/.test(href)) send('resource_pdf_click');
  });
})();
