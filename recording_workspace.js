/* Da Registrare: cliccando un video si apre LA STESSA finestra della pagina iniziale (openModalVideo),
   con in piu' gli strumenti per girarlo: teleprompter, "Registrato", prossimo video, come girarlo e i file.
   Ordine su telefono: prima lo script, poi il video, poi i file. */
(function () {
  'use strict';
  const queue = document.getElementById('toRecordContainer');
  if (!queue) return;
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const sola = () => !!window.MYDRA_PUBLIC_READONLY;
  const list = () => (typeof TO_RECORD_LIST !== 'undefined' ? TO_RECORD_LIST : (window.TO_RECORD_LIST || []));
  const findItem = code => list().find(x => x.shortcode === code) || null;
  const findVideo = code => (typeof findVideoByShortcode === 'function' ? findVideoByShortcode(code) : null);
  const inStudio = code => typeof VIDEOS !== 'undefined' && VIDEOS.some(v => v.shortcode === code);
  const scheda = code => ((window.SCHEDE_REG && window.SCHEDE_REG.schede) || {})[code] || null;
  const current = () => (typeof MODAL_VIDEO !== 'undefined' && MODAL_VIDEO ? MODAL_VIDEO.shortcode : '');

  for (const [id, title] of [['content-suggestions', 'Trova altre idee'], ['content-planner', 'Prepara una bozza di pubblicazione']]) {
    const section = document.getElementById(id);
    if (!section) continue;
    const details = document.createElement('details');
    const summary = document.createElement('summary'); summary.textContent = title;
    details.className = 'recording-secondary'; details.append(summary, section); queue.parentElement.append(details);
  }

  // Ordine dei video come nella scheda: stessi filtri (stato + tipo) della griglia.
  function orderedCodes() {
    const cards = [...queue.querySelectorAll('.to-record-card[data-shortcode]')].map(c => c.dataset.shortcode);
    if (cards.length) return cards;
    return list().filter(x => x.status !== 'completed').map(x => x.shortcode);
  }

  function scriptText(v) {
    if (!v) return '';
    if (Array.isArray(v.parts) && v.parts.length) return v.parts.map(p => (p.it || p.original || '').trim()).filter(Boolean).join('\n\n');
    return (v.transcription || '').trim();
  }

  // ---------- pannello registrazione (sopra le schede Script / Dettagli / Riferimenti) ----------
  const panel = document.createElement('section');
  panel.id = 'rec-panel';
  panel.setAttribute('aria-label', 'Registrazione di questo video');
  panel.innerHTML = `<div class="rec-panel-head"><span class="rec-pos"></span><span class="rec-kind"></span></div>
    <div class="rec-panel-actions">
      <button type="button" class="rec-btn rec-primary" data-tele>Teleprompter</button>
      <button type="button" class="rec-btn" data-done></button>
      <button type="button" class="rec-btn" data-next>Prossimo video →</button>
    </div>`;
  const files = document.createElement('section');
  files.id = 'rec-files';
  files.setAttribute('aria-label', 'Come girarlo e file del video');

  function place() {
    const right = document.querySelector('#modalPopup .modal-right');
    const tabs = right && right.querySelector('.modal-tab-switcher');
    if (right && !panel.isConnected) tabs ? tabs.before(panel) : right.prepend(panel);
    const left = document.querySelector('#modalPopup .modal-left');
    if (left && !files.isConnected) left.append(files);
  }

  function renderPanel() {
    const code = current();
    const it = findItem(code);
    if (!it) return;
    const codes = orderedCodes();
    const pos = codes.indexOf(code);
    const done = it.status === 'completed';
    const t = scheda(code);
    panel.querySelector('.rec-pos').textContent = done ? '✓ Già registrato' : (pos >= 0 ? `Da registrare · ${pos + 1} di ${codes.length}` : 'Da registrare');
    panel.querySelector('.rec-kind').textContent = t ? `${t.icona || ''} ${String(t.nome || '').split(':')[0]}`.trim() : '';
    const doneBtn = panel.querySelector('[data-done]');
    doneBtn.hidden = sola();
    doneBtn.textContent = done ? '↺ Da rifare' : '✓ Registrato';
    doneBtn.classList.toggle('is-done', done);
    const next = codes.find((c, i) => i > pos && c !== code);
    panel.querySelector('[data-next]').hidden = !next;
    const counter = $('mReelCounter');
    if (counter && pos >= 0) counter.textContent = `Da registrare ${pos + 1} / ${codes.length}`;
  }

  function renderFiles() {
    const code = current();
    const it = findItem(code) || {};
    const v = findVideo(code) || {};
    const t = scheda(code);
    const parts = [];
    if (t) {
      parts.push(`<details class="rec-how" open><summary>Come girarlo</summary><p>${esc(t.comeGirare || '')}</p>${(t.come || []).length ? `<ul>${t.come.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}</details>`);
    }
    const links = [];
    if (scriptText(v)) links.push(`<button type="button" class="rec-file" data-txt><b>Copione in testo</b><small>File .txt da leggere o stampare</small></button>`);
    if (t && t.sop) links.push(`<a class="rec-file" href="/sop.html#sop-${esc(String(t.tipo).toLowerCase())}" target="_blank" rel="noopener"><b>Procedura ${esc(t.tipo)}</b><small>Passi per girare e montare questo formato</small></a>`);
    if (it.notes && it.notes.trim() && it.notes.trim().toLowerCase() !== 'dalla scaletta') links.push(`<div class="rec-file rec-note"><b>Nota</b><small>${esc(it.notes)}</small></div>`);
    if (links.length) parts.push(`<h3>File del video</h3><div class="rec-file-list">${links.join('')}</div>`);
    files.innerHTML = parts.join('');
    files.hidden = !parts.length;
    const txt = files.querySelector('[data-txt]');
    if (txt) txt.onclick = () => {
      const blob = new Blob([(v.title ? v.title + '\n\n' : '') + scriptText(v) + '\n'], {type: 'text/plain;charset=utf-8'});
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'copione-' + code + '.txt';
      document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    };
  }

  let recMode = false;
  function setMode(on) {
    recMode = on;
    const modal = $('modalPopup');
    if (modal) modal.classList.toggle('rec-mode', on);
    if (!on) return;
    place();
    renderPanel();
    renderFiles();
    relabelToggle();
    if (!window.SCHEDE_REG && typeof loadSchedeRegistrazione === 'function') {
      loadSchedeRegistrazione().then(() => { if (recMode) { renderPanel(); renderFiles(); } });
    }
  }

  // Il pulsante in alto "IN SCALETTA DA REGISTRARE (REC)" toglie il video: qui lo diciamo chiaramente.
  function relabelToggle() {
    const txt = $('btnModalToggleToRecordText');
    if (recMode && txt && findItem(current())) txt.textContent = 'Togli dalla scaletta';
  }

  panel.querySelector('[data-tele]').onclick = () => openTeleprompter(current());
  panel.querySelector('[data-done]').onclick = () => {
    const code = current(), it = findItem(code);
    if (it && typeof markToRecordCompleted === 'function') markToRecordCompleted(code, it.status !== 'completed');
  };
  panel.querySelector('[data-next]').onclick = () => go(1);

  function go(step) {
    const codes = orderedCodes();
    const pos = codes.indexOf(current());
    if (!codes.length) return;
    const next = codes[(pos + step + codes.length) % codes.length];
    if (next) open(next);
  }

  // ---------- apertura ----------
  function open(code) {
    if (!code) return;
    if (inStudio(code) && typeof window.openModalVideo === 'function') {
      window.__recOpening = true;
      try { window.openModalVideo(code, 'script'); } finally { window.__recOpening = false; }
    } else {
      openFallback(code);
    }
  }
  window.apriRegistrazione = open;

  const openVideo = window.openModalVideo;
  if (typeof openVideo === 'function') {
    window.openModalVideo = function (code, ...rest) {
      const result = openVideo.call(this, code, ...rest);
      const fromQueue = $('panelToRecord')?.classList.contains('active-panel');
      setMode(!!findItem(code) && (window.__recOpening || fromQueue || recMode));
      return result;
    };
  }
  const close = window.closeModal;
  if (typeof close === 'function') window.closeModal = function (...args) { setMode(false); return close.apply(this, args); };
  for (const [name, step] of [['openNextModalVideo', 1], ['openPrevModalVideo', -1]]) {
    const orig = window[name];
    if (typeof orig === 'function') window[name] = function (...args) { return recMode ? go(step) : orig.apply(this, args); };
  }
  const update = window.updateToRecordUI;
  if (typeof update === 'function') {
    window.updateToRecordUI = function (...args) {
      const result = update.apply(this, args);
      if (recMode) { if (findItem(current())) { renderPanel(); relabelToggle(); } else setMode(false); }
      return result;
    };
  }

  // ---------- teleprompter ----------
  const tele = document.createElement('div');
  tele.id = 'rec-teleprompter';
  tele.hidden = true;
  tele.setAttribute('role', 'dialog');
  tele.setAttribute('aria-modal', 'true');
  tele.setAttribute('aria-label', 'Teleprompter');
  tele.innerHTML = `<div class="tp-bar">
      <button type="button" class="tp-btn tp-main" data-play>Avvia</button>
      <label>Velocità <input type="range" min="10" max="160" value="45" data-speed></label>
      <label>Testo <input type="range" min="28" max="96" value="52" data-size></label>
      <label class="tp-check"><input type="checkbox" data-mirror> Specchio</label>
      <button type="button" class="tp-btn" data-top>Dall'inizio</button>
      <button type="button" class="tp-btn" data-close>Chiudi</button>
    </div>
    <div class="tp-scroll" tabindex="0"><div class="tp-text"></div></div>
    <p class="tp-hint">Spazio: avvia o ferma · Frecce: più veloce o più lento · Esc: chiudi</p>`;
  document.body.append(tele);
  const tpScroll = tele.querySelector('.tp-scroll');
  const tpText = tele.querySelector('.tp-text');
  const tpPlay = tele.querySelector('[data-play]');
  const tpSpeed = tele.querySelector('[data-speed]');
  let running = false, last = 0, carry = 0;
  function frame(ts) {
    if (!running) return;
    if (last) {
      carry += Number(tpSpeed.value) * (ts - last) / 1000;
      const px = Math.floor(carry);
      if (px) { tpScroll.scrollTop += px; carry -= px; }
      if (tpScroll.scrollTop + tpScroll.clientHeight >= tpScroll.scrollHeight - 1) setRun(false);
    }
    last = ts;
    requestAnimationFrame(frame);
  }
  function setRun(on) {
    running = on; last = 0; carry = 0;
    tpPlay.textContent = on ? 'Pausa' : 'Avvia';
    if (on) requestAnimationFrame(frame);
  }
  tpPlay.onclick = () => setRun(!running);
  const tpSize = tele.querySelector('[data-size]');
  const setSize = n => tpText.style.setProperty('font-size', n + 'px', 'important');
  tpSize.oninput = e => setSize(e.target.value);
  if (innerWidth < 600) { tpSize.value = 34; setSize(34); }
  tele.querySelector('[data-mirror]').onchange = e => tpText.classList.toggle('is-mirror', e.target.checked);
  tele.querySelector('[data-top]').onclick = () => { tpScroll.scrollTop = 0; };
  tele.querySelector('[data-close]').onclick = closeTeleprompter;
  // la rotellina nella finestra del video cambia reel: qui deve solo scorrere il testo
  tele.addEventListener('wheel', e => e.stopPropagation(), {passive: true});
  tele.addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeTeleprompter(); }
    else if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); setRun(!running); }
    else if (e.key === 'ArrowUp' || e.key === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); tpSpeed.value = Number(tpSpeed.value) + 10; }
    else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') { e.preventDefault(); e.stopPropagation(); tpSpeed.value = Number(tpSpeed.value) - 10; }
  });
  let returnFocus = null;
  function openTeleprompter(code) {
    const text = scriptText(findVideo(code));
    if (!text) { if (typeof showToast === 'function') showToast('Copione non ancora pronto per il teleprompter.', 'ℹ️'); return; }
    tpText.textContent = text;
    tpScroll.scrollTop = 0;
    const vid = $('mVideoEl'); if (vid && !vid.paused) vid.pause();
    returnFocus = document.activeElement;
    tele.hidden = false;
    document.documentElement.classList.add('tp-open');
    tpPlay.focus();
  }
  function closeTeleprompter() {
    setRun(false);
    tele.hidden = true;
    document.documentElement.classList.remove('tp-open');
    if (returnFocus && returnFocus.focus) returnFocus.focus();
  }

  // ---------- riserva: reel non ancora nello Studio (solo nei Salvati) ----------
  let dialog = null;
  function openFallback(code) {
    const item = findVideo(code);
    if (!item) return;
    if (!dialog) {
      dialog = document.createElement('dialog');
      dialog.id = 'recording-workspace';
      dialog.innerHTML = `<header><div><small>DA REGISTRARE</small><h2></h2></div><button type="button" data-close>Chiudi</button></header><div class="recording-columns"><section class="recording-script"><h3>Script</h3><div class="recording-text" tabindex="0"></div></section><section class="recording-reference"><h3>Video</h3><video controls playsinline preload="metadata"></video><p><a target="_blank" rel="noopener noreferrer" data-instagram>Apri su Instagram ↗</a></p></section></div>`;
      document.body.append(dialog);
      dialog.querySelector('[data-close]').onclick = () => dialog.close();
      dialog.addEventListener('close', () => { const v = dialog.querySelector('video'); v.pause(); v.removeAttribute('src'); v.load(); });
    }
    dialog.querySelector('h2').textContent = item.title || code;
    dialog.querySelector('[data-instagram]').href = 'https://www.instagram.com/reel/' + encodeURIComponent(code) + '/';
    dialog.querySelector('.recording-text').textContent = scriptText(item) || 'Trascrizione non ancora disponibile.';
    const video = dialog.querySelector('video');
    let safe = '';
    try { const src = item.video || item.videoUrl || ''; const url = new URL(src, location.href); if (src && ['http:', 'https:'].includes(url.protocol)) safe = url.href; } catch {}
    video.hidden = !safe;
    if (safe) video.src = safe;
    dialog.showModal();
  }

  // "Prepara il prossimo video" in cima alla scheda
  const start = document.querySelector('#panelToRecord button[onclick="startRecordingSession()"]');
  if (start) {
    start.textContent = 'Prepara il prossimo video';
    start.title = 'Apri script, video e file del primo video da registrare';
    start.removeAttribute('onclick');
    start.onclick = () => {
      const next = list().find(x => x.status !== 'completed');
      if (next) open(next.shortcode);
      else if (typeof showToast === 'function') showToast('Nessun video da registrare nella scaletta.');
    };
  }
})();
