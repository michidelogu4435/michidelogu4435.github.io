/* Studio Contenuti - menu a scomparsa anche su iPad (768-1180 px): si chiude dopo aver scelto una voce */
(function () {
  function init() {
    var sb = document.querySelector('.app-sidebar-left');
    if (!sb) return;
    sb.addEventListener('click', function (e) {
      if (window.innerWidth <= 1180 && e.target.closest('a,button,[onclick],.nav-item')) {
        setTimeout(function () { document.body.classList.remove('ap-sb-open'); }, 50);
      }
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 1180) document.body.classList.remove('ap-sb-open');
    });
  }
  /* scheda reel: il riquadro del video a sinistra prende la forma del video (verticale o orizzontale) */
  document.addEventListener('loadedmetadata', function (e) {
    var v = e.target;
    if (!v || v.id !== 'mVideoEl' || !v.videoWidth) return;
    var slot = document.getElementById('modalPlayerSlot');
    if (!slot) return;
    slot.style.setProperty('aspect-ratio', v.videoWidth + ' / ' + v.videoHeight, 'important');
    if (v.videoWidth > v.videoHeight) {
      slot.style.setProperty('height', 'auto', 'important');
      slot.style.setProperty('width', '100%', 'important');
    } else {
      slot.style.removeProperty('height');
      slot.style.removeProperty('width');
    }
  }, true);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
