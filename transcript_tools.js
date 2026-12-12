/* transcript_tools.js — pannello trascrizione: ritrascrizione locale (intero/segmento), annulla, modifica, evidenziazione live */
(function () {
  'use strict';
  const LS_MODEL = 'rt_model', LS_LANG = 'rt_lang';
  const st = { polling: null, editing: null };
  const $id = (i) => document.getElementById(i);
  const escH = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const toast = (m, i) => (typeof showToast === 'function' ? showToast(m, i || 'ℹ️') : console.log(m));
  const caseMode = () => (window.SCRIPT_CASE_MODE || window.SCRIPT_CASE || (typeof SCRIPT_CASE_MODE !== 'undefined' ? SCRIPT_CASE_MODE : 'UPPER'));
  const curVideo = () => (typeof MODAL_VIDEO !== 'undefined' ? MODAL_VIDEO : null);
  const languageName = (code) => ({it:'italiano',en:'inglese',es:'spagnolo',fr:'francese',de:'tedesco',pt:'portoghese',nl:'olandese',hi:'hindi',ta:'tamil',ru:'russo',ja:'giapponese',ko:'coreano',zh:'cinese',ar:'arabo'}[String(code||'').toLowerCase().split(/[-_]/)[0]] || (code ? String(code).toUpperCase() : 'non rilevata'));
  const clock = (seconds) => { const n=Math.max(0,Number(seconds)||0),h=Math.floor(n/3600),m=Math.floor(n%3600/60),s=Math.floor(n%60);return h?`${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`:`${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`; };

  function displayText(t) {
    t = t || '';
    if (caseMode() === 'UPPER') return t.toUpperCase();
    const low = t.toLowerCase();
    return low.replace(/(^\s*|[.!?]\s+)([a-zà-ù])/g, (m, a, b) => a + b.toUpperCase());
  }

  function toolbarHtml(v) {
    const l = localStorage.getItem(LS_LANG) || 'auto';
    const hasPrev = v && v.parts_prev != null;
    const n = (v && v.parts || []).length;
    const sourceLanguage = languageName(v?.textAnalysis?.originalLanguage || v?.originalLanguage);
    const chk = (x) => (x === l ? '✓ ' : '');
    return `
      <div class="rt-toolbar" id="rtToolbar">
        <div class="rt-head"><span class="rt-title">Trascrizione</span><span class="rt-sub">${n} segmenti · Voce originale: ${escH(sourceLanguage)} · Versione italiana</span></div>
        <div class="rt-menu-wrap">
          <button class="rt-btn rt-more" id="rtMenuBtn" title="Opzioni trascrizione" aria-haspopup="true">Opzioni ▾</button>
          <div class="rt-menu" id="rtMenu" hidden>
            <button class="rt-mi" id="rtAll">Ritrascrivi tutto</button>
            <button class="rt-mi" id="rtTr" title="Ritraduce dal testo originale salvato, senza riascoltare l'audio">Rifai traduzione</button>
            <button class="rt-mi" id="rtFlag">Segnala testo errato e rifai</button>
            <button class="rt-mi" id="rtUndo" ${hasPrev ? '' : 'disabled'}>Annulla ultima modifica</button>
            <div class="rt-menu-sep"></div>
            <div class="rt-menu-label">Lingua parlata</div>
            <button class="rt-mi" data-lang="auto">${chk('auto')}Rilevamento automatico</button>
            <button class="rt-mi" data-lang="it">${chk('it')}Italiano</button>
            <button class="rt-mi" data-lang="en">${chk('en')}Inglese</button>
          </div>
        </div>
        <div class="rt-status" id="rtStatus"></div>
      </div>`;
  }

  function rowHtml(p, idx) {
    const start = Number(p.start || 0), end = Number(p.end || start + 3);
    return `
      <div class="rt-row ${idx === 0 ? 'hook' : ''}" id="mScriptRow_${idx}" data-idx="${idx}" data-start="${start}" data-end="${end}">
        <div class="rt-row-head">
          <span class="rt-time" title="Da ${clock(start)} a ${clock(end)} · precisione ${start.toFixed(2)}–${end.toFixed(2)} secondi">${clock(start)}–${clock(end)}</span>
          <span class="rt-row-actions"><button class="rt-icon" data-act="edit" title="Correggi la frase">✎</button></span>
        </div>
        <div class="rt-body"><div class="rt-text">${escH(displayText(p.it || ''))}</div></div>
      </div>`;
  }

  function vLanguage(){const v=curVideo();return v?.textAnalysis?.originalLanguage||v?.originalLanguage||'auto';}

  function render(v) {
    const box = $id('mScriptContainer');
    if (!box || !v) return;
    // The menu lives outside the scrolling script panel so it cannot be clipped.
    $id('rtMenu')?.remove();
    const parts = v.parts || [];
    if (!parts.length) {
      box.innerHTML = toolbarHtml(v) + `
        <div class="rt-row" style="text-align:center;cursor:default;padding:30px 18px">
          <div class="rt-text" style="font-size:14px">${v.noSpeech?'Nessun parlato rilevato.':v.transcription ? escH(displayText(v.transcription)) : 'Nessuna trascrizione disponibile.'}</div>
          <div class="rt-orig" style="font-style:normal;margin-top:8px">${v.processingError?escH(v.processingError):v.noSpeech?'Il video è stato elaborato senza segmenti di parlato.':v.processingStatus==='pending'?'In attesa nella coda locale.':v.processingStatus==='transcribing'?'Trascrizione e traduzione in corso.':'Usa Ritrascrivi tutto per elaborare il video.'}</div>
        </div>`;
    } else {
      box.innerHTML = toolbarHtml(v) + `<div class="rt-list"><h3 class="rt-full-title">Script completo</h3>${parts.map(rowHtml).join('')}</div>`;
    }
    const job = st.polling && st.polling.sc === v.shortcode;
    if (job) setBusy(true, st.polling.label, st.polling.idx);
    const menu = box.querySelector('#rtMenu');
    if (menu) document.body.appendChild(menu);
    attachVideo();
  }

  function positionMenu() {
    const button = $id('rtMenuBtn'), menu = $id('rtMenu');
    if (!button || !menu || menu.hidden) return;
    const rect = button.getBoundingClientRect();
    const width = Math.max(240, menu.offsetWidth);
    menu.style.setProperty('position', 'fixed', 'important');
    menu.style.setProperty('z-index', '10000001', 'important');
    menu.style.setProperty('left', Math.max(8, Math.min(rect.right - width, innerWidth - width - 8)) + 'px', 'important');
    menu.style.setProperty('right', 'auto', 'important');
    menu.style.setProperty('top', (rect.bottom + 6 + menu.offsetHeight <= innerHeight ? rect.bottom + 6 : Math.max(8, rect.top - menu.offsetHeight - 6)) + 'px', 'important');
  }
  window.addEventListener('resize', positionMenu);
  document.addEventListener('scroll', () => { const menu=$id('rtMenu'); if (menu) menu.hidden=true; }, true);

  function setStatus(kind, html) {
    const s = $id('rtStatus'); if (!s) return;
    s.className = 'rt-status show' + (kind ? ' ' + kind : '');
    s.innerHTML = html;
  }
  function setBusy(on, label, idx) {
    ['rtAll', 'rtTr', 'rtUndo'].forEach(i => { const b = $id(i); if (b) b.disabled = on || (i === 'rtUndo' && !(curVideo() && curVideo().parts_prev != null)); });
    document.querySelectorAll('#mScriptContainer .rt-row').forEach(r => r.classList.remove('busy'));
    if (on) {
      if (idx != null) { const r = $id('mScriptRow_' + idx); if (r) r.classList.add('busy'); }
      setStatus('', `<span class="rt-spin"></span><span>${escH(label || 'Elaborazione...')}</span>`);
    }
  }

  function applyItem(item) {
    const v = (typeof VIDEOS !== 'undefined' ? VIDEOS : []).find(x => x.shortcode === item.shortcode);
    const target = v || curVideo();
    if (!target) return;
    target.parts = item.parts; target.transcription = item.transcription;
    for(const key of ['originalTranscription','originalLanguage','textAnalysis','qualityWarnings','translationEngine','processingStatus'])if(key in item)target[key]=item[key];
    if ('review' in item) { if (item.review) target.review = item.review; else delete target.review; }
    target.noSpeech = !!item.noSpeech;
    setTimeout(() => { if (window.apAfterItem) window.apAfterItem(target); }, 0);
    target.lastRetranscribe = item.lastRetranscribe;
    target.parts_prev = item.hasPrev ? (target.parts_prev || []) : null;
    const gotVideo = item.video && !target.video;
    if (item.video) target.video = item.video;
    if (gotVideo && typeof openModalVideo === 'function') { openModalVideo(item.shortcode); return; }
    const mv = curVideo();
    if (mv && mv.shortcode === item.shortcode) { if (mv !== target) Object.assign(mv, target); render(mv); }
  }

  async function startJob(body, idx) {
    const v = curVideo(); if (!v) return;
    body.shortcode = v.shortcode;
    body.model = 'medium';
    body.language = localStorage.getItem(LS_LANG) || 'auto';
    const isTr = body.mode === 'translate';
    const L2 = { redownload: 'Riscarico il video e ritrascrivo…', nospeech: 'Salvo “Nessun parlato”…' };
    const label = L2[body.mode] ? L2[body.mode] : isTr ? (idx != null ? `Ritraduco la riga ${idx + 1}…` : 'Ritraduco tutto lo script…') : (idx != null ? `Ritrascrivo il segmento ${idx + 1}…` : 'Ritrascrivo tutto il video…');
    st.polling = { sc: v.shortcode, idx, label, startedAt:Date.now(), failures:0 };
    setBusy(true, label, idx);
    try {
      const r = await fetch('/api/retranscribe-job', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const d = await r.json();
      if (!d.ok) throw new Error(d.error || 'Avvio non riuscito');
      poll(v.shortcode);
    } catch (e) {
      st.polling = null; setBusy(false); setStatus('err', '⚠️ ' + escH(e.message));
    }
  }

  window.rtStartJob = startJob;
  async function poll(sc) {
    if(st.polling?.sc!==sc)return;
    if(Date.now()-st.polling.startedAt>45*60*1000){st.polling=null;setBusy(false);setStatus('err','Elaborazione ancora in coda: controlla lo stato nel pannello Monitor.');return;}
    try {
      const r = await fetch('/api/retranscribe-status?shortcode=' + encodeURIComponent(sc));
      if(!r.ok)throw Error('Stato non disponibile');
      const d = await r.json(); const j = d.job;
      if(st.polling)st.polling.failures=0;
      const onThis = curVideo() && curVideo().shortcode === sc;
      if (j && j.running) {
        if (onThis) setBusy(true, `${st.polling ? st.polling.label : ''} ${j.progress || ''} · ${j.elapsed}s`, st.polling && st.polling.idx);
        return setTimeout(() => poll(sc), 1500);
      }
      st.polling = null;
      const res = j && j.result;
      if (res && res.ok) {
        applyItem(res.item);
        const t = res.timing ? ` in ${res.timing.total}s` : '';
        if (onThis) setStatus('ok', `✓ ${res.mode === 'translate' ? 'Traduzione rifatta' : res.noSpeech ? 'Salvato come “Nessun parlato”' : 'Trascrizione aggiornata'}${t}. Puoi annullare con “Annulla ultima modifica”.`);
        toast('Trascrizione aggiornata' + t, '✅');
      } else {
        if (onThis) { setBusy(false); setStatus('err', '⚠️ ' + escH((res && res.error) || 'Errore sconosciuto')); }
        toast('Ritrascrizione non riuscita', '⚠️');
      }
    } catch (e) { if(st.polling&&++st.polling.failures<10)setTimeout(() => poll(sc),3000);else{st.polling=null;setBusy(false);setStatus('err','Connessione al server interrotta. La coda resta salvata; riapri la scheda per controllare.');} }
  }

  async function simplePost(url, body, okMsg) {
    const v = curVideo(); if (!v) return;
    body.shortcode = v.shortcode;
    try {
      const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const d = await r.json();
      if (!d.ok) throw new Error(d.error || 'Errore');
      applyItem(d.item); setStatus('ok', '✓ ' + okMsg); toast(okMsg, '✅');
    } catch (e) { setStatus('err', '⚠️ ' + escH(e.message)); }
  }

  function openEditor(idx) {
    const v = curVideo(); const p = v && v.parts && v.parts[idx]; if (!p) return;
    const row = $id('mScriptRow_' + idx); if (!row) return;
    const body = row.querySelector('.rt-body');
    body.innerHTML = `<textarea class="rt-edit">${escH(p.it || '')}</textarea>
      <div class="rt-edit-actions"><button class="rt-btn" data-act="cancel">Annulla</button><button class="rt-btn primary" data-act="save">Salva</button></div>`;
    const ta = body.querySelector('textarea'); ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length);
    st.editing = idx;
  }


  document.addEventListener('click', (ev) => {
    const box = $id('mScriptContainer');
    const menu = $id('rtMenu');
    if (!box || !(box.contains(ev.target) || menu?.contains(ev.target))) {
      if (menu) menu.hidden = true;
      return;
    }
    const btn = ev.target.closest('button'); const row = ev.target.closest('.rt-row');
    if (btn && btn.id === 'rtMenuBtn') { ev.stopPropagation(); if (menu) { menu.hidden = !menu.hidden; positionMenu(); btn.setAttribute('aria-expanded', String(!menu.hidden)); } return; }
    if (menu && !menu.hidden && !(btn && btn.closest('#rtMenu'))) menu.hidden = true;
    if (btn && btn.dataset.lang) { ev.stopPropagation(); localStorage.setItem(LS_LANG, btn.dataset.lang); render(curVideo()); toast('Lingua: ' + btn.textContent.replace('✓ ', ''), '✓'); return; }
    if (btn && btn.id === 'rtTr') { ev.stopPropagation(); if (menu) menu.hidden = true; return startJob({ mode: 'translate' }, null); }
    if (btn && btn.id === 'rtAll') { ev.stopPropagation(); if (menu) menu.hidden = true; return startJob({}, null); }
    if (btn && btn.id === 'rtFlag') { ev.stopPropagation(); if (menu) menu.hidden = true; return window.contentFlagAndRetry?.(); }
    if (btn && btn.id === 'rtUndo') {
      ev.stopPropagation(); if (menu) menu.hidden = true;
      if (confirm('Ripristinare la versione precedente della trascrizione?')) simplePost('/api/transcript-undo', {}, 'Versione precedente ripristinata');
      return;
    }
    if (!row || row.dataset.idx == null) return;
    const idx = Number(row.dataset.idx);
    if (btn) {
      ev.stopPropagation();
      const act = btn.dataset.act;
      if (act === 'seg') return startJob({ start: Number(row.dataset.start), end: Number(row.dataset.end) }, idx);
      if (act === 'tr') return startJob({ mode: 'translate', index: idx }, idx);
      if (act === 'edit') return openEditor(idx);
      if (act === 'cancel') { st.editing = null; return render(curVideo()); }
      if (act === 'save') {
        const txt = row.querySelector('textarea').value; st.editing = null;
        return simplePost('/api/transcript-edit', { index: idx, text: txt }, 'Segmento corretto e salvato');
      }
      return;
    }
    if (ev.target.closest('textarea')) return;
    const vEl = $id('mVideoEl');
    if (vEl) { vEl.currentTime = Number(row.dataset.start) || 0; vEl.play().catch(() => {}); }
  }, true);

  // Evidenziazione live del segmento attivo
  function onTime() {
    const vEl = $id('mVideoEl'); if (!vEl) return;
    const t = vEl.currentTime;
    let active = null;
    document.querySelectorAll('#mScriptContainer .rt-row[data-idx]').forEach(r => {
      const on = t >= Number(r.dataset.start) && t < Number(r.dataset.end);
      r.classList.toggle('active-karaoke', on);
      if (on) active = r;
    });
    if (active && active !== st.lastActive && st.editing == null) {
      st.lastActive = active;
      const panel = $id('mScriptPanel');
      if (panel) {
        const pr = panel.getBoundingClientRect(), rr = active.getBoundingClientRect();
        // Follow speech inside the script only; never pull the player/header out of view.
        if (panel.scrollHeight > panel.clientHeight && (rr.top < pr.top + 60 || rr.bottom > pr.bottom - 20)) {
          panel.scrollTo({ top: panel.scrollTop + rr.top - pr.top - (panel.clientHeight - rr.height) / 2, behavior: 'smooth' });
        }
      }
    }
  }
  function attachVideo() {
    const vEl = $id('mVideoEl');
    if (vEl && !vEl.__rtBound) { vEl.__rtBound = true; vEl.addEventListener('timeupdate', onTime); }
  }
  setInterval(attachVideo, 1000);

  // === Un contenuto alla volta: niente coda/navigazione automatica verso altri reel nel modal ===
  const modalOpen = () => { const m = $id('modalPopup'); return m && m.classList.contains('open') && !m.classList.contains('docked-mini-player'); };
  window.addEventListener('wheel', (e) => { if (modalOpen()) e.stopImmediatePropagation(); }, true);
  window.addEventListener('keydown', (e) => {
    if (!modalOpen()) return;
    const t = e.target;
    const isEditable = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable || (t.closest && t.closest('[contenteditable]')));
    if (['ArrowUp', 'ArrowDown'].includes(e.key) || (isEditable && ['ArrowRight', 'ArrowLeft'].includes(e.key))) {
      e.stopImmediatePropagation();
    }
  }, true);
  window.renderModalQueue = function () { const w = $id('modalQueueWrap'); if (w) w.style.display = 'none'; };

  // === Solo italiano: mai mostrare il testo in lingua originale ===
  try { SCRIPT_LANG = 'it'; } catch (e) {}
  window.toggleScriptLang = function () { try { SCRIPT_LANG = 'it'; } catch (e) {} };

  // === Pulizia interfaccia: nasconde elementi ridondanti senza toccare la logica ===
  function hideByText(sel, text, up) {
    document.querySelectorAll(sel).forEach(el => {
      if ((el.textContent || '').trim().startsWith(text)) {
        let t = el; for (let i = 0; i < (up || 0) && t.parentElement; i++) t = t.parentElement;
        t.classList.add('ds-hidden');
      }
    });
  }
  function declutter() {
    hideByText('span', 'Filtri Rapidi:', 1);
    document.querySelectorAll('span').forEach(el => { if (/Auto-Sync:$/.test((el.textContent || '').trim()) && el.parentElement && el.parentElement.querySelector('select') && /Aggiorna Ora/.test(el.parentElement.textContent)) el.parentElement.classList.add('ds-hidden'); });
    document.querySelectorAll('button, a, div').forEach(el => {
      const t = (el.textContent || '').trim();
      if (el.children.length < 4 && /^.{0,3}Link Condiviso Attivo/.test(t) && t.length < 40) el.classList.add('ds-hidden');
    });
    const rec = $id('mFooterRecordBtn'); if (rec) rec.classList.add('ds-hidden');
    document.querySelectorAll('#mHeaderActionsScript button[onclick^="copyModalShareLink"]').forEach(b => b.classList.add('ds-hidden'));
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', declutter); else declutter();
  setTimeout(declutter, 1500);

  // === Griglia reel: un solo pulsante "Rifai" per card (ritrascrizione massima qualità) ===
  const CARD_POLL = {};
  function cardOf(sc) { return document.querySelector(`.video-card-premium[data-rt-sc="${sc}"]`); }
  function cardStatus(sc, txt, kind) {
    const c = cardOf(sc); if (!c) return;
    const b = c.querySelector('.ap-redo'); const s2 = c.querySelector('.ap-redo-status');
    if (s2) { s2.textContent = txt || ''; s2.className = 'ap-redo-status' + (kind ? ' ' + kind : ''); }
    if (b) b.disabled = kind === 'busy';
  }
  async function cardPoll(sc) {
    try {
      const d = await (await fetch('/api/retranscribe-status?shortcode=' + encodeURIComponent(sc))).json(); const j = d.job;
      if (j && j.running) { cardStatus(sc, `Ritrascrizione… ${j.elapsed}s`, 'busy'); CARD_POLL[sc] = setTimeout(() => cardPoll(sc), 2000); return; }
      delete CARD_POLL[sc];
      const r = j && j.result;
      if (r && r.ok) { applyItem(r.item); cardStatus(sc, `✓ Aggiornato in ${r.timing ? r.timing.total : j.elapsed}s`, 'ok'); toast('Reel ritrascritto', '✅'); }
      else cardStatus(sc, (r && r.error) || 'Errore', 'err');
    } catch (e) { CARD_POLL[sc] = setTimeout(() => cardPoll(sc), 4000); }
  }
  async function cardRedo(sc) {
    cardStatus(sc, 'Avvio…', 'busy');
    try {
      const r = await fetch('/api/retranscribe-job', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ shortcode: sc, model: 'medium', language: 'auto' }) });
      const d = await r.json();
      if (!d.ok && r.status !== 409) throw new Error(d.error || 'Avvio non riuscito');
      cardPoll(sc);
    } catch (e) { cardStatus(sc, e.message, 'err'); }
  }
  function decorateCards() {
    document.querySelectorAll('.video-card-premium:not([data-rt-sc])').forEach(c => {
      const m = /openModalVideo\('([^']+)'/.exec(c.getAttribute('onclick') || ''); if (!m) return;
      const sc = m[1]; c.dataset.rtSc = sc;
      const media = c.querySelector('.card-media-wrapper') || c;
      const bar = document.createElement('div'); bar.className = 'ap-redo-bar';
      bar.innerHTML = '<button type="button" class="ap-redo" title="Rifai trascrizione (Whisper locale, massima qualità)" aria-label="Rifai trascrizione">↻</button><span class="ap-redo-status"></span>';
      bar.addEventListener('click', (e) => { e.stopPropagation(); if (e.target.closest('.ap-redo')) cardRedo(sc); });
      media.appendChild(bar);
      const cn = c.querySelector('.card-creator-name');
      if (cn) { const h = document.createElement('div'); h.className = 'ap-handle'; h.textContent = '@' + cn.textContent.trim().replace(/^@/, ''); media.appendChild(h); }
      if (CARD_POLL[sc]) cardStatus(sc, 'Ritrascrizione…', 'busy');
    });
  }
  let cardPending = false;
  new MutationObserver(() => { if (cardPending) return; cardPending = true; requestAnimationFrame(() => { cardPending = false; decorateCards(); }); })
    .observe(document.getElementById('videosGrid') || document.body, { childList: true });
  decorateCards();

  // Sostituisce il renderer dello script (studio_engine.js) con quello nuovo
  window.renderModalFullScript = render;
  window.renderModalScriptParts = render;
  window.rtRenderTranscript = render;
})();
