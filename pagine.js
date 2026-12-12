/* Studio Contenuti - cornice comune delle sezioni, stile SortFeed: menu a sinistra con tutte le sezioni
   e contenuto della pagina in un pannello chiaro. Non cambia nulla del funzionamento delle pagine:
   gli elementi restano gli stessi, vengono solo spostati dentro il pannello. */
(function () {
  var I = function (p) { return '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; };
  var SEZIONI = [
    ["Il tuo lavoro"],
    ["/", "Studio Contenuti", I('<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>')],
    ["/instagram-status.html#controllo", "Controllo testi", I('<path d="M4 12l5 5L20 6"/>')],
    ["/scaletta.html", "Scaletta", I('<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>')],
    ["/#tab=torecord", "Da Registrare", I('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/>')],
    ["Strumenti"],
    ["/#tab=followers", "Profili Instagram", I('<circle cx="9" cy="8" r="3.5"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M21 20c0-2.6-1.6-4.8-4-5.6"/>')],
    ["/canzoni.html", "Canzoni e musica", I('<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>')],
    ["/sound-effect.html", "Sound effect", I('<path d="M11 5 6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/>')],
    ["/tendenze.html", "Tendenze e catalogo", I('<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>')],
    ["/instagram-status.html#monitor", "Monitor Instagram", I('<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/>')],
    ["/#tab=settings", "Impostazioni", I('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>')]
  ];
  function attiva(href) {
    var p = href.split("#"), qui = location.pathname.replace(/\/+$/, "") || "/";
    if (qui === "/sop.html") return href === "/#tab=settings";  // Procedure e SOP ora stanno nelle Impostazioni
    if (p[0] !== qui) return false;
    var h = location.hash.slice(1);
    if (!p[1]) return !(qui === "/canzoni.html" && h === "sfx");
    return p[1] === h || (!h && p[1] === "monitor");  // la pagina Monitor senza # apre il Monitor
  }
  function init() {
    if (document.querySelector(".ps-side")) return;
    var header = document.querySelector("body > header");
    var back = header && header.querySelector('a[href="/"], a[href="http://127.0.0.1:7100/"]');
    if (back) back.remove();  // il ritorno allo Studio ora è nel menu

    var side = document.createElement("nav");
    side.className = "ps-side";
    side.setAttribute("aria-label", "Sezioni dello Studio");
    var html = '<a class="ps-brand" href="/" title="Torna allo Studio"><span class="ps-brand-mark" aria-hidden="true">&#9654;</span><span>Mydra Studio</span></a>';
    SEZIONI.forEach(function (s) {
      if (s.length === 1) { html += '<div class="ps-side-title">' + s[0] + "</div>"; return; }
      html += '<a href="' + s[0] + '"' + (attiva(s[0]) ? ' aria-current="page"' : "") + '><span class="ps-ico">' + s[2] + "</span><span>" + s[1] + '</span><span class="ps-badge" data-b="' + s[1] + '"></span></a>';
    });
    html += '<a class="ps-me" href="/#tab=igaccount" title="Apri il tuo account @il.mydra"><span class="ps-me-av"><img src="/avatars/il_mydra.jpg" alt="" onerror="this.onerror=null;this.src=\'/thumbs/avatar_default.jpg\'"><i></i></span><span class="ps-me-txt"><b>Michi Delogu</b><small>@il.mydra</small></span></a>';
    side.innerHTML = html;

    // pulsante per chiudere/aprire il menu, come nella pagina iniziale (stessa memoria: cf_sidebar_closed, Cmd/Ctrl+B)
    var ICO_MENU = '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/></svg>';
    function bottone() {
      var b = document.createElement("button");
      b.type = "button"; b.className = "ps-toggle"; b.innerHTML = ICO_MENU;
      b.title = "Mostra o nascondi il menu (Cmd+B / Ctrl+B)"; b.setAttribute("aria-label", "Mostra o nascondi il menu");
      b.addEventListener("click", function (e) { e.preventDefault(); menu(); });
      return b;
    }
    function menu(chiuso) {
      if (chiuso === undefined) chiuso = !document.body.classList.contains("ps-closed");
      document.body.classList.toggle("ps-closed", chiuso);
      try { localStorage.setItem("cf_sidebar_closed", chiuso ? "1" : "0"); } catch (e) {}
    }
    side.querySelector(".ps-brand").insertAdjacentElement("afterend", bottone());

    var panel = document.createElement("div");
    panel.className = "ps-panel";
    Array.prototype.slice.call(document.body.childNodes).forEach(function (n) {
      if (n.nodeName !== "SCRIPT") panel.appendChild(n);
    });
    document.body.prepend(side, panel);
    document.body.classList.add("ps-sf", "pg-" + ((location.pathname.split("/").pop() || "index").replace(/\.html$/, "")));
    var testa = panel.querySelector(":scope > header");
    if (testa) testa.insertBefore(bottone(), testa.firstChild);
    try { if (localStorage.getItem("cf_sidebar_closed") === "1") document.body.classList.add("ps-closed"); } catch (e) {}
    document.addEventListener("keydown", function (e) {
      if ((e.metaKey || e.ctrlKey) && !e.altKey && e.key && e.key.toLowerCase() === "b") { e.preventDefault(); menu(); }
    });

    // Controllo testi e Monitor sono la stessa pagina: la voce giusta si accende quando cambia la scheda
    function aggiorna() {
      side.querySelectorAll("a[href]").forEach(function (a) {
        if (a.classList.contains("ps-brand")) return;
        if (attiva(a.getAttribute("href"))) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
      });
    }
    addEventListener("hashchange", aggiorna);

    // numeri accanto alle voci, gli stessi del menu principale (percorso.js)
    function metti(nome, n, tono) {
      var b = side.querySelector('.ps-badge[data-b="' + nome + '"]');
      if (!b) return;
      b.textContent = n || ""; b.className = "ps-badge" + (n ? " on " + tono : "");
      if (tono === "dot") b.textContent = "";
    }
    function numeri() {
      fetch("/api/percorso", {cache: "no-store"}).then(function (r) { return r.json(); }).then(function (d) {
        if (!d || !d.ok) return;
        metti("Controllo testi", d.daControllare, "amb");
        metti("Scaletta", d.piano, "grn");
        if (d.monitor) { var b = side.querySelector('.ps-badge[data-b="Monitor Instagram"]'); if (b) { b.className = "ps-badge on dot " + (d.monitor.level || ""); b.title = d.monitor.text || ""; } }
      }).catch(function () {});
      fetch("/api/to-record", {cache: "no-store"}).then(function (r) { return r.json(); }).then(function (d) {
        var n = (d && d.items || []).filter(function (x) { return x.status === "pending"; }).length;
        metti("Da Registrare", n, "red");
      }).catch(function () {});
    }
    numeri(); setInterval(numeri, 30000);
    // le schede in alto cambiano il # con replaceState, che non avvisa: ricontrollo dopo il clic
    document.addEventListener("click", function (e) { if (e.target.closest && e.target.closest("[data-sec]")) setTimeout(aggiorna, 0); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
