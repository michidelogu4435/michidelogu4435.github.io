/* ========================================================
   STUDIO ENGINE (@il.mydra)
   Clean, Professional, Apple Light Architecture
   Zero Clutter, High Contrast, Real-Time Video Preview
   ======================================================== */

let SCRIPT_CASE_MODE = 'UPPER'; // 'UPPER' or 'LOWER'
window.SCRIPT_CASE_MODE = SCRIPT_CASE_MODE;
window.SCRIPT_CASE = SCRIPT_CASE_MODE;
let CURRENT_FAVORITES_ONLY = false;

function getStoredFavorites() {
  try { return JSON.parse(localStorage.getItem('cf_favorites') || '[]'); } catch (e) { return []; }
}

// --- 1. TEMA BIANCO STUDIO (APPLE LIGHT CLEAN) ---
function initStudioTheme() {
  document.documentElement.setAttribute('data-theme', 'light');
  document.body.setAttribute('data-theme', 'light');
  localStorage.setItem('cf_studio_theme', 'light');
  
  const icon = document.getElementById('themeToggleIcon');
  const txt = document.getElementById('themeToggleText');
  if (icon && txt) {
    icon.textContent = '☀️';
    txt.textContent = 'Apple Light';
  }
}

// --- 2. ANTEPRIMA VIDEO AD ALTE PRESTAZIONI (DEBOUNCED HOVER / ZERO JANK) ---
let _hoverPreviewTimer = null;
let _activePreviewCard = null;

function playCardPreview(card) {
  if (!card) return;
  const videoSrc = card.getAttribute('data-video-src');
  if (!videoSrc) return;

  // Cancella preview in coda precedenti
  if (_hoverPreviewTimer) {
    clearTimeout(_hoverPreviewTimer);
    _hoverPreviewTimer = null;
  }

  // Se c'è già una card in preview diversa, fermala subito
  if (_activePreviewCard && _activePreviewCard !== card) {
    stopCardPreview(_activePreviewCard);
  }

  // Debounce di 220ms: previene istanziazioni se l'utente sta solo scorrendo rapidamente
  _hoverPreviewTimer = setTimeout(() => {
    _activePreviewCard = card;
    const wrapper = card.querySelector('.card-media-wrapper');
    if (!wrapper) return;

    let vid = card.querySelector('.card-hover-preview-video');
    if (!vid) {
      vid = document.createElement('video');
      vid.className = 'card-hover-preview-video';
      vid.src = videoSrc;
      vid.muted = true;
      vid.loop = true;
      vid.playsInline = true;
      vid.preload = 'metadata';
      vid.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity 0.24s cubic-bezier(0.16,1,0.3,1);pointer-events:none;z-index:2;border-radius:inherit';
      wrapper.appendChild(vid);
    }
    
    let ind = card.querySelector('.card-preview-indicator');
    if (!ind) {
      ind = document.createElement('div');
      ind.className = 'card-preview-indicator';
      ind.style.cssText = 'position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);z-index:3;background:rgba(15,23,42,0.72);color:#fff;padding:5px 12px;border-radius:20px;font-size:11px;font-weight:700;pointer-events:none;opacity:0;transition:opacity 0.2s;display:flex;align-items:center;gap:6px;backdrop-filter:blur(8px);box-shadow:0 4px 12px rgba(0,0,0,0.25);border:1px solid rgba(255,255,255,0.15)';
      ind.innerHTML = '<span style="color:#60a5fa">▶</span> <span>Anteprima</span>';
      wrapper.appendChild(ind);
    }

    requestAnimationFrame(() => {
      if (vid) {
        vid.style.opacity = '1';
        vid.play().catch(() => {});
      }
      if (ind) ind.style.opacity = '1';
    });
  }, 220);
}

function stopCardPreview(card) {
  if (_hoverPreviewTimer) {
    clearTimeout(_hoverPreviewTimer);
    _hoverPreviewTimer = null;
  }
  if (!card) return;
  if (_activePreviewCard === card) {
    _activePreviewCard = null;
  }
  const vid = card.querySelector('.card-hover-preview-video');
  const ind = card.querySelector('.card-preview-indicator');
  if (vid) {
    vid.pause();
    vid.style.opacity = '0';
    setTimeout(() => {
      if (vid && vid.parentElement && vid.style.opacity === '0') {
        vid.parentElement.removeChild(vid);
      }
    }, 200);
  }
  if (ind) {
    ind.style.opacity = '0';
    setTimeout(() => {
      if (ind && ind.parentElement && ind.style.opacity === '0') {
        ind.parentElement.removeChild(ind);
      }
    }, 200);
  }
}

// --- 3. GESTIONE COPIA TESTO DELLO SCRIPT COMPLETO ---
function copyModalScriptText() {
  if (!MODAL_VIDEO) return;
  const parts = MODAL_VIDEO.parts || [];
  const mode = (window.SCRIPT_CASE_MODE || window.SCRIPT_CASE || SCRIPT_CASE_MODE || 'UPPER');
  let fullText = '';

  if (parts.length > 0) {
    fullText = parts.map(p => {
      const time = p.time_str ? `[${p.time_str}] ` : '';
      const text = mode === 'UPPER' ? (p.it || '').toUpperCase() : (p.it || '').toLowerCase();
      return `${time}${text}`;
    }).join('\n\n');
  } else if (MODAL_VIDEO.transcription) {
    fullText = mode === 'UPPER' ? MODAL_VIDEO.transcription.toUpperCase() : MODAL_VIDEO.transcription.toLowerCase();
  }

  if (!fullText) {
    showToast('Nessun testo da copiare.', '⚠️');
    return;
  }

  navigator.clipboard.writeText(fullText).then(() => {
    showToast('Script completo copiato negli appunti! 📋', '✓');
  }).catch(() => {
    showToast('Errore durante la copia.', '⚠️');
  });
}

// --- 4. TOGGLE MAIUSCOLO / MINUSCOLO SULLO SCRIPT ---
function toggleScriptCase() {
  const cur = (window.SCRIPT_CASE_MODE || window.SCRIPT_CASE || SCRIPT_CASE_MODE || 'UPPER');
  const next = (cur === 'UPPER') ? 'LOWER' : 'UPPER';
  SCRIPT_CASE_MODE = next;
  window.SCRIPT_CASE_MODE = next;
  window.SCRIPT_CASE = next;
  if (typeof SCRIPT_CASE !== 'undefined') SCRIPT_CASE = next;

  const btn = document.getElementById('btnToggleScriptCase');
  if (btn) {
    btn.textContent = next === 'UPPER' ? '🔤 Aa' : '🔤 AA';
  }

  if (typeof renderModalFullScript === 'function' && MODAL_VIDEO) {
    renderModalFullScript(MODAL_VIDEO);
  }
}

