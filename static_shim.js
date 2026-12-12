/* Copia online di sola lettura (Netlify): le chiamate /api/ si leggono dai file in /dati/, le modifiche si fanno sul PC.
   Caricato solo nella copia esportata da esporta_netlify.py, mai dallo Studio sul PC. */
(function () {
  'use strict';
  window.MYDRA_ONLINE = true;
  window.MYDRA_PUBLIC_READONLY = true;
  const MSG = 'Copia online di sola lettura: questa azione si fa dallo Studio sul PC.';
  const FILES = {
    'videos': 1, 'to-record': 1, 'schede-registrazione': 1, 'canzoni': 1, 'calendar': 1, 'percorso': 1, 'transcription-status': 1,
    'settings/automation': 1, 'tags': 1, 'accounts': 1, 'agents/status': 1, 'sop': 1,
    'status': 1, 'scaletta': 1,
  };
  const realFetch = window.fetch.bind(window);
  const json = (obj, status) => new Response(JSON.stringify(obj), {status: status || 200, headers: {'Content-Type': 'application/json'}});
  const safe = s => String(s || '').replace(/[^A-Za-z0-9_.-]/g, '');

  /* Copia cifrata (cifra_sito.py): la chiave arriva col link "#k=..." e resta solo in questo browser. */
  const CIFRATO = !!window.MYDRA_CIFRATO;
  const KEY_NAME = 'mydra_chiave_sito';
  let cryptoKey = null;
  if (CIFRATO) {
    const m = location.hash.match(/(?:^#|&)k=([A-Za-z0-9_-]{40,})/);
    if (m) {
      try { localStorage.setItem(KEY_NAME, m[1]); } catch (e) { /* navigazione privata */ window.__mydraKey = m[1]; }
      history.replaceState(null, '', location.pathname + location.search);  // la chiave non resta sullo schermo
    }
  }
  function savedKey() {
    try { return localStorage.getItem(KEY_NAME) || window.__mydraKey || ''; } catch (e) { return window.__mydraKey || ''; }
  }
  function b64url(s) {
    s = s.replace(/-/g, '+').replace(/_/g, '/');
    const bin = atob(s + '='.repeat((4 - s.length % 4) % 4));
    return Uint8Array.from(bin, c => c.charCodeAt(0));
  }
  function senzaChiave(msg) {
    if (document.getElementById('mydraNoKey')) return;
    const show = () => {
      const d = document.createElement('div');
      d.id = 'mydraNoKey';
      d.style.cssText = 'position:fixed;inset:0;z-index:999999;background:#0f172a;color:#fff;display:flex;align-items:center;justify-content:center;padding:32px;text-align:center;font:17px/1.5 -apple-system,system-ui,sans-serif';
      d.innerHTML = '<div style="max-width:420px"><div style="font-size:40px">🔒</div><h2 style="margin:12px 0">Studio Contenuti</h2><p>' + msg + '</p></div>';
      document.body.appendChild(d);
    };
    document.body ? show() : document.addEventListener('DOMContentLoaded', show);
  }
  async function getKey() {
    if (cryptoKey) return cryptoKey;
    const k = savedKey();
    if (!k) { senzaChiave('Apri lo Studio dal link completo che ti è stato dato (quello che finisce con #k=...).'); throw new Error('chiave mancante'); }
    cryptoKey = await crypto.subtle.importKey('raw', b64url(k), 'AES-GCM', false, ['decrypt']);
    return cryptoKey;
  }
  async function file(path) {
    if (!CIFRATO) {
      const r = await realFetch(path, {cache: 'no-cache'});
      return r.ok ? r.json() : null;
    }
    const r = await realFetch(path + '.enc', {cache: 'no-cache'});
    if (!r.ok) return null;
    const buf = new Uint8Array(await r.arrayBuffer());
    try {
      const plain = await crypto.subtle.decrypt({name: 'AES-GCM', iv: buf.slice(0, 12)}, await getKey(), buf.slice(12));
      return JSON.parse(new TextDecoder().decode(plain));
    } catch (e) {
      if (String(e && e.message) !== 'chiave mancante') {
        try { localStorage.removeItem(KEY_NAME); } catch (_) { /* niente */ }
        senzaChiave('Questo link non è più valido (la chiave è cambiata). Usa il link nuovo.');
      }
      throw e;
    }
  }
  async function answer(url, method) {
    const name = url.pathname.replace(/^\/api\//, '').replace(/\/$/, '');
    const q = url.searchParams;
    if (method !== 'GET' && method !== 'HEAD') return json({ok: false, error: MSG});
    if (name === 'review') {
      const d = await file('/dati/review_' + safe(q.get('filter') || 'da_controllare') + '.json') || await file('/dati/review_da_controllare.json');
      if (!d) return json({ok: false, error: MSG});
      const off = Number(q.get('offset') || 0), lim = Number(q.get('limit') || 60);
      return json(Object.assign({}, d, {items: (d.items || []).slice(off, off + lim)}));
    }
    if (name === 'review/item') {
      const d = await file('/dati/item/' + safe(q.get('shortcode')) + '.json');
      return d ? json(d) : json({ok: false, error: 'Reel non trovato.'}, 404);
    }
    if (name === 'sop/file') {
      const d = await file('/dati/sop/' + safe(q.get('name')) + '.json');
      return d ? json(d) : json({ok: false, error: 'SOP non trovata.'}, 404);
    }
    if (name === 'procedure' || name === 'procedure/file') {  // istantanea fatta da esporta_netlify.py
      const d = await file('/dati/procedure.json');
      if (!d) return json({ok: false, error: MSG});
      if (name === 'procedure/file') {
        const row = (d.items || []).find(i => i.id === q.get('id'));
        const f = row && await file('/dati/procedure/' + safe(row.snap) + '.json');
        return f ? json(f) : json({ok: false, error: 'Procedura non trovata.'}, 404);
      }
      const words = String(q.get('q') || '').toLowerCase().split(/\s+/).filter(Boolean);
      if (words.length) d.items = (d.items || []).filter(i => words.every(w => (i.title + ' ' + i.description + ' ' + i.path).toLowerCase().includes(w)));
      return json(d);
    }
    if (name === 'local-video-status') return json({ok: true, available: false, source: null});
    if (name === 'references/reel') {
      const sc = safe(q.get('shortcode'));
      return json({ok: true, reel: {shortcode: sc, post: 'https://www.instagram.com/reel/' + sc + '/'}, structure: null, references: []});
    }
    if (name === 'references/search') return json({ok: true, items: []});
    if (FILES[name]) {
      const d = await file('/dati/' + name.replace(/\//g, '_') + '.json');
      if (!d) return json({ok: false, error: MSG});
      if (name === 'scaletta' && Array.isArray(d.items) && q.get('limit')) d.items = d.items.slice(0, Number(q.get('limit')));
      return json(d);
    }
    return json({ok: false, error: MSG});
  }
  /* Sempre aggiornato (iPad): se nel sito c'è una versione nuova (versione.txt, scritta da pubblica_sito.py),
     la pagina si ricarica da sola quando torni a guardarla; se la stai guardando compare un pulsante. */
  if (CIFRATO) {
    let prima = null;
    const avviso = () => {
      if (document.getElementById('mydraNuovo')) return;
      const b = document.createElement('button');
      b.id = 'mydraNuovo';
      b.textContent = '↻ Studio aggiornato: tocca per vedere le novità';
      b.style.cssText = 'position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:99999;padding:13px 20px;border:0;border-radius:999px;background:#053f3c;color:#fff;font:600 15px -apple-system,system-ui,sans-serif;box-shadow:0 8px 28px rgba(0,0,0,.28)';
      b.onclick = () => location.reload();
      document.body.appendChild(b);
    };
    const controlla = tornato => realFetch('/versione.txt?t=' + Date.now(), {cache: 'no-store'})
      .then(r => (r.ok ? r.text() : '')).then(v => {
        v = v.trim();
        if (!v) return;
        if (prima === null) prima = v;
        else if (v !== prima) tornato ? location.reload() : avviso();
      }).catch(() => {});
    controlla(false);
    setInterval(() => { if (!document.hidden) controlla(false); }, 120000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) controlla(true); });
  }
  window.fetch = function (input, init) {
    const raw = typeof input === 'string' ? input : (input && input.url) || '';
    const url = new URL(raw, location.href);
    if (url.origin === location.origin && url.pathname.startsWith('/api/')) {
      const method = String((init && init.method) || (input && input.method) || 'GET').toUpperCase();
      return answer(url, method).catch(() => json({ok: false, error: MSG}));
    }
    return realFetch(input, init);
  };
})();
