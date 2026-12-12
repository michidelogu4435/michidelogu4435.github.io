/* Voci Scaletta / Controllo testi / Monitor Instagram nel menu a sinistra dello Studio,
   costruite come "Da Registrare": icona, testo e numero aggiornato. */
(function () {
  const ICON = p => `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
  const ITEMS = [
    {id: "Scaletta", label: "Scaletta", href: "/scaletta.html", color: "#053f3c",
     icon: ICON('<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>'),
     badge: d => d.piano, tone: ["#ddefea", "#053f3c"]},
    {id: "Controllo", label: "Controllo testi", href: "/instagram-status.html#controllo", color: "#b45309",
     icon: ICON('<path d="M4 12l5 5L20 6"/>'),
     badge: d => d.daControllare, tone: ["#fef3c7", "#b45309"]},
    {id: "Monitor", label: "Monitor Instagram", href: "/instagram-status.html#monitor", color: "#64748b",
     icon: ICON('<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="0.6" fill="currentColor"/>'),
     dot: true},
  ];
  const DOT = {ok: "#16a34a", warn: "#f59e0b", alert: "#dc2626"};

  function mount() {
    const anchor = document.getElementById("btnNavToRecord");
    if (!anchor) return false;
    if (document.getElementById("navMydraScaletta")) return true;
    let last = anchor;
    for (const it of ITEMS) {
      const b = document.createElement("button");
      b.type = "button";
      b.id = "navMydra" + it.id;
      b.className = "nav-item-btn jg-nav-btn";
      b.style.cssText = "display:flex !important;align-items:center;justify-content:space-between";
      b.innerHTML = `<div class="item-left" style="display:flex;align-items:center;gap:10px">
          <span class="jg-nav-icon" style="color:${it.color} !important">${it.icon}</span><span style="font-weight:650">${it.label}</span></div>
        <span class="mydra-nav-badge" style="display:none;font-weight:750;font-size:11px;padding:2px 8px;border-radius:9999px"></span>`;
      b.addEventListener("click", () => { location.href = it.href; });
      last.after(b);
      last = b;
    }
    organize(anchor);
    refresh();
    setTimeout(labelFilters, 1500);
    setInterval(refresh, 30000);
    return true;
  }

  /* Menu in due gruppi: il lavoro di ogni giorno (in ordine di flusso) e gli strumenti. */
  const TOOL_ICONS = {
    btnNavFollowers: ICON('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18.5 14.8c1.6.8 2.7 2.6 3 5.2"/>'),
    "studio-assistants-link": ICON('<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>'),
    musica: ICON('<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>'),
    "playbooks-open": ICON('<path d="M4 4h11l5 5v11H4z"/><path d="M14 4v6h6M8 14h8M8 17h5"/>'),
    sfx: ICON('<path d="M11 5 6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/>'),
    tendenze: ICON('<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>'),
  };

  function withIcon(el, icon) {
    if (!el || el.querySelector("svg")) return;
    const label = el.textContent.replace("✦", "").trim();
    el.textContent = "";
    el.style.setProperty("display", "flex", "important");
    el.style.setProperty("align-items", "center");
    el.style.setProperty("text-decoration", "none", "important");
    el.insertAdjacentHTML("beforeend", `<div class="item-left" style="display:flex;align-items:center;gap:10px"><span class="jg-nav-icon">${icon}</span><span>${label}</span></div>`);
  }

  function organize(anchor) {
    const list = anchor.parentElement;
    const byId = id => document.getElementById(id);
    const studio = byId("btnNavClassify"), rec = byId("btnNavToRecord");
    const scal = byId("navMydraScaletta"), ctrl = byId("navMydraControllo"), mon = byId("navMydraMonitor");
    // flusso: salvi → controlli il testo → scegli in scaletta → registri
    if (studio) studio.after(ctrl, scal, rec);
    const title = list.parentElement.querySelector(".nav-section-title");
    if (title) title.textContent = "Il tuo lavoro";
    const trend = [...list.querySelectorAll("a")].find(a => /LIBRERIA_CANZONI|tendenze/.test(a.getAttribute("href") || ""));
    // Procedure e SOP: non più nel menu, ora sono una sezione delle Impostazioni (settings_ui.js, gruppo set-proc)
    const tools = [byId("btnNavFollowers"), [...list.querySelectorAll("a")].find(a => /musica/i.test(a.textContent)), byId("navSfxLink"),
                   byId("playbooks-open"), byId("studio-assistants-link"), trend, mon, byId("btnNavSettings")].filter(Boolean);
    if (!tools.length || byId("navMydraToolsTitle")) return;
    const head = document.createElement("div");
    head.id = "navMydraToolsTitle";
    head.className = title ? title.className : "nav-section-title";
    head.textContent = "Strumenti";
    head.style.marginTop = "14px";
    if (title) head.style.marginLeft = (title.getBoundingClientRect().left - list.getBoundingClientRect().left - parseFloat(getComputedStyle(list).paddingLeft || 0)) + "px";
    tools[0].before(head);
    let prev = head;
    for (const t of tools) { prev.after(t); prev = t; }
    withIcon(byId("btnNavFollowers"), TOOL_ICONS.btnNavFollowers);
    withIcon(byId("studio-assistants-link"), TOOL_ICONS["studio-assistants-link"]);
    withIcon(tools.find(a => a.tagName === "A" && /musica/i.test(a.textContent)), TOOL_ICONS.musica);
    withIcon(byId("navSfxLink"), TOOL_ICONS.sfx);
    withIcon(trend, TOOL_ICONS.tendenze);
    labelFilters();
  }

  /* Le due file di filtri dello Studio hanno entrambe "Tutti": dico cosa filtra ciascuna. */
  function labelFilters() {
    const rows = [[document.querySelector(".jg-filter-pills-wrap"), "Mostra"],
                  [document.getElementById("transcriptSections"), "Trascrizione"]];
    for (const [row, text] of rows) {
      if (!row || row.querySelector(":scope > .mydra-filter-label")) continue;
      document.querySelectorAll(".mydra-filter-label").forEach(l => { if (l.textContent === text) l.remove(); });
      const lab = document.createElement("span");
      lab.className = "mydra-filter-label";
      lab.textContent = text;
      lab.style.cssText = "align-self:center;font-size:12px;font-weight:600;color:#64748b;margin:0 6px 0 4px;white-space:nowrap";
      row.prepend(lab);
    }
  }


  async function refresh() {
    labelFilters();
    let d;
    try { d = await (await fetch("/api/percorso", {cache: "no-store"})).json(); } catch (e) { return; }
    if (!d || !d.ok) return;
    for (const it of ITEMS) {
      const btn = document.getElementById("navMydra" + it.id);
      const badge = btn && btn.querySelector(".mydra-nav-badge");
      if (!badge) continue;
      if (it.dot) {
        badge.textContent = "";
        const c = DOT[d.monitor.level] || "#94a3b8";
        for (const [k, v] of [["display", "inline-block"], ["width", "9px"], ["height", "9px"], ["min-width", "9px"], ["padding", "0"],
                              ["border-radius", "50%"], ["background", c], ["box-shadow", `0 0 0 3px ${c}33`]]) badge.style.setProperty(k, v, "important");
        btn.title = d.monitor.text;
      } else {
        const n = it.badge(d);
        badge.textContent = n;
        badge.style.setProperty("display", n ? "inline-flex" : "none", "important");
        badge.style.setProperty("background", it.tone[0], "important");
        badge.style.setProperty("color", it.tone[1], "important");
      }
    }
  }

  /* mostra lo Studio solo quando il menu è sistemato e la griglia ha i video veri (non la versione vecchia di partenza) */
  function pronto() {
    const grid = document.getElementById("videosGrid");
    const fatto = document.getElementById("navMydraScaletta") && (!grid || grid.children.length > 0 || Date.now() - T0 > 2000);
    if (fatto) document.documentElement.classList.add("studio-pronto");
    else requestAnimationFrame(pronto);
  }
  const T0 = Date.now();
  pronto();

  if (!mount()) {
    const t = setInterval(() => { if (mount()) clearInterval(t); }, 300);
    setTimeout(() => clearInterval(t), 15000);
  }
})();
