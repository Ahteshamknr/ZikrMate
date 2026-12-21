(() => {
  'use strict';
  const header=document.querySelector('.sn-header');if(!header)return;
  const links=header.querySelectorAll('a[href]');
  const current=new URL(location.href);
  links.forEach(a=>{const u=new URL(a.href);if(u.pathname===current.pathname&&(!u.search||u.search===current.search))a.setAttribute('aria-current','page');});
  const toggles=[...header.querySelectorAll('[aria-controls]')];
  function setOpen(b,open){b.setAttribute('aria-expanded',String(open));document.getElementById(b.getAttribute('aria-controls')).hidden=!open;
    if(b.classList.contains('sn-mobile')){b.setAttribute('aria-label',open?'Close navigation menu':'Open navigation menu');
      b.querySelector('path')?.setAttribute('d',open?'M6 6l12 12M18 6 6 18':'M4 7h16M4 12h16M4 17h16');}}
  function close(except){for(const b of toggles){if(b!==except)setOpen(b,false);}}
  toggles.forEach(b=>b.addEventListener('click',()=>{const open=b.getAttribute('aria-expanded')!=='true';close(b);setOpen(b,open);}));
  document.addEventListener('click',e=>{if(!header.contains(e.target)||e.target.closest('a'))close();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'){const active=toggles.find(b=>b.getAttribute('aria-expanded')==='true');close();active?.focus();}});
  window.matchMedia('(min-width:761px)').addEventListener('change',()=>close());
  const tools=document.querySelector('.legacy-site-nav .header-tools');
  if(tools){const bar=document.createElement('div');bar.className='sn-page-tools';bar.setAttribute('aria-label','Tasbih tools');bar.append(tools);header.after(bar);}
  let deferredPrompt=null;const inner=header.querySelector('.sn-inner');
  if(inner&&!window.matchMedia('(display-mode: standalone)').matches){
    const btn=document.createElement('button');btn.type='button';btn.className='sn-install';btn.hidden=true;btn.textContent='Install App';
    const settingsBtn=inner.querySelector('.sn-settings');if(settingsBtn)inner.insertBefore(btn,settingsBtn);else inner.append(btn);
    window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredPrompt=e;btn.hidden=false;});
    btn.addEventListener('click',async()=>{if(!deferredPrompt)return;deferredPrompt.prompt();await deferredPrompt.userChoice.catch(()=>{});deferredPrompt=null;btn.hidden=true;});
    window.addEventListener('appinstalled',()=>{deferredPrompt=null;btn.hidden=true;});
  }
})();
