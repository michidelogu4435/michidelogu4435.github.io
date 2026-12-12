/* v9 mobile: hamburger + off-canvas sidebar */
(function(){
  function init(){
    var sb=document.querySelector('.app-sidebar-left'), bar=document.querySelector('.main-top-bar');
    if(!sb||!bar||document.querySelector('.ap-burger')) return;
    var b=document.createElement('button'); b.type='button'; b.className='ap-burger'; b.setAttribute('aria-label','Apri menu'); b.title='Menu'; b.innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg>';
    bar.insertBefore(b, bar.firstChild);
    var s=document.createElement('div'); s.className='ap-sb-scrim'; sb.parentElement.appendChild(s);
    function set(o){ document.body.classList.toggle('ap-sb-open',o); b.setAttribute('aria-expanded',o?'true':'false'); }
    b.addEventListener('click',function(e){ e.stopPropagation(); set(!document.body.classList.contains('ap-sb-open')); });
    s.addEventListener('click',function(){ set(false); });
    sb.addEventListener('click',function(e){ if(window.innerWidth<768 && e.target.closest('a,button,[onclick],.nav-item')) setTimeout(function(){set(false);},50); });
    document.addEventListener('keydown',function(e){ if(e.key==='Escape') set(false); });
    window.addEventListener('resize',function(){ if(window.innerWidth>=768) set(false); });
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init); else init();
})();
