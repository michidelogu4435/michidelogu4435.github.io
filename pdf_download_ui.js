(function () {
  const previousToast = window.showToast;
  if (typeof previousToast === 'function') {
    window.showToast = function (message, icon, kind) {
      previousToast.call(window, message, icon || '✓');
      const toast = document.getElementById('toastNotification');
      if (!toast) return;
      const tone = ['success', 'error', 'info'].includes(kind) ? kind : 'success';
      toast.dataset.kind = tone;
      toast.setAttribute('role', tone === 'error' ? 'alert' : 'status');
      toast.setAttribute('aria-live', tone === 'error' ? 'assertive' : 'polite');
    };
  }

  window.triggerDownloadFeedback = function (event, button, type) {
    if (!event || typeof event.preventDefault !== 'function') {
      type = button;
      button = event;
      event = window.event || null;
    }
    if (type !== 'PDF') {
      if (type === 'MP4') window.showToast('Download MP4 avviato. Controlla la cartella Download.', '⬇', 'info');
      return true;
    }

    let url;
    try { url = new URL(button && button.getAttribute('href') || '', location.href); }
    catch (_) { url = null; }
    const shortcode = url && url.searchParams.get('shortcode');
    if (!url || url.origin !== location.origin || url.pathname !== '/api/video-script-pdf' ||
        !/^[A-Za-z0-9_-]{5,32}$/.test(shortcode || '')) {
      if (event) event.preventDefault();
      window.showToast('PDF non disponibile per questo Reel. Riapri il video e riprova.', '⚠️', 'error');
      return false;
    }

    window.showToast('Download PDF avviato. Controlla la cartella Download.', '⬇', 'info');
    return true;
  };
})();
