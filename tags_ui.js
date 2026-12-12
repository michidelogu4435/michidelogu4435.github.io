/* tags_ui.js — tag funzionali: filtro multiplo della griglia, conteggi e statistiche,
   modifica tag nel reel con autocompletamento, gestione (rinomina / unisci / elimina) */
(function () {
  'use strict';
  const SEL = new Set();
  let SORT = localStorage.getItem('ap_tag_sort') || 'views';
  const $id = (i) => document.getElementById(i);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const vids = () => (typeof VIDEOS !== 'undefined' && Array.isArray(VIDEOS)) ? VIDEOS : [];
  const toast = (m, i) => (typeof showToast === 'function' ? showToast(m, i || '✓') : 0);
  const fmt = (n) => n >= 1e6 ? (n / 1e6).toFixed(1).replace('.0', '') + ' Mln' : n >= 1e3 ? Math.round(n / 1e3) + 'K' : String(Math.round(n));

  function stats() {
    const m = new Map();
    const forbidden = new Set(['Salvati Instagram', 'Video Salvati']);
    for (const v of vids()) for (const t of (v.tags || [])) {
      if (forbidden.has(t)) continue;
      if (!m.has(t)) m.set(t, { tag: t, n: 0, vs: 0, vn: 0, es: 0, en: 0 });
      const s = m.get(t); s.n++;
      const views = Number(v.viewsNum) || 0;
      if (views > 0) { s.vs += views; s.vn++; const eng = (Number(v.likesNum || v.likes) || 0) + (Number(v.commentsNum || v.comments) || 0); if (eng > 0) { s.es += eng / views; s.en++; } }
    }
    const arr = [...m.values()].map(s => ({ ...s, avgViews: s.vn ? s.vs / s.vn : 0, avgEng: s.en ? s.es / s.en : null }));
    const by = { views: (a, b) => b.avgViews - a.avgViews, count: (a, b) => b.n - a.n, eng: (a, b) => (b.avgEng || 0) - (a.avgEng || 0), az: (a, b) => a.tag.localeCompare(b.tag, 'it') };
    return arr.sort(by[SORT] || by.views);
  }

  // ---------- Barra tag sopra la griglia ----------
  function renderBar() {
    const grid = $id('videosGrid'); if (!grid) return;
    let bar = $id('apTagBar');
    if (!bar) { bar = document.createElement('div'); bar.id = 'apTagBar'; grid.parentElement.insertBefore(bar, grid); }
    const st = stats();
    for (const t of [...SEL]) if (!st.find(s => s.tag === t)) SEL.delete(t);
    bar.innerHTML = `
      <div class="ap-tb-chips">
        <span class="ap-tb-label">Tag</span>
        ${st.map(s => `<button type="button" class="ap-chip ${SEL.has(s.tag) ? 'on' : ''}" data-tag="${esc(s.tag)}" title="${s.n} reel · media ${fmt(s.avgViews)} views${s.avgEng != null ? ' · engagement ' + (s.avgEng * 100).toFixed(1) + '%' : ''}">${esc(s.tag)} <span class="ap-chip-n">${s.n}</span></button>`).join('')}
        ${SEL.size ? `<button type="button" class="ap-link" id="apTagClear">Cancella filtri (${SEL.size})</button>` : ''}
      </div>
      <div class="ap-tb-actions">
        <select id="apTagSort" title="Ordina i tag">
          <option value="views" ${SORT === 'views' ? 'selected' : ''}>Più visti in media</option>
          <option value="eng" ${SORT === 'eng' ? 'selected' : ''}>Più engagement</option>
          <option value="count" ${SORT === 'count' ? 'selected' : ''}>Più usati</option>
          <option value="az" ${SORT === 'az' ? 'selected' : ''}>A–Z</option>
        </select>
        <button type="button" class="ap-btn" id="apTagManage">Gestisci tag</button>
      </div>`;
    applyFilter();
  }
  function applyFilter() {
    const map = new Map(vids().map(v => [v.shortcode, v.tags || []]));
    let shown = 0, total = 0;
    document.querySelectorAll('#videosGrid .video-card-premium').forEach(c => {
      const m = /openModalVideo\('([^']+)'/.exec(c.getAttribute('onclick') || ''); if (!m) return;
      total++;
      const tags = map.get(m[1]) || [];
      const ok = !SEL.size || [...SEL].every(t => tags.includes(t));
      c.classList.toggle('ap-tag-hidden', !ok); if (ok) shown++;
    });
    let empty = $id('apTagEmpty');
    if (SEL.size && !shown) {
      if (!empty) { empty = document.createElement('div'); empty.id = 'apTagEmpty'; empty.className = 'ap-empty'; $id('videosGrid').after(empty); }
      empty.textContent = 'Nessun reel con tutti i tag selezionati.'; empty.style.display = '';
    } else if (empty) empty.style.display = 'none';
  }

  // ---------- Pannello gestione ----------
  function openPanel() {
    closePanel();
    const ov = document.createElement('div'); ov.id = 'apTagPanel'; ov.className = 'ap-tp-overlay';
    ov.innerHTML = `<div class="ap-tp" role="dialog" aria-label="Gestisci tag">
      <div class="ap-tp-head"><div><h3>Gestisci tag</h3><div class="ap-tp-sub">Seleziona più tag per unirli in uno solo.</div></div>
        <button type="button" class="ap-icon-btn" data-act="close" title="Chiudi">✕</button></div>
      <div class="ap-tp-table">
        <div class="ap-tp-row ap-tp-th"><span></span><span>Tag</span><span>Reel</span><span>Media views</span><span>Engagement</span><span></span></div>
        ${stats().map(s => `<div class="ap-tp-row" data-tag="${esc(s.tag)}">
          <span><input type="checkbox" class="ap-tp-chk" aria-label="Seleziona ${esc(s.tag)}"></span>
          <span class="ap-tp-name">${esc(s.tag)}</span><span>${s.n}</span><span>${s.avgViews ? fmt(s.avgViews) : '—'}</span>
          <span>${s.avgEng != null ? (s.avgEng * 100).toFixed(1) + '%' : '—'}</span>
          <span class="ap-tp-acts"><button type="button" class="ap-link" data-act="rename">Rinomina</button><button type="button" class="ap-link danger" data-act="delete">Elimina</button></span>
        </div>`).join('')}
      </div>
      <div class="ap-tp-foot"><span class="ap-tp-sel">Nessun tag selezionato</span><button type="button" class="ap-btn primary" data-act="merge" disabled>Unisci selezionati…</button></div>
    </div>`;
    document.body.appendChild(ov);
    ov.addEventListener('click', onPanelClick);
    ov.addEventListener('change', () => {
      const sel = [...ov.querySelectorAll('.ap-tp-chk:checked')].map(c => c.closest('.ap-tp-row').dataset.tag);
      ov.querySelector('.ap-tp-sel').textContent = sel.length ? `${sel.length} selezionati` : 'Nessun tag selezionato';
      ov.querySelector('[data-act="merge"]').disabled = sel.length < 2;
    });
  }
  function closePanel() { const p = $id('apTagPanel'); if (p) p.remove(); }
  async function manage(body, okMsg) {
    try {
      const r = await fetch('/api/tags', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const d = await r.json(); if (!d.ok) throw new Error(d.error || 'Errore');
      for (const v of vids()) if (d.tagsBy[v.shortcode]) v.tags = d.tagsBy[v.shortcode];
      if (typeof MODAL_VIDEO !== 'undefined' && MODAL_VIDEO && d.tagsBy[MODAL_VIDEO.shortcode]) MODAL_VIDEO.tags = d.tagsBy[MODAL_VIDEO.shortcode];
      toast(okMsg); renderBar(); renderModalRow(); if ($id('apTagPanel')) openPanel();
      return true;
    } catch (e) { toast('Errore: ' + e.message, '⚠️'); return false; }
  }
  function onPanelClick(e) {
    const ov = $id('apTagPanel');
    if (e.target === ov) return closePanel();
    const b = e.target.closest('[data-act]'); if (!b) return;
    const act = b.dataset.act, row = b.closest('.ap-tp-row'), tag = row && row.dataset.tag;
    if (act === 'close') return closePanel();
    if (act === 'rename') { const to = prompt(`Nuovo nome per "${tag}":`, tag); if (to && to.trim() && to.trim() !== tag) manage({ action: 'rename', from: tag, to: to.trim() }, 'Tag rinominato'); }
    if (act === 'delete') { if (confirm(`Eliminare il tag "${tag}" da tutti i reel?`)) manage({ action: 'delete', from: tag }, 'Tag eliminato'); }
    if (act === 'merge') {
      const sel = [...ov.querySelectorAll('.ap-tp-chk:checked')].map(c => c.closest('.ap-tp-row').dataset.tag);
      const to = prompt(`Unisci ${sel.join(', ')} in:`, sel[0]); if (to && to.trim()) manage({ action: 'merge', from: sel, to: to.trim() }, 'Tag uniti');
    }
  }

  // ---------- Tag nel reel aperto ----------
  function renderModalRow() {
    if (window.apRenderModalTags) return window.apRenderModalTags();
    const v = (typeof MODAL_VIDEO !== 'undefined') ? MODAL_VIDEO : null;
    const title = $id('mTitle'); if (!v || !title) return;
    const head = title.closest('div[style*="justify-content:space-between"]') || title.parentElement;
    let row = $id('apTagRow');
    if (!row) { row = document.createElement('div'); row.id = 'apTagRow'; head.after(row); }
    const all = stats().map(s => s.tag).filter(t => !(v.tags || []).includes(t));
    row.innerHTML = `${(v.tags || []).map(t => `<span class="ap-chip on sm">${esc(t)}<button type="button" class="ap-chip-x" data-rm="${esc(t)}" title="Rimuovi tag" aria-label="Rimuovi ${esc(t)}">×</button></span>`).join('')}
      <input id="apTagInput" list="apTagList" placeholder="${(v.tags || []).length ? '+ Tag' : '+ Aggiungi tag'}" autocomplete="off" aria-label="Aggiungi tag">
      <datalist id="apTagList">${all.map(t => `<option value="${esc(t)}">`).join('')}</datalist>`;
  }
  async function addTag(t) {
    const v = MODAL_VIDEO; t = (t || '').trim(); if (!v || !t) return;
    if ((v.tags || []).includes(t)) return;
    await manage({ action: 'add', shortcode: v.shortcode, tag: t }, `Tag “${t}” aggiunto`);
    const i = $id('apTagInput'); if (i) i.focus();
  }

  document.addEventListener('click', (e) => {
    const chip = e.target.closest('#apTagBar .ap-chip');
    if (chip) { const t = chip.dataset.tag; SEL.has(t) ? SEL.delete(t) : SEL.add(t); return renderBar(); }
    if (e.target.id === 'apTagClear') { SEL.clear(); return renderBar(); }
    if (e.target.id === 'apTagManage') return openPanel();
    const rm = e.target.closest('#apTagRow [data-rm]');
    if (rm) { e.stopPropagation(); manage({ action: 'remove', shortcode: MODAL_VIDEO.shortcode, tag: rm.dataset.rm }, 'Tag rimosso'); }
  });
  document.addEventListener('change', (e) => {
    if (e.target.id === 'apTagSort') { SORT = e.target.value; localStorage.setItem('ap_tag_sort', SORT); renderBar(); }
    if (e.target.id === 'apTagInput' && e.target.value.trim()) addTag(e.target.value);
  });
  document.addEventListener('keydown', (e) => {
    if (e.target.id === 'apTagInput' && e.key === 'Enter') { e.preventDefault(); addTag(e.target.value); }
    if (e.key === 'Escape' && $id('apTagPanel')) { e.stopImmediatePropagation(); closePanel(); }
  }, true);

  // Aggancia apertura reel e ri-render della griglia
  const origOpen = window.openModalVideo;
  if (typeof origOpen === 'function') window.openModalVideo = function () { const r = origOpen.apply(this, arguments); setTimeout(renderModalRow, 0); return r; };
  window.renderModalTags = renderModalRow;
  let pend = false;
  new MutationObserver(() => { if (pend) return; pend = true; requestAnimationFrame(() => { pend = false; if (!$id('apTagBar') || !document.querySelector('#apTagBar .ap-chip')) renderBar(); else applyFilter(); }); })
    .observe($id('videosGrid') || document.body, { childList: true });
  const start = () => { renderBar(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(start, 800)); else setTimeout(start, 800);
  setTimeout(start, 2500);
  window.clearActiveTagFilter = function () { SEL.clear(); renderBar(); };
  window.apTagApi = { filterOnly(t) { SEL.clear(); SEL.add(t); renderBar(); }, clear() { SEL.clear(); renderBar(); }, add: addTag };
})();
