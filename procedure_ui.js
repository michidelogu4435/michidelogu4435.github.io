/* Libreria "Procedure, SOP e regole": elenco + lettura dei .md, letti dal disco a ogni apertura (/api/procedure).
   Usata a pagina intera in sop.html e dentro Impostazioni (settings_ui.js): MydraProcedure.mount(elemento, {compact}). */
(function () {
  'use strict';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const when = iso => { if (!iso) return '—'; const d = new Date(iso); return isNaN(d) ? '—' : d.toLocaleString('it-IT', {day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'}); };
  const day = iso => { if (!iso) return ''; const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleDateString('it-IT', {day: 'numeric', month: 'short', year: 'numeric'}); };

  /* ---------- markdown semplice (titoli, liste, tabelle, codice, citazioni, link) ---------- */
  function inline(t) {
    return esc(t)
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
      .replace(/(^|[\s(])\*([^*\s][^*]*)\*(?=[\s).,;:!?]|$)/g, '$1<i>$2</i>')
      .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>')
      .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '<span class="pr-ref" title="$2">$1</span>');
  }
  function md(src) {
    const out = []; let list = null, code = false, buf = [], table = [], quote = [];
    const flushList = () => { if (list) { out.push(`<${list.t}>${list.items.map(i => `<li>${inline(i)}</li>`).join('')}</${list.t}>`); list = null; } };
    const flushQuote = () => { if (quote.length) { out.push(`<blockquote>${quote.map(inline).join('<br>')}</blockquote>`); quote = []; } };
    const flushTable = () => {
      if (!table.length) return;
      const rows = table.filter(r => !/^\|?\s*:?-{2,}/.test(r)).map(r => r.replace(/^\||\|$/g, '').split('|'));
      out.push('<div class="pr-table"><table>' + rows.map((c, i) => '<tr>' + c.map(x => i ? `<td>${inline(x.trim())}</td>` : `<th>${inline(x.trim())}</th>`).join('') + '</tr>').join('') + '</table></div>');
      table = [];
    };
    for (const line of src.split(/\r?\n/)) {
      if (line.trim().startsWith('```')) { if (code) { out.push(`<pre>${esc(buf.join('\n'))}</pre>`); buf = []; code = false; } else { flushList(); flushTable(); flushQuote(); code = true; } continue; }
      if (code) { buf.push(line); continue; }
      if (/^\s*\|/.test(line)) { flushList(); flushQuote(); table.push(line.trim()); continue; } else flushTable();
      let m;
      if ((m = line.match(/^\s*>\s?(.*)/))) { flushList(); quote.push(m[1]); continue; } else flushQuote();
      if ((m = line.match(/^(#{1,6})\s+(.*)/))) { flushList(); const n = Math.min(m[1].length + 1, 5); out.push(`<h${n}>${inline(m[2])}</h${n}>`); continue; }
      if (/^\s*(-{3,}|\*{3,})\s*$/.test(line)) { flushList(); out.push('<hr>'); continue; }
      if ((m = line.match(/^\s*[-*+]\s+(?:\[( |x)\]\s+)?(.*)/i))) { if (!list || list.t !== 'ul') { flushList(); list = {t: 'ul', items: []}; } list.items.push((m[1] ? (m[1].trim() ? '☑ ' : '☐ ') : '') + m[2]); continue; }
      if ((m = line.match(/^\s*\d+[.)]\s+(.*)/))) { if (!list || list.t !== 'ol') { flushList(); list = {t: 'ol', items: []}; } list.items.push(m[1]); continue; }
      flushList(); if (line.trim()) out.push(`<p>${inline(line)}</p>`);
    }
    flushList(); flushTable(); flushQuote(); if (code) out.push(`<pre>${esc(buf.join('\n'))}</pre>`);
    return out.join('');
  }
  function render(text) {
    const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/);
    if (!m) return md(text);
    const get = k => ((m[1].match(new RegExp('^\\s*' + k + ':\\s*"?(.*?)"?\\s*$', 'm')) || [])[1] || '').replace(/\\"/g, '"');
    const desc = get('description');
    return (desc ? `<p class="pr-lead">${inline(desc)}</p>` : '') + md(text.slice(m[0].length));
  }

  /* /sop.html#sop-split (vecchi link alle skill) -> SOP originale in 06_SOP_TIPOLOGIE */
  function legacySlug(item) {
    if (item.skill) return item.skill;
    const f = (item.id.match(/06_SOP_TIPOLOGIE\/([^/]+)\.md$/) || [])[1];
    if (!f) return '';
    return f === '00_INDICE_TIPOLOGIE' ? 'sop-scegli-formato' : 'sop-' + f.replace(/^SOP_/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  }

  function mount(root, opts) {
    opts = opts || {};
    const compact = !!opts.compact, useHash = !!opts.hash;
    root.classList.add('pr-lib'); if (compact) root.classList.add('pr-compact');
    root.innerHTML = `
      <div class="pr-top">
        <div class="pr-updated" role="status"><span class="pr-dot" aria-hidden="true"></span><span data-updated>Lettura delle procedure dal disco…</span></div>
        <div class="pr-tools">
          <label class="pr-sr" for="${opts.idPrefix || 'pr'}-q">Cerca nelle procedure</label>
          <input id="${opts.idPrefix || 'pr'}-q" class="pr-search" type="search" placeholder="Cerca anche dentro i testi (es. sguardo, musica, sottotitoli)" autocomplete="off">
          <button type="button" class="pr-btn" data-reload title="Rilegge i file dal disco">Aggiorna</button>
          ${compact ? '<a class="pr-btn" href="/sop.html" data-full>Apri a pagina intera</a>' : ''}
        </div>
      </div>
      <div class="pr-chips" role="tablist" aria-label="Tipo di procedura"></div>
      <div class="pr-body">
        <div class="pr-list" role="navigation" aria-label="Procedure"></div>
        <div class="pr-doc" tabindex="-1"><p class="pr-mut">Scegli una procedura dall’elenco.</p></div>
      </div>`;
    const $ = s => root.querySelector(s);
    const state = {data: null, group: 'tutti', q: '', current: null, seq: 0};

    function chips() {
      const d = state.data; if (!d) return;
      const counts = {}; for (const i of d.items) counts[i.group] = (counts[i.group] || 0) + 1;
      const all = [{id: 'tutti', label: 'Tutte'}].concat(d.groups);
      $('.pr-chips').innerHTML = all.map(g => {
        const n = g.id === 'tutti' ? d.items.length : (counts[g.id] || 0);
        return `<button type="button" role="tab" data-g="${esc(g.id)}" aria-selected="${state.group === g.id}" class="${state.group === g.id ? 'on' : ''}" ${n ? '' : 'disabled'} title="${esc(g.hint || '')}">${esc(g.label)}<span>${n}</span></button>`;
      }).join('');
    }
    function list() {
      const d = state.data; if (!d) return;
      const items = d.items.filter(i => state.group === 'tutti' || i.group === state.group);
      if (!items.length) { $('.pr-list').innerHTML = `<p class="pr-mut pr-empty">${state.q ? 'Nessuna procedura contiene “' + esc(state.q) + '”.' : 'Nessuna procedura in questo gruppo.'}</p>`; return; }
      const label = Object.fromEntries(d.groups.map(g => [g.id, g]));
      let html = '', lastG = '', lastS = null;
      for (const i of items) {
        if (i.group !== lastG) { const g = label[i.group] || {label: i.group}; html += `<h3 class="pr-group">${esc(g.label)}</h3>${g.hint ? `<p class="pr-group-hint">${esc(g.hint)}</p>` : ''}`; lastG = i.group; lastS = null; }
        if (i.section && i.section !== lastS) { html += `<h4 class="pr-section">${esc(i.section)}</h4>`; }
        lastS = i.section;
        html += `<button type="button" class="pr-item${state.current === i.id ? ' on' : ''}" data-id="${esc(i.id)}"><b>${esc(i.title)}</b><small>${esc(i.source)} · ${esc(day(i.modified))}</small></button>`;
      }
      $('.pr-list').innerHTML = html;
    }
    async function load() {
      const seq = ++state.seq;
      try {
        const r = await fetch('/api/procedure' + (state.q ? '?q=' + encodeURIComponent(state.q) : ''), {cache: 'no-store'});
        const d = await r.json(); if (seq !== state.seq) return;
        if (!d.ok) throw Error(d.error || 'non disponibile');
        state.data = d;
        const up = d.updatedFile ? ` · ultimo file cambiato: ${esc(d.updatedFile.title)}` : '';
        $('[data-updated]').innerHTML = `<b>Aggiornato: ${esc(when(d.updated))}</b><span class="pr-mut">${up} · ${d.offline ? 'copia online salvata il ' + esc(when(d.snapshot)) + ' (le regole nuove arrivano al prossimo caricamento)' : d.total + ' file letti ora dal disco'}</span>`;
        chips(); list();
        if (!state.current) {
          const start = fromHash() || (d.items.find(i => i.group === 'regole') || d.items[0] || {}).id;
          if (start) open(start, false);
        }
      } catch (e) {
        if (seq !== state.seq) return;
        $('[data-updated]').textContent = 'Procedure non disponibili: ' + e.message;
        $('.pr-list').innerHTML = '<p class="pr-mut pr-empty">Lo Studio non risponde. Riprova tra poco.</p>';
      }
    }
    function fromHash() {
      if (!useHash) return '';
      const h = decodeURIComponent(location.hash.slice(1));
      if (!h) return '';
      if (h.startsWith('f=')) return h.slice(2);
      const it = (state.data?.items || []).find(i => legacySlug(i) === h || i.skill === h);
      return it ? it.id : '';
    }
    async function open(id, focus = true) {
      state.current = id; list();
      const item = (state.data?.items || []).find(i => i.id === id);
      const doc = $('.pr-doc');
      doc.innerHTML = '<p class="pr-mut">Apertura…</p>';
      try {
        const r = await fetch('/api/procedure/file?id=' + encodeURIComponent(id), {cache: 'no-store'});
        const d = await r.json(); if (state.current !== id) return;
        if (!d.ok) throw Error(d.error || 'Procedura non trovata.');
        const g = (state.data?.groups || []).find(x => x.id === item?.group);
        doc.innerHTML = `<div class="pr-meta">${g ? `<span class="pr-tag">${esc(g.label)}</span>` : ''}${item ? `<span class="pr-tag pr-tag-soft">${esc(item.source)}</span>` : ''}<span class="pr-mut">Modificato il ${esc(when(d.modified))}</span></div>
          <div class="pr-md">${render(d.text)}</div>
          <p class="pr-path pr-mut">File: <code>${esc(item ? item.path : id)}</code></p>`;
        if (useHash) history.replaceState(null, '', '#f=' + encodeURIComponent(id));
        if (focus) { doc.scrollTop = 0; if (!compact && window.matchMedia('(max-width: 900px)').matches) doc.scrollIntoView({behavior: 'smooth', block: 'start'}); }
      } catch (e) { doc.innerHTML = `<p class="pr-mut">${esc(e.message)}</p>`; }
    }
    $('.pr-chips').addEventListener('click', e => { const b = e.target.closest('[data-g]'); if (!b) return; state.group = b.dataset.g; chips(); list(); });
    $('.pr-list').addEventListener('click', e => { const b = e.target.closest('[data-id]'); if (b) open(b.dataset.id); });
    let t; $('.pr-search').addEventListener('input', e => { clearTimeout(t); t = setTimeout(() => { state.q = e.target.value.trim(); load(); }, 250); });
    $('[data-reload]').addEventListener('click', () => { load(); if (state.current) open(state.current, false); });
    if (compact) $('[data-full]').addEventListener('click', e => { if (state.current) e.currentTarget.href = '/sop.html#f=' + encodeURIComponent(state.current); });
    // "sempre aggiornate": rilegge quando si torna sulla pagina
    document.addEventListener('visibilitychange', () => { if (!document.hidden && root.offsetParent !== null) load(); });
    load();
    return {reload: load, open};
  }
  window.MydraProcedure = {mount, render};
})();
