(() => {
  'use strict';
  const id = 'G-LFZ3VGPBQ4';
  const key = 'mra_analytics_consent_v1';
  const disable = 'ga-disable-' + id;
  if (!['www.michalrebekahart.com','michalrebekahart.com'].includes(location.hostname) ||
      location.protocol !== 'https:' || !/^\/(?:[a-z0-9-]+\/)*$/.test(location.pathname) ||
      /^\/(?:api|admin|account|portal|checkout|wp-admin|wp-json)(?:\/|$)/i.test(location.pathname) ||
      window.__mraAnalyticsConsent) return;
  window.__mraAnalyticsConsent = true;
  window[disable] = true;
  const page = location.origin + location.pathname;
  let referrer = '';
  try { if (/^https?:$/.test(new URL(document.referrer).protocol)) referrer = new URL(document.referrer).origin + '/'; } catch {}
  const denied = {analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'};
  const read = () => {
    try {
      const saved = JSON.parse(localStorage.getItem(key));
      return saved && Date.now() < saved.until && ['allow','reject'].includes(saved.choice) ? saved.choice : null;
    } catch { return null; }
  };
  const remember = choice => {
    try { localStorage.setItem(key, JSON.stringify({choice,until:Date.now()+180*86400000})); } catch {}
  };
  let loaded = false;
  function enable() {
    if (loaded) return;
    loaded = true;
    window[disable] = false;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function(){ window.dataLayer.push(arguments); };
    window.gtag('consent','default',denied);
    window.gtag('consent','update',{...denied,analytics_storage:'granted'});
    window.gtag('set','ads_data_redaction',true);
    window.gtag('set','url_passthrough',false);
    window.gtag('set',{page_location:page,page_referrer:referrer});
    window.gtag('js',new Date());
    window.gtag('config',id,{
      send_page_view:false,
      allow_google_signals:false,
      allow_ad_personalization_signals:false,
      page_location:page,page_referrer:referrer,
      cookie_expires:15552000
    });
    window.gtag('event','page_view',{send_to:id,page_location:page,page_referrer:referrer});
    const tag = document.createElement('script');
    tag.async = true;
    tag.referrerPolicy = 'no-referrer';
    tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    document.head.append(tag);
  }
  function eraseCookies() {
    document.cookie.split(';').map(c=>c.split('=')[0].trim()).filter(n=>n==='_ga'||n.startsWith('_ga_')).forEach(n=>{
      for(const domain of ['','; Domain='+location.hostname,'; Domain=michalrebekahart.com']) {
        document.cookie=n+'=; Max-Age=0; Path=/; SameSite=Lax; Secure'+domain;
      }
    });
  }
  const css = document.createElement('style');
  css.textContent = '#mra-analytics-panel[hidden]{display:none!important}#mra-analytics-panel{position:fixed;z-index:100000;bottom:12px;left:12px;right:12px;max-width:520px;padding:18px 20px;margin:auto;background:#f7f5f3;color:#263d39;border:1px solid #78958f;box-shadow:0 5px 22px #233e3b24;border-radius:6px;font:15px/1.5 Inter,Arial,sans-serif;max-height:calc(100vh - 24px);overflow:auto}#mra-analytics-panel h2{font:600 19px/1.3 Inter,Arial,sans-serif;margin:0 0 8px;color:inherit}#mra-analytics-panel p{margin:0 0 12px;color:inherit}#mra-analytics-panel a{color:#284a46;text-decoration:underline}#mra-analytics-panel .mra-analytics-actions{display:flex;gap:10px;flex-wrap:wrap}#mra-analytics-panel button{flex:1;padding:10px 12px;min-height:44px;background:#fff;color:#284a46;border:1px solid #486f6d;border-radius:3px;font:600 14px Inter,Arial,sans-serif;cursor:pointer}#mra-analytics-panel button:focus-visible,[data-mra-cookie-settings]:focus-visible{outline:3px solid #486f6d;outline-offset:3px}[data-mra-cookie-settings]{background:none!important;border:0!important;color:inherit!important;text-decoration:underline;cursor:pointer;padding:4px;font:inherit}';
  document.head.append(css);
  const panel = document.createElement('section');
  panel.id = 'mra-analytics-panel';
  panel.hidden = true;
  panel.setAttribute('aria-labelledby','mra-analytics-title');
  panel.innerHTML = '<h2 id="mra-analytics-title">Website analytics</h2><p>May I use optional Google Analytics cookies to understand which pages people visit? You can decline and use the site normally, or change your choice at any time. <a href="/privacy-policy/">Privacy policy</a>.</p><div class="mra-analytics-actions"><button type="button" data-choice="allow">Accept analytics</button><button type="button" data-choice="reject">Reject analytics</button></div>';
  document.body.append(panel);
  let opener = null;
  function show() { panel.hidden = false; }
  function hide() { panel.hidden = true; if(opener) opener.focus(); opener = null; }
  for (const link of document.querySelectorAll('[data-mra-cookie-settings]')) {
    link.addEventListener('click',()=> { opener = link; show(); panel.querySelector('[data-choice="reject"]').focus(); });
  }
  panel.querySelector('[data-choice="allow"]').addEventListener('click',()=>{ remember('allow'); enable(); hide(); });
  panel.querySelector('[data-choice="reject"]').addEventListener('click',()=>{
    window[disable] = true;
    remember('reject');
    eraseCookies();
    hide();
    if (loaded) location.reload();
  });
  addEventListener('storage', e=>{
    if(e.key===key && read()!=='allow' && loaded) { window[disable]=true; eraseCookies(); location.reload(); }
  });
  const previous = read();
  if(previous==='allow') enable();
  else { eraseCookies(); if(previous!=='reject') show(); }
})();