function renderModalFullScript(v) {
  const sBox = document.getElementById('mScriptContainer');
  if (!sBox) return;

  const mode = (window.SCRIPT_CASE_MODE || window.SCRIPT_CASE || SCRIPT_CASE_MODE || 'UPPER');
  const parts = v.parts || [];
  if (parts.length > 0) {
    sBox.innerHTML = parts.map((p, idx) => {
      const isHook = (idx === 0);
      const rawText = p.it || '';
      const displayText = (mode === 'UPPER') ? rawText.toUpperCase() : rawText.toLowerCase();

      return `
        <div class="script-row ${isHook ? 'hook-highlight' : ''}" onclick="seekModalVideo(${Number(p.start || 0)})" style="background:#ffffff;border:1.5px solid ${isHook ? '#93c5fd' : '#e2e8f0'};border-left:5px solid ${isHook ? '#2563eb' : '#0071e3'};border-radius:12px;padding:14px 18px;margin-bottom:10px;box-shadow:0 1px 3px rgba(0,0,0,0.03);cursor:pointer;transition:transform 0.12s, box-shadow 0.12s" onmouseenter="this.style.transform='translateY(-1px)';this.style.boxShadow='0 3px 10px rgba(0,0,0,0.06)'" onmouseleave="this.style.transform='none';this.style.boxShadow='0 1px 3px rgba(0,0,0,0.03)'" title="Clicca per ascoltare questo momento nel video">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px">
            <div style="display:flex;align-items:center;gap:8px">
              <span class="script-time" style="font-size:12px;font-weight:800;color:#0071e3;background:#eff6ff;padding:3px 8px;border-radius:6px;border:1px solid #bfdbfe;font-family:monospace">⏱ ${esc(p.time_str || '00:00')}</span>
              ${isHook ? '<span style="font-size:11px;font-weight:900;color:#1e40af;background:#dbeafe;padding:3px 10px;border-radius:6px;border:1px solid #bfdbfe">🎣 GANCIO INIZIALE (HOOK)</span>' : ''}
            </div>
            <span style="font-size:11px;color:#94a3b8;font-weight:600">▶ Riproduci da qui</span>
          </div>
          <div class="script-tx" style="font-size:15px;line-height:1.65;font-weight:700;color:#09090b;letter-spacing:-0.01em">
            ${esc(displayText)}
          </div>
        </div>
      `;
    }).join('');
  } else if (v.transcription) {
    const displayText = (mode === 'UPPER') ? v.transcription.toUpperCase() : v.transcription.toLowerCase();
    sBox.innerHTML = `
      <div style="background:#ffffff;border:1.5px solid #e2e8f0;border-left:5px solid #0071e3;border-radius:12px;padding:18px;margin-bottom:10px;box-shadow:0 1px 3px rgba(0,0,0,0.03)">
        <div style="font-size:15px;line-height:1.65;font-weight:700;color:#09090b;white-space:pre-wrap">
          ${esc(displayText)}
        </div>
      </div>
    `;
  } else {
    sBox.innerHTML = `
      <div style="padding:40px 20px;text-align:center;background:#ffffff;border:1px dashed #cbd5e1;border-radius:14px">
        <div style="font-size:32px;margin-bottom:8px">⏳</div>
        <strong style="font-size:15px;color:#09090b;display:block">Trascrizione in elaborazione...</strong>
        <p style="font-size:13px;color:#334155;margin-top:4px">Il modello Whisper locale sta elaborando l'audio.</p>
      </div>
    `;
  }
}

// --- 5. GESTIONE IMPOSTAZIONI AUTOMAZIONE IN BACKGROUND ---
async function loadAutomationSettings() {
  try {
    const res = await fetch('/api/settings/automation?t=' + Date.now());
    const data = await res.json();
    if (data.ok && data.settings) {
      const s = data.settings;
      const st = data.status || {};
      const mins = s.autoSyncMinutes || 480;
      const enabled = s.enabled !== false;

      // Topbar controls
      const topSel = document.getElementById('autoSyncInterval');
      if (topSel) topSel.value = enabled ? String(mins) : '0';
      const topHoursSel = document.getElementById('autoSyncHoursSelect');
      if (topHoursSel) topHoursSel.value = enabled ? String(Math.round(mins / 60)) : '0';
      const topToggle = document.getElementById('autoSyncToggle');
      if (topToggle) topToggle.checked = enabled;

      // Settings panel controls
      const sel = document.getElementById('settingSyncInterval');
      if (sel) sel.value = String(mins);
      const tgl = document.getElementById('settingAutoSyncToggle');
      if (tgl) tgl.checked = enabled;
      const minSel = document.getElementById('settingAutoSyncMinutes');
      if (minSel && s.autoSyncMinutes) minSel.value = String(s.autoSyncMinutes);

      const lastLbl = document.getElementById('settingLastRunLabel');
      if (lastLbl) {
        lastLbl.textContent = st.lastRun ? new Date(st.lastRun).toLocaleString('it-IT') : 'Mai eseguito';
      }
      const nextLbl = document.getElementById('settingNextRunLabel');
      if (nextLbl) {
        nextLbl.textContent = (enabled && st.nextRun) ? new Date(st.nextRun).toLocaleString('it-IT') : 'Disattivato';
      }

      const nextEl = document.getElementById('autoStatusNextCheck');
      if (nextEl) {
        if (enabled && st.nextRun) {
          const d = new Date(st.nextRun);
          nextEl.textContent = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' (' + d.toLocaleDateString() + ')';
        } else {
          nextEl.textContent = 'Non programmato';
        }
      }

      const resEl = document.getElementById('autoStatusLastResult');
      if (resEl && st.lastResult) {
        resEl.textContent = st.lastResult;
      }
    }
  } catch (e) {}
}

async function updateAutomationSchedule(minutes) {
  try {
    const mins = parseInt(minutes, 10);
    const res = await fetch('/api/settings/automation', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ minutes: mins, enabled: mins > 0 })
    });
    const data = await res.json();
    if (data.ok) {
      const label = mins >= 60 ? (mins / 60) + ' ore' : mins + ' minuti';
      showToast(mins > 0 ? `Controllo impostato ogni ${label}!` : 'Controllo automatico disattivato', '✓');
      await loadAutomationSettings();
  initToRecord();
    }
  } catch (err) {
    showToast('Errore impostazione: ' + err.message, '⚠️');
  }
}

async function triggerAutomationNow() {
  const btn = document.getElementById('btnRunAutomationNow');
  const icon = document.getElementById('btnRunNowIcon');
  const txt = document.getElementById('btnRunNowText');
  if (btn) btn.disabled = true;
  if (icon) icon.textContent = '⏳';
  if (txt) txt.textContent = 'Controllo in corso...';
  showToast('Controllo nuovi video con Whisper locale...', '⏳');

  try {
    const res = await fetch('/api/settings/run-now', { method: 'POST' });
    const data = await res.json();
    if (data.ok) {
      const msg = data.result && data.result.message ? data.result.message : 'Controllo completato!';
      showToast(msg, '✓');
      if (typeof init === 'function') await init();
      await loadAutomationSettings();
    } else {
      showToast('Controllo terminato: nessun nuovo video', '✓');
    }
  } catch (err) {
    showToast('Errore controllo: ' + err.message, '⚠️');
  } finally {
    if (btn) btn.disabled = false;
    if (icon) icon.textContent = '⚡';
    if (txt) txt.textContent = 'Controlla Nuovi Reel Adesso';
  }
}

