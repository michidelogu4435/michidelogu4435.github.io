/* Operational status comes exclusively from collection_ui.js. */
(function () {
  const grid = document.getElementById('videosGrid');
  if (!grid) return;
  const panel = document.createElement('section');
  panel.id = 'pipeline-overview';
  panel.setAttribute('aria-label', 'Stato della raccolta Instagram');
  panel.innerHTML = '<div class="pipeline-heading"><h2>Sincronizzazione Instagram</h2><a id="pipeline-manage" href="/instagram-status.html#monitor">Apri monitor →</a></div><p id="pipeline-current" role="status">Verifica della connessione…</p><p id="pipeline-access" class="pipeline-access"></p><div id="pipeline-stats" class="pipeline-stats"></div><p class="pipeline-note">Stato della raccolta monitorata; i contatori sopra includono anche i contenuti storici del catalogo.</p>';
  document.querySelector('.jg-stats-grid')?.after(panel);
  if (!panel.isConnected) grid.before(panel);
  window.addEventListener('mydra:collection-status', ({detail:s}) => {
    const c = s.counts || {};
    const view = window.mydraMonitorPresentation(s);
    panel.dataset.state = view.tone;
    document.getElementById('pipeline-current').textContent = view.label + ': ' + (s.message || 'Stato aggiornato.');
    const access = document.getElementById('pipeline-access');
    access.textContent = s.instagram?.accessible === false ? (s.chrome?.state === 'connected' ? 'Chrome connesso. ' : '') + (s.instagram.error || 'La raccolta configurata non è accessibile con questa sessione Instagram.') : s.instagram?.accessible === true ? 'Accesso alla raccolta Instagram verificato.' : 'Accesso alla raccolta Instagram ancora da verificare.';
    access.dataset.warning = String(s.instagram?.accessible !== true);
    const stats = document.getElementById('pipeline-stats');
    stats.replaceChildren();
    for (const [label, value] of [['in attesa', c.pending || 0], ['file pronti da elaborare', s.queue?.localPending || 0], ['in lavorazione', (c.downloading || 0) + (c.transcribing || 0)], ['errori da riprovare', c.error || 0], ['senza parlato', c.no_speech || 0]]) {
      const span = document.createElement('span');
      const strong = document.createElement('strong');
      strong.textContent = value;
      span.append(strong, ' ' + label); stats.append(span);
    }
  });
})();
