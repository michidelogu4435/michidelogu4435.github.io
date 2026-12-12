(function () {
  const host=document.getElementById('settings-assistants');if(!host)return;
  const open=document.createElement('button'),detail=document.querySelector('.sidebar-ai-agents-status');
  open.type='button';open.className='settings-link-button';open.textContent='Apri Codex e Claude';open.onclick=()=>location.assign('/agents.html');host.append(open);
  if(detail){detail.removeAttribute('onclick');detail.onclick=()=>location.assign('/agents.html');detail.className='settings-assistant-status';host.append(detail);}
  async function update(){
    if(!document.getElementById('panelSettings')?.classList.contains('active-panel'))return;
    try{const response=await fetch('/api/agents/status');if(!response.ok)throw Error();const d=await response.json();if(!detail)return;const lines=Object.entries(d.agents||{}).map(([name,v])=>name+': '+(v.authenticated?'accesso verificato':'da collegare'));const signature=lines.join('\n');if(detail.textContent!==signature)detail.textContent=signature;}catch{if(detail)detail.textContent='Stato degli assistenti non disponibile.';}
  }
  const switchTab=window.switchTab;window.switchTab=function(...args){const result=switchTab.apply(this,args);if(args[0]==='settings')update();return result;};
  setInterval(()=>{if(!document.hidden)update();},60000);
})();
