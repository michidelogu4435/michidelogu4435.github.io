(function(){
  const $=id=>document.getElementById(id),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const settings=document.querySelector('#panelSettings .settings-workspace');
  if(settings){
    const card=document.createElement('section');card.className='settings-card';card.id='settings-processing';card.innerHTML='<h3>Stato dei contenuti</h3><p>Avanzamento del catalogo e delle elaborazioni in corso.</p>';
    for(const selector of ['.jg-live-ai-capsule','.jg-stats-grid','#pipeline-overview']){const node=document.querySelector(selector);if(node)card.append(node);}
    settings.insertBefore(card,settings.children[2]||null);
    card.querySelectorAll('.jg-stat-card').forEach(node=>{node.removeAttribute('onclick');node.removeAttribute('tabindex');node.removeAttribute('role');node.style.cursor='default';});
    const manage=$('pipeline-manage');if(manage){manage.textContent='Monitor dettagliato';}
  }
  document.querySelector('.jg-greeting-wrap')?.remove();
  const doneFilter=$('pillBtn_DONE');if(doneFilter)doneFilter.remove();
  const profilePanel=$('panelFollowers');
  if(profilePanel){
    $('btnNavFollowers')?.remove();
    profilePanel.innerHTML='<header class="profiles-heading"><h2>Profili Instagram</h2><p>I profili presenti nell’archivio. Le metriche disponibili risalgono all’ultima raccolta dei dati.</p></header><div class="profiles-search"><label class="sr-only" for="followerSearchInput">Cerca profili</label><input id="followerSearchInput" type="search" placeholder="Cerca nome o username" oninput="handleFollowerSearch()"><span id="followerCountDisplay"></span></div><div class="followers-grid" id="followersGrid"></div>';
    const nav=document.createElement('button');nav.id='btnNavFollowers';nav.className='nav-item-btn jg-nav-btn';nav.textContent='Profili Instagram';nav.onclick=()=>switchTab('followers');$('btnNavSettings')?.before(nav);
    window.renderFollowers=function(){
      const query=String($('followerSearchInput')?.value||'').trim().toLowerCase(),profiles=typeof FOLLOWING!=='undefined'?FOLLOWING:[],videos=typeof VIDEOS!=='undefined'?VIDEOS:[];
      const counts=new Map();for(const v of videos){const name=(v.creator||'').replace(/^@/,'').toLowerCase();counts.set(name,(counts.get(name)||0)+1);}
      const list=profiles.filter(p=>[(p.username||''),(p.fullName||p.full_name||'')].join(' ').toLowerCase().includes(query));
      $('followerCountDisplay').textContent=list.length+' di '+profiles.length+' profili';
      $('followersGrid').innerHTML=list.length?list.map(p=>{const username=String(p.username||'').replace(/^@/,'');if(!/^[\w.]{1,30}$/.test(username))return'';const avatar=p.avatar||p.profilePicUrl||p.profile_pic_url||'',count=counts.get(username.toLowerCase())||0,name=p.fullName||p.full_name||username;
        return `<article class="profile-card-clean"><div class="profile-identity"><div class="profile-avatar-clean">${avatar?`<img src="${esc(avatar)}" alt="" loading="lazy" onerror="this.hidden=true">`:esc(username.slice(0,2).toUpperCase())}</div><div><h3>${esc(name)}</h3><p>@${esc(username)}</p></div></div><p class="profile-bio">${esc(p.bio||'')}</p><div class="profile-card-actions"><a href="https://www.instagram.com/${encodeURIComponent(username)}/" target="_blank" rel="noopener noreferrer">Apri profilo ↗</a>${count?`<button type="button" data-profile-videos="${esc(username)}">${count} video in archivio</button>`:''}</div></article>`;}).join(''):'<p>Nessun profilo corrisponde alla ricerca.</p>';
    };
    $('followersGrid').addEventListener('click',e=>{const button=e.target.closest('[data-profile-videos]');if(!button)return;resetAllFilters();window.CURRENT_CREATOR_FILTER=button.dataset.profileVideos;renderVideos();switchTab('classify');});
    const originalSwitch=window.switchTab;window.switchTab=function(tab){const result=originalSwitch.apply(this,arguments);if(tab==='followers'){$('pageTitle').textContent='Profili Instagram';$('pageSubtitle').textContent='Profili presenti nell’archivio';}return result;};
    if(typeof FOLLOWING!=='undefined'&&FOLLOWING.length)window.renderFollowers();
  }
  const ref=$('mTabBtnRef');if(ref)ref.textContent='Riferimenti';
  const script=$('mTabBtnScript');if(script)script.textContent='Script';
  const meta=$('mTabBtnMeta');if(meta)meta.textContent='Dettagli';
  const reprocess=$('btnModalQuickRetranscribe');if(reprocess){reprocess.textContent='Ritrascrivi';reprocess.title='Elabora di nuovo la trascrizione di questo video';const speed=$('btnVideoSpeed');if(speed)reprocess.after(speed);}
  const footer=document.querySelector('#modalPopup .modal-left-footer');
  if(footer){footer.classList.add('player-actions-clean');footer.querySelectorAll('[onmouseover],[onmouseout]').forEach(node=>{node.removeAttribute('onmouseover');node.removeAttribute('onmouseout');});const caption=footer.querySelector('div:nth-child(2)>span');if(caption)caption.textContent='';const prev=footer.querySelector('[onclick="openPrevModalVideo()"]');if(prev){prev.textContent='←';prev.title='Reel precedente';prev.setAttribute('aria-label','Reel precedente');}const next=footer.querySelector('[onclick="openNextModalVideo()"]');if(next){next.textContent='→';next.title='Reel successivo';next.setAttribute('aria-label','Reel successivo');}}
  const videoDownload=$('mDownloadBtn');if(videoDownload){const label=videoDownload.querySelector('span');if(label)label.textContent='Scarica video';videoDownload.title='Scarica il file video disponibile';}
  document.querySelector('.jg-sidebar-profile .jg-btn-sync')?.remove();
  document.querySelectorAll('.btn-toggle-sidebar').forEach(button=>{button.classList.remove('ap-emoji');button.setAttribute('aria-label','Mostra o nascondi il menu');button.innerHTML='<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/></svg>';});
  document.querySelectorAll('#modalPopup .modal-header-actions button').forEach(button=>{if(!button.textContent.trim()&&!button.querySelector('svg'))button.style.setProperty('display','none','important');});
})();
