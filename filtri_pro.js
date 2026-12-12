/* Filtri avanzati dello Studio Contenuti: montaggio, ritmo dei tagli, durata, formato, tema, lingua e "i migliori".
   Si aggancia al filtro esistente (mydraMatchesMetrics) senza toccare index.html. */
(function () {
  'use strict';
  const KEY = 'mydra_filtri_pro_v1';
  const GRUPPI = ['montaggio', 'ritmo', 'durata', 'formato', 'tema', 'lingua', 'migliori'];
  const stato = (() => {
    try { const s = JSON.parse(localStorage.getItem(KEY) || '{}'); const o = {}; for (const g of GRUPPI) o[g] = Array.isArray(s[g]) ? s[g] : []; return o; }
    catch (e) { const o = {}; for (const g of GRUPPI) o[g] = []; return o; }
  })();
  const salva = () => { try { localStorage.setItem(KEY, JSON.stringify(stato)); } catch (e) {} };

  const DURATE = [
    ['d15', 'Sotto 15 s', 0, 15], ['d30', '15–30 s', 15, 30], ['d60', '30–60 s', 30, 60],
    ['d90', '1–1,5 min', 60, 90], ['dlong', 'Oltre 1,5 min', 90, 1e9],
  ];
  const RITMI = [
    ['r1', 'Velocissimo', 'un taglio ogni 2,5 s o meno', 0, 2.5], ['r2', 'Veloce', 'ogni 2,5–4 s', 2.5, 4],
    ['r3', 'Medio', 'ogni 4–7 s', 4, 7], ['r4', 'Lento', 'più di 7 s tra un taglio e l’altro', 7, 1e9],
  ];
  const MIGLIORI = [['top5', 'Top 5%', 0.05], ['top10', 'Top 10%', 0.10], ['top25', 'Top 25%', 0.25], ['eng', 'Più coinvolgenti', 0]];
  const LINGUE = { italiano: 'Italiano', it: 'Italiano', 'italiano (script)': 'Italiano', en: 'Inglese', es: 'Spagnolo', pt: 'Portoghese', ta: 'Tamil', tam: 'Tamil', hi: 'Hindi', fr: 'Francese', de: 'Tedesco' };

  const scheda = v => ((window.SCHEDE_REG && window.SCHEDE_REG.schede) || {})[v && v.shortcode] || null;
  const tipologie = () => (window.SCHEDE_REG && window.SCHEDE_REG.tipologie) || {};
  function secondi(v) {
    const d = v && v.duration;
    if (typeof d === 'number' && isFinite(d) && d > 0) return d;
    if (typeof d === 'string' && /^\d+(:\d+){1,2}$/.test(d.trim())) return d.trim().split(':').reduce((a, x) => a * 60 + Number(x), 0) || null;
    if (typeof d === 'string' && /^\d+(\.\d+)?$/.test(d.trim())) return Number(d) || null;
    const s = scheda(v); return s && s.durata ? Number(s.durata) : null;
  }
  const views = v => (window.mydraMetric ? window.mydraMetric(v, 'views') : (v.viewsNum || null));
  const likes = v => (window.mydraMetric ? window.mydraMetric(v, 'likes') : (v.likesNum || null));
  const lingua = v => { const l = String(v.language || '').trim().toLowerCase(); return LINGUE[l] || (l && l !== 'unknown' ? 'Altre lingue' : 'Non indicata'); };

  // soglie dei "migliori" calcolate su tutto l'archivio
  let soglie = { calc: 0 };
  function calcolaSoglie() {
    const list = (typeof VIDEOS !== 'undefined' && Array.isArray(VIDEOS)) ? VIDEOS : [];
    if (soglie.calc === list.length && list.length) return soglie;
    const vs = list.map(views).filter(n => n !== null && n > 0).sort((a, b) => b - a);
    const er = list.map(v => { const a = views(v), b = likes(v); return a && b !== null && a >= 1000 ? b / a : null; }).filter(n => n !== null).sort((a, b) => b - a);
    const q = (arr, p) => arr.length ? arr[Math.max(0, Math.ceil(arr.length * p) - 1)] : Infinity;
    soglie = { calc: list.length, top5: q(vs, .05), top10: q(vs, .10), top25: q(vs, .25), eng: q(er, .20) };
    return soglie;
  }

  function valori(v, g) {
    const s = scheda(v);
    switch (g) {
      case 'montaggio': return [s ? s.tipo : 'ND'];
      case 'ritmo': { const t = s && s.taglioOgni; if (!t) return []; const r = RITMI.find(x => t > x[3] && t <= x[4]) || RITMI[0]; return [r[0]]; }
      case 'durata': { const d = secondi(v); if (!d) return []; const r = DURATE.find(x => d >= x[2] && d < x[3]); return r ? [r[0]] : []; }
      case 'formato': return [v.format || 'Non classificato'];
      case 'tema': return [v.topic || 'Non classificato'];
      case 'lingua': return [lingua(v)];
      case 'migliori': {
        const t = calcolaSoglie(), n = views(v), out = [];
        if (n) for (const [id] of MIGLIORI.slice(0, 3)) if (n >= t[id]) out.push(id);
        const l = likes(v); if (n && n >= 1000 && l !== null && l / n >= t.eng) out.push('eng');
        return out;
      }
    }
    return [];
  }
  const attivi = () => GRUPPI.reduce((n, g) => n + stato[g].length, 0);
  function passa(v, salta) {
    for (const g of GRUPPI) {
      if (g === salta || !stato[g].length) continue;
      const val = valori(v, g);
      if (g === 'migliori') { if (!stato[g].every(x => val.includes(x))) return false; }
      else if (!stato[g].some(x => val.includes(x))) return false;
    }
    return true;
  }

  // aggancio al filtro esistente
  function aggancia() {
    const orig = window.mydraMatchesMetrics;
    if (orig && orig.__pro) return;
    const f = v => (orig ? orig(v) : true) && (attivi() === 0 || passa(v));
    f.__pro = true; window.mydraMatchesMetrics = f;
  }

  // ---------- interfaccia ----------
  const css = document.createElement('style');
  css.textContent = `
  #fp-panel{--fp-font:-apple-system,BlinkMacSystemFont,"SF Pro Text",system-ui,sans-serif;margin:14px 0 6px;background:#fff;border:1px solid #e5e7eb;border-radius:16px;box-shadow:0 1px 2px rgba(15,23,42,.04);font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text",system-ui,sans-serif;color:#0f172a}
  #fp-panel .fp-head{display:flex;align-items:center;gap:10px;padding:12px 16px;cursor:pointer;user-select:none}
  #fp-panel .fp-title{font:600 14px/1.2 var(--fp-font);display:flex;align-items:center;gap:8px}
  #fp-panel .fp-title svg{width:16px;height:16px;color:#475569}
  #fp-panel .fp-badge{background:#0f172a!important;color:#fff!important;min-width:20px;height:20px;padding:0 6px;border-radius:999px;background:#0f172a;color:#fff;font:600 11px/20px var(--fp-font);text-align:center}
  #fp-panel .fp-badge[hidden]{display:none}
  #fp-panel .fp-count{margin-left:auto;font:500 13px var(--fp-font);color:#64748b}
  #fp-panel .fp-count b{color:#0f172a;font-weight:600}
  #fp-panel .fp-caret{width:18px;height:18px;color:#94a3b8;transition:transform .2s}
  #fp-panel.open .fp-caret{transform:rotate(180deg)}
  #fp-panel .fp-active{display:flex;flex-wrap:wrap;gap:6px;padding:0 16px 12px}
  #fp-panel .fp-active:empty{display:none}
  #fp-panel .fp-tag{display:inline-flex;align-items:center;gap:6px;height:28px;padding:0 6px 0 11px;border-radius:999px;background:#f1f5f9;border:1px solid #e2e8f0;font:500 12px var(--fp-font);color:#0f172a;cursor:pointer}
  #fp-panel .fp-tag i{font-style:normal;color:#64748b;font-size:11px}
  #fp-panel .fp-tag .x{width:18px;height:18px;border-radius:50%;display:grid;place-items:center;background:#e2e8f0;color:#475569;font-size:12px;line-height:1}
  #fp-panel .fp-tag:hover .x{background:#0f172a;color:#fff}
  #fp-panel .fp-clear{height:28px;padding:0 10px;border:0;background:none;color:#2563eb;font:600 12px var(--fp-font);cursor:pointer}
  #fp-panel .fp-body{display:none;border-top:1px solid #f1f5f9;padding:6px 16px 14px}
  #fp-panel.open .fp-body{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:4px 28px}
  #fp-panel .fp-sec{padding:12px 0 4px}
  #fp-panel .fp-sec.wide{grid-column:1/-1}
  #fp-panel .fp-lab{display:flex;align-items:baseline;gap:8px;margin-bottom:8px;font:600 11px var(--fp-font);letter-spacing:.06em;text-transform:uppercase;color:#64748b}
  #fp-panel .fp-lab small{font:400 12px var(--fp-font);letter-spacing:0;text-transform:none;color:#94a3b8}
  #fp-panel .fp-chips{display:flex;flex-wrap:wrap;gap:6px}
  #fp-panel .fp-chip{all:unset;box-sizing:border-box;display:inline-flex;align-items:center;gap:6px;height:32px;padding:0 12px;border-radius:10px;border:1px solid #e2e8f0;background:#fff;font:500 13px -apple-system,BlinkMacSystemFont,system-ui,sans-serif;color:#1e293b;cursor:pointer;transition:background .12s,border-color .12s,color .12s}
  #fp-panel .fp-chip:hover{border-color:#94a3b8;background:#f8fafc}
  #fp-panel .fp-chip .n{font-size:11px;color:#94a3b8;font-variant-numeric:tabular-nums}
  #fp-panel .fp-chip.fp-chip[aria-pressed="true"]{background:#0f172a!important;border-color:#0f172a!important;color:#fff!important}
  #fp-panel .fp-chip.fp-chip[aria-pressed="true"] .n{color:#cbd5e1!important}
  #fp-panel .fp-chip[disabled]{opacity:.38;cursor:default}
  #fp-panel .fp-foot{grid-column:1/-1;display:flex;justify-content:space-between;align-items:center;padding-top:12px;margin-top:6px;border-top:1px solid #f1f5f9;font:400 12px var(--fp-font);color:#94a3b8}
  #fp-panel .fp-foot button{height:34px;padding:0 14px;border-radius:10px;border:1px solid #e2e8f0;background:#fff;font:600 13px var(--fp-font);color:#0f172a;cursor:pointer}
  #fp-panel .fp-foot button.pri{background:#0f172a!important;color:#fff!important;border-color:#0f172a!important;margin-left:8px}
  `;
  document.head.append(css);

  const panel = document.createElement('section');
  panel.id = 'fp-panel';
  panel.innerHTML = '<div class="fp-head" role="button" tabindex="0" aria-expanded="false">'
    + '<span class="fp-title"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M7 12h10M10 18h4"/></svg>Filtri avanzati</span>'
    + '<span class="fp-badge" hidden></span><span class="fp-count"></span>'
    + '<svg class="fp-caret" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m6 9 6 6 6-6"/></svg></div>'
    + '<div class="fp-active"></div><div class="fp-body"></div>';
  const body = panel.querySelector('.fp-body'), head = panel.querySelector('.fp-head');

  function opzioni(g) {
    const list = (typeof VIDEOS !== 'undefined' && Array.isArray(VIDEOS)) ? VIDEOS : [];
    const conta = new Map();
    for (const v of list) { if (!passa(v, g)) continue; for (const x of valori(v, g)) conta.set(x, (conta.get(x) || 0) + 1); }
    let opts;
    if (g === 'montaggio') { const t = tipologie(); opts = Object.keys(t).map(k => [k, (t[k].icona ? t[k].icona + ' ' : '') + t[k].nome]); }
    else if (g === 'ritmo') opts = RITMI.map(r => [r[0], r[1], r[2]]);
    else if (g === 'durata') opts = DURATE.map(r => [r[0], r[1]]);
    else if (g === 'migliori') opts = MIGLIORI.map(r => [r[0], r[1], r[0] === 'eng' ? 'più like rispetto alle visualizzazioni (miglior 20%)' : 'per visualizzazioni in tutto l’archivio']);
    else {
      const tutti = new Map(); for (const v of list) for (const x of valori(v, g)) tutti.set(x, (tutti.get(x) || 0) + 1);
      opts = [...tutti.keys()].sort((a, b) => (/^(Non |Altre)/.test(a) - /^(Non |Altre)/.test(b)) || tutti.get(b) - tutti.get(a)).map(k => [k, k]);
    }
    const ord = g === 'montaggio' ? opts.sort((a, b) => (conta.get(b[0]) || 0) - (conta.get(a[0]) || 0)) : opts;
    return ord.map(([id, nome, tip]) => ({ id, nome, tip, n: conta.get(id) || 0 }))
      .filter(o => o.n > 0 || stato[g].includes(o.id) || ['durata', 'ritmo', 'migliori'].includes(g));
  }
  const SEZ = [
    ['migliori', 'I migliori', 'i reel che hanno funzionato di più', true],
    ['montaggio', 'Tipo di montaggio', 'come è girato e montato', true],
    ['durata', 'Durata', ''], ['ritmo', 'Ritmo dei tagli', ''],
    ['formato', 'Formato', ''], ['tema', 'Tema', ''], ['lingua', 'Lingua', ''],
  ];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function nomeDi(g, id) { const o = opzioni(g).find(x => x.id === id); return o ? o.nome : id; }

  function disegna() {
    body.innerHTML = SEZ.map(([g, lab, sub, wide]) => '<div class="fp-sec' + (wide ? ' wide' : '') + '"><div class="fp-lab">' + lab + (sub ? '<small>' + sub + '</small>' : '') + '</div><div class="fp-chips">'
      + opzioni(g).map(o => '<button type="button" class="fp-chip" data-g="' + g + '" data-id="' + esc(o.id) + '" aria-pressed="' + stato[g].includes(o.id) + '"' + (o.tip ? ' title="' + esc(o.tip) + '"' : '') + (!o.n && !stato[g].includes(o.id) ? ' disabled' : '') + '>' + esc(o.nome) + '<span class="n">' + o.n + '</span></button>').join('')
      + '</div></div>').join('')
      + '<div class="fp-foot"><span>Nello stesso gruppo vale “uno qualsiasi”; tra gruppi diversi devono valere tutti.</span><span><button type="button" data-act="azzera">Azzera filtri</button><button type="button" class="pri" data-act="chiudi">Mostra risultati</button></span></div>';
    const tags = [];
    const NOMI = { montaggio: 'Montaggio', ritmo: 'Ritmo', durata: 'Durata', formato: 'Formato', tema: 'Tema', lingua: 'Lingua', migliori: 'Migliori' };
    for (const g of GRUPPI) for (const id of stato[g]) tags.push('<span class="fp-tag" data-g="' + g + '" data-id="' + esc(id) + '" title="Togli filtro"><i>' + NOMI[g] + '</i>' + esc(nomeDi(g, id)) + '<span class="x">×</span></span>');
    panel.querySelector('.fp-active').innerHTML = tags.length ? tags.join('') + '<button type="button" class="fp-clear" data-act="azzera">Azzera tutto</button>' : '';
    const b = panel.querySelector('.fp-badge'); b.hidden = !attivi(); b.textContent = attivi();
    conteggio();
  }
  function conteggio() {
    const tot = (typeof VIDEOS !== 'undefined' && Array.isArray(VIDEOS)) ? VIDEOS.length : 0;
    const vis = Array.isArray(window.LAST_FILTERED_VIDEOS) ? window.LAST_FILTERED_VIDEOS.length : tot;
    panel.querySelector('.fp-count').innerHTML = tot ? '<b>' + vis.toLocaleString('it-IT') + '</b> di ' + tot.toLocaleString('it-IT') + ' reel' : '';
  }
  let t;
  function applica() { salva(); disegna(); clearTimeout(t); t = setTimeout(() => { if (typeof window.renderVideos === 'function') window.renderVideos(); conteggio(); }, 60); }
  function apri(sì) { panel.classList.toggle('open', sì); head.setAttribute('aria-expanded', String(sì)); }
  head.addEventListener('click', () => apri(!panel.classList.contains('open')));
  head.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); apri(!panel.classList.contains('open')); } });
  panel.addEventListener('click', e => {
    const c = e.target.closest('.fp-chip, .fp-tag');
    if (c && !c.disabled) { const g = c.dataset.g, id = c.dataset.id, a = stato[g], i = a.indexOf(id); i < 0 ? a.push(id) : a.splice(i, 1); applica(); return; }
    const act = e.target.closest('[data-act]');
    if (act && act.dataset.act === 'azzera') { for (const g of GRUPPI) stato[g] = []; applica(); }
    if (act && act.dataset.act === 'chiudi') { apri(false); panel.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
  });

  function monta() {
    if (document.getElementById('fp-panel')) return true;
    const dove = document.getElementById('metric-filters') || document.querySelector('#panelClassify .jg-filter-bar');
    if (!dove) return false;
    dove.after(panel); aggancia(); disegna();
    // il conteggio segue ogni ridisegno della griglia
    if (typeof window.renderVideos === 'function' && !window.renderVideos.__fp) {
      const r = window.renderVideos; window.renderVideos = function () { const x = r.apply(this, arguments); conteggio(); return x; }; window.renderVideos.__fp = true;
    }
    if (typeof loadSchedeRegistrazione === 'function') loadSchedeRegistrazione().then(() => { disegna(); if (attivi()) window.renderVideos && window.renderVideos(); });
    if (attivi() && typeof window.renderVideos === 'function') window.renderVideos();
    return true;
  }
  // il "Azzera" della barra principale azzera anche questi filtri
  const origReset = window.resetMetricFilters;
  if (typeof origReset === 'function') window.resetMetricFilters = function () { for (const g of GRUPPI) stato[g] = []; salva(); disegna(); return origReset.apply(this, arguments); };

  let prove = 0;
  (function attendi() { if (monta() || ++prove > 60) { if (prove <= 60) setInterval(() => { aggancia(); if (soglie.calc !== ((typeof VIDEOS !== 'undefined' && VIDEOS.length) || 0)) { calcolaSoglie(); disegna(); } }, 3000); return; } setTimeout(attendi, 250); })();
})();
