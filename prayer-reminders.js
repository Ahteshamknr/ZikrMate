// Foreground browser reminders use the last schedule loaded by the prayer card.
(() => {
  'use strict';
  const finder=location.pathname.endsWith('/masjid-timings.html');
  const prefs=window.ZikrPreferences;if(!prefs)return;
  function minutes(value){const m=String(value||'').trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);if(!m)return null;
    let h=Number(m[1]),min=Number(m[2]);if(m[3])h=h%12+(m[3].toUpperCase()==='PM'?12:0);return h<24&&min<60?h*60+min:null;}
  function check(){if(!('Notification'in window)||Notification.permission!=='granted')return;
    const now=new Date(),minute=now.getHours()*60+now.getMinutes(),day=[now.getFullYear(),now.getMonth()+1,now.getDate()].join('-');
    const settings=prefs.notifications(),schedule=prefs.read('zikrmateReminderSchedule',null),sent=prefs.read('zikrmateSentWebAlerts',[]);
    function fire(id,title,body,kind,name){if(sent.includes(id))return;sent.push(id);prefs.write('zikrmateSentWebAlerts',sent.slice(-100));
      prefs.notify(title,body,id);
      if(settings.vibrateOnly){navigator.vibrate?.([250,120,250]);return;}
      if(!settings.useAdhanSound||kind==='Early'||kind==='Goal')return;
      const r=prefs.read('zikrmateReciterAudio',null),url=kind==='Jamaat'?(r?.iqamahUrl||''):(name==='Fajr'?(r?.fajrAudioUrl||'azan/Fajarazan.mp3'):(r?.audioUrl||'azan/fullazan.mp3'));
      if(url){const audio=new Audio(url);audio.play().catch(()=>{});}}
    if(!finder&&schedule&&schedule.path===localStorage.getItem('zikrmateSelectedMasjid')){const t=schedule.times||{};
      for(const name of settings.enabledPrayers){const key=name.toLowerCase();for(const [kind,value,enabled] of [['Azan',t['azan'+name],settings.notifyOnAzan],['Jamaat',t[key],settings.notifyOnJamaat]]){
        const target=minutes(value);if(enabled&&target===minute)fire(`${day}:${schedule.id}:${name}:${kind}:${target}`,name+' '+kind,schedule.name+' · '+value,kind,name);}}
      const fajr=minutes(t.azanFajr||t.fajr);if(settings.earlyFajrWarning&&settings.enabledPrayers.includes('Fajr')&&fajr!==null&&minute===fajr-15)
        fire(`${day}:${schedule.id}:Fajr:early:${fajr}`,'Fajr in 15 minutes',schedule.name+' · Fajr is approaching','Early');}
    if(settings.dailyGoal&&minute===1200){const state=prefs.read('zikrMateTasbih:v1',{}),old=prefs.read('zikrHome:zikr',{}),key=[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');
      if(!(state.daily?.[key]||old[key]))fire(day+':goal','Daily zikr reminder','Take a moment for your daily remembrance.','Goal');}
  }
  check();setInterval(check,15000);
})();
