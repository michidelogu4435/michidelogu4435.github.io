/* v10b: tag nel reel aperto (chip, aggiunta con suggerimenti, "Suggeriti"), Segnala problema, Da ricontrollare */
(function () {
  const $id = (i) => document.getElementById(i);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const VID = () => (typeof MODAL_VIDEO !== 'undefined' ? MODAL_VIDEO : null);
  const ALL = () => (window.VIDEOS || (typeof VIDEOS !== 'undefined' ? VIDEOS : []));
  const toastMsg = (m, i) => { try { (window.showToast || window.toast || function () {})(m, i || '✅'); } catch (e) {} };
  const STOP = new Set(('che non per una sono con anche questo questa quando più come ma se ti mi della delle degli nel nella gli lo la le il di da in un uno su tra fra ed e o a è sei hai ho ha hanno essere fare tutto tutti molto solo sempre mai cosa cose quello quella perché poi però così già ancora dove chi tuo tua tuoi tue mio mia suo sua loro noi voi lui lei io tu vuoi puoi devi può fai sia stato questo quale qual ogni altro altri altre dei del al alla allo alle agli ai nei sul sulla').split(' '));
  const words = (s) => (String(s || '').toLowerCase().match(/[a-zàèéìòù]{4,}/g) || []).filter(w => !STOP.has(w));
  const txtOf = (v) => (v.parts || []).map(p => p.it || '').join(' ') + ' ' + (v.title || '') + ' ' + (v.descriptionIt || '');
  let PROF = null;
  function profiles() {
    if (PROF) return PROF;
    const prof = {}, df = {}; let N = 0;
    for (const v of ALL()) {
      const ws = new Set(words(txtOf(v))); N++;
      ws.forEach(w => { df[w] = (df[w] || 0) + 1; });
      for (const t of (v.tags || [])) { const p = prof[t] = prof[t] || { n: 0, w: {} }; p.n++; ws.forEach(w => { p.w[w] = (p.w[w] || 0) + 1; }); }
    }
    return (PROF = { prof, df, N });
  }
  function suggest(v, k) {
    const { prof, df, N } = profiles(); const have = new Set(v.tags || []);
    const ws = new Set(words(txtOf(v))); const sc = [];
    for (const t in prof) {
      if (have.has(t)) continue; const p = prof[t]; let s = 0;
      ws.forEach(w => { if (p.w[w]) s += (p.w[w] / p.n) * Math.log((N + 1) / ((df[w] || 0) + 1)); });
      t.toLowerCase().split(/\s+/).forEach(tw => { if (tw.length > 3 && ws.has(tw)) s += 3; });
      if (s > 0.15) sc.push([t, s]);
    }
    return sc.sort((a, b) => b[1] - a[1]).slice(0, k).map(x => x[0]);
  }
  function allTags() {
    const c = {}; for (const v of ALL()) for (const t of (v.tags || [])) c[t] = (c[t] || 0) + 1;
    return Object.keys(c).sort((a, b) => c[b] - c[a] || a.localeCompare(b, 'it'));
  }

  // ---------- Tag row ----------
  window.apRenderModalTags = function () { return; // Disabilitato per eliminare il disordine sopra lo script
    const v = VID(); const title = $id('mTitle'); if (!v || !title) return;
    const head = title.closest('div[style*="justify-content:space-between"]') || title.parentElement;
    let row = $id('apTagRow');
    if (!row) { row = document.createElement('div'); row.id = 'apTagRow'; head.after(row); }
    PROF = null;
    const tags = v.tags || []; const sug = suggest(v, 4);
    row.className = 'apt';
    row.innerHTML = `
      <div class="apt-line">
        <span class="apt-label">Tag</span>
        <div class="apt-chips">
          ${tags.map(t => `<span class="apt-chip"><button type="button" class="apt-chip-t" data-filter="${esc(t)}" title="Mostra tutti i reel con “${esc(t)}”">${esc(t)}</button><button type="button" class="apt-chip-x" data-rm="${esc(t)}" title="Rimuovi tag" aria-label="Rimuovi ${esc(t)}">×</button></span>`).join('')}
          <div class="apt-add">
            <input id="apTagAdd" type="text" placeholder="${tags.length ? 'Aggiungi…' : 'Aggiungi un tag…'}" autocomplete="off" aria-label="Aggiungi tag" aria-autocomplete="list">
            <div class="apt-pop" id="apTagPop" role="listbox" hidden></div>
          </div>
        </div>
      </div>
      ${sug.length ? `<div class="apt-line apt-sugg"><span class="apt-label">Suggeriti</span><div class="apt-chips">${sug.map(t => `<button type="button" class="apt-s" data-add="${esc(t)}" title="Aggiungi “${esc(t)}”">+ ${esc(t)}</button>`).join('')}</div></div>` : ''}`;
    renderReview();
  };
  let popIdx = -1;
  function renderPop() {
    const inp = $id('apTagAdd'), pop = $id('apTagPop'), v = VID(); if (!inp || !pop || !v) return;
    const q = inp.value.trim().toLowerCase(); const have = new Set(v.tags || []);
    let list = allTags().filter(t => !have.has(t) && (!q || t.toLowerCase().includes(q))).slice(0, 7);
    const exact = list.some(t => t.toLowerCase() === q);
    const items = list.map(t => ({ t, label: esc(t) }));
    if (q && !exact) items.push({ t: inp.value.trim(), label: `Crea “${esc(inp.value.trim())}”`, create: true });
    if (!items.length) { pop.hidden = true; return; }
    if (popIdx >= items.length) popIdx = items.length - 1;
    pop.innerHTML = items.map((it, i) => `<button type="button" role="option" class="apt-opt${it.create ? ' create' : ''}${i === popIdx ? ' on' : ''}" data-add="${esc(it.t)}">${it.label}</button>`).join('');
    pop.hidden = false;
  }
  async function add(t) {
    t = String(t || '').trim(); if (!t || !window.apTagApi) return;
    await window.apTagApi.add(t);
    setTimeout(() => { const i = $id('apTagAdd'); if (i) i.focus(); }, 30);
  }

  // ---------- Da ricontrollare ----------
  function renderReview() {
    const v = VID(); const row = $id('apTagRow'); if (!v || !row) return;
    let b = $id('apReview');
    if (!v.review) { if (b) b.remove(); return; }
    if (!b) { b = document.createElement('div'); b.id = 'apReview'; }
    if (b.nextSibling !== row) row.before(b);
    b.innerHTML = `<span class="apr-dot"></span><span class="apr-txt"><b>Da ricontrollare</b> · ${esc(v.review.reason || '')}</span><button type="button" class="apr-ok" data-pb="resolve">Segna come risolto</button>`;
  }
  async function setReview(reason) {
    const v = VID(); if (!v) return;
    const r = await fetch('/api/tags', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'review', shortcode: v.shortcode, reason }) });
    const d = await r.json(); if (!d.ok) return toastMsg('Errore: ' + (d.error || ''), '⚠️');
    const apply = (x) => { if (reason) x.review = { reason, at: new Date().toISOString() }; else delete x.review; };
    apply(v); const g = ALL().find(x => x.shortcode === v.shortcode); if (g && g !== v) apply(g);
    renderReview(); window.apRefreshCard && window.apRefreshCard(v.shortcode);
    toastMsg(reason ? 'Segnato da ricontrollare' : 'Segnalazione risolta');
  }
  window.apAfterItem = function (x) { if (VID() && VID().shortcode === x.shortcode) renderReview(); window.apRefreshCard && window.apRefreshCard(x.shortcode); };

  // ---------- Segnala problema ----------
  const FLAG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 22V4"/><path d="M4 4h12l-2 4 2 4H4"/></svg>';
  function ensureButton() { return; }
  function _old_ensureButton() {
    const actions = document.querySelector('#modalPopup .modal-header-actions'); if (!actions || $id('apReportWrap')) return;
    const w = document.createElement('div'); w.id = 'apReportWrap'; w.className = 'apr-wrap';
    w.innerHTML = `<button type="button" id="apReportBtn" class="apr-btn" aria-haspopup="true" title="Il video o la trascrizione non sono corretti?">${FLAG}<span>Segnala problema</span></button>
      <div class="apr-menu" id="apReportMenu" role="menu" hidden>
        <div class="apr-mh">Cosa non va?</div>
        <button type="button" role="menuitem" data-pb="run"><b>Ritrascrivi</b><small>Riascolta l'audio con Whisper medium (~3 min)</small></button>
        <button type="button" role="menuitem" data-pb="translate"><b>Rifai traduzione</b><small>Il testo c'è ma l'italiano non ha senso</small></button>
        <button type="button" role="menuitem" data-pb="redownload"><b>Video sbagliato / riscarica</b><small>Riscarica il reel con yt-dlp e ritrascrivi</small></button>
        <button type="button" role="menuitem" data-pb="nospeech"><b>Nessun parlato</b><small>Solo musica: salva “Nessun parlato”</small></button>
        <div class="apr-sep"></div>
        <button type="button" role="menuitem" data-pb="flag"><b>Segna da ricontrollare</b><small>Aggiungi una nota e decidi dopo</small></button>
      </div>`;
    const close = actions.querySelector('.btn-close-modal');
    close ? actions.insertBefore(w, close) : actions.appendChild(w);
  }
  function runJob(mode) {
    if (typeof window.rtStartJob !== 'function') return toastMsg('Funzione non disponibile', '⚠️');
    const tab = document.querySelector('[onclick*="switchModalTab"][onclick*="script"], .modal-tab-btn');
    try { if (typeof switchModalTab === 'function') switchModalTab('script'); } catch (e) {}
    window.rtStartJob(mode === 'run' ? {} : { mode }, null);
    const box = $id('mScriptContainer'); if (box) box.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  document.addEventListener('click', (e) => {
    const t = e.target;
    if (t.closest('#apReportBtn')) { e.stopPropagation(); const m = $id('apReportMenu'); m.hidden = !m.hidden; return; }
    const pb = t.closest('[data-pb]');
    if (pb) {
      e.stopPropagation(); const act = pb.dataset.pb; const m = $id('apReportMenu'); if (m) m.hidden = true;
      if (act === 'resolve') return setReview('');
      if (act === 'flag') { const r = prompt('Nota per “Da ricontrollare”:', (VID() && VID().review && VID().review.reason) || 'Trascrizione da verificare'); if (r && r.trim()) setReview(r.trim()); return; }
      if (act === 'nospeech' && !confirm('Salvare questo reel come “Nessun parlato (solo musica)”? Potrai annullare con “Annulla ultima modifica”.')) return;
      return runJob(act);
    }
    if (!t.closest('#apReportWrap')) { const m = $id('apReportMenu'); if (m && !m.hidden) m.hidden = true; }
    const f = t.closest('#apTagRow [data-filter]');
    if (f) {
      e.stopPropagation(); const tag = f.dataset.filter;
      try { closeModal(); } catch (er) {}
      setTimeout(() => { window.apTagApi && window.apTagApi.filterOnly(tag); const bar = $id('apTagBar'); if (bar) bar.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 60);
      return;
    }
    const a = t.closest('#apTagRow [data-add]');
    if (a) { e.stopPropagation(); return add(a.dataset.add); }
    if (!t.closest('.apt-add')) { const p = $id('apTagPop'); if (p) p.hidden = true; }
  }, true);
  document.addEventListener('focusin', (e) => { if (e.target.id === 'apTagAdd') { popIdx = -1; renderPop(); } });
  document.addEventListener('input', (e) => { if (e.target.id === 'apTagAdd') { popIdx = 0; renderPop(); } });
  document.addEventListener('keydown', (e) => {
    if (e.target.id !== 'apTagAdd') return;
    const pop = $id('apTagPop'); const opts = pop ? [...pop.querySelectorAll('.apt-opt')] : [];
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); e.stopPropagation(); popIdx = Math.max(0, Math.min(opts.length - 1, popIdx + (e.key === 'ArrowDown' ? 1 : -1))); renderPop(); }
    else if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); const o = opts[popIdx]; add(o && !pop.hidden ? o.dataset.add : e.target.value); }
    else if (e.key === 'Escape') { if (pop && !pop.hidden) { e.preventDefault(); e.stopPropagation(); pop.hidden = true; } }
    else e.stopPropagation(); // non far scattare le scorciatoie del modal mentre scrivi
  }, true);

  const origOpen = window.openModalVideo;
  if (typeof origOpen === 'function') window.openModalVideo = function () { const r = origOpen.apply(this, arguments); setTimeout(() => { ensureButton(); window.apRenderModalTags(); }, 0); return r; };
  const boot = () => ensureButton();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
