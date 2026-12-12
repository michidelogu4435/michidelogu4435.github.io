(() => {
  'use strict';
  const anchor = document.getElementById('settings-assistants');
  if (!anchor || document.getElementById('btnNavHQ')) return;
  const local = ['localhost', '127.0.0.1'].includes(location.hostname);
  const url = 'http://127.0.0.1:7116/office-v2.html';
  const button = document.createElement('button');
  button.id = 'btnNavHQ'; button.type = 'button'; button.className = 'settings-link-button';
  button.textContent = 'Apri HQ 3D - Agenti AI';
  const section = document.createElement('section'); section.id = 'settings-hq'; section.className = 'settings-card';
  section.setAttribute('aria-labelledby', 'settings-hq-title');
  const title = document.createElement('h3'); title.id = 'settings-hq-title'; title.textContent = 'HQ 3D - Agenti AI';
  const description = document.createElement('p'); description.textContent = 'Il tuo quartier generale: agenti, chat con il responsabile, task e produzione dei contenuti.';
  section.append(title, description, button); (anchor.closest('.settings-card') || anchor).after(section);
  const dialog = document.createElement('dialog'); dialog.id = 'dashboard-hq';
  dialog.setAttribute('aria-labelledby', 'dashboard-hq-title');
  dialog.innerHTML = '<header><div><small>MYDRA - SPAZIO AGENTI</small><h2 id="dashboard-hq-title">HQ 3D - Agenti AI</h2></div><button type="button" data-close>Torna alla dashboard</button></header><div class="hq-dashboard-toolbar"><p role="status" data-status></p><button type="button" data-retry>Ricarica HQ</button><a data-external target="_blank" rel="noopener">Apri a schermo intero</a></div><iframe title="Quartier generale 3D e gestione agenti Mydra" hidden></iframe>';
  document.body.append(dialog);
  const frame = dialog.querySelector('iframe'), status = dialog.querySelector('[data-status]');
  const external = dialog.querySelector('[data-external]'); external.href = url;
  let timer;
  function load() {
    clearTimeout(timer);
    if (!local) { status.textContent = 'HQ disponibile nella dashboard locale sul PC di Michi.'; frame.hidden = true; external.hidden = true; return; }
    status.textContent = 'Connessione al quartier generale...'; frame.hidden = false; frame.src = url;
    timer = setTimeout(() => { status.textContent = 'Se HQ non si apre, il servizio locale potrebbe essere spento. Apri "Avvia AI EMPIRE HQ.cmd" nella cartella Mydra Studio/classica, poi premi Ricarica HQ.'; }, 6000);
  }
  function open() { if (!dialog.open) dialog.showModal(); load(); }
  button.onclick = open;
  dialog.querySelector('[data-close]').onclick = () => dialog.close();
  dialog.querySelector('[data-retry]').onclick = load;
  dialog.addEventListener('close', () => { clearTimeout(timer); frame.src = 'about:blank'; frame.hidden = true; button.focus(); });
  window.addEventListener('message', e => {
    if (e.origin === 'http://127.0.0.1:7116' && e.source === frame.contentWindow && e.data?.type === 'mydra-hq-ready') {
      clearTimeout(timer); status.textContent = 'Interfaccia HQ aperta dentro Mydra. Stati e disponibilita degli agenti sono indicati nel pannello.';
    }
  });
  document.querySelectorAll('a.settings-tool-link').forEach(link => {
    if (/7115\/office|7116\/office/.test(link.href)) { link.href = '#hq'; link.textContent = 'HQ 3D - Agenti AI'; link.onclick = e => { e.preventDefault(); open(); }; }
  });
})();
