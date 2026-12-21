// Shared appearance and prayer preferences. Loaded before page styles.
(() => {
  'use strict';
  const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}};
  const write=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));}catch{}};
  const themeKey='zikrmateTheme',notificationKey='zikrmateWebNotifSettings';
  const media=window.matchMedia('(prefers-color-scheme: light)');
  const defaults={enabledPrayers:['Fajr','Dhuhr','Asr','Maghrib','Isha'],earlyFajrWarning:true,useAdhanSound:true,vibrateOnly:false,notifyOnAzan:true,notifyOnJamaat:true,showMakruhWarnings:false,dailyGoal:true};
  function apply(){const mode=read(themeKey,'dark');document.documentElement.dataset.theme=mode==='system'?(media.matches?'light':'dark'):mode;}
  function setTheme(mode){if(!['dark','light','system'].includes(mode))return;write(themeKey,mode);apply();window.dispatchEvent(new Event('zikr:preferences'));}
  const notifications=()=>({...defaults,...read(notificationKey,{})});
  function setNotifications(value){write(notificationKey,value);window.dispatchEvent(new Event('zikr:preferences'));}
  async function notify(title,body,tag){
    if(!('Notification'in window)||Notification.permission!=='granted')return;
    const options={body,tag,icon:'assets/zikrmate-logo-512.jpg'};
    try{if('serviceWorker'in navigator){const registration=await navigator.serviceWorker.register('site-notifications-sw.js');
      await registration.showNotification(title,options);return;}}catch{}
    try{const n=new Notification(title,options);n.onclick=()=>{window.focus();n.close();};}catch{}
  }
  async function announcements(){
    let list;
    try{
      const load=async()=>{
        const base='https://www.gstatic.com/firebasejs/10.12.0/';const [app,db]=await Promise.all([import(base+'firebase-app.js'),import(base+'firebase-firestore.js')]);
        const instance=app.getApps().find(a=>a.name==='announcements-web')||app.initializeApp({apiKey:'AIzaSyADYURMHZnGC3BQU9XfOq7E11guMIx_3JU',projectId:'zikrmate-a4546'},'announcements-web');
        const snap=await db.getDocs(db.query(db.collection(db.getFirestore(instance),'announcements'),db.orderBy('postedAt','desc'),db.limit(30)));
        return snap.docs.map(d=>({...d.data(),id:d.id}));
      };
      list=await Promise.race([load(),new Promise((_,reject)=>setTimeout(()=>reject(Error()),8000))]);
    }catch{}
    if(!list?.length){
      const response=await fetch('https://zikrmate-a4546-default-rtdb.firebaseio.com/announcements.json',{signal:AbortSignal.timeout(15000)});
      if(!response.ok)throw Error('Announcements unavailable');const data=await response.json();
      list=!data?[]:data.title||data.message?[data]:Object.values(data).filter(v=>v&&typeof v==='object');
    }
    const now=new Date(),today=[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');
    const selected=read('zikrmateReminderSchedule',{});
    return list.filter(a=>{const level=String(a.level||'GLOBAL').toUpperCase();
      const matches=level==='GLOBAL'||level==='DISTRICT'&&selected.cityId&&a.cityId===selected.cityId&&a.stateId===selected.stateId||level==='MASJID'&&selected.id&&a.masjidId===selected.id;
      return matches&&a.active!==false&&(!a.status||String(a.status).toUpperCase()==='ACTIVE')&&(!a.startDate||a.startDate<=today)&&(!a.endDate||a.endDate>=today)&&a.title&&a.message;});
  }
  apply();media.addEventListener('change',apply);
  window.addEventListener('storage',e=>{if(e.key===themeKey)apply();});
  window.ZikrPreferences={read,write,theme:()=>read(themeKey,'dark'),setTheme,notifications,setNotifications,announcements,notify};
})();
