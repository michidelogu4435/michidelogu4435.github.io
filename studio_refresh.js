(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const nav = $('btnNavSettings');
  if (nav) {
    const assistant = document.createElement('a');
    assistant.id = 'studio-assistants-link';
    assistant.href = '/agents.html';
    assistant.className = 'nav-item-btn jg-nav-btn';
    assistant.innerHTML = '<span class="item-left"><span class="jg-nav-icon" aria-hidden="true">✦</span><span>Codex e Claude</span></span><span class="studio-ai-dot" aria-hidden="true"></span>';
    // Sezione "Codex e Claude" tolta dal menu su richiesta di Michi (10/12).
    if (['localhost','127.0.0.1'].includes(location.hostname)) {
      const songs=document.createElement('a');songs.href='/canzoni.html';songs.className='nav-item-btn jg-nav-btn';songs.textContent='♫ Canzoni e musica';nav.before(songs);
      const music=document.createElement('a');music.href='/tendenze.html';music.className='nav-item-btn jg-nav-btn';music.textContent='Tendenze e catalogo';nav.before(music);
      const sfx=document.createElement('a');sfx.id='navSfxLink';sfx.href='/sound-effect.html';sfx.className='nav-item-btn jg-nav-btn';sfx.textContent='Sound effect';nav.before(sfx);
    }
    const refreshAssistants = async () => {
      try {
        const response = await fetch('/api/agents/status', {cache:'no-store'});
        if (!response.ok) throw Error('Stato non disponibile');
        const data = await response.json();
        const codex = data.agents?.codex?.authenticated;
        const claude = data.agents?.claude?.authenticated;
        assistant.dataset.connected = codex && claude ? 'yes' : 'no';
        assistant.title = `Codex: ${codex ? 'collegato' : 'da collegare'} · Claude Code: ${claude ? 'collegato' : 'da collegare'}`;
        assistant.setAttribute('aria-label', assistant.title + '. Apri gli assistenti');
      } catch {
        assistant.dataset.connected = 'unknown';
        assistant.title = 'Stato degli assistenti non disponibile';
      }
    };
    refreshAssistants();
    setInterval(() => { if (!document.hidden) refreshAssistants(); }, 60000);
  }

  const sections = $('transcriptSections');
  if (sections) {
    sections.removeAttribute('style');
    sections.querySelector('[data-section-filter="ALL"]').textContent = 'Tutti';
    const grid = $('videosGrid');
    const loadMore = document.createElement('button');
    loadMore.id = 'studio-load-more';
    loadMore.type = 'button';
    loadMore.setAttribute('aria-controls', 'videosGrid');
    loadMore.addEventListener('click', () => {
      window.MYDRA_VISIBLE_LIMIT = (window.MYDRA_VISIBLE_LIMIT || 80) + 80;
      window.renderVideos();
    });
    grid.after(loadMore);
    const originalRender = window.renderVideos;
    if (typeof originalRender === 'function') {
      window.renderVideos = function (...args) {
        const result = originalRender.apply(this, args);
        const videos = typeof VIDEOS !== 'undefined' ? VIDEOS : [];
        const counts = {
          ALL: videos.length,
          DONE: videos.filter(isItalianTranscript).length,
          NOSPEECH: videos.filter(v => v.noSpeech).length
        };
        counts.TODO = counts.ALL - counts.DONE - counts.NOSPEECH;
        for (const button of sections.querySelectorAll('[data-section-filter]')) {
          const key = button.dataset.sectionFilter;
          const label = {ALL:'Tutti', DONE:'Con trascrizione', TODO:'Da completare', NOSPEECH:'Senza parlato'}[key];
          button.textContent = `${label} (${counts[key]})`;
          button.classList.toggle('is-active', button.getAttribute('aria-pressed') === 'true');
        }
        const shown = window.LAST_FILTERED_VIDEOS?.length || 0;
        const visible = Math.min(shown, window.MYDRA_VISIBLE_LIMIT || 80);
        loadMore.hidden = visible >= shown;
        loadMore.textContent = `Mostra altri video · ${visible} di ${shown} visibili`;
        return result;
      };
      window.renderVideos();
    }
  }

  const player = $('modalPlayerSlot');
  if (player && typeof window.openModalVideo === 'function') {
    const instagram = document.createElement('a');
    instagram.id = 'studio-instagram-link';
    instagram.target = '_blank';
    instagram.rel = 'noopener noreferrer';
    instagram.textContent = 'Apri Reel originale su Instagram ↗';
    instagram.title = 'Guarda il Reel originale su Instagram';
    const copyScript = $('btnCopyFullScript');
    const topAction = $('btnModalAiAnalyze');
    if (topAction) { topAction.before(instagram); }
    else if (copyScript) copyScript.replaceWith(instagram);
    else player.before(instagram);
    instagram.textContent = 'Apri su Instagram ↗';
    instagram.style.cssText = 'display:inline-flex;align-items:center;justify-content:center;flex:0 0 auto;width:auto;max-width:none;min-height:44px;margin:0;padding:10px 14px;white-space:nowrap;font-size:13px;font-weight:700';
    const copyLink = document.createElement('button');
    copyLink.id = 'studio-copy-reel-link';
    copyLink.type = 'button';
    copyLink.textContent = 'Copia link del Reel';
    copyLink.style.cssText = instagram.style.cssText;
    copyLink.setAttribute('aria-live', 'polite');
    instagram.after(copyLink);
    instagram.parentElement.classList.add('studio-reel-toolbar');
    instagram.parentElement.setAttribute('aria-label', 'Azioni del Reel');
    instagram.parentElement.querySelector('.btn-close-modal')?.setAttribute('aria-label', 'Chiudi Reel');
    const toolbar = instagram.parentElement;
    const header = toolbar.closest('.modal-top-creator-bar');
    const close = toolbar.querySelector('.btn-close-modal');
    if (close && header) {
      close.style.setProperty('width', '44px', 'important');
      close.style.setProperty('height', '44px', 'important');
      header.append(close);
    }
    const primary = document.createElement('div');
    primary.className = 'studio-reel-primary';
    primary.setAttribute('role', 'group');
    primary.setAttribute('aria-label', 'Fonte e registrazione');
    toolbar.append(primary);
    for (const el of [instagram, copyLink, $('btnModalToggleToRecord')]) if (el) primary.append(el);
    const more = document.createElement('section');
    more.className = 'studio-reel-more';
    more.setAttribute('aria-label', 'Download, condivisione e assistenti');
    const secondary = document.createElement('div');
    secondary.className = 'studio-reel-secondary';
    for (const id of ['mDownloadBtn', 'mPdf', 'mWhatsAppPdf', 'btnCopyFullScript', 'btnModalAiAnalyze']) {
      const el = $(id);
      if (el) {
        for (const property of ['background', 'color', '-webkit-text-fill-color', 'border', 'border-radius', 'padding', 'font-size', 'font-weight', 'box-shadow']) el.style.removeProperty(property);
        secondary.append(el);
      }
    }
    more.append(secondary);
    toolbar.append(more);
    // Actions have their own layout row, outside the legacy fixed-height profile header.
    if (header) header.after(toolbar);
    let copyReset;
    copyLink.addEventListener('click', async () => {
      const url = syncReelSource();
      if (!url) return;
      try {
        await Promise.race([navigator.clipboard.writeText(url), new Promise((_, reject) => setTimeout(() => reject(Error('clipboard timeout')), 3500))]);
        copyLink.textContent = 'Link copiato!';
        clearTimeout(copyReset);
        copyReset = setTimeout(() => { copyLink.textContent = 'Copia link del Reel'; }, 2200);
      } catch (_) { window.prompt('Copia il link originale del Reel:', url); }
    });
    function syncReelSource() {
      const reel = typeof MODAL_VIDEO !== 'undefined' ? MODAL_VIDEO : null;
      const code = String(reel?.shortcode || '');
      clearTimeout(copyReset);
      copyLink.textContent = 'Copia link del Reel';
      copyLink.disabled = !/^[A-Za-z0-9_-]{5,32}$/.test(code);
      if (/^[A-Za-z0-9_-]{5,32}$/.test(code)) {
        let url = `https://www.instagram.com/reel/${code}/`;
        try {
          const candidate = new URL(reel?.post || '');
          if (candidate.protocol === 'https:' && ['instagram.com', 'www.instagram.com'].includes(candidate.hostname) && /^\/(?:[\w.]+\/)?(?:reel|p)\/[A-Za-z0-9_-]+\/?$/.test(candidate.pathname) && candidate.pathname.replace(/\/$/, '').endsWith('/' + code)) url = candidate.href;
        } catch (_) {}
        instagram.href = url;
        instagram.title = 'Fonte originale: ' + url;
        instagram.setAttribute('aria-label', 'Apri su Instagram: ' + url);
        instagram.hidden = false;
        return url;
      } else {
        instagram.removeAttribute('href');
        instagram.hidden = true;
        return '';
      }
    }
    const openVideo = window.openModalVideo;
    window.openModalVideo = function (...args) {
      const result = openVideo.apply(this, args);
      syncReelSource();
      return result;
    };
    syncReelSource();
  }

  const askFromVideo = $('btnModalAiAnalyze');
  if (askFromVideo) askFromVideo.hidden = true; // sezione Codex e Claude tolta (10/12)
  if (false) {
    askFromVideo.removeAttribute('onclick');
    askFromVideo.textContent = 'Chiedi a Codex o Claude';
    askFromVideo.title = 'Apri gli assistenti con questo Reel, la trascrizione e i riferimenti';
    askFromVideo.addEventListener('click', event => {
      event.stopPropagation();
      const code = typeof MODAL_VIDEO !== 'undefined' && MODAL_VIDEO?.shortcode;
      location.assign('/agents.html' + (code ? '?reel=' + encodeURIComponent(code) : ''));
    });
  }
})();
