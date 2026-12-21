// Optional Prayer Circle sharing using the same records as the mobile app.
(() => {
  'use strict';
  const $=id=>document.getElementById(id),store=window.ZikrRakat,key='zikrMateRakatCircle:v1';
  const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
  const read=()=>{try{return JSON.parse(localStorage.getItem(key))||{};}catch{return {};}};
  const save=v=>{try{localStorage.setItem(key,JSON.stringify(v));}catch{}};
  let servicePromise,off=null,memberListener=null,svc=null,version=0,queue=Promise.resolve();
  const message=t=>$('circleStatus').textContent=t;
  async function service(){
    if(!servicePromise)servicePromise=(async()=>{
      const base='https://www.gstatic.com/firebasejs/10.12.0/';
      const [app,auth,db]=await Promise.all([import(base+'firebase-app.js'),import(base+'firebase-auth.js'),import(base+'firebase-database.js')]);
      const instance=app.getApps().find(a=>a.name==='tasbih-web')||app.initializeApp({apiKey:'AIzaSyADYURMHZnGC3BQU9XfOq7E11guMIx_3JU',authDomain:'zikrmate-a4546.firebaseapp.com',databaseURL:'https://zikrmate-a4546-default-rtdb.firebaseio.com',projectId:'zikrmate-a4546'},'tasbih-web');
      const a=auth.getAuth(instance);await a.authStateReady();const user=a.currentUser||(await auth.signInAnonymously(a)).user;
      return {db,database:db.getDatabase(instance),user};
    })().catch(e=>{servicePromise=null;throw e;});
    return servicePromise;
  }
  const ref=(s,p)=>s.db.ref(s.database,p);
  function payload(name,uid){const date=store.day(),s=store.stats(date),c=s.categories;
    return {uid,name,date,completedRakats:s.done,totalRakats:s.total,completedFardCount:s.completedPrayers.length,totalFardCount:5,
      fardCompleted:c.Fard.done,fardTotal:c.Fard.total,sunnahCompleted:c.Sunnah.done,sunnahTotal:c.Sunnah.total,
      naflCompleted:c.Nafl.done,naflTotal:c.Nafl.total,witrCompleted:c.Witr.done,witrTotal:c.Witr.total,
      completedPrayers:s.completedPrayers,updatedAt:Date.now()};}
  function publish(){const p=read();if(!svc||!p.active)return;
    const s=svc,active=p.active;queue=queue.then(()=>s.db.set(ref(s,'rakat_circle_members/'+active.id+'/'+s.user.uid),payload(p.name,s.user.uid)))
      .catch(()=>message('Prayer Circle update failed. Try reconnecting.'));}
  function stop(){if(off)off();if(memberListener)memberListener();off=null;memberListener=null;version++;}
  function button(text,fn,cls='secondary'){const b=el('button',text,cls);b.type='button';b.onclick=fn;return b;}
  function render(){
    stop();const p=read(),root=$('circleContent');root.replaceChildren();
    if(p.active&&svc){
      const active=p.active,s=svc,hero=el('div',undefined,'circle-hero');
      const title=el('div');title.append(el('span','Active circle','circle-kicker'),el('h3',active.name));
      hero.append(title,el('span',active.code,'circle-code'));root.append(hero);
      const actions=el('div',undefined,'tool-actions');actions.append(button('Copy code',async()=>{try{await navigator.clipboard.writeText(active.code);message('Code copied.');}catch{message('Invite code: '+active.code);}}),
        button('Leave circle',async()=>{if(!confirm('Leave this Prayer Circle?'))return;try{
          await s.db.remove(ref(s,'rakat_circle_members/'+active.id+'/'+s.user.uid));
          await s.db.runTransaction(ref(s,'rakat_circles/'+active.id+'/memberCount'),v=>Math.max(0,(Number(v)||1)-1));
          save({...p,active:null});message('Left the circle.');render();
        }catch{message('Could not leave the circle. Try again.');}}));root.append(actions);
      const list=el('div',undefined,'circle-members');root.append(el('h3','Members'),list);const run=version;
      memberListener=s.db.onValue(ref(s,'rakat_circle_members/'+active.id),snap=>{
        if(run!==version)return;list.replaceChildren();const members=snap.val()||{};
        for(const [uid,m] of Object.entries(members)){const card=el('div',undefined,'circle-member'),today=m.date===store.day();
          const identity=el('div',undefined,'circle-identity'),avatar=el('span',(m.name||'M').split(/\s+/).slice(0,2).map(w=>w[0]).join('').toUpperCase(),'circle-avatar');
          const detail=el('div');detail.append(el('strong',(m.name||'Member')+(uid===s.user.uid?' · You':'')),el('p',today?`${m.completedRakats||0} / ${m.totalRakats||0} rakats today`:'No progress shared today'));
          identity.append(avatar,detail);card.append(identity);
          if(today){const track=el('div',undefined,'track'),bar=el('i');bar.style.width=Math.min(100,100*(m.completedRakats||0)/(m.totalRakats||1))+'%';track.append(bar);card.append(track);}
          list.append(card);}
      },()=>message('Could not load circle members.'));return;
    }
    if(p.active&&!svc){root.append(button('Reconnect to your circle',open,'primary'));return;}
    const form=el('form',undefined,'circle-form'),fields={},labels={};let createMode=false;
    const modes=el('div',undefined,'circle-modes'),join=button('Join a circle',()=>setMode(false)),create=button('Create a circle',()=>setMode(true));modes.append(join,create);root.append(modes);
    for(const [id,label,placeholder] of [['name','Your display name','Display name'],['circleName','Circle name','Family Salah Circle'],['code','Invite code','Enter invite code']]){
      const l=el('label',label),input=el('input');input.value=id==='name'?(p.name||''):'';input.placeholder=placeholder;input.maxLength=id==='code'?10:60;
      if(id==='code')input.autocapitalize='characters';l.append(input);form.append(l);fields[id]=input;labels[id]=l;
    }
    const actions=el('div',undefined,'tool-actions');
    async function enter(create){
      const name=fields.name.value.trim(),circleName=fields.circleName.value.trim();let code=create?'':fields.code.value.trim().toUpperCase();
      if(!name||create&&!circleName){message('Enter your display name and, when creating, a circle name.');return;}
      if(create&&!code)code=Array.from(crypto.getRandomValues(new Uint8Array(6)),v=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[v%32]).join('');
      if(!/^[A-Z0-9]{4,10}$/.test(code)){message('Use 4–10 letters or numbers for the code.');return;}
      for(const b of actions.children)b.disabled=true;message('Connecting…');
      try{const s=await service();svc=s;let id,record;
        if(create){
          const circle=s.db.push(ref(s,'rakat_circles'));id=circle.key;
          const reservation=await s.db.runTransaction(ref(s,'rakat_circle_codes/'+code),old=>old===null?id:undefined);
          if(!reservation.committed)throw Error('This code is already in use. Choose another.');
          record={id,code,name:circleName,createdBy:s.user.uid,creatorName:name,createdAt:Date.now(),memberCount:1};
          await s.db.set(circle,record);
        }else{
          const codeSnap=await s.db.get(ref(s,'rakat_circle_codes/'+code));id=codeSnap.val();
          if(!id)throw Error('No circle found for that code.');
          const snap=await s.db.get(ref(s,'rakat_circles/'+id));record=snap.val();if(!record)throw Error('This circle is unavailable.');
          const member=await s.db.get(ref(s,'rakat_circle_members/'+id+'/'+s.user.uid));
          if(!member.exists())await s.db.runTransaction(ref(s,'rakat_circles/'+id+'/memberCount'),v=>(Number(v)||0)+1);
        }
        save({name,active:{id,code,name:record.name}});publish();message('Prayer Circle connected.');render();
      }catch(e){message(e.message||'Could not connect to the circle.');}
      finally{for(const b of actions.children)b.disabled=false;}
    }
    const submit=button('Join circle',()=>enter(createMode),'primary');actions.append(submit);form.append(actions);
    function setMode(value){createMode=value;join.setAttribute('aria-pressed',String(!value));create.setAttribute('aria-pressed',String(value));
      labels.circleName.hidden=!value;labels.code.hidden=value;submit.textContent=value?'Create circle':'Join circle';
      fields.code.placeholder='Enter invite code';}
    form.onsubmit=e=>{e.preventDefault();enter(createMode);};root.append(form);setMode(false);
  }
  async function open(){const p=read();if(p.active&&!svc){message('Connecting…');try{svc=await service();publish();message('Connected.');}catch{message('Could not reconnect. Check your connection.');}}render();}
  window.addEventListener('rakat:change',publish);
  window.RakatCircle={open,getService:service};
})();
