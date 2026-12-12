/* apple_ui.js — tema chiaro forzato + "Persone che segui" comprimibile */
(function () {
  'use strict';
  function forceLight() {
    try { localStorage.setItem('preferred_theme', 'light'); } catch (e) {}
    document.documentElement.setAttribute('data-theme', 'light');
    document.body.classList.remove('theme-dark'); document.body.classList.add('theme-light');
    if (document.body.getAttribute('data-theme')) document.body.setAttribute('data-theme', 'light');
  }
  function stories() {
    const w = document.getElementById('storiesFollowedWrap');
    if (!w || w.dataset.apInit) return;
    w.dataset.apInit = '1';
    w.classList.add('ap-collapsed');
    const head = w.firstElementChild;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'ap-toggle'; b.textContent = 'Mostra';
    b.onclick = (e) => { e.stopPropagation(); const c = w.classList.toggle('ap-collapsed'); b.textContent = c ? 'Mostra' : 'Nascondi'; };
    if (head) { head.style.display = 'flex'; head.style.alignItems = 'center'; head.appendChild(b); }
    w.querySelectorAll(':scope > *').forEach((el, i) => { if (i > 0 && el.id !== 'storiesScrollContainer') el.classList.add('ap-story-extra'); });
  }
  // Le etichette "552/504 seguiti" erano scritte a mano: mostra il numero reale dei profili caricati
  function realCounts() {
    const n = (typeof FOLLOWING !== 'undefined' && FOLLOWING && FOLLOWING.length) ? FOLLOWING.length : 0;
    if (!n) return;
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let t; while ((t = w.nextNode())) { if (/\b(552|504)\b/.test(t.nodeValue)) t.nodeValue = t.nodeValue.replace(/\b(552|504)\b/g, String(n)); }
    document.querySelectorAll('input[placeholder]').forEach(i => { if (/\b(552|504)\b/.test(i.placeholder)) i.placeholder = i.placeholder.replace(/\b(552|504)\b/g, String(n)); });
  }
  // Emoji decorative: nascoste nei titoli, menu, bottoni ed etichette (più pulito)
  const EMO = /[\p{Extended_Pictographic}\u2600-\u27BF\uFE0F\u200D]/u;
  const ONLY_EMO = /^[\s\p{Extended_Pictographic}\u2600-\u27BF\uFE0F\u200D\u2190-\u21FF\u2B00-\u2BFF?]+$/u;
  const LEAD_EMO = /^[\s\p{Extended_Pictographic}\u2600-\u27BF\uFE0F\u200D]+(?=\S)/u;
  function stripEmoji(root) {
    const scope = (root || document).querySelectorAll('h1,h2,h3,h4,option,i,button,a.btn-mini,label,[class*="sidebar"] *,.modal-tab-pill,span,strong,div');
    scope.forEach(el => {
      if (el.closest('.rt-row-actions, .rt-icon, #toastNotification, textarea, .rt-text')) return;
      if (el.children.length === 0) {
        const t = el.textContent;
        if (t && t.length <= 4 && ONLY_EMO.test(t) && EMO.test(t)) { el.classList.add('ap-emoji'); return; }
      }
      el.childNodes.forEach(n => {
        if (n.nodeType === 3 && n.nodeValue && EMO.test(n.nodeValue.slice(0, 4)) && LEAD_EMO.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace(LEAD_EMO, '');
      });
    });
  }
  // Testi obsoleti: la traduzione ora è locale, la trascrizione usa Whisper locale
  function fixTexts(root) {
    const w = document.createTreeWalker(root || document.body, NodeFilter.SHOW_TEXT); let t;
    while ((t = w.nextNode())) {
      if (t.parentElement?.closest('script,style,textarea,pre,code,.rt-text')) continue;
      let v = t.nodeValue;
      if (/Google Pro/.test(v)) v = v.replace(/Italiano Fedele \(Google Pro\)|Google Pro/g, 'Traduzione automatica');
      if (/WhisperX/.test(v)) v = v.replace(/Script Video WhisperX/g, 'Script').replace(/Trascrivi con WhisperX/g, 'Trascrivi').replace(/WhisperX/g, 'Whisper locale');
      if (v !== t.nodeValue) t.nodeValue = v;
    }
  }
  // Tooltip sui bottoni con sola icona
  function tooltips(root) {
    (root || document).querySelectorAll('button, a.btn-mini').forEach(b => {
      if (!b.title && (b.textContent || '').trim().length <= 2) b.title = b.getAttribute('aria-label') || 'Azione';
    });
  }
  let pending = false;
  const dirtyRoots = new Set();
  function polish(records) {
    if (records?.length) {
      for (const record of records) {
        const target = record.target.nodeType === 1 ? record.target : record.target.parentElement;
        if (target && !target.closest('script,style,textarea,pre,code,.rt-text')) dirtyRoots.add(target);
      }
    } else dirtyRoots.add(document.body);
    if (pending || !dirtyRoots.size) return;
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      const roots = [...dirtyRoots].filter(root => root?.isConnected); dirtyRoots.clear();
      // Process only changed branches, never rescan the entire 710-card page for a status label.
      for (const root of roots.filter(root => !roots.some(other => other !== root && other.contains(root)))) {
        stripEmoji(root); fixTexts(root); tooltips(root);
      }
    });
  }
  function init() { forceLight(); stories(); realCounts(); polish(); }
  new MutationObserver(polish).observe(document.documentElement, { childList: true, subtree: true });
  setTimeout(realCounts, 3000);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  setTimeout(init, 1200);
  new MutationObserver(() => { if (document.body.classList.contains('theme-dark')) forceLight(); })
    .observe(document.body, { attributes: true, attributeFilter: ['class'] });
})();
