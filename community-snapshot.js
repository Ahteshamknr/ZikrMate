// Keep the displayed monthly rankings across reloads for one hour.
(() => {
  'use strict';
  const hour=60*60*1000, pending=new Map();
  function read(key){try{return JSON.parse(localStorage.getItem(key))||null;}catch{return null;}}
  function write(key,value){try{localStorage.setItem(key,JSON.stringify(value));}catch{}}
  async function rankings(month,load){
    const key='zikrMateRankings:v1:'+month;
    if(pending.has(key))return pending.get(key);
    const run=async()=>{
      const cached=read(key),now=Date.now(),age=now-Number(cached?.attemptedAt||0);
      if(cached&&age>=0&&age<hour)return cached;
      const entry={attemptedAt:now,updatedAt:cached?.updatedAt||0,users:cached?.users||null,failed:false};
      write(key,entry);
      try{entry.users=await load();entry.updatedAt=Date.now();}
      catch{entry.failed=true;}
      write(key,entry);return entry;
    };
    const task=(typeof navigator!=='undefined'&&navigator.locks?.request
      ?navigator.locks.request(key,run):run()).finally(()=>pending.delete(key));
    pending.set(key,task);return task;
  }
  const api={rankings,hour};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else window.ZikrCommunitySnapshot=api;
})();