// Inizializza tema e impostazioni al caricamento (gestione sicura anche se già caricato)
function bootstrapStudioEngine() {
  initStudioTheme();
  loadAutomationSettings();
  if (typeof initToRecord === 'function') initToRecord();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrapStudioEngine);
} else {
  bootstrapStudioEngine();
}


// --- 6. NAVIGAZIONE REEL CON TASTIERA & TOUCH SWIPE (TIKTOK/REELS STYLE) ---
let CURRENT_VIDEO_SPEED = 1;

function cycleVideoSpeed() {
  const vid = document.getElementById('mVideoEl');
  if (!vid) return;
  const speeds = [1, 1.25, 1.5, 2];
  let idx = speeds.indexOf(CURRENT_VIDEO_SPEED);
  idx = (idx + 1) % speeds.length;
  CURRENT_VIDEO_SPEED = speeds[idx];
  vid.playbackRate = CURRENT_VIDEO_SPEED;
  const btn = document.getElementById('btnVideoSpeed');
  if (btn) btn.innerHTML = `⚡ ${CURRENT_VIDEO_SPEED}x`;
  if (typeof showToast === 'function') showToast(`Velocità video: ${CURRENT_VIDEO_SPEED}x`, '⚡');
}

function getActiveVideoList() {
  return window.LAST_FILTERED_VIDEOS || (typeof VIDEOS !== 'undefined' ? VIDEOS : []);
}

// --- DOCK & MINI-PLAYER CONTROLS (SBLOCCA E SCORRI LIBERAMENTE LA DASHBOARD) ---
function dockModalPlayer() {
  const modal = document.getElementById('modalPopup');
  if (!modal) return;
  modal.classList.add('docked-mini-player');
  document.documentElement.classList.remove('modal-open');
  document.body.classList.remove('modal-open');
  if (typeof showToast === 'function') {
    showToast('Player ridotto a Dock: dashboard dei contenuti libera di scorrere! 🗗', '✓');
  }
}

function undockModalPlayer() {
  const modal = document.getElementById('modalPopup');
  if (!modal) return;
  modal.classList.remove('docked-mini-player');
  document.documentElement.classList.add('modal-open');
  document.body.classList.add('modal-open');
  if (typeof showToast === 'function') {
    showToast('Studio Script espanso a schermo intero ⤢', '📜');
  }
}

function toggleModalDock() {
  const modal = document.getElementById('modalPopup');
  if (!modal) return;
  if (modal.classList.contains('docked-mini-player')) {
    undockModalPlayer();
  } else {
    dockModalPlayer();
  }
}

function toggleModalVideoPlay() {
  const vid = document.getElementById('mVideoEl');
  if (!vid) return;
  if (vid.paused) {
    vid.play();
    if (typeof showToast === 'function') showToast('Riproduzione avviata', '▶');
  } else {
    vid.pause();
    if (typeof showToast === 'function') showToast('In pausa', '⏸');
  }
}

// --- CODA CONTENUTI INTERNA AL MODAL (SCORRI TUTTI I REEL) ---
function renderModalQueue(currentShortcode) {
  const track = document.getElementById('modalQueueTrack');
  const countEl = document.getElementById('mQueueCount');
  if (!track) return;
  const list = getActiveVideoList();
  if (countEl) countEl.textContent = list.length;
  
  // Mostra i reel della dashboard attiva
  track.innerHTML = list.slice(0, 35).map(v => {
    const isAct = v.shortcode === currentShortcode;
    const rawCreator = (v.creator || 'instagram').replace(/^@/, '');
    const thumb = v.thumb || '';
    const safeTitle = (v.title || 'Reel').replace(/"/g, '&quot;');
    return `
      <div class="modal-queue-card ${isAct ? 'active' : ''}" onclick="event.stopPropagation(); openModalVideo('${esc(v.shortcode)}')" title="${safeTitle}">
        <div class="modal-queue-thumb">
          ${thumb ? `<img src="${esc(thumb)}" alt="" loading="lazy">` : `<div style="width:100%;height:100%;display:grid;place-items:center;background:#0f172a;color:#94a3b8;font-size:14px">🎬</div>`}
          <span class="modal-queue-dur">${esc(v.duration || '00:30')}</span>
          ${isAct ? `<span class="modal-queue-now">IN CORSO</span>` : ''}
        </div>
        <div class="modal-queue-meta">
          <span class="modal-queue-creator">@${esc(rawCreator)}</span>
          <span class="modal-queue-title">${esc(v.title || 'Reel')}</span>
        </div>
      </div>
    `;
  }).join('');

  // Porta subito in vista l'elemento attivo nella coda
  setTimeout(() => {
    const activeCard = track.querySelector('.modal-queue-card.active');
    if (activeCard) {
      activeCard.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    }
  }, 100);
}

function openNextModalVideo() {
  if (!MODAL_VIDEO) return;
  const list = getActiveVideoList();
  const idx = list.findIndex(x => x.shortcode === MODAL_VIDEO.shortcode);
  if (idx >= 0 && idx < list.length - 1) {
    openModalVideo(list[idx + 1].shortcode);
  } else if (list.length > 0) {
    openModalVideo(list[0].shortcode);
  }
}

function openPrevModalVideo() {
  if (!MODAL_VIDEO) return;
  const list = getActiveVideoList();
  const idx = list.findIndex(x => x.shortcode === MODAL_VIDEO.shortcode);
  if (idx > 0) {
    openModalVideo(list[idx - 1].shortcode);
  } else if (list.length > 0) {
    openModalVideo(list[list.length - 1].shortcode);
  }
}

// --- CONTROLLI DA TASTIERA GLOBALI (FRECCE, SPACE, ESC, DOCK) ---
window.addEventListener('keydown', (e) => {
  const modal = document.getElementById('modalPopup');
  const isModalOpen = modal && modal.classList.contains('open');
  if (!isModalOpen) return;

  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT' || e.target.isContentEditable)) return;

  if (e.key === 'Escape') {
    e.preventDefault();
    if (typeof closeModal === 'function') closeModal();
  } else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
    e.preventDefault();
    openNextModalVideo();
  } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
    e.preventDefault();
    openPrevModalVideo();
  } else if (e.key === ' ' || e.code === 'Space') {
    e.preventDefault();
    toggleModalVideoPlay();
  } else if (e.key === 'd' || e.key === 'D') {
    e.preventDefault();
    toggleModalDock();
  }
});

