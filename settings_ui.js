(function () {
  'use strict';
  const panel=document.getElementById('panelSettings'); if(!panel)return;
  const $=id=>document.getElementById(id);
  const text=(id,value)=>{const node=$(id);if(node&&node.textContent!==value)node.textContent=value;};
  // Sezioni in ordine logico; le schede aggiunte da altri file (Stato dei contenuti, Pubblicazione, HQ) vengono spostate qui da arrange().
  const SECTIONS=[['set-auto','Automazione','Quando cercare nuovi video e come elaborarli.'],['set-stato','Stato dei contenuti','Quanti video ci sono, cosa è pronto e cosa va recuperato.'],
    ['set-ig','Instagram e pubblicazione','Accesso alla raccolta e bozze da pubblicare.'],['set-proc','Procedure, SOP e regole','Le regole e le procedure che Claude e Codex seguono, lette ora dai file.'],
    ['set-ai','Assistenti AI','Codex, Claude e il quartier generale degli agenti.'],['set-adv','Avanzate','Link condiviso e cronologia dei lavori.']];
  panel.innerHTML=`<div class="settings-workspace">
    <header class="settings-heading"><h2>Impostazioni</h2><p>Le modifiche valgono per i prossimi lavori.</p>
      <nav class="settings-index" aria-label="Sezioni delle impostazioni">${SECTIONS.map(([id,t])=>`<a href="#${id}" data-goto="${id}">${t}</a>`).join('')}</nav></header>
    ${SECTIONS.map(([id,t,d])=>`<section class="settings-group" id="${id}" aria-labelledby="${id}-t"><div class="settings-group-head"><h2 id="${id}-t">${t}</h2><p>${d}</p></div></section>`).join('')}
  </div>`;
  const group=id=>panel.querySelector('#'+id);
  group('set-auto').insertAdjacentHTML('beforeend',`<section class="settings-card" aria-labelledby="automation-title"><h3 id="automation-title">Controllo automatico</h3>
      <p>Controlla la raccolta, scarica i video nuovi, trascrive l’audio e prepara la versione italiana.</p>
      <form id="workflow-settings-form"><label class="settings-toggle"><input id="workflow-enabled" type="checkbox"> Elaborazione abilitata</label>
        <div class="settings-form-row"><label for="workflow-interval">Controlla nuovi video ogni (minuti)<input id="workflow-interval" type="number" min="0" max="1440" step="1" required inputmode="numeric"><span class="settings-hint">0 = solo quando premi “Controlla ora”.</span></label><button type="submit" class="settings-primary">Salva</button></div>
        <p id="workflow-save-status" role="status"></p>
      </form>
      <div class="settings-actions"><button type="button" data-workflow-action="scan">Controlla ora</button><button type="button" data-workflow-action="pause">Pausa dopo il video corrente</button><button type="button" data-workflow-action="start">Riprendi</button></div>
      <div class="settings-facts"><div><span>Stato</span><strong id="workflow-current">Verifica in corso…</strong></div><div><span>Prossimo controllo</span><strong id="workflow-next">Da verificare</strong></div><div><span>Controllo precedente</span><strong id="workflow-last">Da verificare</strong></div></div>
      <p id="workflow-progress" role="status" hidden></p><p id="workflow-estimate" class="settings-hint" hidden></p><p id="workflow-delay" class="settings-hint"></p>
    </section>
    <section class="settings-card" aria-labelledby="engine-title"><h3 id="engine-title">Trascrizione e traduzione</h3><div class="settings-facts"><div><span>Trascrizione</span><strong id="workflow-transcriber">Da verificare</strong><p id="workflow-transcription-cost" class="settings-hint"></p></div><div><span>Traduzione in uso</span><strong id="workflow-translator">Da verificare</strong><p id="workflow-translation-cost" class="settings-hint"></p></div></div>
      <form id="workflow-engine-form"><label for="workflow-translation-engine">Traduzione per i prossimi video<select id="workflow-translation-engine"><option value="claude">Claude Sonnet (se non risponde, Codex)</option><option value="codex">Codex (se non risponde, Claude)</option></select></label><p id="workflow-engine-notice" class="settings-hint"></p>
      <details class="settings-details"><summary>Prestazioni del PC</summary><div class="settings-form-row"><label for="workflow-threads">Thread CPU<input id="workflow-threads" type="number" min="1" max="4" step="1" required></label><label for="workflow-beam">Precisione della trascrizione<input id="workflow-beam" type="number" min="1" max="5" step="1" required><span class="settings-hint">Valori più alti sono più lenti; i testi automatici restano da controllare.</span></label></div></details>
      <button type="submit" class="settings-primary">Salva motori</button><p id="workflow-engine-result" role="status"></p></form><p id="workflow-cache-policy" class="settings-hint"></p>
    </section>`);
  group('set-stato').insertAdjacentHTML('beforeend',`<section class="settings-card" id="settings-archive" aria-labelledby="archive-title"><h3 id="archive-title">Archivio: trascrizioni e traduzioni</h3>
      <p>Tutti i video dell’archivio, anche quelli salvati prima. I video senza parlato sono separati; quelli non scaricabili restano come errori.</p>
      <div class="settings-facts settings-archive-facts"><div><span>In attesa / in corso</span><strong id="archive-pending">—</strong></div><div><span>Senza parlato</span><strong id="archive-speech">—</strong></div><div><span>Da recuperare</span><strong id="archive-errors">—</strong></div></div>
      <p id="archive-note" class="settings-hint" role="status">Lettura dello stato dell’intero archivio…</p>
    </section>`);
  group('set-ig').insertAdjacentHTML('beforeend',`<section class="settings-card" aria-labelledby="connection-title"><h3 id="connection-title">Raccolta Instagram</h3><p id="workflow-connection">Verifica dell’accesso…</p><div id="settings-account-links" class="settings-actions"><a class="settings-link-button" id="workflow-source" target="_blank" rel="noopener noreferrer">Apri la raccolta ↗</a><a class="settings-link-button" href="/instagram-status.html#monitor">Collegamento e dettagli</a></div><p class="settings-hint">Per scaricare video nuovi servono PC acceso, Chrome autorizzato e accesso alla raccolta. I video già scaricati si elaborano anche senza.</p></section>`);
  group('set-proc').insertAdjacentHTML('beforeend',`<section class="settings-card settings-procedure" aria-label="Libreria delle procedure"><div id="settings-procedure-lib"></div></section>`);
  group('set-ai').insertAdjacentHTML('beforeend',`<section class="settings-card" aria-labelledby="assistants-title"><h3 id="assistants-title">Codex e Claude</h3><p>Fai domande su un reel. Prima di rispondere leggono le regole fisse della sezione “Procedure, SOP e regole”.</p><div id="settings-assistants" class="settings-actions"></div></section>`);
  group('set-adv').insertAdjacentHTML('beforeend',`<section class="settings-card" aria-labelledby="links-title"><h3 id="links-title">Link condiviso</h3><p>Il link per aprire lo Studio da iPad o da un altro computer, in sola lettura.</p><nav id="settings-links" aria-label="Collegamenti avanzati" class="settings-actions"></nav></section>
    <details class="settings-card settings-details"><summary>Ultime elaborazioni</summary><p class="settings-hint">Tempi misurati dei lavori conclusi.</p><div id="workflow-history">Nessuna cronologia disponibile.</div></details>`);
  // schede aggiunte da altri file: Stato dei contenuti (workspace_polish.js), Pubblicazione (content_upgrades.js), HQ 3D (dashboard_hq.js)
  function arrange(){
    const ws=panel.querySelector('.settings-workspace');if(!ws)return;
    const move=(node,id,first)=>{if(node&&node.parentElement!==group(id)){first?group(id).querySelector('.settings-group-head').after(node):group(id).append(node);}};
    const proc=$('settings-processing'),archive=$('settings-archive');
    if(proc&&archive&&!proc.contains($('archive-note'))){const h=proc.querySelector('h3');if(h)h.textContent='Avanzamento';const d=proc.querySelector('h3+p');if(d)d.textContent='Video in archivio, lavori in corso e video da recuperare.';proc.append(...archive.querySelectorAll('.settings-archive-facts,#archive-note'));archive.remove();}
    move(proc,'set-stato',true);
    move($('content-publishing-status')?.closest('.settings-card'),'set-ig');
    move($('settings-hq'),'set-ai');
    for(const node of [...ws.children])if(node.matches('.settings-card'))move(node,'set-adv');
  }
  arrange();new MutationObserver(arrange).observe(panel.querySelector('.settings-workspace'),{childList:true});
  panel.querySelector('.settings-index').addEventListener('click',e=>{const a=e.target.closest('[data-goto]');if(!a)return;e.preventDefault();group(a.dataset.goto)?.scrollIntoView({behavior:'smooth',block:'start'});});
  let procedureLib=null;
  // procedure_ui.js/.css (anche in sop.html) si caricano solo la prima volta che apri le Impostazioni
  const PROC_V='20261210p1';
  function mountProcedure(){
    if(procedureLib)return procedureLib.reload();
    if(window.MydraProcedure){procedureLib=window.MydraProcedure.mount($('settings-procedure-lib'),{compact:true,idPrefix:'settings-pr'});return;}
    if(document.getElementById('procedure-ui-js'))return;
    const css=document.createElement('link');css.rel='stylesheet';css.href='/procedure_ui.css?v='+PROC_V;document.head.append(css);
    const js=document.createElement('script');js.id='procedure-ui-js';js.src='/procedure_ui.js?v='+PROC_V;js.onload=mountProcedure;document.head.append(js);
  }
  let current=null,dirtyAutomation=false,dirtyEngines=false,archiveLastRefresh=0,archiveRefreshPromise=null;
  const api=async(path,body)=>{const response=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});const data=await response.json();if(!response.ok||!data.ok)throw Error(data.error||'Operazione non riuscita');return data;};
  const when=value=>value?new Date(value).toLocaleString('it-IT'):'Nessun controllo registrato';
  const duration=value=>Number.isFinite(value)?Math.floor(value/60)+' min '+Math.round(value%60)+' s':'—';
  async function refreshArchive(force=false){
    if(archiveRefreshPromise)return archiveRefreshPromise;
    if(!force&&Date.now()-archiveLastRefresh<10000)return;
    archiveLastRefresh=Date.now();
    archiveRefreshPromise=(async()=>{try{
      const [a,b]=await Promise.all([fetch('/api/transcription-status',{cache:'no-store'}),fetch('/api/collection/status',{cache:'no-store'})]);
      if(!a.ok||!b.ok)throw Error('Stato archivio non disponibile');
      const x=await a.json(),q=await b.json(),c=q.counts||{};
            text('archive-pending',String((c.pending||0)+(q.activeJob?1:0)));text('archive-speech',String(x.noSpeech??'—'));
      text('archive-errors',String(c.error||0));
      const failed=q.recent?.find(j=>j.status==='error'&&j.error);
      const message=(c.error||0)>0?`${c.error} ${c.error===1?'video richiede':'video richiedono'} recupero${failed?` (${failed.shortcode}: ${failed.error})`:''}. I video in attesa restano in coda.`:
        (c.pending||0)>0||q.activeJob?`Coda attiva: i video precedenti vengono elaborati uno alla volta. I risultati restano salvati anche dopo aver chiuso la pagina.`:'Archivio aggiornato. I video senza parlato sono separati dai lavori da elaborare.';
      text('archive-note',message);
    }catch(e){text('archive-note','Impossibile aggiornare i conteggi; la coda salvata non viene modificata.');}finally{archiveRefreshPromise=null;}})();
    return archiveRefreshPromise;
  }
  function engineNotice(){
    const chosen=$('workflow-translation-engine').value;
    text('workflow-engine-notice','Il testo diventa un copione italiano da registrare: stessa storia e stesso significato, frasi chiave tenute, modi di dire adattati. Usa il tuo abbonamento '+(chosen==='codex'?'ChatGPT (Codex)':'Claude')+'; se non risponde passa da solo all’altro.');
  }
  function update(s){
    current=s;const settings=s.settings||{},scheduler=s.scheduler||{},timing=s.timing||{};
    refreshArchive();
    if(!dirtyAutomation){$('workflow-enabled').checked=!!s.enabled;$('workflow-interval').value=settings.intervalMinutes??s.intervalMinutes??0;}
    if(!dirtyEngines){$('workflow-translation-engine').value=settings.translationEngine||'claude';$('workflow-threads').value=settings.cpuThreads??2;$('workflow-beam').value=settings.beamSize??2;}
    const scanWaiting=scheduler.state==='scanning'&&s.activeJob&&!s.progress;
    text('workflow-current',scanWaiting?'Scansione raccolta; acquisizione in attesa':window.mydraMonitorPresentation?.(s).label||s.message||'Da verificare');
    const interval=settings.intervalMinutes??s.intervalMinutes;
    text('workflow-next',!s.enabled?'In pausa':scheduler.state==='scanning'?'Al termine della scansione':interval===0?'Solo su richiesta':scheduler.nextScanAt||s.nextScanAt?when(scheduler.nextScanAt||s.nextScanAt):'In attesa di pianificazione');
    text('workflow-last',when(scheduler.lastScanFinishedAt||s.lastScan?.at));
    text('workflow-delay',scheduler.delayReason||'');
    const progress=window.mydraProgressPresentation?.(s);
    const elapsed=s.activeJob&&Number.isFinite(timing.elapsedSeconds)?'Video '+s.activeJob+' · tempo trascorso '+duration(timing.elapsedSeconds):'';
    $('workflow-progress').hidden=!progress&&!elapsed;text('workflow-progress',progress?.text||elapsed);
    const eta=Number.isFinite(timing.estimatedSecondsRemaining)&&timing.estimatedSecondsRemaining>=0;
    $('workflow-estimate').hidden=!eta;
    text('workflow-estimate',eta?'Stima residua '+(timing.estimatedScope==='current_stage'?'della fase':'del video')+': circa '+duration(timing.estimatedSecondsRemaining)+(timing.estimateSamples?' · '+timing.estimateSamples+' campioni':'')+'. '+(timing.estimateNotice||'Il tempo effettivo può variare.'):'');
    text('workflow-connection',s.instagram?.accessible===true?'Accesso alla raccolta verificato.':s.instagram?.error||'Accesso alla raccolta da verificare.');
    const source=$('workflow-source');if(/^https:\/\/www\.instagram\.com\//.test(s.sourceUrl||''))source.href=s.sourceUrl;
    const engines=s.engines||{},transcription=engines.transcription||{},translation=engines.translation||{};
    text('workflow-transcriber',transcription.label||[settings.transcriptionEngine,settings.transcriptionModel].filter(Boolean).join(' · ')||'In attesa del motore effettivo');
    text('workflow-translator',translation.label||settings.translationEngine||'In attesa del motore effettivo');
    text('workflow-transcription-cost',transcription.softwareCost==='free'?'Software gratuito, elaborazione sul PC.':transcription.softwareCost?'Costo software: '+transcription.softwareCost:'Costo non comunicato dal motore.');
    text('workflow-translation-cost',translation.softwareCost==='free'?'Software gratuito, elaborazione locale.':translation.softwareCost==='account_dependent'?'Richiede un account: disponibilità e costi dipendono dal piano.':'Costo non comunicato dal motore.');
    engineNotice();
    text('workflow-cache-policy',engines.cachePolicy||'');
    const history=$('workflow-history'),signature=JSON.stringify(s.history||[]);
    if(history.dataset.signature!==signature){history.dataset.signature=signature;history.replaceChildren();if(!s.history?.length)history.textContent='Nessuna elaborazione conclusa registrata.';for(const job of s.history||[]){const row=document.createElement('p');row.className='settings-history-row';const a=document.createElement('a');a.href='/?reel='+encodeURIComponent(job.shortcode);a.textContent=job.shortcode;row.append(a,' · '+({done:'Completato',error:'Errore',no_speech:'Senza parlato'}[job.outcome]||job.outcome)+' · '+duration(job.totalSeconds));history.append(row);}}
  }
  $('workflow-settings-form').addEventListener('input',()=>dirtyAutomation=true);
  $('workflow-engine-form').addEventListener('input',()=>dirtyEngines=true);
  $('workflow-translation-engine').addEventListener('change',engineNotice);
  $('workflow-settings-form').onsubmit=async e=>{
    e.preventDefault();const button=e.submitter;button.disabled=true;text('workflow-save-status','Salvataggio…');
    try{if(!current)throw Error('Attendi il ripristino del collegamento con il server.');const enabled=$('workflow-enabled').checked;await api('/api/collection/settings',{intervalMinutes:Number($('workflow-interval').value)});if(enabled!==!!current.enabled)await api('/api/collection/control',{action:enabled?'start':'pause'});dirtyAutomation=false;await window.refreshCollectionStatus();text('workflow-save-status','Automazione salvata. Il lavoro già in corso conserva le sue impostazioni.');}catch(err){text('workflow-save-status','Salvataggio da verificare: '+err.message);}finally{button.disabled=false;}
  };
  $('workflow-engine-form').onsubmit=async e=>{
    e.preventDefault();const button=e.submitter;button.disabled=true;text('workflow-engine-result','Salvataggio…');
    try{await api('/api/collection/settings',{translationEngine:$('workflow-translation-engine').value,cpuThreads:Number($('workflow-threads').value),beamSize:Number($('workflow-beam').value)});dirtyEngines=false;await window.refreshCollectionStatus();text('workflow-engine-result','Impostazioni salvate per i prossimi lavori.');}catch(err){text('workflow-engine-result','Motori non aggiornati: '+err.message);}finally{button.disabled=false;}
  };
  panel.querySelectorAll('[data-workflow-action]').forEach(button=>button.onclick=async()=>{button.disabled=true;try{await api('/api/collection/control',{action:button.dataset.workflowAction});dirtyAutomation=false;await window.refreshCollectionStatus();text('workflow-save-status','Richiesta ricevuta. Lo stato sopra indica l’attività effettiva.');}catch(err){text('workflow-save-status',err.message);}finally{button.disabled=false;}});
  // Configuration and assistant controls live in Settings, outside the daily content workflow.
  const accountButton=$('btnNavIgAccount');if(accountButton){accountButton.classList.remove('nav-item-btn','jg-nav-btn');accountButton.classList.add('settings-link-button');$('settings-account-links').append(accountButton);accountButton.querySelectorAll('.badge-pill').forEach(x=>x.remove());}
  for(const element of document.querySelectorAll('.bankio-header-mcp-btn,#btnTopAccount,#shareTunnelStatusBadge')){if(element.id==='shareTunnelStatusBadge')$('settings-links').append(element);else element.remove();}
  const sidebarProfile=document.querySelector('.jg-sidebar-profile');if(sidebarProfile){sidebarProfile.onclick=()=>window.openWorkflowSettings();sidebarProfile.title='Apri impostazioni';}
  const settingsLabel=$('btnNavSettings');if(settingsLabel){const label=[...settingsLabel.querySelectorAll('span')].find(n=>n.textContent.includes('Impostazioni'));if(label)label.textContent='Impostazioni';}
  const originalSwitch=window.switchTab;
  window.switchTab=function(tab){const result=originalSwitch.apply(this,arguments);if(tab==='settings')mountProcedure();if(tab==='settings'||tab==='igaccount'){$('btnNavSettings')?.classList.add('active');text('pageTitle',tab==='settings'?'Impostazioni':'Profilo Instagram');}else if(tab==='classify')text('pageTitle','Studio Contenuti');else if(tab==='torecord'||tab==='to-record')text('pageTitle','Da Registrare');return result;};
  window.openWorkflowSettings=()=>{window.switchTab('settings');window.refreshCollectionStatus?.();};
  window.addEventListener('mydra:collection-status',e=>update(e.detail));
  window.addEventListener('mydra:collection-unavailable',()=>{current=null;text('workflow-current','Server non raggiungibile');text('workflow-next','Da verificare');text('workflow-connection','Accesso alla raccolta non verificabile: server non raggiungibile.');for(const id of ['workflow-progress','workflow-estimate']){$(id).hidden=true;text(id,'');}text('workflow-delay','Lo stato sarà aggiornato quando il server risponderà. Le modifiche non salvate restano nei campi.');});
  if(window.mydraCollectionStatus)update(window.mydraCollectionStatus);
  if(panel.classList.contains('active-panel'))mountProcedure();
})();
