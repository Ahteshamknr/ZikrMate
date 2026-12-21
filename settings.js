(() => {
  'use strict';
  const $=id=>document.getElementById(id),prefs=window.ZikrPreferences;
  const section=new URLSearchParams(location.search).get('section')||'main';
  const sections={main:['Settings','Appearance and app configuration'],notifications:['Manage notifications','Prayer alerts, sounds and reminders'],announcements:['Notifications','Announcements from ZikrMate'],about:['About ZikrMate','App information, community and feedback']};
  const current=Object.hasOwn(sections,section)?section:'main';
  $('settingsTitle').textContent=sections[current][0];$('settingsDescription').textContent=sections[current][1];document.title=sections[current][0]+' | ZikrMate';
  document.querySelectorAll('[data-section]').forEach(a=>a.dataset.section===current?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
  $(current+'Panel').hidden=false;
  function themeButtons(){document.querySelectorAll('[data-theme-choice]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.themeChoice===prefs.theme())));}
  document.querySelectorAll('[data-theme-choice]').forEach(b=>b.onclick=()=>{prefs.setTheme(b.dataset.themeChoice);themeButtons();});themeButtons();
  $('clock24').checked=localStorage.getItem('zikrmate24Hour')==='true';$('clock24').onchange=e=>{localStorage.setItem('zikrmate24Hour',String(e.target.checked));window.dispatchEvent(new Event('homeClockChanged'));};
  const el=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n;};
  const changes=()=>prefs.notifications();
  function toggle(root,title,sub,checked,change){const label=el('label');label.className='setting-toggle';const text=el('span'),input=el('input');
    text.append(el('b',title),el('small',sub));input.type='checkbox';input.checked=checked;input.onchange=()=>change(input.checked);label.append(text,input);$(root).append(label);}
  function set(key,value){const n=changes();n[key]=value;prefs.setNotifications(n);}
  function permission(){const supported='Notification'in window,p=supported?Notification.permission:'unsupported';
    const enabled=localStorage.getItem('zikrmateBackgroundAlertsEnabled')==='true';
    $('permissionStatus').textContent=p==='granted'?(enabled?'Background prayer alerts are on.':'Permission granted. Turn on background alerts to schedule this browser.'):p==='denied'?'Blocked in browser settings.':p==='unsupported'?'This browser does not support notifications.':'Permission needed.';
    $('requestNotifications').textContent=enabled?'Refresh background alert schedule':'Enable background prayer alerts';
    $('requestNotifications').disabled=p==='denied'||!supported||!window.isSecureContext;
    const disable=$('disableNotifications');if(disable)disable.hidden=p!=='granted'||!enabled;}
  async function enableBackgroundAlerts(){try{if(Notification.permission!=='granted'){const granted=await Notification.requestPermission();if(granted!=='granted'){permission();return;}}permission();const result=await window.ZikrWebPush?.enable();if(result?.message)$('permissionStatus').textContent=result.message;}catch(error){permission();$('permissionStatus').textContent=error?.message||'Background alerts could not be scheduled.';}}
  $('requestNotifications').onclick=enableBackgroundAlerts;
  $('disableNotifications')?.addEventListener('click',async()=>{const result=await window.ZikrWebPush?.disable();permission();$('permissionStatus').textContent=result?.message||'Background alerts disabled.';});
  window.addEventListener('zikr:webpush-ready',()=>{if('Notification'in window&&Notification.permission==='granted'&&localStorage.getItem('zikrmateBackgroundAlertsEnabled')==='true')window.ZikrWebPush.sync();});
  window.addEventListener('zikr:webpush-status',event=>{if(event.detail?.message)$('permissionStatus').textContent=event.detail.message;});permission();
  const n=changes();
  for(const [key,title,sub] of [['useAdhanSound','Adhan audio alert','Play the selected recording while the website is open'],['vibrateOnly','Vibrate only','Use vibration for foreground reminders where supported']])
    toggle('soundSettings',title,sub,!!n[key],v=>set(key,v));
  for(const [name,sub] of [['Fajr','Pre-dawn prayer'],['Dhuhr','Midday prayer'],['Asr','Afternoon prayer'],['Maghrib','Sunset prayer'],['Isha','Night prayer']])
    toggle('prayerSettings',name+' prayer',sub,n.enabledPrayers.includes(name),v=>{const latest=changes(),setNames=new Set(latest.enabledPrayers);v?setNames.add(name):setNames.delete(name);set('enabledPrayers',[...setNames]);});
  for(const [key,title,sub] of [['notifyOnAzan','Azan alarm','At the published Azan time'],['notifyOnJamaat','Jamaat alarm','At the selected masjid’s congregation time']])toggle('alarmSettings',title,sub,!!n[key],v=>set(key,v));
  for(const [key,title,sub] of [['earlyFajrWarning','Early Fajr warning','15 minutes before Fajr'],['dailyGoal','Daily streak & zikr goal','Evening reminder at 8 PM'],['showMakruhWarnings','Makruh status on prayer card','Show the status in the masjid finder']])toggle('specialSettings',title,sub,!!n[key],v=>set(key,v));
  const schedule=prefs.read('zikrmateReminderSchedule',null);$('scheduleStatus').textContent=schedule?'Last selected masjid · '+schedule.name:'Open the masjid finder and select a masjid to load its schedule.';
  const fallback=[{id:'local-full',name:'Full Adhan',audioUrl:'azan/fullazan.mp3',fajrAudioUrl:'azan/Fajarazan.mp3'},
    {id:'local-qadri',name:'Syed Shah Muhammed Qadri',audioUrl:'azan/Syed_Shah_Muhammed_Qadri.mp3',fajrAudioUrl:'azan/Syed_Shah_Muhammed_Qadri_Fajr.mp3'},
    {id:'local-ahtesham',name:'Ahtesham',audioUrl:'azan/ahtesham.mp3'}];
  let reciters=fallback,player=new Audio();
  function drawReciters(){const select=$('reciterSelect'),saved=localStorage.getItem('zikrmateWebReciter');select.replaceChildren();
    for(const r of reciters){const option=el('option',r.name);option.value=r.id;select.append(option);}
    select.value=reciters.some(r=>r.id===saved)?saved:reciters[0].id;
    const cards=$('reciterCards');cards.replaceChildren();
    for(const r of reciters){const b=el('button');b.type='button';b.className='reciter-card';b.setAttribute('aria-pressed',String(r.id===select.value));
      const avatar=el('span');avatar.className='reciter-avatar';avatar.textContent=r.name.split(/\s+/).slice(0,2).map(w=>w[0]).join('').toUpperCase();
      if(r.imageUrl){const img=el('img');img.alt='';img.loading='lazy';img.src=r.imageUrl;img.onerror=()=>img.remove();avatar.append(img);}
      const label=el('span');label.className='reciter-label';label.append(el('b',r.name));if(r.arabicName){const ar=el('small',r.arabicName);ar.lang='ar';ar.dir='rtl';label.append(ar);}
      const active=el('span',r.id===select.value?'Selected':'Select');active.className='reciter-state';b.append(avatar,label,active);
      b.onclick=()=>{stop();select.value=r.id;choose();drawReciters();$('audioStatus').textContent='Selected '+r.name;};cards.append(b);}}
  function choose(){const r=reciters.find(r=>r.id===$('reciterSelect').value);if(!r)return;
    localStorage.setItem('zikrmateWebReciter',r.id);prefs.write('zikrmateReciterAudio',r);}
  drawReciters();$('reciterSelect').onchange=choose;
  if(current==='notifications') (async()=>{try{
    const base='https://www.gstatic.com/firebasejs/10.12.0/';const [app,db]=await Promise.all([import(base+'firebase-app.js'),import(base+'firebase-firestore.js')]);
    const instance=app.getApps().find(a=>a.name==='settings-catalog')||app.initializeApp({apiKey:'AIzaSyADYURMHZnGC3BQU9XfOq7E11guMIx_3JU',projectId:'zikrmate-a4546'},'settings-catalog');
    const snap=await db.getDocs(db.query(db.collection(db.getFirestore(instance),'azan_reciters'),db.orderBy('sortOrder')));
    const remote=snap.docs.map(d=>({id:d.data().id||d.id,...d.data()})).filter(r=>r.name&&r.audioUrl);
    if(remote.length){reciters=remote;drawReciters();}else $('audioStatus').textContent='App catalog unavailable. Local recordings are available.';
  }catch{$('audioStatus').textContent='App catalog unavailable. Local recordings are available.';}})();
  function stop(){player.pause();player.removeAttribute('src');}
  async function preview(fajr){stop();const r=reciters.find(r=>r.id===$('reciterSelect').value);if(!r)return;
    try{player.src=(fajr&&r.fajrAudioUrl)||r.audioUrl;await player.play();$('audioStatus').textContent='Playing '+r.name;}
    catch{$('audioStatus').textContent='Recording could not be played.';}}
  $('previewAdhan').onclick=()=>preview(false);$('previewFajr').onclick=()=>preview(true);$('stopPreview').onclick=()=>{stop();$('audioStatus').textContent='Preview stopped.';};
  player.onended=()=>{$('audioStatus').textContent='Preview finished.';};window.addEventListener('pagehide',stop);
  async function announcements(){const status=$('announcementStatus'),list=$('announcementList');status.textContent='Loading announcements…';list.replaceChildren();
    try{const data=await prefs.announcements();data.sort((a,b)=>Number(b.isPinned||false)-Number(a.isPinned||false)||Number(b.postedAt||0)-Number(a.postedAt||0));
      if(!data.length){status.textContent='No active announcements.';return;}
      for(const a of data){const card=el('article');card.className='announcement-item';card.append(el('h3',a.title),el('p',a.message));
        if(a.link){try{const url=new URL(a.link);if(['https:','http:'].includes(url.protocol)){const link=el('a',a.buttonText||'Read more');link.href=url.href;link.target='_blank';link.rel='noopener';card.append(link);}}catch{}}
        list.append(card);}
      prefs.write('zikrmateReadAnnouncements',data.map(a=>String(a.id||a.title)));status.textContent=data.length+' active announcement'+(data.length===1?'':'s')+'.';
    }catch{status.textContent='Announcements could not be loaded. Check your connection and refresh.';}}
  $('refreshAnnouncements').onclick=announcements;if(current==='announcements')announcements();
  $('shareApp').onclick=async()=>{const url='https://play.google.com/store/apps/details?id=com.ahteshamtech.zikrmate';try{if(navigator.share)await navigator.share({title:'ZikrMate',url});else if(navigator.clipboard)await navigator.clipboard.writeText(url);else location.href=url;}catch{}};
})();
