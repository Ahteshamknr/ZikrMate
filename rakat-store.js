(() => {
  'use strict';
  const key='zikrMateRakat:v1', defaults={includeNafl:true,includeGhairMuakkadah:true,witrRakats:3};
  const group=(id,title,category,count,note='')=>({id,title,category,count,note});
  function plans(s=defaults) {
    const g=group, S='Sunnah',F='Fard',N='Nafl',W='Witr';
    return [
      {id:'fajr',name:'Fajr',groups:[g('fajr_sunnah_2','Before Fard',S,2,'Muakkadah'),g('fajr_fard_2','Fard',F,2)]},
      {id:'dhuhr',name:'Dhuhr',groups:[g('dhuhr_sunnah_4_before','Before Fard',S,4,'Muakkadah'),g('dhuhr_fard_4','Fard',F,4),g('dhuhr_sunnah_2_after','After Fard',S,2,'Muakkadah'),...(s.includeNafl?[g('dhuhr_nafl_2','Nafl',N,2)]:[])]},
      {id:'asr',name:'Asr',groups:[...(s.includeGhairMuakkadah?[g('asr_sunnah_4','Before Fard',S,4,'Ghair Muakkadah')]:[]),g('asr_fard_4','Fard',F,4)]},
      {id:'maghrib',name:'Maghrib',groups:[g('maghrib_fard_3','Fard',F,3),g('maghrib_sunnah_2','After Fard',S,2,'Muakkadah'),...(s.includeNafl?[g('maghrib_nafl_2','Nafl',N,2)]:[])]},
      {id:'isha',name:'Isha',groups:[...(s.includeGhairMuakkadah?[g('isha_sunnah_4_before','Before Fard',S,4,'Ghair Muakkadah')]:[]),g('isha_fard_4','Fard',F,4),g('isha_sunnah_2_after','After Fard',S,2,'Muakkadah'),...(s.includeNafl?[g('isha_nafl_2_before_witr','Nafl',N,2)]:[]),g('isha_witr','Witr',W,Math.max(1,Math.min(3,Number(s.witrRakats)||3))),...(s.includeNafl?[g('isha_nafl_2_after_witr','Nafl',N,2)]:[])]}
    ];
  }
  const day=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  function shift(date,n){const d=new Date(date+'T12:00:00');d.setDate(d.getDate()+n);return day(d);}
  const readKey=k=>{try{return JSON.parse(localStorage.getItem(k))||null;}catch{return null;}};
  function initial(){
    const old=readKey('zikrHome:salah')||{},logs={};
    for(const [date,names] of Object.entries(old))if(Array.isArray(names))logs[date]=plans().filter(p=>names.includes(p.name)).flatMap(p=>p.groups.filter(g=>g.category==='Fard').map(g=>g.id));
    return {logs,settings:{...defaults},updatedAt:0};
  }
  let state=readKey(key)||initial();state.settings={...defaults,...state.settings};state.logs||={};
  function save(){state.updatedAt=Date.now();try{localStorage.setItem(key,JSON.stringify(state));}catch{};if(typeof window!=='undefined')window.dispatchEvent(new Event('rakat:change'));}
  function stats(date,s=state){const groups=plans(s.settings).flatMap(p=>p.groups),done=new Set(s.logs[date]||[]),categories={};
    for(const category of ['Fard','Sunnah','Nafl','Witr']){const list=groups.filter(g=>g.category===category);categories[category]={total:list.reduce((a,g)=>a+g.count,0),done:list.filter(g=>done.has(g.id)).reduce((a,g)=>a+g.count,0)};}
    return {categories,total:groups.reduce((a,g)=>a+g.count,0),done:groups.filter(g=>done.has(g.id)).reduce((a,g)=>a+g.count,0),completedPrayers:plans(s.settings).filter(p=>p.groups.some(g=>g.category==='Fard'&&done.has(g.id))).map(p=>p.id)};
  }
  function toggle(date,id){const set=new Set(state.logs[date]||[]);set.has(id)?set.delete(id):set.add(id);state.logs[date]=[...set];save();}
  function markFard(date){const set=new Set(state.logs[date]||[]);plans(state.settings).flatMap(p=>p.groups).filter(g=>g.category==='Fard').forEach(g=>set.add(g.id));state.logs[date]=[...set];save();}
  function clear(date){delete state.logs[date];save();}
  function settings(next){state.settings={...state.settings,...next};save();}
  function replace(next){if(!next||typeof next.logs!=='object'||!next.settings)return;state={logs:next.logs,settings:{...defaults,...next.settings},updatedAt:Number(next.updatedAt)||0};try{localStorage.setItem(key,JSON.stringify(state));}catch{};if(typeof window!=='undefined')window.dispatchEvent(new Event('rakat:change'));}
  const api={plans,day,shift,stats,toggle,markFard,clear,settings,replace,get:()=>state};
  if(typeof window!=='undefined')window.addEventListener('storage',e=>{if(e.key===key){const next=readKey(key);if(next)replace(next);}});
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else window.ZikrRakat=api;
})();