// --- SCORRIMENTO CON ROTELLINA DEL MOUSE (TIKTOK/REELS FEED STYLE) ---
let isWheelNavigating = false;
window.addEventListener('wheel', (e) => {
  const modal = document.getElementById('modalPopup');
  if (!modal || !modal.classList.contains('open')) return;
  
  // Se il player è in modalità dock, la rotellina scorre al 100% la dashboard dei contenuti!
  if (modal.classList.contains('docked-mini-player')) return;

  // Se l'utente è sopra il testo dello script, permette il normale scorrimento interno dello script
  const scriptCont = document.getElementById('mScriptContainer');
  if (scriptCont && scriptCont.contains(e.target)) {
    const atTop = scriptCont.scrollTop <= 0 && e.deltaY < 0;
    const atBottom = (scriptCont.scrollTop + scriptCont.clientHeight >= scriptCont.scrollHeight - 5) && e.deltaY > 0;
    if (!atTop && !atBottom) return; // scroll naturale dello script
  }

  // Se è sopra la striscia orizzontale della coda, trasforma lo scroll verticale in orizzontale
  const queueTrack = document.getElementById('modalQueueTrack');
  if (queueTrack && queueTrack.contains(e.target)) {
    queueTrack.scrollLeft += (e.deltaY * 1.5);
    return;
  }

  // Altrimenti l'utente è sopra il video, i controlli o lo sfondo: scorre i reel avanti / indietro
  if (Math.abs(e.deltaY) > 25) {
    if (isWheelNavigating) return;
    isWheelNavigating = true;
    if (e.deltaY > 0) {
      openNextModalVideo();
    } else {
      openPrevModalVideo();
    }
    setTimeout(() => {
      isWheelNavigating = false;
    }, 280);
  }
}, { passive: true });

// --- SUPPORTO TOUCH SWIPE VERTICALE (SMARTPHONE & TABLET REEL FEED) ---
let touchStartX = 0;
let touchStartY = 0;
let touchStartTime = 0;

document.addEventListener('touchstart', (e) => {
  const modal = document.getElementById('modalPopup');
  if (!modal || !modal.classList.contains('open') || modal.classList.contains('docked-mini-player')) return;
  if (e.touches.length === 1) {
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
    touchStartTime = Date.now();
  }
}, { passive: true });

document.addEventListener('touchend', (e) => {
  const modal = document.getElementById('modalPopup');
  if (!modal || !modal.classList.contains('open') || modal.classList.contains('docked-mini-player')) return;
  if (e.changedTouches.length === 0) return;
  
  const diffX = e.changedTouches[0].clientX - touchStartX;
  const diffY = e.changedTouches[0].clientY - touchStartY;
  const elapsed = Date.now() - touchStartTime;
  
  // Swipe Verticale (Stile Reels Instagram): Su = Prossimo, Giù = Precedente
  if (Math.abs(diffY) > 45 && Math.abs(diffY) > Math.abs(diffX) && elapsed < 650) {
    const scriptCont = document.getElementById('mScriptContainer');
    if (scriptCont && scriptCont.contains(e.target)) return;
    if (diffY < 0) openNextModalVideo();
    else openPrevModalVideo();
  } else if (Math.abs(diffX) > 55 && Math.abs(diffX) > Math.abs(diffY) * 1.4 && elapsed < 650) {
    if (diffX < 0) openNextModalVideo();
    else openPrevModalVideo();
  }
}, { passive: true });


/* ========================================================
   MODULO TO-RECORD: VIDEO DA REGISTRARE PER IL PERSONAL BRAND (@il.mydra)
   ======================================================== */

let TO_RECORD_LIST = [];
let TO_RECORD_FILTER_STATUS = 'PENDING'; // Default su PENDING: mostra solo quelli ancora da registrare // 'ALL', 'PENDING', 'COMPLETED'
let CURRENT_TO_RECORD_ONLY = false;

function getStoredToRecord() {
  try {
    const raw = localStorage.getItem('cf_to_record');
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
}

function saveStoredToRecord(items) {
  TO_RECORD_LIST = items || [];
  window.TO_RECORD_LIST = TO_RECORD_LIST;
  try {
    localStorage.setItem('cf_to_record', JSON.stringify(TO_RECORD_LIST));
  } catch (e) {}
}

function findVideoByShortcode(sc) {
  if (!sc) return null;
  const vList = typeof VIDEOS !== 'undefined' ? VIDEOS : [];
  let found = vList.find(x => x.shortcode === sc);
  if (!found && typeof window !== 'undefined' && window.SAVED_DATA && Array.isArray(window.SAVED_DATA.items)) {
    found = window.SAVED_DATA.items.find(x => x.shortcode === sc);
  }
  return found || null;
}

async function initToRecord() {
  // 1. Carica subito da localStorage per reattività istantanea
  TO_RECORD_LIST = getStoredToRecord();
  updateToRecordUI();

  // 2. Sincronizza in background con il server
  try {
    const res = await fetch('/api/to-record?t=' + Date.now());
    const data = await res.json();
    if (data.ok && Array.isArray(data.items)) {
      // il server e' la fonte vera: unire la copia locale faceva ricomparire i video gia' tolti
      TO_RECORD_LIST = data.items.slice();
      saveStoredToRecord(TO_RECORD_LIST);
      updateToRecordUI();
    }
  } catch (err) {
    console.warn('Sync /api/to-record offline, uso storage locale:', err);
  }
}

function isToRecord(shortcode) {
  if (!shortcode) return false;
  return TO_RECORD_LIST.some(x => x.shortcode === shortcode);
}

function isToRecordCompleted(shortcode) {
  if (!shortcode) return false;
  const it = TO_RECORD_LIST.find(x => x.shortcode === shortcode);
  return Boolean(it && it.status === 'completed');
}

function getToRecordItem(shortcode) {
  return TO_RECORD_LIST.find(x => x.shortcode === shortcode) || null;
}

async function toggleToRecord(shortcode, notes = '') {
  if (typeof window !== 'undefined' && window.event) {
    try {
      window.event.stopPropagation();
      if (window.event.cancelBubble !== undefined) window.event.cancelBubble = true;
    } catch (e) {}
  }
  const sc = shortcode || (typeof MODAL_VIDEO !== 'undefined' && MODAL_VIDEO ? MODAL_VIDEO.shortcode : null);
  if (!sc) {
    if (typeof showToast === 'function') showToast('Nessun video selezionato.', '⚠️');
    return;
  }

  const existingIdx = TO_RECORD_LIST.findIndex(x => x.shortcode === sc);
  let wasAdded = false;

  if (existingIdx >= 0) {
    TO_RECORD_LIST.splice(existingIdx, 1);
    wasAdded = false;
    if (typeof showToast === 'function') showToast('Rimosso dalla scaletta Da Registrare', 'ℹ️');
  } else {
    TO_RECORD_LIST.unshift({
      shortcode: sc,
      addedAt: new Date().toISOString(),
      status: 'pending',
      notes: notes || ''
    });
    wasAdded = true;
    if (typeof showToast === 'function') showToast('🎙️ Video aggiunto alla scaletta Da Registrare!', '✓');
  }

  saveStoredToRecord(TO_RECORD_LIST);
  updateToRecordUI();

  // Invia al server
  try {
    fetch('/api/to-record/toggle', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ shortcode: sc, notes })
    }).catch(() => {});
  } catch (e) {}
}

