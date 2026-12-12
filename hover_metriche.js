/* Studio Contenuti: passando il mouse sopra un video compaiono visualizzazioni, like e commenti (richiesta di Michi, 10/12).
   I numeri arrivano da /api/metriche (catalogo + Mydra Radar + like/commenti letti da Instagram in sottofondo). */
(function () {
  'use strict';
  let dati = {};
  let ultimo = 0;
  const css = document.createElement('style');
  css.textContent = `
.hm-box{position:absolute;left:8px;right:8px;bottom:8px;z-index:6;display:flex;gap:6px;justify-content:center;flex-wrap:wrap;
  pointer-events:none;opacity:0;transform:translateY(4px);transition:opacity .15s ease,transform .15s ease}
.video-card-premium .card-media-wrapper > .hm-box.hm-box.hm-box.hm-box.hm-box.hm-box.hm-box{display:flex !important} /* batte la regola di apple.css che nasconde gli altri figli */
.card-media-wrapper:hover .hm-box{opacity:1;transform:none}
.hm-box .hm-pill.hm-pill{display:inline-flex !important;align-items:center;gap:5px;padding:6px 10px !important;border-radius:999px !important;
  background:rgba(15,23,42,.85) !important;color:#fff !important;font:600 13px/1 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif !important;
  backdrop-filter:blur(6px);white-space:nowrap;box-shadow:0 2px 8px rgba(0,0,0,.25)}
.hm-box{bottom:12px !important}
.hm-pill svg{width:14px;height:14px;flex:none}
.hm-pill.hm-na{opacity:.75;font-weight:500}
.card-media-wrapper:hover .card-cover-img{filter:brightness(.9)}`;
  document.head.append(css);

  const fmt = n => {
    if (n == null) return null;
    if (n >= 1e6) return (n / 1e6).toFixed(n >= 1e7 ? 0 : 1).replace('.', ',').replace(',0', '') + ' Mln';
    if (n >= 1e3) return (n / 1e3).toFixed(n >= 1e4 ? 0 : 1).replace('.', ',').replace(',0', '') + 'k';
    return String(n);
  };
  const ICO = {
    views: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg>',
    likes: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.3 3 4.5 6.7 4.5c2.1 0 3.5 1.2 4.3 2.4.8-1.2 2.2-2.4 4.3-2.4 3.7 0 5.8 3.8 4.3 7.3C19.5 16.4 12 21 12 21z"/></svg>',
    comments: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12a8.5 8.5 0 0 1-12.6 7.4L3 21l1.6-5.1A8.5 8.5 0 1 1 21 12z"/></svg>'
  };
  const TIT = {views: 'visualizzazioni', likes: 'like', comments: 'commenti'};

  async function carica(forza) {
    if (!forza && Date.now() - ultimo < 60000) return;
    ultimo = Date.now();
    try {
      const r = await fetch('/api/metriche', {cache: 'no-store'});
      if (r.ok) dati = (await r.json()).metriche || {};
    } catch (e) { /* senza numeri il riquadro dice solo che non ci sono */ }
  }

  function riempi(wrap) {
    const card = wrap.closest('[data-shortcode]');
    if (!card) return;
    const m = dati[card.dataset.shortcode] || {};
    let box = wrap.querySelector('.hm-box');
    if (!box) { box = document.createElement('div'); box.className = 'hm-box'; wrap.append(box); }
    const pills = ['views', 'likes', 'comments'].filter(k => m[k] != null)
      .map(k => `<span class="hm-pill" title="${m[k].toLocaleString('it-IT')} ${TIT[k]}">${ICO[k]}${fmt(m[k])}</span>`);
    box.innerHTML = pills.length ? pills.join('') : '<span class="hm-pill hm-na">Numeri in arrivo…</span>';
  }

  document.addEventListener('mouseover', ev => {
    const wrap = ev.target.closest && ev.target.closest('.video-card-premium .card-media-wrapper');
    if (!wrap || wrap.contains(ev.relatedTarget)) return;
    riempi(wrap);
    carica(false).then(() => riempi(wrap));
  });
  carica(true);
})();
