/* Coach AI nella scheda "Consigliati" della Scaletta: stessa struttura della pagina AI Coach di vidIQ
   (ispirazione quotidiana con moltiplicatore, anteprima a tutto schermo, domande all'AI sul reel).
   Dati da /api/scaletta (gruppo consigliati), video da /api/play, risposte da /api/agents/ask. */
(function () {
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
  const fmtK = n => { n = +n || 0; if (n >= 1e6) return (n / 1e6).toFixed(1).replace(".0", "").replace(".", ",") + "M";
    if (n >= 1e3) return Math.round(n / 1e3) + "K"; return String(Math.round(n)); };
  // moltiplicatore = visualizzazioni / follower del creator (vidIQ: blu sotto 10x, rosso da 10x)
  const mult = r => { const x = +r.ratio || 0; if (!x) return null;
    return {t: x > 100 ? ">100x" : x >= 10 ? Math.round(x) + "x" : x.toFixed(1).replace(".", ",") + "x", hot: x >= 10}; };
  const pick = (list, day, extra) => { if (list.length <= 6) return list.slice();
    const start = ((day + extra) * 6) % list.length; return Array.from({length: 6}, (_, i) => list[(start + i) % list.length]); };
  // Markdown minimo delle risposte di Claude: titoli e grassetto (il testo è già escapato)
  const md = s => esc(s).replace(/^#{1,4}\s*(.+)$/gm, '<b class="c-h">$1</b>').replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
  console.assert(md("## Ciao\n**a** <x>") === '<b class="c-h">Ciao</b>\n<b>a</b> &lt;x&gt;', "coach md");
  console.assert(fmtK(524000) === "524K" && fmtK(1250000) === "1,3M" && fmtK(12000000) === "12M", "coach fmtK");
  console.assert(mult({ratio: 3.3}).t === "3,3x" && mult({ratio: 98}).hot && mult({ratio: 250}).t === ">100x" && !mult({}), "coach mult");
  console.assert(pick([1, 2, 3, 4, 5, 6, 7], 1, 0).join() === "7,1,2,3,4,5", "coach pick");

  const I = {
    eye: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
    heart: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z"/></svg>',
    chat: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12a8 8 0 0 1-11.6 7.1L3 21l1.9-6.4A8 8 0 1 1 21 12z"/></svg>',
    tune: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/></svg>',
    up: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 15l6-6 6 6"/></svg>',
    down: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 9l6 6 6-6"/></svg>',
    x: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    send: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    spark: '<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l2.2 6.6L21 11l-6.8 2.4L12 20l-2.2-6.6L3 11l6.8-2.4z"/></svg>',
  };

  const css = `
  #coach,#coachModal{--cbg:#0a0d15;--csurf:#161922;--cline:#1d202a;--cblue:#0463fd;--cred:#b6253f;--cmut:rgba(255,255,255,.65)}
  #coach{background:var(--cbg);color:#fff;border-radius:20px;padding:36px 24px 28px;margin-bottom:14px;
    font-family:"Satoshi Variable",Satoshi,"Plus Jakarta Sans",-apple-system,"Segoe UI",Inter,system-ui,sans-serif}
  #coach h2{font-size:31px;font-weight:660;text-align:center;margin:0 0 18px;letter-spacing:-.3px;line-height:1.2}
  #coach .c-sub{display:flex;align-items:center;gap:10px;font-size:18px;font-weight:660;margin:0 8px 6px}
  #coach .c-ico{border:0;background:none;color:#8b8f9c;cursor:pointer;padding:4px;border-radius:8px;display:flex}
  #coach .c-ico:hover{color:#fff;background:var(--csurf)}
  #coach .c-row{display:flex;gap:16px;padding:8px;overflow-x:auto;scrollbar-width:thin}
  .c-card{position:relative;flex:none;width:160px;height:256px;border-radius:16px;overflow:hidden;border:0;padding:0;
    background:#1a1d27;cursor:pointer;color:#fff;font:inherit;text-align:left;transition:transform .15s}
  .c-card:hover,.c-card:focus-visible{transform:translateY(-2px);outline:2px solid var(--cblue);outline-offset:2px}
  .c-card img,.c-card video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
  .c-card video{opacity:0;transition:opacity .2s}.c-card.play video{opacity:1}
  .c-badge{position:absolute;top:12px;left:12px;background:var(--cblue);border-radius:999px;padding:2px 8px;font-size:12px;font-weight:660;line-height:18px;z-index:1}
  .c-badge.hot{background:var(--cred)}
  #coach .c-prof{margin:0 8px 12px;font-size:13px;color:var(--cmut)}#coach .c-prof b{color:#fff;font-weight:660}
  .c-verd{position:absolute;left:8px;bottom:50px;z-index:1;font-size:11px;font-weight:660;padding:2px 8px;border-radius:999px;background:rgba(0,0,0,.55);color:#fff}
  .c-verd.proponi{background:#147a4a}.c-verd.evita{background:var(--cred)}
  .c-foot{position:absolute;left:0;right:0;bottom:0;padding:28px 12px 12px;background:linear-gradient(transparent,rgba(0,0,0,.72));z-index:1}
  .c-foot b{display:block;font-size:12px;font-weight:660;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .c-foot span{display:flex;align-items:center;gap:4px;font-size:11px;color:var(--cmut);margin-top:2px}
  #coach .c-chips{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin:18px 0 14px}
  .c-chip{background:var(--csurf);border:.8px solid var(--cline);color:#fff;border-radius:999px;padding:10px 14px;font:inherit;font-size:14px;cursor:pointer;display:inline-flex;align-items:center;gap:4px}
  .c-chip:hover{background:#1f2330}
  #coach form{max-width:672px;margin:0 auto;background:var(--csurf);border-radius:24px;padding:20px 16px 12px}
  #coach textarea{width:100%;background:none;border:0;outline:0;color:#fff;font:inherit;font-size:16px;resize:none;min-height:48px}
  #coach textarea::placeholder,.c-ask input::placeholder{color:#7d8190}
  .c-bar{display:flex;align-items:center;justify-content:flex-end;gap:10px}
  .c-bar select{background:none;border:0;color:#b9bcc6;font:inherit;font-size:14px;cursor:pointer}
  .c-bar select option{background:var(--csurf)}
  .c-send{width:36px;height:36px;border-radius:50%;border:0;background:var(--cblue);color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer;flex:none}
  .c-send:disabled{opacity:.4;cursor:default}
  .c-ans{max-width:672px;margin:14px auto 0;background:var(--csurf);border:.8px solid var(--cline);border-radius:18px;padding:16px 18px;white-space:pre-wrap;font-size:14.5px;line-height:1.55;display:none}
  .c-ans.on{display:block}.c-ans .c-err{color:#ff8a9b}.c-ans .c-h{display:block;font-size:16px;margin-top:4px}
  .c-spin{display:inline-block;width:14px;height:14px;border:2px solid #3a3f4e;border-top-color:#fff;border-radius:50%;animation:cspin .8s linear infinite;vertical-align:-2px;margin-right:8px}
  @keyframes cspin{to{transform:rotate(360deg)}}
  #coachModal{position:fixed;inset:0;z-index:60;background:#0a0d15;color:#fff;display:none;overflow:hidden;
    font-family:"Satoshi Variable",Satoshi,"Plus Jakarta Sans",-apple-system,"Segoe UI",Inter,system-ui,sans-serif}
  #coachModal.on{display:block}
  #coachModal .m-bg{position:absolute;inset:-25%;width:150%;height:150%;object-fit:cover;filter:blur(64px);opacity:.55}
  #coachModal .m-dim{position:absolute;inset:0;background:radial-gradient(ellipse at center,rgba(10,13,21,.35),rgba(10,13,21,.85))}
  #coachModal .m-x{position:absolute;top:16px;right:16px;width:32px;height:32px;border-radius:50%;border:0;background:rgba(255,255,255,.08);color:#fff;cursor:pointer;display:flex;align-items:center;justify-content:center;z-index:2}
  #coachModal .m-wrap{position:relative;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;padding:12px 16px 20px;gap:14px}
  #coachModal .m-stage{display:flex;align-items:center;gap:16px;min-height:0;flex:1;justify-content:center}
  #coachModal .m-vid{position:relative;height:min(600px,calc(100vh - 150px));aspect-ratio:9/16;border-radius:16px;overflow:hidden;background:#000;flex:none}
  #coachModal video{width:100%;height:100%;object-fit:cover;display:block;cursor:pointer}
  #coachModal .m-over{position:absolute;left:0;right:0;bottom:0;padding:40px 16px 14px;background:linear-gradient(transparent,rgba(0,0,0,.7));pointer-events:none}
  #coachModal .m-stats{display:flex;align-items:center;gap:12px;font-size:15px}
  #coachModal .m-stats span{display:inline-flex;align-items:center;gap:4px}
  #coachModal .m-stats .c-badge{position:static;margin-left:auto}
  #coachModal .m-handle{font-weight:660;font-size:14px;margin:8px 0 10px}
  #coachModal .m-prog{height:3px;border-radius:2px;background:rgba(255,255,255,.3)}#coachModal .m-prog i{display:block;height:100%;width:0;background:#fff;border-radius:2px}
  #coachModal .m-nav{display:flex;flex-direction:column;gap:12px}
  #coachModal .m-nav button{width:32px;height:32px;border-radius:50%;border:0;background:rgba(255,255,255,.1);color:#fff;cursor:pointer;display:flex;align-items:center;justify-content:center}
  #coachModal .m-nav button:disabled{opacity:.3;cursor:default}
  #coachModal .c-ans{display:none;width:min(380px,32vw);max-height:min(600px,calc(100vh - 150px));overflow:auto;margin:0}
  #coachModal .c-ans.on{display:block}
  #coachModal .c-chips{display:flex;flex-wrap:wrap;justify-content:center;gap:8px}
  #coachModal .c-chip{border:0;font-size:13px;font-weight:660;padding:8px 14px}
  .c-ask{width:min(640px,100%);display:flex;align-items:center;gap:8px;background:#161922;border-radius:999px;padding:8px 10px 8px 24px}
  .c-ask input{flex:1;background:none;border:0;outline:0;color:#fff;font:inherit;font-size:16px}
  #coach textarea,#coach select,#coachModal .c-ask input{background:transparent!important;border:0!important;color:#fff!important;box-shadow:none!important;min-height:0;font-size:16px!important}
  #coach textarea{padding:0!important}#coach select{padding:4px 6px!important;font-size:14px!important;color:#b9bcc6!important}#coachModal .c-ask input{padding:6px 0!important}
  #coach .c-row,#coachModal .c-ans{scrollbar-color:#2a2e3a transparent}
  @media(max-width:900px){#coachModal .m-stage{flex-direction:column}#coachModal .c-ans{width:min(640px,100%);max-height:30vh}}`;

  let LIST = [], PROF = null, extra = 0, idx = 0, lastFocus = null;
  // riga "come vanno i tuoi reel": i gruppi dal più forte, con quante volte la tua mediana
  const profText = p => !p ? "" : `Sul tuo profilo (${p.n} reel, mediana ${fmtK(p.mediana)} viste): ` +
    Object.entries(p.indice).sort((a, b) => b[1].x - a[1].x).map(([k, v]) => `<b>${esc(k)}</b> ${String(v.x).replace(".", ",")}×`).join(" · ");
  const day = Math.floor(Date.now() / 864e5);

  function cardHTML(r, i) {
    const m = mult(r);
    return `<button type="button" class="c-card" data-i="${i}" aria-label="Apri il reel di @${esc(r.creator)}">
      <img loading="lazy" src="${esc(r.thumb || "/thumbs/" + r.shortcode + ".jpg")}" alt="" onerror="this.style.visibility='hidden'">
      <video muted loop playsinline preload="none"></video>
      ${m ? `<span class="c-badge${m.hot ? " hot" : ""}">${m.t}</span>` : ""}
      ${r.verdetto ? `<span class="c-verd ${r.verdetto.replace(" ", "-")}">${{proponi: "✓ Proponi", evita: "✗ Evita"}[r.verdetto] || "Da provare"}</span>` : ""}
      <div class="c-foot"><b>@${esc(r.creator)}</b><span>${I.eye}${fmtK(r.views)}</span></div></button>`;
  }

  function ensureModal() {
    if (document.getElementById("coachModal")) return;
    const m = document.createElement("div");
    m.id = "coachModal";
    m.setAttribute("role", "dialog");
    m.setAttribute("aria-modal", "true");
    m.setAttribute("aria-label", "Anteprima del reel");
    m.innerHTML = `<img class="m-bg" alt=""><div class="m-dim"></div>
      <button type="button" class="m-x" aria-label="Chiudi">${I.x}</button>
      <div class="m-wrap"><div class="m-stage">
        <div class="m-vid"><video playsinline loop></video>
          <div class="m-over"><div class="m-stats"></div><div class="m-handle"></div><div class="m-prog"><i></i></div></div></div>
        <div class="m-nav"><button type="button" data-d="-1" aria-label="Reel precedente">${I.up}</button><button type="button" data-d="1" aria-label="Reel successivo">${I.down}</button></div>
        <div class="c-ans" aria-live="polite"></div></div>
        <div class="c-chips">
          <button type="button" class="c-chip" data-q="remix">${I.spark} Remix per me</button>
          <button type="button" class="c-chip" data-q="perche">🔍 Perché funziona?</button>
          <button type="button" class="c-chip" data-q="hook">💡 Analisi dell'hook</button>
          <button type="button" class="c-chip" data-q="nicchia">⤮ Adatta alla mia nicchia</button></div>
        <form class="c-ask"><input type="text" placeholder="Chiedi qualsiasi cosa su questo video..." aria-label="Domanda su questo video" maxlength="1500">
          <button type="submit" class="c-send" aria-label="Invia">${I.send}</button></form></div>`;
    document.body.appendChild(m);
    const v = m.querySelector("video"), bar = m.querySelector(".m-prog i");
    v.ontimeupdate = () => { bar.style.width = (v.duration ? v.currentTime / v.duration * 100 : 0) + "%"; };
    v.onclick = () => (v.paused ? v.play() : v.pause());
    m.querySelector(".m-x").onclick = closeModal;
    m.querySelectorAll(".m-nav button").forEach(b => (b.onclick = () => openModal(idx + +b.dataset.d)));
    m.querySelectorAll("[data-q]").forEach(b => (b.onclick = () => ask(Q[b.dataset.q], m.querySelector(".c-ans"), LIST[idx].shortcode)));
    m.querySelector("form").onsubmit = e => { e.preventDefault(); const inp = e.target.querySelector("input");
      if (inp.value.trim()) { ask(inp.value.trim(), m.querySelector(".c-ans"), LIST[idx].shortcode); inp.value = ""; } };
    document.addEventListener("keydown", e => {
      if (!m.classList.contains("on")) return;
      if (e.key === "Escape") closeModal();
      else if (!(e.target.closest && e.target.closest("input")) && (e.key === "ArrowDown" || e.key === "ArrowUp")) { e.preventDefault(); openModal(idx + (e.key === "ArrowDown" ? 1 : -1)); }
    });
  }

  const Q = {
    remix: "Fammi un remix di questo reel per @ilmydra: nuovo gancio, testo parlato completo in italiano (30-45 secondi), scritta a schermo e come girarlo.",
    perche: "Spiegami perché questo reel funziona: gancio, struttura, ritmo, emozione e cosa lo rende da condividere. Punti brevi.",
    hook: "Analizza l'hook dei primi 3 secondi di questo reel: cosa dice, perché ferma lo scroll, e scrivimi 5 varianti di hook in italiano per @ilmydra.",
    nicchia: "Adatta questo reel alla mia nicchia (motivazione, storytelling e crescita personale per ragazzi italiani 18-30): idea, gancio e traccia del parlato.",
  };
  const CHIPS = [
    ["💡 Idee virali", "Dammi 5 idee di reel virali per @ilmydra partendo dai reel di ispirazione di oggi, ognuna con gancio e formato."],
    ["Audit del reel", "Fai l'audit di questo reel e dimmi cosa migliorare (gancio, ritmo, testo a schermo, finale): "],
    ["Distinguiti", "Come posso distinguermi dagli altri creator di motivazione in italiano? Dammi 5 angoli originali per i miei reel."],
    ["Più visualizzazioni", "Cosa devo cambiare nei miei reel per fare più visualizzazioni? Consigli pratici su gancio, durata, ritmo e testo a schermo."],
    ["Scrivi l'hook", "Scrivimi 10 hook per un reel su: "],
  ];

  function openModal(i) {
    if (!LIST.length) return;
    idx = Math.max(0, Math.min(LIST.length - 1, i));
    const r = LIST[idx], m = document.getElementById("coachModal"), v = m.querySelector("video"), mm = mult(r);
    if (!m.classList.contains("on")) { lastFocus = document.activeElement; m.classList.add("on"); document.body.style.overflow = "hidden"; }
    m.querySelector(".m-bg").src = r.thumb || "/thumbs/" + r.shortcode + ".jpg";
    v.poster = r.thumb || "";
    v.src = "/api/play?shortcode=" + encodeURIComponent(r.shortcode);
    v.muted = false;
    v.play().catch(() => { v.muted = true; v.play().catch(() => {}); });  // il browser blocca l'audio senza un clic: riparte muto
    m.querySelector(".m-stats").innerHTML = `<span>${I.eye}${fmtK(r.views)}</span>${r.likes ? `<span>${I.heart}${fmtK(r.likes)}</span>` : ""}
      ${r.comments ? `<span>${I.chat}${fmtK(r.comments)}</span>` : ""}${mm ? `<span class="c-badge${mm.hot ? " hot" : ""}">${mm.t}</span>` : ""}`;
    m.querySelector(".m-handle").textContent = "@" + (r.creator || "");
    m.querySelector(".m-prog i").style.width = "0";
    const [up, down] = m.querySelectorAll(".m-nav button");
    up.disabled = idx === 0; down.disabled = idx === LIST.length - 1;
    const ans = m.querySelector(".c-ans"); ans.classList.remove("on"); ans.textContent = ""; ans._job = null;
    m.querySelector(".m-x").focus();
  }

  function closeModal() {
    const m = document.getElementById("coachModal");
    const v = m.querySelector("video"); v.pause(); v.removeAttribute("src"); v.load();
    m.classList.remove("on"); document.body.style.overflow = "";
    if (lastFocus) lastFocus.focus();
  }

  async function ask(question, box, shortcode, agent) {
    const token = {};
    box._job = token;
    box.classList.add("on");
    box.innerHTML = '<span class="c-spin"></span>Ci penso…';
    const fail = msg => { if (box._job === token) box.innerHTML = `<span class="c-err">${esc(msg)}</span>`; };
    try {
      const r = await fetch("/api/agents/ask", {method: "POST", headers: {"Content-Type": "application/json"},
        body: JSON.stringify({agent: agent || "claude", question, shortcode: shortcode || ""})});
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d.ok) return fail(d.error || (r.status === 403 ? "Le domande all'AI funzionano solo dal PC." : "Domanda non partita."));
      for (;;) {
        await new Promise(res => setTimeout(res, 2000));
        if (box._job !== token) return;  // l'utente ha cambiato reel o domanda
        const j = (await (await fetch("/api/agents/job?id=" + d.job.id, {cache: "no-store"})).json()).job;
        if (!j) return fail("Risposta persa: rifai la domanda.");
        if (j.stato === "in corso") continue;
        if (j.stato === "fatto") box.innerHTML = md(j.risposta); else fail(j.errore || "Errore sconosciuto");
        return;
      }
    } catch (e) { fail(e.message || "Studio non raggiungibile"); }
  }

  function renderRow() {
    const el = document.getElementById("coach");
    const today = pick(LIST, day, extra);
    el.querySelector(".c-row").innerHTML = today.map(r => cardHTML(r, LIST.indexOf(r))).join("") ||
      '<p style="color:#8b8f9c;margin:8px">Nessun reel consigliato in questo momento.</p>';
    el.querySelectorAll(".c-card").forEach(c => {
      const v = c.querySelector("video");
      c.onmouseenter = () => { if (!v.src) v.src = "/api/play?shortcode=" + encodeURIComponent(LIST[+c.dataset.i].shortcode);
        v.play().then(() => c.classList.add("play")).catch(() => {}); };
      c.onmouseleave = () => { v.pause(); c.classList.remove("play"); };
      c.onclick = () => openModal(+c.dataset.i);
    });
    return today;
  }

  window.coach = function (list, profilo) {
    let el = document.getElementById("coach");
    if (!el) {
      const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
      el = document.createElement("div");
      el.id = "coach";
      el.innerHTML = `<h2>Creiamo il tuo prossimo successo virale</h2>
        <div class="c-sub">La tua ispirazione quotidiana<button type="button" class="c-ico" aria-label="Mostrami altri reel" title="Mostrami altri reel">${I.tune}</button></div>
        <p class="c-prof"></p>
        <div class="c-row"></div>
        <div class="c-chips">${CHIPS.map((c, i) => `<button type="button" class="c-chip" data-c="${i}">${esc(c[0])}</button>`).join("")}</div>
        <form><textarea rows="2" placeholder="Aiutami a capire quale reel dovrei girare adesso..." aria-label="Domanda per il coach" maxlength="2500"></textarea>
          <div class="c-bar"><select aria-label="Chi risponde"><option value="claude">Claude</option><option value="codex">Codex</option></select>
          <button type="submit" class="c-send" aria-label="Invia">${I.send}</button></div></form>
        <div class="c-ans" aria-live="polite"></div>`;
      const anchor = document.getElementById("rank").closest(".card");
      anchor.before(el);
      ensureModal();
      const ta = el.querySelector("textarea");
      el.querySelector(".c-ico").onclick = () => { extra++; renderRow(); };
      el.querySelectorAll("[data-c]").forEach(b => (b.onclick = () => { ta.value = CHIPS[+b.dataset.c][1]; ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); }));
      ta.onkeydown = e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); el.querySelector("form").requestSubmit(); } };
      el.querySelector("form").onsubmit = e => {
        e.preventDefault();
        const q = ta.value.trim();
        if (!q) return ta.focus();
        const ctx = pick(LIST, day, extra).map(r => `- @${r.creator}: "${String(r.hook || r.title || "").slice(0, 120)}" (${fmtK(r.views)} viste, ${r.ratio || "?"}x i follower, ${r.format || ""})`).join("\n");
        ask(q + (PROF ? "\n\nCome vanno i reel di @ilmydra: " + profText(PROF).replace(/<\/?b>/g, "") : "") + (ctx ? "\n\nReel di ispirazione di oggi:\n" + ctx : ""), el.querySelector(".c-ans"), "", el.querySelector("select").value);
        ta.value = "";
      };
    }
    LIST = Array.isArray(list) ? list : [];
    PROF = profilo || null;
    el.querySelector(".c-prof").innerHTML = profText(PROF);
    renderRow();
  };
  window.coachShow = on => { const el = document.getElementById("coach"); if (el) el.style.display = on ? "" : "none"; };
})();
