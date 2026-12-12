(function(){
  const modal=document.getElementById('modalPopup'),download=document.getElementById('mDownloadBtn');if(!modal||!download)return;
  const actions=modal.querySelector('.modal-header-actions');actions.prepend(download);
  const pdf=document.getElementById('mPdf');
  if(pdf){pdf.innerHTML='PDF';pdf.title='Scarica PDF con link al video e script';download.after(pdf);}
  const whatsapp=document.getElementById('mWhatsAppPdf');
  if(whatsapp)pdf.after(whatsapp);
  download.className='modal-download-primary';download.removeAttribute('onclick');download.removeAttribute('download');download.setAttribute('role','button');download.setAttribute('aria-label','Scarica video');download.title='Scarica il file disponibile in archivio';download.innerHTML='<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 3v12m-5-5 5 5 5-5M5 16v4h14v-4"/></svg><span>Scarica video</span>';
  const status=document.createElement('p');status.id='modal-download-status';status.setAttribute('role','status');status.hidden=true;modal.querySelector('.modal-top-creator-bar').after(status);
  const ai=document.getElementById('btnModalAiAnalyze');if(ai){ai.querySelector('span:last-child').textContent='Invia a un assistente';}
  const opened=window.openModalVideo;window.openModalVideo=function(){status.hidden=true;status.textContent='';const result=opened.apply(this,arguments);download.removeAttribute('download');download.href='#';download.title='Scarica il file locale nel suo formato originale';return result;};
  download.onclick=async event=>{
    event.preventDefault();event.stopPropagation();if(download.getAttribute('aria-disabled')==='true')return;
    const sc=typeof MODAL_VIDEO!=='undefined'?MODAL_VIDEO?.shortcode:null;if(!sc)return;
    download.setAttribute('aria-disabled','true');status.hidden=false;status.textContent='Verifica del file…';
    try{
      const response=await fetch('/api/local-video-status?shortcode='+encodeURIComponent(sc),{cache:'no-store'});const data=await response.json();
      if(!response.ok||!data.ok)throw Error(data.error||'Verifica del file non riuscita.');
      if(!data.available){status.textContent='Scarico il video da Instagram…';const r=await fetch('/api/play?shortcode='+encodeURIComponent(sc),{cache:'no-store'});if(!r.ok){const e=await r.json().catch(()=>({}));throw Error(e.error||'Video non scaricabile da Instagram.');}r.body?.cancel();data.source=new URL(r.url).pathname;}
      const match=String(data.source||'').match(/^\/media\/([A-Za-z0-9_-]+\.(?:mp4|webm))$/);if(!match||!match[1].startsWith(sc+'.'))throw Error('Percorso del file non valido.');
      const file=await fetch(data.source,{method:'HEAD',cache:'no-store'});if(!file.ok)throw Error('File non disponibile (HTTP '+file.status+').');
      const link=document.createElement('a');link.href=data.source;link.download=match[1];download.after(link);link.click();link.remove();
      status.textContent='Download richiesto al browser: '+match[1];
    }catch(error){status.textContent='Download non avviato: '+error.message;}finally{download.removeAttribute('aria-disabled');}
  };
  download.addEventListener('keydown',event=>{if(event.key===' '){event.preventDefault();download.click();}});
})();
