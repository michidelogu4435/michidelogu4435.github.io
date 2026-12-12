(function () {
  'use strict';
  const grid = document.getElementById('videosGrid');
  if (!grid) return;
  const results = document.createElement('div'); results.id = 'library-results';
  results.innerHTML = '<span id="library-result-count" role="status"></span><button id="library-reset" type="button" hidden>Rimuovi filtri</button>';
  grid.before(results);
  document.getElementById('library-reset').onclick = () => resetAllFilters();
  const search = document.getElementById('searchBar');
  if (search) { search.placeholder = 'Cerca titoli, autori o testi…'; search.setAttribute('aria-label', 'Cerca titoli, autori o testi'); search.title = 'Cerca nella libreria (Ctrl+K oppure /)'; }
  const render = window.renderVideos;
  function update() {
    const videos = typeof VIDEOS !== 'undefined' ? VIDEOS : [];
    const shown = window.LAST_FILTERED_VIDEOS || [];
    const filtered = shown.length !== videos.length || Boolean(search?.value.trim());
    const count = document.getElementById('library-result-count');
    if (count) count.textContent = shown.length + ' di ' + videos.length + ' contenuti' + (search?.value.trim() ? ' · “' + search.value.trim() + '”' : '');
    document.getElementById('library-reset').hidden = !filtered;
    grid.querySelectorAll('.video-card-premium').forEach(card => {
      card.tabIndex = 0; card.setAttribute('role','group');
      card.setAttribute('aria-label','Apri video e trascrizione: ' + (card.querySelector('.card-title-text')?.textContent || card.dataset.shortcode).slice(0,100));
    });
    const countBadge = document.querySelector('#btnTopAccount > span:last-child');
    if (countBadge) countBadge.textContent = videos.length + ' in archivio';
    const noSpeechButton = document.querySelector('[data-section-filter="NOSPEECH"]');
    if (noSpeechButton) noSpeechButton.textContent = 'Senza parlato (' + videos.filter(v=>v.noSpeech).length + ')';
    document.querySelectorAll('.jg-stat-card').forEach(card => {
      if(card.closest('#settings-processing'))return;
      card.setAttribute('role','button'); card.tabIndex=0;
      card.setAttribute('aria-pressed',String(card.classList.contains('active')));
    });
    // A requested deep link can open once the catalogue has finished loading.
    const reel = new URLSearchParams(location.search).get('reel');
    if (reel && !window.mydraDeepLinkOpened && videos.some(v => v.shortcode === reel)) {
      window.mydraDeepLinkOpened = true; openModalVideo(reel);
    }
  }
  window.renderVideos = function (...args) { const result = render.apply(this,args); update(); return result; };
  grid.addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.video-card-premium')) { e.preventDefault(); e.target.click(); }
  });
  document.querySelector('.jg-stats-grid')?.addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.jg-stat-card')) { e.preventDefault(); e.target.click(); }
  });
  document.addEventListener('keydown', e => {
    const editing = e.target.closest('input,textarea,select,[contenteditable="true"]');
    if ((!editing && e.key === '/') || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) {
      if (document.querySelector('.modal-overlay.open')) return;
      e.preventDefault(); if (typeof switchTab === 'function') switchTab('classify'); search?.focus(); search?.select();
    }
    if (e.key === 'Escape' && e.target === search && search.value) { search.value=''; handleSearch(); }
  });
  update();
})();
