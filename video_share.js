function videoScriptPdfUrl(shortcode) {
  return '/api/video-script-pdf?shortcode=' + encodeURIComponent(shortcode);
}

function mydraDownloadFile(url, filename) {
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
}

function mydraWhatsAppPanel({shortcode, pdfUrl, videoSource, instagramUrl}) {
  document.getElementById('mydra-whatsapp-dialog')?.remove();
  const dialog = document.createElement('dialog');
  dialog.id = 'mydra-whatsapp-dialog';
  dialog.style.cssText = 'position:fixed;inset:0;margin:auto;max-width:min(460px,calc(100vw - 32px));border:1px solid #cbd8d1;border-radius:14px;padding:22px;background:#fff;color:#193128;box-shadow:0 24px 70px #0004;font:14px/1.5 system-ui;z-index:100000';
  const title = document.createElement('h2');
  title.textContent = 'Condividi su WhatsApp';
  title.style.cssText = 'margin:0 0 8px;font-size:19px';
  const explanation = document.createElement('p');
  explanation.textContent = videoSource
    ? 'WhatsApp è aperto con il link al Reel. Scarica il video e il PDF qui sotto, allegali alla chat scelta e premi Invia.'
    : 'WhatsApp è aperto con il link al Reel. Il video non è ancora disponibile sul PC; puoi allegare il PDF.';
  explanation.style.cssText = 'margin:0 0 18px';
  const actions = document.createElement('div');
  actions.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap';
  const add = (label, action, primary=false) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.style.cssText = 'padding:9px 12px;border:1px solid #b9cfc1;border-radius:8px;background:'+(primary?'#18563c':'#fff')+';color:'+(primary?'#fff':'#18563c')+';font:600 13px system-ui;cursor:pointer';
    button.onclick = action;
    actions.append(button);
  };
  if (videoSource) add('Scarica video', () => mydraDownloadFile(videoSource, `${shortcode}.${videoSource.endsWith('.mp4')?'mp4':'webm'}`), true);
  add('Scarica PDF', () => mydraDownloadFile(pdfUrl, `video-script-${shortcode}.pdf`), !videoSource);
  add('Apri WhatsApp', () => window.open('https://web.whatsapp.com/send?text=' + encodeURIComponent(instagramUrl), '_blank', 'noopener'));
  add('Chiudi', () => dialog.close());
  dialog.append(title, explanation, actions);
  dialog.addEventListener('close', () => dialog.remove(), {once:true});
  document.body.append(dialog);
  dialog.showModal();
}

async function shareVideoPdfWhatsApp(shortcode) {
  if (!/^[A-Za-z0-9_-]{5,32}$/.test(shortcode)) return;
  const videos = typeof VIDEOS !== 'undefined' ? VIDEOS : (window.VIDEOS || []);
  const reel = videos.find(v => v.shortcode === shortcode);
  const instagramUrl = /^https:\/\/www\.instagram\.com\//.test(reel?.post || '')
    ? reel.post : `https://www.instagram.com/reel/${shortcode}/`;
  const pdfUrl = videoScriptPdfUrl(shortcode);
  // Open while the user gesture is active; browsers block popups opened after an async request.
  window.open('https://web.whatsapp.com/send?text=' + encodeURIComponent(instagramUrl), '_blank', 'noopener');
  let videoSource = null;
  try {
    const response = await fetch('/api/local-video-status?shortcode=' + encodeURIComponent(shortcode), {cache:'no-store'});
    if (response.ok) {
      const state = await response.json();
      if (state.available && new RegExp('^/media/' + shortcode + '\\.(?:mp4|webm)$').test(state.source || '')) videoSource = state.source;
    }
  } catch (_) {}
  mydraWhatsAppPanel({shortcode, pdfUrl, videoSource, instagramUrl});
}