async function markToRecordCompleted(shortcode, completed = true, cardEl = null) {
  if (!shortcode) return;
  const it = TO_RECORD_LIST.find(x => x.shortcode === shortcode);
  if (!it) return;

  it.status = completed ? 'completed' : 'pending';
  it.completedAt = completed ? new Date().toISOString() : null;
  saveStoredToRecord(TO_RECORD_LIST);

  // Animazione immediata di uscita dalla lista se completato e siamo in vista PENDING
  const card = cardEl || document.querySelector(`.to-record-card[data-shortcode="${shortcode}"]`);
  if (card && TO_RECORD_FILTER_STATUS === 'PENDING' && completed) {
    card.style.transition = 'all 0.25s cubic-bezier(0.16, 1, 0.3, 1)';
    card.style.opacity = '0';
    card.style.transform = 'scale(0.92) translateY(12px)';
    setTimeout(() => {
      updateToRecordUI();
    }, 250);
  } else {
    updateToRecordUI();
  }

  if (typeof showToast === 'function') {
    showToast(completed ? '🎉 Video registrato! Rimosso dalla scaletta.' : 'Video riportato in Da Registrare', '✓');
  }

  try {
    fetch('/api/to-record/update', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ shortcode, status: it.status, completed })
    }).catch(() => {});
  } catch (e) {}
}

function completeAndNextRecord(shortcode) {
  const sc = shortcode || (typeof MODAL_VIDEO !== 'undefined' && MODAL_VIDEO ? MODAL_VIDEO.shortcode : null);
  if (!sc) return;

  // Trova il prossimo video ancora da registrare prima di completare questo
  const pendingBefore = TO_RECORD_LIST.filter(it => it.status !== 'completed');
  const curIdx = pendingBefore.findIndex(it => it.shortcode === sc);
  let nextSc = null;
  if (curIdx >= 0 && curIdx + 1 < pendingBefore.length) {
    nextSc = pendingBefore[curIdx + 1].shortcode;
  } else if (pendingBefore.length > 1) {
    const remaining = pendingBefore.filter(it => it.shortcode !== sc);
    if (remaining.length > 0) nextSc = remaining[0].shortcode;
  }

  markToRecordCompleted(sc, true);

  if (nextSc) {
    if (typeof showToast === 'function') {
      showToast('🎉 Registrato! Carico il prossimo reel in scaletta...', '✓');
    }
    setTimeout(() => {
      if (typeof openModalVideo === 'function') {
        openModalVideo(nextSc, 'script');
      }
    }, 450);
  } else {
    if (typeof showToast === 'function') {
      showToast('🏆 Ottimo lavoro! Hai registrato tutti i video in scaletta!', '🎉');
    }
    setTimeout(() => {
      if (typeof closeModal === 'function') closeModal();
      if (typeof switchTab === 'function') switchTab('torecord');
    }, 700);
  }
}

async function removeToRecord(shortcode) {
  if (!shortcode) return;
  const idx = TO_RECORD_LIST.findIndex(x => x.shortcode === shortcode);
  if (idx >= 0) {
    TO_RECORD_LIST.splice(idx, 1);
    saveStoredToRecord(TO_RECORD_LIST);
    updateToRecordUI();
    if (typeof showToast === 'function') showToast('Video rimosso dalla scaletta', '✓');
    try {
      fetch('/api/to-record/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ shortcode })
      }).catch(() => {});
    } catch (e) {}
  }
}

async function clearToRecord(completedOnly = false) {
  if (completedOnly) {
    TO_RECORD_LIST = TO_RECORD_LIST.filter(x => x.status !== 'completed');
    if (typeof showToast === 'function') showToast('Video registrati rimossi dalla lista', '✓');
  } else {
    if (!confirm('Vuoi davvero svuotare tutti i video dalla scaletta di registrazione?')) return;
    TO_RECORD_LIST = [];
    if (typeof showToast === 'function') showToast('Scaletta svuotata', '✓');
  }
  saveStoredToRecord(TO_RECORD_LIST);
  updateToRecordUI();

  try {
    fetch('/api/to-record/clear', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ completedOnly })
    }).catch(() => {});
  } catch (e) {}
}

function filterToRecordStatus(status) {
  TO_RECORD_FILTER_STATUS = status;
  renderToRecordSection();
}

function filterToRecordOnly() {
  CURRENT_TO_RECORD_ONLY = !CURRENT_TO_RECORD_ONLY;
  const btn = document.getElementById('fBtnToRecord');
  if (btn) {
    if (CURRENT_TO_RECORD_ONLY) {
      btn.style.background = '#ef4444';
      btn.style.color = '#ffffff';
      btn.style.borderColor = '#dc2626';
    } else {
      btn.style.background = '#fff1f2';
      btn.style.color = '#e11d48';
      btn.style.borderColor = '#fecdd3';
    }
  }
  if (typeof renderVideos === 'function') {
    renderVideos();
  }
}

function copyAllToRecordScripts() {
  const pending = TO_RECORD_LIST.filter(it => it.status !== 'completed');
  if (pending.length === 0) {
    if (typeof showToast === 'function') showToast('Nessun video in attesa di registrazione.', '⚠️');
    return;
  }

  const vList = typeof VIDEOS !== 'undefined' ? VIDEOS : [];
  const today = new Date().toLocaleDateString('it-IT');
  let text = '========================================================\n';
  text += '🎙️ SCALETTA REGISTRAZIONE @il.mydra · ' + today + '\n';
  text += 'Totale Video da Registrare: ' + pending.length + '\n';
  text += '========================================================\n\n';

  pending.forEach((it, idx) => {
    const v = findVideoByShortcode(it.shortcode) || {};
    const creator = (v.creator || 'Creator').replace(/^@/, '');
    const title = v.title || 'Video ' + (idx + 1);
    const duration = v.duration || '00:30';

    let hook = '';
    let scriptBody = '';
    if (v.parts && v.parts.length > 0) {
      hook = v.parts[0].it || '';
      scriptBody = v.parts.map(p => '[' + (p.time_str || '') + '] ' + (p.it || '').toUpperCase()).join('\n');
    } else if (v.transcription) {
      const lines = v.transcription.split('\n').filter(Boolean);
      hook = lines[0] || '';
      scriptBody = v.transcription.toUpperCase();
    }

    text += '### VIDEO ' + (idx + 1) + ' di ' + pending.length + ': @' + creator + ' - ' + title + ' (⏱ ' + duration + ')\n';
    text += '🎣 GANCIO (HOOK):\n"' + hook.toUpperCase() + '"\n\n';
    text += '📜 SCRIPT COMPLETO:\n' + scriptBody + '\n\n';
    text += '--------------------------------------------------------\n\n';
  });

  navigator.clipboard.writeText(text).then(() => {
    if (typeof showToast === 'function') showToast('📋 Scaletta di ' + pending.length + ' video copiata negli appunti!', '✓');
  }).catch(() => {
    if (typeof showToast === 'function') showToast('Errore durante la copia.', '⚠️');
  });
}

