(function () {
  const $ = id => document.getElementById(id);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const number = value => typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null;
  const metric = (video, key) => {
    if (video?.metrics && Object.prototype.hasOwnProperty.call(video.metrics, key)) return number(video.metrics[key]);
    if (key === 'views' || key === 'likes') return window.mydraMetric?.(video, key) ?? null;
    return number(video?.[key + 'Num']);
  };
  const format = value => value === null ? '—' : new Intl.NumberFormat('it-IT').format(value);
  const current = () => typeof MODAL_VIDEO !== 'undefined' ? MODAL_VIDEO : null;

  function performance(video) {
    const peers = (typeof VIDEOS === 'undefined' ? [] : VIDEOS).filter(v =>
      v.shortcode !== video.shortcode && String(v.creator || '').toLowerCase() === String(video.creator || '').toLowerCase())
      .map(v => metric(v, 'views')).filter(v => v !== null).sort((a,b) => a-b);
    const views = metric(video, 'views');
    if (views === null || peers.length < 3) return 'Dati insufficienti per confrontare questo Reel con gli altri dello stesso autore.';
    const median = peers[Math.floor(peers.length / 2)];
    return `${views >= median ? 'Sopra' : 'Sotto'} la mediana delle visualizzazioni degli altri ${peers.length} Reel archiviati di @${video.creator || 'autore'} (${format(median)}). I dati possono risalire a momenti diversi.`;
  }

  $('btnModalQuickRetranscribe')?.remove();
  window.contentFlagAndRetry = async () => {
      const video = current(), button = $('rtFlag'), status = $('rtStatus');
      if (!video || button?.disabled) return;
      if (button) button.disabled = true;
      if (status) { status.className = 'rt-status show'; status.textContent = 'Segnalazione e invio alla coda…'; }
      try {
        const saved = await fetch('/api/reel-insights', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({shortcode:video.shortcode,review:'needs_correction'})});
        const savedData = await saved.json();
        if (!saved.ok || !savedData.ok) throw Error(savedData.error || 'Segnalazione non salvata.');
        Object.assign(video, savedData.item);
        const queued = await fetch('/api/retranscribe-job', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({shortcode:video.shortcode,language:'auto'})});
        const queuedData = await queued.json();
        if (!queued.ok || !queuedData.ok) throw Error(queuedData.error || 'La segnalazione è salvata, ma la coda non è partita.');
        if (status) status.textContent = 'Segnalato. Il Reel è nella coda locale; il risultato comparirà al termine dell’elaborazione.';
      } catch (error) { if (status) status.textContent = error.message; }
      finally { if (button) button.disabled = false; }
  };

  const details = $('mMetaPanel');
  if (details) {
    const card = document.createElement('section');
    card.id = 'content-details';
    card.className = 'content-details-card';
    card.innerHTML = `<h3>Analisi e provenienza</h3><p id="content-performance"></p>
      <div class="content-metric-grid">${[['views','Visualizzazioni'],['likes','Like'],['comments','Commenti'],['shares','Condivisioni']].map(([key,label]) => `<label>${label}<input id="content-metric-${key}" type="number" min="0" step="1" inputmode="numeric" placeholder="Non disponibile"></label>`).join('')}</div>
      <p class="content-muted">Valori inseriti manualmente. Le statistiche disponibili nell’archivio non sono aggiornate in tempo reale.</p>
      <label>Musica e audio osservati<input id="content-music" type="text" maxlength="500" placeholder="Brano, audio originale o da verificare"></label>
      <label>Montaggio osservato<textarea id="content-editing" maxlength="2000" rows="3" placeholder="Tagli, ritmo, inquadrature, sottotitoli…"></textarea></label>
      <label>Come userò questa fonte<textarea id="content-source-notes" maxlength="2000" rows="3" placeholder="Idea ripresa, differenze e decisioni di adattamento"></textarea></label>
      <p id="content-original-link"></p><div class="content-actions"><button type="button" id="content-save">Salva dettagli</button><span id="content-save-status" role="status"></span></div>`;
    details.prepend(card);
    $('content-save').onclick = async () => {
      const video = current(), button = $('content-save'), status = $('content-save-status');
      if (!video) return;
      const metrics = {};
      for (const key of ['views','likes','comments','shares']) {
        const field = $('content-metric-' + key);
        if (!field.validity.valid) { status.textContent = 'Controlla i numeri inseriti.'; field.focus(); return; }
        metrics[key] = field.value.trim() === '' ? null : Number(field.value);
      }
      button.disabled = true; status.textContent = 'Salvataggio…';
      try {
        const response = await fetch('/api/reel-insights', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({shortcode:video.shortcode,metrics,musicNotes:$('content-music').value,editingNotes:$('content-editing').value,sourceNotes:$('content-source-notes').value})});
        const data = await response.json();
        if (!response.ok || !data.ok) throw Error(data.error || 'Salvataggio non riuscito.');
        Object.assign(video, data.item);
        status.textContent = 'Dettagli salvati.';
        $('content-performance').textContent = performance(video);
      } catch (error) { status.textContent = error.message; }
      finally { button.disabled = false; }
    };
  }

  const originalOpen = window.openModalVideo;
  window.openModalVideo = function (...args) {
    const result = originalOpen.apply(this, args);
    const video = current(); if (!video) return result;
    $('content-performance').textContent = performance(video);
    for (const key of ['views','likes','comments','shares']) $('content-metric-' + key).value = metric(video,key) ?? '';
    $('content-music').value = video.musicNotes || '';
    $('content-editing').value = video.editingNotes || '';
    $('content-source-notes').value = video.sourceNotes || '';
    const url = video.post || `https://www.instagram.com/reel/${encodeURIComponent(video.shortcode)}/`;
    $('content-original-link').innerHTML = `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">Apri il video originale ↗</a> · ${esc(video.collection || 'Archivio dashboard')}`;
    $('content-save-status').textContent = '';
    return result;
  };

  const profilePanel = $('panelFollowers');
  if (profilePanel) {
    const oldProfiles = window.renderFollowers;
    window.renderFollowers = function () {
      const result = oldProfiles?.apply(this, arguments);
      const profiles = typeof FOLLOWING === 'undefined' ? [] : FOLLOWING;
      const videos = typeof VIDEOS === 'undefined' ? [] : VIDEOS;
      profilePanel.querySelectorAll('.profile-card-clean').forEach(card => {
        const link = card.querySelector('.profile-card-actions a[href]');
        const username = link?.href.match(/instagram\.com\/([\w.]+)\//)?.[1];
        if (!username) return;
        const profile = profiles.find(p => String(p.username || '').replace(/^@/,'').toLowerCase() === username.toLowerCase());
        const own = videos.filter(v => String(v.creator || '').replace(/^@/,'').toLowerCase() === username.toLowerCase());
        const known = own.map(v => metric(v,'views')).filter(v => v !== null);
        const old = card.querySelector('.content-profile-stats'); old?.remove();
        const line = document.createElement('p'); line.className = 'content-profile-stats';
        const followers = profile?.followers ?? profile?.followers_count;
        line.textContent = `${followers == null || followers === '' ? 'Follower non disponibili' : String(followers) + ' follower (dato archiviato)'} · ${known.length ? format(known.reduce((a,b) => a+b,0)) + ' visualizzazioni in totale (dato su ' + known.length + (known.length === own.length ? '' : ' di ' + own.length) + ' video)' : 'Visualizzazioni dei video non disponibili'}`;
        card.querySelector('.profile-card-actions')?.before(line);
      });
      return result;
    };
    if (profilesReady()) window.renderFollowers();
    const own = document.createElement('section'); own.id = 'content-own-profile'; own.className = 'content-details-card';
    own.innerHTML = '<h3 id="content-own-title">Il tuo profilo Instagram</h3><p id="content-own-stats">Caricamento dello stato del profilo…</p>';
    profilePanel.prepend(own);
    fetch('/api/instagram/status', {cache:'no-store'}).then(r => r.json()).then(data => {
      const p = data.profile || {}, verified = data.verifiedAt ? new Date(data.verifiedAt).toLocaleString('it-IT', {day:'numeric', month:'short', hour:'2-digit', minute:'2-digit'}) : 'mai';
      if (p.username) $('content-own-title').textContent = 'Profilo @' + p.username;
      const stato = data.connected ? 'Collegato allo Studio' : (data.error ? 'Da ricollegare (pagina Monitor)' : 'Non ancora verificato');
      const follower = number(p.followers_count) === null ? '' : ` · ${format(number(p.followers_count))} follower`;
      $('content-own-stats').textContent = `${stato}${follower} · Ultimo controllo dei Salvati: ${verified}.`;
    }).catch(() => { $('content-own-stats').textContent = 'Dati profilo non disponibili.'; });
  }
  const queue = $('panelToRecord');
  if (queue) {
    const suggestions = document.createElement('section');
    suggestions.id = 'content-suggestions';
    suggestions.className = 'content-details-card';
    suggestions.innerHTML = '<h3>Idee dal tuo archivio</h3><p class="content-muted">Proposte basate sulle categorie dei Reel già nella tua scaletta e sulle visualizzazioni disponibili. Il profilo Instagram non fornisce ancora dati sufficienti per un’analisi dei tuoi video pubblicati.</p><div id="content-suggestion-list"></div>';
    $('toRecordContainer')?.before(suggestions);
    const renderSuggestions = () => {
      const selected = typeof TO_RECORD_LIST === 'undefined' ? [] : TO_RECORD_LIST;
      const videos = typeof VIDEOS === 'undefined' ? [] : VIDEOS;
      const selectedCodes = new Set(selected.map(x => x.shortcode));
      const categories = new Map();
      for (const item of selected) {
        const v = videos.find(x => x.shortcode === item.shortcode);
        if (v?.category) categories.set(v.category, (categories.get(v.category) || 0) + 1);
      }
      const candidates = videos.filter(v => !selectedCodes.has(v.shortcode) && v.transcription && metric(v,'views') !== null && categories.has(v.category) && !/^(video salvato|reel\s)/i.test(String(v.title || '')))
        .sort((a,b) => (categories.get(b.category) - categories.get(a.category)) || (metric(b,'views') - metric(a,'views'))).slice(0,3);
      $('content-suggestion-list').innerHTML = candidates.length ? candidates.map(v => `<article class="content-suggestion"><div><strong>${esc(v.title || 'Reel ' + v.shortcode)}</strong><p>${esc(v.category || 'Altro')} · ${format(metric(v,'views'))} visualizzazioni archiviate · @${esc(v.creator || 'autore')}</p></div><button type="button" data-suggest="${esc(v.shortcode)}">Aggiungi</button></article>`).join('') : '<p class="content-muted">Nessuna proposta con dati sufficienti per le categorie della scaletta.</p>';
      for (const card of queue.querySelectorAll('.to-record-card[data-shortcode]:not(.rec-card)')) {
        const v = videos.find(x => x.shortcode === card.dataset.shortcode);
        card.querySelector('.content-queue-source')?.remove();
        if (!v) continue;
        const info = document.createElement('div'); info.className = 'content-queue-source';
        const link = v.post || `https://www.instagram.com/reel/${encodeURIComponent(v.shortcode)}/`;
        info.innerHTML = `<a href="${esc(link)}" target="_blank" rel="noopener noreferrer">Fonte originale ↗</a><span>Audio: ${esc(v.musicNotes || 'da verificare')} · Montaggio: ${esc(v.editingNotes || 'da studiare nei Dettagli')}</span>`;
        card.append(info);
      }
    };
    const oldRender = window.renderToRecordSection;
    window.renderToRecordSection = function () { const result = oldRender?.apply(this, arguments); renderSuggestions(); return result; };
    suggestions.addEventListener('click', async event => {
      const button = event.target.closest('[data-suggest]'); if (!button || button.disabled) return;
      button.disabled = true;
      try { await window.toggleToRecord(button.dataset.suggest, 'Proposto dalla dashboard in base alla scaletta; verificare fonte e montaggio.'); renderSuggestions(); }
      finally { button.disabled = false; }
    });
    renderSuggestions();
    const planner = document.createElement('section');
    planner.id = 'content-planner'; planner.className = 'content-details-card';
    planner.innerHTML = `<h3>Programmazione per priorità</h3><p class="content-muted">Prepara una bozza con data e piattaforme. L'invio automatico non è attivo.</p>
      <form id="content-plan-form" class="content-plan-form"><label>Reel della scaletta<select id="content-plan-reel" required></select></label><label>Data prevista<input id="content-plan-date" type="datetime-local" required></label><label>Priorità<select id="content-plan-priority"><option value="high">Alta</option><option value="normal" selected>Normale</option><option value="low">Bassa</option></select></label><fieldset><legend>Piattaforme previste</legend><label><input type="checkbox" name="platform" value="instagram" checked> Instagram</label><label><input type="checkbox" name="platform" value="tiktok"> TikTok</label><label><input type="checkbox" name="platform" value="youtube"> YouTube Shorts</label></fieldset><button type="submit">Salva bozza</button></form><p id="content-plan-status" role="status"></p><div id="content-plan-list"></div>`;
    suggestions.after(planner);
    const refreshPlanChoices = () => {
      const selected = typeof TO_RECORD_LIST === 'undefined' ? [] : TO_RECORD_LIST;
      const videos = typeof VIDEOS === 'undefined' ? [] : VIDEOS;
      const field = $('content-plan-reel'), old = field.value;
      field.replaceChildren(...selected.map(item => { const v = videos.find(x=>x.shortcode===item.shortcode);return new Option((v?.title || item.shortcode).slice(0,85),item.shortcode); }));
      if (selected.some(x=>x.shortcode===old)) field.value = old;
    };
    const refreshPlans = async () => {
      const response = await fetch('/api/calendar',{cache:'no-store'});
      if (!response.ok) throw Error('Bozze non disponibili');
      const data = await response.json();
      const rows = (data.items || []).filter(x=>x.shortcode && x.scheduledAt && x.priority).sort((a,b)=>({high:0,normal:1,low:2}[a.priority]??3)-({high:0,normal:1,low:2}[b.priority]??3)||String(a.scheduledAt).localeCompare(String(b.scheduledAt)));
      $('content-plan-list').innerHTML = rows.length ? rows.map(x=>`<article class="content-suggestion"><div><strong>${esc((typeof VIDEOS==='undefined'?[]:VIDEOS).find(v=>v.shortcode===x.shortcode)?.title || x.shortcode)}</strong><p>${esc({high:'Alta',normal:'Normale',low:'Bassa'}[x.priority]||x.priority)} · ${esc(new Date(x.scheduledAt).toLocaleString('it-IT'))} · ${esc((x.platforms||[]).join(', '))} · Bozza locale</p></div><button type="button" data-delete-plan="${esc(x.id)}">Rimuovi</button></article>`).join(''):'<p class="content-muted">Nessuna bozza programmata.</p>';
    };
    const oldRenderWithSuggestions = window.renderToRecordSection;
    window.renderToRecordSection = function () { const result = oldRenderWithSuggestions?.apply(this,arguments); refreshPlanChoices(); return result; };
    planner.querySelector('form').onsubmit = async event => {
      event.preventDefault();const button = event.submitter, status = $('content-plan-status');
      const platforms = [...planner.querySelectorAll('input[name="platform"]:checked')].map(x=>x.value);
      if (!platforms.length) { status.textContent='Scegli almeno una piattaforma.';return; }
      button.disabled=true;status.textContent='Salvataggio…';
      try {
        const response=await fetch('/api/calendar/schedule',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({shortcode:$('content-plan-reel').value,scheduledAt:new Date($('content-plan-date').value).toISOString(),priority:$('content-plan-priority').value,platforms})});
        const data=await response.json();if(!response.ok||!data.ok)throw Error(data.error||'Salvataggio non riuscito');
        status.textContent='Bozza salvata. Nessun video è stato pubblicato.';await refreshPlans();
      }catch(error){status.textContent=error.message;}finally{button.disabled=false;}
    };
    $('content-plan-list').addEventListener('click',async event=>{
      const button=event.target.closest('[data-delete-plan]');if(!button||button.disabled)return;
      button.disabled=true;try{const response=await fetch('/api/calendar/delete',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:button.dataset.deletePlan})});const data=await response.json();if(!response.ok||!data.ok)throw Error(data.error||'Rimozione non riuscita');await refreshPlans();}catch(error){$('content-plan-status').textContent=error.message;button.disabled=false;}
    });
    refreshPlanChoices();refreshPlans().catch(error=>{$('content-plan-status').textContent=error.message;});
  }
  const settings = document.querySelector('#panelSettings .settings-workspace');
  if (settings) {
    const publishing = document.createElement('section');
    publishing.className = 'settings-card';
    publishing.innerHTML = '<h3>Pubblicazione</h3><p id="content-publishing-status">Verifica delle bozze e dei collegamenti…</p><p class="settings-hint">La programmazione nella dashboard salva una bozza locale. L’invio automatico richiede un collegamento di pubblicazione per ciascuna piattaforma e un file finale approvato.</p>';
    settings.append(publishing);
    Promise.all([fetch('/api/accounts',{cache:'no-store'}),fetch('/api/calendar',{cache:'no-store'})]).then(async responses => {
      if (responses.some(r => !r.ok)) throw Error('Stato non disponibile');
      const [accounts,calendar] = await Promise.all(responses.map(r=>r.json()));
      const drafts = Array.isArray(calendar.items) ? calendar.items.length : 0;
      $('content-publishing-status').textContent = `${drafts} ${drafts===1?'bozza locale':'bozze locali'} · Invio automatico: non configurato nel server della dashboard · Instagram: ${accounts.accounts?.instagram?.username ? '@'+accounts.accounts.instagram.username+' (profilo verificato)' : 'profilo non verificato'}.`;
    }).catch(() => { $('content-publishing-status').textContent = 'Stato di pubblicazione non disponibile.'; });
  }
  function profilesReady() { return typeof FOLLOWING !== 'undefined' && Array.isArray(FOLLOWING) && FOLLOWING.length > 0; }
})();
