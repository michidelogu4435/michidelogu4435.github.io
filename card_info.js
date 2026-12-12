/* v10: blocco info sotto le copertine (titolo, metriche, creator, engagement) */
(function () {
  const IG_EPOCH = 1314220021721n;
  const ALPH = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  function scDate(sc) {
    try { let id = 0n; for (const ch of String(sc).slice(0, 11)) { const i = ALPH.indexOf(ch); if (i < 0) return null; id = id * 64n + BigInt(i); }
      const ms = Number((id >> 23n) + IG_EPOCH); const d = new Date(ms);
      return (d.getFullYear() >= 2012 && ms <= Date.now() + 864e5) ? d : null; } catch (e) { return null; }
  }
  const fx = (x) => (x >= 100 ? Math.round(x) : Math.round(x * 10) / 10).toString().replace('.', ',');
  const num = (n) => !(n > 0) ? '—' : n >= 1e9 ? fx(n / 1e9) + 'B' : n >= 1e6 ? fx(n / 1e6) + 'M' : n >= 1e3 ? fx(n / 1e3) + 'K' : String(Math.round(n));
  const pos = (n) => (Number(n) > 0 ? Number(n) : 0);
  const views = (v) => pos(v.viewsNum) || pos(v.plays);
  const likes = (v) => pos(v.likesNum) || pos(v.likes);
  const comments = (v) => pos(v.commentsNum) || pos(v.comments);
  const eng = (v) => { const a = views(v), b = likes(v); return a && b ? b / a : null; };
  window.apEngagement = eng;
  let AVG = null;
  function avg() {
    if (AVG !== null) return AVG;
    const xs = (window.VIDEOS || (typeof VIDEOS !== 'undefined' ? VIDEOS : [])).map(eng).filter(x => x != null);
    return (AVG = xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : 0);
  }
  const esc = (s) => String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const sent = (s) => {
    s = String(s || '').trim();
    if (!s) return '';
    if (s === s.toUpperCase()) {
      const low = s.toLowerCase();
      return low.replace(/(^\s*|[.!?]\s+)([a-zà-ù])/g, (m, a, b) => a + b.toUpperCase());
    }
    return s;
  };
  const dur = (v) => { const n = Number(v.durationNum) || 0; return n ? `${Math.floor(n / 60)}:${String(Math.round(n % 60)).padStart(2, '0')}` : (v.duration || '—'); };
  const I = {
    eye: '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg>',
    heart: '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8z"/></svg>',
    chat: '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 8.6 8.6 0 0 1-3.8-.9L3 21l1.9-5.2A8.4 8.4 0 1 1 21 11.5z"/></svg>'
  };
  function html(v) {
    const d = scDate(v.shortcode);
    const ds = d ? d.toLocaleDateString('it-IT', { day: '2-digit', month: '2-digit', year: '2-digit' }) : '—';
    const e = eng(v), a = avg();
    const badge = e == null ? ''
      : `<span class="ap-eng ${e >= a ? 'up' : 'down'}" title="Engagement (like/views). Media catalogo ${(a * 100).toFixed(1)}%">${(e * 100).toFixed(1)}%</span>`;
    const firstPart = v.parts && v.parts[0] && v.parts[0].it ? v.parts[0].it : '';
    const rawHook = firstPart || (v.transcription ? v.transcription.split('\n')[0] : '') || v.title || v.descriptionIt || '';
    const title = sent(rawHook) || '—';
    const sc = esc(v.shortcode || '');
    const hasScript = typeof isItalianTranscript === 'function' ? isItalianTranscript(v) : Boolean(v.transcription);
    const isToRec = typeof TO_RECORD_LIST !== 'undefined' ? TO_RECORD_LIST.includes(v.shortcode) : false;
    let statusBadge = '';
    if (v.noSpeech) {
      statusBadge = '<span class="jg-status-pill">Senza parlato</span>';
    } else if (isToRec) {
      statusBadge = '<span class="jg-status-pill record">🔴 Da Registrare</span>';
    } else if (hasScript) {
      statusBadge = '<span class="jg-status-pill done">✓ Trascritto</span>';
    } else {
      statusBadge = '<span class="jg-status-pill todo">Da completare</span>';
    }
    return `<div class="ap-i-title" title="${esc(title)}">${esc(title)}</div>
      <div class="ap-i-stats"><span title="Visualizzazioni">${I.eye}${num(views(v))}</span><span title="Like">${I.heart}${num(likes(v))}</span><span title="Commenti">${I.chat}${num(comments(v))}</span><span class="ap-i-dim" title="Data di pubblicazione">${ds}</span></div>
      <div class="ap-i-foot"><span class="ap-i-creator">@${esc(String(v.creator || '').replace(/^@/, ''))}</span><span class="ap-i-actions">${statusBadge}${badge}<button type="button" class="ap-copy-quick" onclick="event.stopPropagation(); copyCardScriptDirect('${sc}', event)" title="Copia script in 1 click">📋 Copia</button><a class="ap-copy-quick video-pdf-action" href="${videoScriptPdfUrl(v.shortcode)}" download onclick="event.stopPropagation()" title="Scarica PDF con link e script">PDF ⬇</a><button type="button" class="ap-copy-quick video-whatsapp-action" onclick="event.stopPropagation(); shareVideoPdfWhatsApp('${sc}')" title="Condividi PDF su WhatsApp">WhatsApp</button></span></div>`;
  }
  function decorate() {
    const V = window.VIDEOS || (typeof VIDEOS !== 'undefined' ? VIDEOS : []);
    if (!V.length) return;
    const byShortcode = new Map(V.map(video => [video.shortcode, video]));
    document.querySelectorAll('.video-card-premium:not([data-ap-info])').forEach(c => {
      const v = byShortcode.get(c.dataset.rtSc || c.dataset.shortcode); if (!v) return;
      c.dataset.apInfo = '1';
      const box = document.createElement('div'); box.className = 'ap-info'; box.innerHTML = html(v);
      c.appendChild(box);
      const media = c.querySelector('.card-media-wrapper');
      if (media) {
        const d = document.createElement('span'); d.className = 'ap-dur'; d.textContent = dur(v); media.appendChild(d);
        const r = document.createElement('span'); r.className = 'ap-rev'; media.appendChild(r);
      }
      paintReview(c, v);
    });
  }
  function paintReview(c, v) {
    const r = c.querySelector('.ap-rev'); if (!r) return;
    r.hidden = !v.review; r.textContent = v.review ? 'Da ricontrollare' : '';
    r.title = v.review ? ('Da ricontrollare: ' + (v.review.reason || '')) : '';
  }
  window.apRefreshCard = function (sc) {
    const V = window.VIDEOS || (typeof VIDEOS !== 'undefined' ? VIDEOS : []);
    const v = V.find(x => x.shortcode === sc); const c = document.querySelector(`.video-card-premium[data-rt-sc="${sc}"], .video-card-premium[data-shortcode="${sc}"]`);
    if (v && c) {
      paintReview(c, v);
      const oldBox = c.querySelector('.ap-info');
      if (oldBox) {
        oldBox.innerHTML = html(v);
      }
    }
  };
  let pend = false;
  new MutationObserver(() => { if (pend) return; pend = true; requestAnimationFrame(() => { pend = false; decorate(); }); })
    .observe(document.getElementById('videosGrid') || document.body, { childList: true });
  window.addEventListener('load', decorate);
  decorate();
})();