function startRecordingSession() {
  const pending = TO_RECORD_LIST.filter(it => it.status !== 'completed');
  if (pending.length === 0) {
    if (typeof showToast === 'function') showToast('Nessun video in scaletta. Segna prima dei video da registrare!', '⚠️');
    return;
  }
  if (typeof openModalVideo === 'function') {
    openModalVideo(pending[0].shortcode, 'script');
  }
}

function updateToRecordUI() {
  const pendingCount = TO_RECORD_LIST.filter(x => x.status !== 'completed').length;
  const totalCount = TO_RECORD_LIST.length;

  // Badge nella barra di navigazione
  const navBadge = document.getElementById('badgeToRecord');
  if (navBadge) {
    navBadge.textContent = pendingCount;
    navBadge.style.display = pendingCount > 0 ? 'inline-flex' : 'none';
  }

  // Contatore rapido filtro Studio
  const cntFilter = document.getElementById('cntFilterToRecord');
  if (cntFilter) cntFilter.textContent = pendingCount;

  // Pulsante nel Modal (se aperto)
  if (typeof MODAL_VIDEO !== 'undefined' && MODAL_VIDEO) {
    const sc = MODAL_VIDEO.shortcode;
    const isQueued = isToRecord(sc);
    const isDone = isToRecordCompleted(sc);

    // Pulsante Header Modal Completa / Registrato
    const btnHeaderComplete = document.getElementById('btnModalHeaderComplete');
    if (btnHeaderComplete) {
      if (isQueued && !isDone) {
        btnHeaderComplete.style.display = 'inline-flex';
      } else {
        btnHeaderComplete.style.display = 'none';
      }
    }

    // Pulsante Footer Modal Completa / Registrato
    const btnFooterComplete = document.getElementById('btnModalCompleteRecord');
    if (btnFooterComplete) {
      if (isQueued && !isDone) {
        btnFooterComplete.style.display = 'flex';
      } else {
        btnFooterComplete.style.display = 'none';
      }
    }

    const btnHeader = document.getElementById('btnModalToggleToRecord');
    const txtHeader = document.getElementById('btnModalToggleToRecordText');
    const iconHeader = document.getElementById('btnModalToggleToRecordIcon');
    if (btnHeader) {
      if (isQueued) {
        btnHeader.className = 'btn-record-modal is-active ' + (isDone ? 'is-done' : '');
        btnHeader.removeAttribute('style');
        if (iconHeader) iconHeader.innerHTML = isDone ? '✓' : '<span class="rec-pulsing-dot"></span>';
        if (txtHeader) txtHeader.textContent = isDone ? 'Registrato' : 'In scaletta · togli';
        btnHeader.title = 'In scaletta di registrazione per @il.mydra (clicca per rimuovere)';
      } else {
        btnHeader.className = 'btn-record-modal';
        btnHeader.removeAttribute('style');
        if (iconHeader) iconHeader.innerHTML = '🎙️';
        if (txtHeader) txtHeader.textContent = 'Aggiungi a Da registrare';
        btnHeader.title = 'Aggiungi alla scaletta Da Registrare per @il.mydra';
      }
    }

    const btnFooter = document.getElementById('mFooterRecordBtn');
    if (btnFooter) {
      if (isQueued) {
        btnFooter.className = 'btn-mini btn-record-modal is-active ' + (isDone ? 'is-done' : '');
        btnFooter.removeAttribute('style');
        btnFooter.innerHTML = isDone 
          ? '<span>✓</span> <span>Registrato</span>' 
          : '<span class="rec-pulsing-dot"></span> <span>In scaletta</span>';
        btnFooter.title = 'In scaletta da registrare (clicca per rimuovere)';
      } else {
        btnFooter.className = 'btn-mini btn-record-modal';
        btnFooter.removeAttribute('style');
        btnFooter.innerHTML = '<span>🎙️</span> <span>Da registrare</span>';
        btnFooter.title = 'Segna da registrare dopo';
      }
    }
  }

  // Aggiorna bottoni delle card presenti nel DOM
  document.querySelectorAll('.card-rec-pill').forEach(btn => {
    const sc = btn.getAttribute('data-shortcode');
    if (!sc) return;
    const isQueued = isToRecord(sc);
    const isDone = isToRecordCompleted(sc);
    if (isQueued) {
      btn.className = 'card-rec-pill active ' + (isDone ? 'is-done' : '');
      btn.removeAttribute('style');
      btn.innerHTML = isDone ? '<span>✓</span> <span>Registrato</span>' : '<span class="rec-pulsing-dot" style="width:5px;height:5px"></span> <span>In scaletta</span>';
      btn.title = 'In scaletta da registrare (clicca per rimuovere)';
    } else {
      btn.className = 'card-rec-pill';
      btn.removeAttribute('style');
      btn.innerHTML = '<span>🎙️</span> <span>+ Da registrare</span>';
      btn.title = 'Segna da registrare dopo';
    }
  });

  document.querySelectorAll('.card-btn-record-action').forEach(btn => {
    const sc = btn.getAttribute('data-shortcode');
    if (!sc) return;
    const isQueued = isToRecord(sc);
    const isDone = isToRecordCompleted(sc);
    if (isQueued) {
      btn.className = 'card-btn-record-action is-active ' + (isDone ? 'is-done' : '');
      btn.removeAttribute('style');
      btn.innerHTML = isDone 
        ? '<span>✓</span> <span>Registrato</span>' 
        : '<span class="rec-pulsing-dot"></span> <span>In scaletta · togli</span>';
      btn.title = 'In scaletta di registrazione per @il.mydra (clicca per rimuovere)';
    } else {
      btn.className = 'card-btn-record-action';
      btn.removeAttribute('style');
      btn.innerHTML = '<span>🎙️</span> <span>Aggiungi a Da registrare</span>';
      btn.title = 'Segna da registrare dopo per il personal brand';
    }
  });

  document.querySelectorAll('.card-btn-record-float').forEach(btn => {
    const sc = btn.getAttribute('data-shortcode');
    if (!sc) return;
    const isQueued = isToRecord(sc);
    const isDone = isToRecordCompleted(sc);
    if (isQueued) {
      btn.className = 'card-btn-record-float active is-queued ' + (isDone ? 'is-done' : '');
      btn.removeAttribute('style');
      btn.innerHTML = isDone
        ? '<span>✓ Registrato</span>'
        : '<span>🔴 In scaletta</span>';
      btn.title = 'In scaletta da registrare (clicca per rimuovere)';
    } else {
      btn.className = 'card-btn-record-float';
      btn.removeAttribute('style');
      btn.innerHTML = '<span>+ Da registrare</span>';
      btn.title = 'Segna da registrare dopo';
    }
  });

  // Se il pannello ToRecord è visibile, ricaricalo
  const panel = document.getElementById('panelToRecord');
  if (panel && panel.classList.contains('active-panel')) {
    renderToRecordSection();
  }
}

