(function () {
  'use strict';
  const byId = id => document.getElementById(id);
  const setText = (id, value) => { const el = byId(id); if (el && el.textContent !== value) el.textContent = value; };
  let inFlight = null;
  window.mydraMonitorPresentation = function (s) {
    const c = s.counts || {};
    const working = (c.downloading || 0) + (c.transcribing || 0);
    if (working) return {label:'In lavorazione', tone:'working'};
    if (!s.enabled) return {label:'Monitor in pausa', tone:'paused'};
    if (s.instagram?.accessible === false) return {label:'Raccolta non accessibile', tone:'attention'};
    if (s.chrome?.error || s.chrome?.state === 'needs_attention') return {label:'Richiede attenzione', tone:'attention'};
    if (s.chrome?.state !== 'connected') return {label:'Connessione da verificare', tone:'attention'};
    if (s.running) return {label:'Monitor in esecuzione', tone:'working'};
    if (c.error) return {label:'Errori da riprovare', tone:'attention'};
    return {label:'In attesa del prossimo controllo', tone:'idle'};
  };
  window.syncStudiNow = window.igSavedSyncNow = () => { location.href = '/instagram-status.html#monitor'; };
  async function refresh() {
    if (inFlight) return inFlight;
    inFlight = (async () => {
      try {
        const r = await fetch('/api/collection/status', {cache:'no-store', signal:AbortSignal.timeout(12000)});
        if (!r.ok) throw Error('Stato non disponibile (HTTP ' + r.status + ').');
        const s = await r.json(), c = s.counts || {}, view = window.mydraMonitorPresentation(s);
        window.mydraCollectionStatus = s;
        const input = byId('interval');
        if (input && !input.dataset.loaded) { input.value = s.intervalMinutes; input.dataset.loaded = '1'; }
        const auto = byId('autoSyncInterval');
        if (auto && document.activeElement !== auto) {
          const value = s.enabled ? String(s.intervalMinutes) : '0';
          if (![...auto.options].some(o => o.value === value)) auto.add(new Option('Ogni ' + value + ' min', value));
          auto.value = value; auto.disabled = false; auto.title = 'Apri il monitor per cambiare intervallo';
        }
        setText('chrome-health', 'Chrome: ' + ({connected:'connessione browser verificata', connecting:'collegamento in corso', needs_attention:'richiede attenzione', not_checked:'da verificare'}[s.chrome?.state] || 'da verificare') + (s.chrome?.error ? ' — ' + s.chrome.error : '') + '. Il collegamento a Chrome non conferma da solo l’accesso alla raccolta Instagram.');
        setText('monitor-status', view.label + '. ' + (s.message || ''));
        setText('monitor-counts', `${c.archived || 0} già in archivio · ${c.done || 0} completati dal monitor · ${c.pending || 0} in attesa · ${(c.downloading || 0) + (c.transcribing || 0)} in lavorazione · ${c.error || 0} errori · ${c.no_speech || 0} senza parlato`);
        setText('monitor-scan', s.lastScan ? `Ultima scansione: ${new Date(s.lastScan.at).toLocaleString('it-IT')} · ${s.lastScan.observed} collegamenti letti · ${s.lastScan.observedEnd ? 'fine scorrimento osservata' : 'scansione parziale'}` : 'Nessuna scansione registrata.');
        const jobs = byId('monitor-jobs');
        if (jobs) {
          const signature = JSON.stringify(s.recent || []);
          if (signature !== jobs.dataset.signature) {
            jobs.dataset.signature = signature; jobs.replaceChildren();
            for (const j of s.recent || []) {
              const p = document.createElement('p'), a = document.createElement('a');
              a.href = '/?reel=' + encodeURIComponent(j.shortcode); a.textContent = j.shortcode;
              p.append(a, ' — ' + ({done:'completato', error:'errore', pending:'in attesa', downloading:'acquisizione', transcribing:'trascrizione', no_speech:'senza parlato'}[j.status] || j.status) + (j.error ? ' — ' + j.error : '')); jobs.append(p);
            }
          }
        }
        setText('igaSyncStatusMsg', s.message || view.label);
        setText('statusIgText', '@il.mydra · raccolta: ' + view.label.toLowerCase());
        setText('igaNextSyncTime', s.enabled ? (s.intervalMinutes ? 'Ogni ' + s.intervalMinutes + ' minuti' : 'Controllo manuale') : 'In pausa');
        setText('liveTranscribeBadge', view.label.toUpperCase());
        setText('liveTranscribeLabel', s.activeJob ? 'Video: ' + s.activeJob : `${c.pending || 0} in attesa · ${c.error || 0} errori`);
        const spinner = byId('liveTranscribeSpinner'); if (spinner) spinner.style.display = view.tone === 'working' ? 'block' : 'none';
        const dot = byId('liveTranscribeDot'); if (dot) { dot.style.background = view.tone === 'working' ? '#059669' : view.tone === 'attention' ? '#b45309' : '#64748b'; dot.style.boxShadow = 'none'; }
        const badge = byId('liveTranscribeBadge'); if (badge) badge.style.background = 'transparent';
        window.dispatchEvent(new CustomEvent('mydra:collection-status', {detail:s}));
        return s;
      } catch (e) {
        window.dispatchEvent(new Event('mydra:collection-unavailable'));
        for (const id of ['monitor-status','pipeline-current']) setText(id, 'Server non raggiungibile: ' + e.message);
        setText('liveTranscribeBadge', 'STATO NON DISPONIBILE'); setText('liveTranscribeLabel', 'Controlla il server locale');
        const panel = byId('pipeline-overview'); if (panel) panel.dataset.state = 'attention';
      } finally { inFlight = null; }
    })();
    return inFlight;
  }
  window.refreshCollectionStatus = refresh;
  window.checkLiveTranscriptionStatus = refresh;
  document.querySelectorAll('[data-monitor]').forEach(b => b.onclick = async () => {
    b.disabled = true;
    try {
      const r = await fetch('/api/collection/control', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({action:b.dataset.monitor})});
      const d = await r.json(); if (!r.ok || !d.ok) throw Error(d.error || 'Operazione non riuscita'); await refresh();
    } catch (e) { setText('monitor-status', e.message); } finally { b.disabled = false; }
  });
  const form = byId('interval-form');
  if (form) form.onsubmit = async e => {
    e.preventDefault(); const button = e.submitter; if (button) button.disabled = true;
    try {
      const r = await fetch('/api/collection/settings', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({intervalMinutes:Number(byId('interval').value)})});
      const d = await r.json(); if (!r.ok || !d.ok) throw Error(d.error || 'Intervallo non valido');
      setText('interval-result', 'Intervallo salvato. La scansione attende il termine del video in lavorazione.'); await refresh();
    } catch (e) { setText('interval-result', e.message); } finally { if (button) button.disabled = false; }
  };
  refresh(); setInterval(() => { if (!document.hidden) refresh(); }, 10000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
})();
