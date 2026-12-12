(function(root){
  // ---------- logica pura (usata anche dai test) ----------
  const number=value=>typeof value==='number'&&Number.isFinite(value)&&value>=0?value:null;
  const yes=value=>value===true||value===1, no=value=>value===false||value===0;
  function metric(video,key){
    if(video?.metrics&&typeof video.metrics==='object')return number(video.metrics[key]);
    const flag=key==='views'?video?.hasViews:video?.hasLikes;
    if(no(flag))return null;
    const placeholder=no(video?.hasViews)&&video?.viewsNum===10000&&video?.likesNum===1000&&String(video?.views||'').trim()==='Salvati IG';
    if(key==='likes'&&placeholder)return null;
    for(const field of key==='views'?['viewsNum','plays']:['likesNum','likes']){const n=number(video?.[field]);if(n!==null&&(n>0||yes(flag)))return n;}
    return null;
  }
  // "100K", "1,2M", "1.2 Mln", "50 mila", "1.250.000", "250000" -> numero; '' -> null; testo non valido -> NaN
  function parseCount(raw){
    let s=String(raw??'').trim().toLowerCase();
    if(!s)return null;
    s=s.replace(/^[≥>~≈]\s*|visualizzazioni|views|\+$/g,'').trim();
    let mult=1;const m=s.match(/(mld|miliardi|b|mln|milioni|mio|m|mila|k)\s*\.?$/);
    if(m){mult=/^(mld|miliardi|b)$/.test(m[1])?1e9:/^(mln|milioni|mio|m)$/.test(m[1])?1e6:1e3;s=s.slice(0,m.index).trim();}
    s=s.replace(/[\s'  ]/g,'');
    if(!/^\d[\d.,]*$/.test(s))return NaN;
    if(mult>1){const i=Math.max(s.lastIndexOf(','),s.lastIndexOf('.'));const n=i<0?parseFloat(s):parseFloat(s.slice(0,i).replace(/[.,]/g,'')+'.'+s.slice(i+1));return Math.round(n*mult);}
    const g=s.split(/[.,]/);
    if(g.length>1&&g.slice(1).every(x=>x.length===3))return parseInt(g.join(''),10);
    if(g.length===2)return Math.round(parseFloat(g[0]+'.'+g[1]));
    return parseInt(s.replace(/[.,]/g,''),10);
  }
  function shortCount(n){
    if(n>=1e6){const v=n/1e6;return (Number.isInteger(v)?v:v.toFixed(1).replace('.',','))+'M';}
    if(n>=1e3){const v=n/1e3;return (Number.isInteger(v)?v:v.toFixed(1).replace('.',','))+'K';}
    return String(n);
  }
  function matches(video,filter){
    const views=metric(video,'views'),likes=metric(video,'likes');
    for(const [key,value]of [['views',views],['likes',likes]]){const min=filter[key];if(min!==null&&min!==undefined&&(value===null||value<min))return false;}
    if(filter.maxViews!==null&&filter.maxViews!==undefined&&(views===null||views>filter.maxViews))return false;
    if(filter.data==='known'&&(views===null||likes===null))return false;
    if(filter.data==='with_views'&&views===null)return false;
    if(filter.data==='missing_views'&&views!==null)return false;
    if(filter.data==='missing_likes'&&likes!==null)return false;
    return true;
  }
  function compare(a,b,sort){const [key,direction]=sort.split('_'),x=metric(a,key),y=metric(b,key);if(x===null||y===null)return x===y?0:x===null?1:-1;return direction==='asc'?x-y:y-x;}
  const creatorKey=v=>String(v?.creator||'').trim().toLowerCase().replace(/^@+/,'')||'(senza autore)';
  // Tiene i migliori N reel per autore (per visualizzazioni) senza cambiare l'ordine scelto dall'utente.
  // I reel senza visualizzazioni non entrano nella classifica.
  function limitPerCreator(list,n){
    if(!n||n<1)return list;
    const groups=new Map();
    for(const v of list){const views=metric(v,'views');if(views===null)continue;const k=creatorKey(v);if(!groups.has(k))groups.set(k,[]);groups.get(k).push([views,v]);}
    const keep=new Set();
    for(const arr of groups.values()){arr.sort((a,b)=>b[0]-a[0]);for(const [,v]of arr.slice(0,n))keep.add(v);}
    return list.filter(v=>keep.has(v));
  }
  if(typeof module!=='undefined'&&module.exports)module.exports={metric,matches,compare,parseCount,shortCount,limitPerCreator};
  if(!root?.document)return;

  // ---------- interfaccia ----------
  const $=id=>document.getElementById(id)||section.querySelector('#'+id),filter={views:null,maxViews:null,likes:null,data:'all',topN:0};
  root.mydraMetric=metric;root.mydraMatchesMetrics=video=>matches(video,filter);root.mydraCompareMetrics=compare;
  root.mydraParseCount=parseCount;root.mydraShortCount=shortCount;
  root.mydraLimitPerCreator=list=>limitPerCreator(list,filter.topN);
  const coverageNote=document.createElement('p');coverageNote.className='metric-coverage-note';coverageNote.setAttribute('role','note');
  root.mydraUpdateMetricCoverage=videos=>{
    const list=Array.isArray(videos)?videos:[],knownViews=list.filter(v=>metric(v,'views')!==null).length,knownLikes=list.filter(v=>metric(v,'likes')!==null).length;
    coverageNote.textContent=list.length?'Visualizzazioni disponibili: '+knownViews.toLocaleString('it-IT')+'/'+list.length.toLocaleString('it-IT')+' · Like: '+knownLikes.toLocaleString('it-IT')+'/'+list.length.toLocaleString('it-IT')+'. I dati mancanti sono mostrati come "n.d." e non entrano nelle soglie.':'Metriche non ancora caricate.';
  };
  const QUICK=[100000,500000,1000000,5000000,10000000];
  const section=document.createElement('details');section.className='metric-filters';section.id='metric-filters';section.open=true;
  section.innerHTML='<summary id="metric-filter-summary">Filtra per visualizzazioni</summary>'
    +'<div class="metric-quick" role="group" aria-label="Soglie rapide">'
    +QUICK.map(n=>'<button type="button" class="metric-chip" data-min="'+n+'">≥ '+shortCount(n)+'</button>').join('')
    +'</div>'
    +'<div class="metric-filter-fields">'
    +'<label for="metric-min-views">Visualizzazioni minime<input id="metric-min-views" type="text" inputmode="decimal" autocomplete="off" placeholder="es. 100K o 1,2M"></label>'
    +'<label for="metric-max-views">Visualizzazioni massime<input id="metric-max-views" type="text" inputmode="decimal" autocomplete="off" placeholder="Nessun limite"></label>'
    +'<label for="metric-top-n">Migliori per autore<select id="metric-top-n"><option value="0">Tutti i reel</option><option value="1">Il migliore di ogni autore</option><option value="3">Top 3 per autore</option><option value="5">Top 5 per autore</option><option value="10">Top 10 per autore</option><option value="15">Top 15 per autore</option></select></label>'
    +'<label for="metric-min-likes">Like minimi<input id="metric-min-likes" type="text" inputmode="decimal" autocomplete="off" placeholder="Qualsiasi"></label>'
    +'<label for="metric-data">Disponibilità dei dati<select id="metric-data"><option value="all">Tutti i video</option><option value="with_views">Solo con visualizzazioni</option><option value="known">Visualizzazioni e like disponibili</option><option value="missing_views">Visualizzazioni non disponibili</option><option value="missing_likes">Like non disponibili</option></select></label>'
    +'<button id="metric-reset" type="button">Azzera</button></div>'
    +'<p id="metric-help">Scrivi i numeri come preferisci: 100K, 1,2M, 50 mila o 250000. Le soglie escludono i reel senza dato. Le metriche archiviate possono non essere aggiornate.</p>';
  section.append(coverageNote);
  document.querySelector('#panelClassify .jg-filter-bar')?.after(section);
  const style=document.createElement('style');
  style.textContent='.metric-quick{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px}.metric-chip{border:1px solid #c8d4cb;border-radius:999px;padding:5px 11px;background:#fff;color:#31523c;font:600 12px system-ui;cursor:pointer}.metric-chip[aria-pressed="true"]{background:#234f3b;border-color:#234f3b;color:#fff}.metric-filter-fields input,.metric-filter-fields select,.metric-filter-fields button{height:40px!important;line-height:20px;margin:0!important;vertical-align:bottom}.metric-filter-fields select{-webkit-appearance:none;appearance:none;padding-right:30px!important;cursor:pointer}.metric-filter-fields label:has(select){position:relative}.metric-filter-fields label:has(select)::after{content:"";position:absolute;right:13px;bottom:17px;width:7px;height:7px;border-right:2px solid #31523c;border-bottom:2px solid #31523c;transform:rotate(45deg);pointer-events:none}.metric-filter-fields input[aria-invalid="true"]{border-color:#c0392b;background:#fff5f4}';
  document.head.append(style);
  function summary(){
    const parts=[];
    if(filter.views!==null)parts.push('≥ '+shortCount(filter.views));
    if(filter.maxViews!==null)parts.push('≤ '+shortCount(filter.maxViews));
    if(filter.topN)parts.push('top '+filter.topN+' per autore');
    if(filter.likes!==null)parts.push('like ≥ '+shortCount(filter.likes));
    if(filter.data!=='all')parts.push($('metric-data').selectedOptions[0].textContent.toLowerCase());
    $('metric-filter-summary').textContent='Filtra per visualizzazioni'+(parts.length?' · '+parts.join(' · '):'');
    for(const chip of section.querySelectorAll('.metric-chip'))chip.setAttribute('aria-pressed',String(Number(chip.dataset.min)===filter.views));
    const bad=filter.views!==null&&filter.maxViews!==null&&filter.views>filter.maxViews;
    $('metric-help').textContent=bad?'Il minimo è più alto del massimo: nessun reel può rientrare.':'Scrivi i numeri come preferisci: 100K, 1,2M, 50 mila o 250000. Le soglie escludono i reel senza dato. Le metriche archiviate possono non essere aggiornate.';
  }
  let timer;
  function readCount(id){
    const input=$(id),n=parseCount(input.value);
    if(Number.isNaN(n)){input.setAttribute('aria-invalid','true');input.title='Numero non valido: es. 100K, 1,2M, 250000';return undefined;}
    input.removeAttribute('aria-invalid');input.removeAttribute('title');return n;
  }
  function change(){
    const pairs=[['views','metric-min-views'],['maxViews','metric-max-views'],['likes','metric-min-likes']];
    for(const [key,id]of pairs){const n=readCount(id);if(n!==undefined)filter[key]=n;}
    filter.data=$('metric-data').value;filter.topN=parseInt($('metric-top-n').value,10)||0;
    summary();clearTimeout(timer);timer=setTimeout(()=>root.renderVideos(),150);
  }
  section.addEventListener('input',change);
  section.addEventListener('change',change);
  section.addEventListener('click',e=>{
    const chip=e.target.closest('.metric-chip');if(!chip)return;
    const n=Number(chip.dataset.min),input=$('metric-min-views');
    input.value=filter.views===n?'':shortCount(n);change();
  });
  root.resetMetricFilters=()=>{
    clearTimeout(timer);filter.views=filter.maxViews=filter.likes=null;filter.data='all';filter.topN=0;
    for(const id of ['metric-min-views','metric-max-views','metric-min-likes']){const input=$(id);input.value='';input.removeAttribute('aria-invalid');}
    $('metric-data').value='all';$('metric-top-n').value='0';summary();
  };
  $('metric-reset').onclick=()=>{root.resetMetricFilters();root.renderVideos();};
  for(const id of ['jgSortSelect','sortSelect']){const select=$(id);if(!select)continue;for(const [value,label]of [['views_asc','Meno visualizzazioni'],['likes_asc','Meno like']])if(![...select.options].some(o=>o.value===value))select.add(new Option(label,value));select.setAttribute('aria-label','Ordina i video');}
  summary();
})(typeof window!=='undefined'?window:null);