// Schede "che tipo di video è e come girarlo": una sola richiesta, partita il prima possibile.
function loadSchedeRegistrazione() {
  if (window.SCHEDE_REG) return Promise.resolve(window.SCHEDE_REG);
  if (!window.__schedeRegPromise) {
    window.__schedeRegPromise = fetch('/api/schede-registrazione', {cache: 'no-store'}).then(r => r.ok ? r.json() : null)
      .catch(() => null).then(d => (window.SCHEDE_REG = d || {schede: {}}));
  }
  return window.__schedeRegPromise;
}
loadSchedeRegistrazione();

function renderToRecordSection() {
  const container = document.getElementById('toRecordContainer');
  if (!container) return;

  const vList = typeof VIDEOS !== 'undefined' ? VIDEOS : [];
  const allItems = TO_RECORD_LIST;
  const isTranscribedFn = typeof isItalianTranscript === 'function' ? isItalianTranscript : (v => Boolean(v && v.transcription && v.transcription.trim().length > 15 && !v.transcription.includes('SCRIPT ESTRATTO DAL REEL')));
  // Keep references visible even while their transcript is being recovered.
  const filteredAllItems = allItems;
  const pendingItems = filteredAllItems.filter(x => x.status !== 'completed');
  const completedItems = filteredAllItems.filter(x => x.status === 'completed');

  // Calcola metriche aggregate
  let totalDurationSec = 0;
  let readyScriptsCount = 0;

  pendingItems.forEach(it => {
    const v = findVideoByShortcode(it.shortcode);
    if (v) {
      totalDurationSec += (v.durationNum || 30);
      if (v.transcription && v.transcription.trim().length > 15 && !v.transcription.includes('SCRIPT ESTRATTO DAL REEL')) {
        readyScriptsCount++;
      }
    }
  });

  const durationMin = Math.floor(totalDurationSec / 60);
  const durationSecRem = Math.round(totalDurationSec % 60);
  const timeFormatted = durationMin > 0 ? (durationMin + 'm ' + durationSecRem + 's') : (durationSecRem + 's');

  // Aggiorna KPI in cima al pannello
  const kpiPending = document.getElementById('kpiToRecordPending');
  if (kpiPending) kpiPending.textContent = pendingItems.length;

  const kpiTime = document.getElementById('kpiToRecordTime');
  if (kpiTime) kpiTime.textContent = timeFormatted;

  const kpiReady = document.getElementById('kpiToRecordReady');
  if (kpiReady) kpiReady.textContent = readyScriptsCount + ' / ' + pendingItems.length;

  const kpiDone = document.getElementById('kpiToRecordCompleted');
  if (kpiDone) kpiDone.textContent = completedItems.length;

  // Filtra gli elementi da mostrare in base alla selezione
  let itemsToRender = allItems;
  if (TO_RECORD_FILTER_STATUS === 'PENDING') itemsToRender = pendingItems;
  else if (TO_RECORD_FILTER_STATUS === 'COMPLETED') itemsToRender = completedItems;

  // Aggiorna contatori dei filtri
  const cntP = document.getElementById('cntFilterPending');
  if (cntP) cntP.textContent = pendingItems.length;
  const cntC = document.getElementById('cntFilterCompleted');
  if (cntC) cntC.textContent = completedItems.length;
  const cntA = document.getElementById('cntFilterAll');
  if (cntA) cntA.textContent = allItems.length;

  ['ALL', 'PENDING', 'COMPLETED'].forEach(st => {
    const b = document.getElementById('btnFilterToRecord' + st);
    if (b) { b.classList.toggle('on', TO_RECORD_FILTER_STATUS === st); b.setAttribute('aria-pressed', TO_RECORD_FILTER_STATUS === st); }
  });

  // Se nessun video corrisponde al filtro
  if (itemsToRender.length === 0) {
    if (allItems.length === 0) {
      container.innerHTML = `
        <div style="background:#ffffff;border:1.5px dashed #cbd5e1;border-radius:18px;padding:48px 24px;text-align:center;max-width:680px;margin:20px auto">
          <div style="width:72px;height:72px;border-radius:50%;background:#fee2e2;color:#dc2626;font-size:32px;display:grid;place-items:center;margin:0 auto 16px;box-shadow:0 4px 14px rgba(239,68,68,0.2)">
            🎙️
          </div>
          <h3 style="font-size:20px;font-weight:900;color:#09090b;margin-bottom:8px">Nessun video nella tua scaletta di registrazione</h3>
          <p style="font-size:14px;color:#475569;line-height:1.6;margin-bottom:24px">
            Quando sfogli i video nello <b>Studio Video & Script</b> o tra i salvati di <b>@il.mydra</b>, ti basta cliccare sul pulsante <b>"🎙️ Segna da Registrare"</b> su qualsiasi card o player per aggiungerlo subito alla tua scaletta di produzione.
          </p>
          <button class="btn-mini" onclick="switchTab('classify')" style="background:linear-gradient(135deg, #0071e3, #2563eb);color:#ffffff;border:none;font-weight:800;font-size:14px;padding:12px 24px;border-radius:12px;cursor:pointer;display:inline-flex;align-items:center;gap:8px;box-shadow:0 4px 14px rgba(0,113,227,0.3)">
            <span>🎬</span> <span>Vai allo Studio Video & Script ↗</span>
          </button>
        </div>
      `;
    } else {
      container.innerHTML = `
        <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:14px;padding:36px 20px;text-align:center;max-width:540px;margin:20px auto">
          <div style="font-size:28px;margin-bottom:8px">🔍</div>
          <strong style="font-size:16px;color:#09090b;display:block">Nessun video trovato per questo filtro</strong>
          <p style="font-size:13px;color:#64748b;margin:6px 0 16px">Modifica il filtro per vedere tutti i video della scaletta.</p>
          <button class="btn-mini" onclick="filterToRecordStatus('ALL')" style="background:#0071e3;color:#fff;border:none;padding:8px 16px;border-radius:8px;font-weight:700">Mostra Tutti (${allItems.length})</button>
        </div>
      `;
    }
    return;
  }

  // Schede "Da registrare": prima di tutto CHE TIPO di video è e COME girarlo (data/schede_registrazione.json).
  const schede = (window.SCHEDE_REG && window.SCHEDE_REG.schede) || {};
  // Finché le schede non arrivano non mostriamo "Tipologia da capire" (prima compariva un attimo e poi cambiava).
  const schedePronte = !!window.SCHEDE_REG;
  if (!schedePronte && !window.__schedeRegRerender) {
    window.__schedeRegRerender = true;
    loadSchedeRegistrazione().then(() => renderToRecordSection());
  }
  const sola = !!window.MYDRA_PUBLIC_READONLY;
  const tipoDi = it => schede[it.shortcode] || {tipo: 'ND', icona: '❔', nome: schedePronte ? 'Tipologia da capire' : '', comeGirare: 'Guarda il reference prima di girare.', come: []};
  const filtroTipo = window.TO_RECORD_FILTER_TIPO || 'TUTTI';
  const conteggi = new Map();
  if (schedePronte) itemsToRender.forEach(it => { const t = tipoDi(it); const c = conteggi.get(t.tipo) || {n: 0, t}; c.n++; conteggi.set(t.tipo, c); });
  const visibili = filtroTipo === 'TUTTI' ? itemsToRender : itemsToRender.filter(it => tipoDi(it).tipo === filtroTipo);
  const chip = (key, label, n) => `<button type="button" class="rec-chip ${filtroTipo === key ? 'on' : ''}" onclick="window.TO_RECORD_FILTER_TIPO='${key}';renderToRecordSection()">${label} <b>${n}</b></button>`;
  const primaRiga = v => {
    let h = '';
    if (v.parts && v.parts.length) h = v.parts[0].it || '';
    else if (v.transcription) h = (v.transcription.split('\n').filter(Boolean)[0] || '');
    h = h.trim();
    return h.length > 150 ? h.slice(0, 147) + '…' : h;
  };

  container.innerHTML = `
    <div class="rec-chips" role="toolbar" aria-label="Filtra per tipo di video">
      ${chip('TUTTI', 'Tutti', itemsToRender.length)}
      ${[...conteggi.values()].sort((a, b) => b.n - a.n).map(c => chip(c.t.tipo, c.t.icona + ' ' + esc(c.t.nome.split(':')[0]), c.n)).join('')}
    </div>
    ${filtroTipo !== 'TUTTI' && conteggi.get(filtroTipo) ? `<p class="rec-tip">💡 <b>Stessa impostazione per tutti:</b> ${esc(conteggi.get(filtroTipo).t.comeGirare)} Girali uno dopo l'altro senza spostare niente.</p>` : ''}
    <div class="sf-grid">
      ${visibili.map((it, idx) => {
        const v = findVideoByShortcode(it.shortcode) || {};
        const sc = v.shortcode || it.shortcode;
        const isDone = it.status === 'completed';
        const t = tipoDi(it);
        const hook = primaRiga(v);
        const creator = (v.creator || '').replace(/^@/, '');
        const dur = v.duration || (t.durata ? t.durata + 's' : '');
        const apri = `window.apriRegistrazione ? apriRegistrazione('${esc(sc)}') : openModalVideo('${esc(sc)}', 'script')`;
        // rec-card resta: content_upgrades.js e recording_workspace.js saltano le schede che ce l'hanno
        return `
          <article class="to-record-card rec-card sf-tile ${isDone ? 'is-completed' : ''}" data-shortcode="${esc(it.shortcode)}" data-tipo="${esc(t.tipo)}">
            <button type="button" class="sf-media" onclick="${apri}" aria-label="Apri ${esc(v.title || 'il reel')}: script, video e file">
              ${v.thumb ? `<img src="${esc(v.thumb)}" alt="" loading="lazy" onerror="this.remove()">` : ''}
              <span class="sf-badge ${isDone ? 'sf-ok' : ''}">${isDone ? '✓ Registrato' : '#' + (idx + 1)}</span>
              ${dur ? `<span class="sf-dur">▶ ${esc(dur)}</span>` : ''}
            </button>
            <div class="sf-body">
            <div class="sf-cap">
              <span class="sf-av" aria-hidden="true">${esc((creator || '?')[0].toUpperCase())}</span>
              <span class="sf-who">${creator ? esc(creator) : 'Reel Instagram'}</span>
              ${v.viewsNum ? `<span class="sf-views" title="Visualizzazioni">${fmtN(v.viewsNum)}</span>` : ''}
            </div>
            <button type="button" class="sf-title" onclick="${apri}" title="${esc(v.title || 'Reel Instagram')}">${esc(v.title || 'Reel Instagram')}</button>
            <p class="sf-type" title="${esc(t.comeGirare)}">${t.nome ? `${t.icona} ${esc(t.nome.split(':')[0])}${t.verificata === false ? ' · stimato' : ''}` : '&nbsp;'}</p>
            ${hook ? `<p class="sf-hook">“${esc(hook)}”</p>` : '<p class="sf-hook">⏳ Copione in preparazione</p>'}
            <details class="sf-come"><summary>Come girarlo</summary><p>${esc(t.comeGirare)}</p>${(t.come || []).length ? `<ul>${t.come.slice(0, 4).map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}</details>
            <div class="sf-acts">
              <button type="button" class="sf-btn sf-primary" onclick="${apri}">Prepara</button>
              ${sola ? '' : `<button type="button" class="sf-btn" onclick="markToRecordCompleted('${esc(it.shortcode)}', ${!isDone}, this.closest('.to-record-card'))">${isDone ? '↺ Da rifare' : '✓ Registrato'}</button>`}
            </div>
            <div class="sf-more">
              <button type="button" onclick="copySingleScript('${esc(sc)}')">Copia copione</button>
              ${t.sop ? `<a href="/sop.html#sop-${esc(String(t.tipo).toLowerCase())}" target="_blank" rel="noopener">SOP ${esc(t.tipo)}</a>` : ''}
              <a href="${esc(v.post || 'https://www.instagram.com/reel/' + sc + '/')}" target="_blank" rel="noopener noreferrer">Instagram ↗</a>
              ${sola ? '' : `<button type="button" class="sf-rm" onclick="removeToRecord('${esc(it.shortcode)}')">Rimuovi</button>`}
            </div>
            </div>
          </article>`;
      }).join('')}
    </div>
    ${visibili.length ? '' : '<p class="rec-tip">Nessun video di questo tipo con il filtro attuale.</p>'}
  `;
}

function copySingleScript(shortcode) {
  const vList = typeof VIDEOS !== 'undefined' ? VIDEOS : [];
  const v = typeof findVideoByShortcode === 'function' ? findVideoByShortcode(shortcode) : vList.find(x => x.shortcode === shortcode);
  if (!v) return;

  let text = '';
  if (v.parts && v.parts.length > 0) {
    text = v.parts.map(p => (p.time_str ? '[' + p.time_str + '] ' : '') + (p.it || '')).join('\n\n');
  } else if (v.transcription) {
    text = v.transcription;
  }

  if (!text) {
    if (typeof showToast === 'function') showToast('Nessun testo disponibile.', '⚠️');
    return;
  }

  if (typeof copyTextToClipboard === 'function') {
    copyTextToClipboard(text).then(() => {
      if (typeof showToast === 'function') showToast('Script copiato negli appunti!', '📋');
    });
  } else if (navigator.clipboard) {
    navigator.clipboard.writeText(text).then(() => {
      if (typeof showToast === 'function') showToast('Script copiato negli appunti!', '📋');
    });
  }
}
