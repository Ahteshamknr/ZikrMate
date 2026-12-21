// Optional browser backup for the existing Rakat tracker records.
(() => {
  'use strict';
  const store=window.ZikrRakat,enabledKey='zikrMateRakatBackupEnabled',baseKey='zikrMateRakatBackupBase';
  const $=id=>document.getElementById(id),read=(k,f)=>{try{return JSON.parse(localStorage.getItem(k))??f;}catch{return f;}};
  const write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch{}};
  let enabled=read(enabledKey,false),busy=false,pending=false,applying=false,timer;
  const message=t=>$('backupStatus').textContent=t;
  function controls(){$('enableBackup').hidden=enabled;$('syncBackup').hidden=!enabled;$('stopBackup').hidden=!enabled;}
  function combine(local,remote,base){const logs={},l=local.logs||{},r=remote.logs||{},b=base?.logs||{};
    for(const date of new Set([...Object.keys(l),...Object.keys(r),...Object.keys(b)])){
      const ls=new Set(l[date]||[]),rs=new Set(r[date]||[]),bs=new Set(b[date]||[]),out=[];
      for(const id of new Set([...ls,...rs,...bs])){const changed=ls.has(id)!==bs.has(id);if(changed?ls.has(id):rs.has(id))out.push(id);}
      if(out.length)logs[date]=out.sort();}
    const settings={...remote.settings,...local.settings};
    for(const k of Object.keys(settings)){if(base?.settings&&local.settings[k]===base.settings[k]&&remote.settings&&k in remote.settings)settings[k]=remote.settings[k];}
    return {logs,settings,updatedAt:Date.now()};}
  async function sync(){if(!enabled)return;if(busy){pending=true;return;}busy=true;message('Syncing backup…');
    try{const s=await window.RakatCircle.getService(),base='https://www.gstatic.com/firebasejs/10.12.0/';
      const [app,fs]=await Promise.all([import(base+'firebase-app.js'),import(base+'firebase-firestore.js')]);
      const instance=app.getApps().find(a=>a.name==='tasbih-web'),doc=fs.doc(fs.getFirestore(instance),'rakat_tracker',s.user.uid),ref=s.db.ref(s.database,'rakat_tracker/'+s.user.uid);
      const results=await Promise.allSettled([fs.getDoc(doc),s.db.get(ref)]);
      if(results.every(x=>x.status==='rejected'))throw Error('Backup unavailable');
      const records=results.map((x,i)=>x.status==='fulfilled'?(i===0?x.value.data():x.value.val()):null).filter(Boolean);
      const remote=records.sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0))[0]||{};
      const merged=combine(store.get(),remote,read(baseKey,null));
      if(!enabled)return;
      applying=true;try{store.replace(merged);}finally{applying=false;}
      const payload={userId:s.user.uid,updatedAt:merged.updatedAt,settings:merged.settings,logs:merged.logs,totalTrackedDays:Object.keys(merged.logs).length};
      const writes=await Promise.allSettled([fs.setDoc(doc,payload,{mergeFields:Object.keys(payload)}),s.db.set(ref,payload)]);
      if(writes.every(x=>x.status==='rejected'))throw Error('Backup unavailable');
      write(baseKey,merged);message(writes.some(x=>x.status==='rejected')?'Backup saved to one service.':'Backup synced.');
    }catch{message('Backup unavailable. Your local tracker remains saved.');}
    finally{busy=false;if(pending){pending=false;schedule();}}}
  function schedule(){if(!enabled)return;clearTimeout(timer);timer=setTimeout(sync,10000);}
  $('enableBackup').onclick=()=>{enabled=true;write(enabledKey,true);controls();sync();};
  $('syncBackup').onclick=sync;$('stopBackup').onclick=()=>{enabled=false;write(enabledKey,false);clearTimeout(timer);controls();message('Automatic backup stopped.');};
  window.addEventListener('rakat:change',()=>{if(applying)return;if(busy)pending=true;else schedule();});
  controls();if(enabled)sync();
})();
