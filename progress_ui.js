/* Progress is measured audio coverage, never an estimate of remaining wall time. */
(function (root) {
  function presentation(status) {
    const p = status?.progress;
    if (!status?.activeJob || !p || p.shortcode !== status.activeJob) return null;
    const phases = {preparing_audio:'Preparazione audio',normalizing_audio:'Preparazione della traccia audio',loading_model:'Caricamento modello',transcribing:'Trascrizione audio',translating:'Traduzione italiana',analyzing_text:'Analisi del testo',validating:'Verifica del risultato',done:'Elaborazione completata',error:'Elaborazione interrotta'};
    const time = value => Math.floor(value / 60) + ':' + String(Math.floor(value % 60)).padStart(2,'0');
    const valid = value => typeof value === 'number' && Number.isFinite(value) && value >= 0;
    const info = [phases[p.stage] || 'Elaborazione'];
    let ratio = null;
    if (p.stage === 'transcribing' && valid(p.audioSeconds) && valid(p.duration) && p.duration > 0) {
      const covered = Math.min(p.audioSeconds,p.duration);
      ratio = covered / p.duration;
      info.push('audio elaborato ' + time(covered) + ' / ' + time(p.duration) + ' (' + Math.floor(ratio * 100) + '%)');
    }
    if (valid(p.segments)) info.push(Math.floor(p.segments) + ' segmenti');
    if (valid(p.elapsedSeconds)) info.push('tempo trascorso ' + time(p.elapsedSeconds));
    const timing=status.timing;
    if (valid(timing?.estimatedSecondsRemaining)) {
      info.push('stima residua ' + (timing.estimatedScope === 'current_stage' ? 'fase ' : 'video ') + time(timing.estimatedSecondsRemaining));
      if(timing.estimateSamples)info.push(timing.estimateSamples+' campioni');
    }
    return {text:info.join(' · '), ratio};
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = presentation;
  if (!root?.document) return;
  root.mydraProgressPresentation = presentation;
  let box, label, bar;
  function update(status) {
    const value = presentation(status);
    if (!box && value) {
      const anchor = document.getElementById('pipeline-current') || document.getElementById('monitor-status');
      if (!anchor) return;
      box = document.createElement('div'); box.id='pipeline-progress';
      box.style.cssText='margin:8px 0;font:12px/1.5 system-ui;color:#334155;max-width:660px';
      label=document.createElement('p'); label.id='pipeline-progress-label'; label.style.margin='0 0 4px';
      label.setAttribute('role','status');
      bar=document.createElement('progress'); bar.max=1; bar.style.cssText='width:100%;height:8px;accent-color:#047857';
      bar.setAttribute('aria-label','Porzione audio elaborata');
      box.append(label,bar); anchor.after(box);
    }
    if (!box) return;
    box.hidden = !value;
    if (!value) return;
    if (label.textContent !== value.text) label.textContent=value.text;
    bar.hidden = value.ratio === null;
    if (value.ratio !== null) {bar.value=value.ratio;bar.setAttribute('aria-valuetext',Math.floor(value.ratio*100)+'% dell’audio elaborato');}
  }
  root.addEventListener('mydra:collection-status',e=>update(e.detail));
  root.addEventListener('mydra:collection-unavailable',()=>update(null));
  if (root.mydraCollectionStatus) update(root.mydraCollectionStatus);
})(typeof window !== 'undefined' ? window : null);
