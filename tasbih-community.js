// Optional community features. Connect only after the visitor chooses to participate.
(() => {
  "use strict";
  const ui=window.TasbihUI||{}, store=window.ZikrTasbih;
  const {open,element,action,paragraph,row,confirmAction,body}=ui;
  const key="zikrMateTasbihCommunity";
  const read=()=>{try{return JSON.parse(localStorage.getItem(key))||{};}catch{return {};}};
  const save=s=>{try{localStorage.setItem(key,JSON.stringify(s));}catch{}};
  let servicePromise, unsubscribe=[], pending=null, syncTimer, connectedUser;
  let groupSyncQueue=Promise.resolve();
  let watchers=[], goalData, globalCounts={}, myContributions={};
  let scoreQueue=Promise.resolve(), inviteCode="", panelVersion=0;
  function cleanup(){panelVersion++;for(const off of unsubscribe)off();unsubscribe=[];}
  window.addEventListener("tasbih:panel",cleanup);
  document.getElementById("tasDialog")?.addEventListener("close",cleanup);
  function syncError(message) {
    const status=document.getElementById("counterStatus");
    if(status)status.textContent=message;
    window.dispatchEvent(new CustomEvent("tasbih:sync-error",{detail:message}));
  }
  async function service() {
    if(!servicePromise)servicePromise=(async()=>{
      const base="https://www.gstatic.com/firebasejs/10.12.0/";
      const [app,auth,db]=await Promise.all([
        import(base+"firebase-app.js"),import(base+"firebase-auth.js"),import(base+"firebase-database.js")
      ]);
      const instance=app.initializeApp({apiKey:"AIzaSyADYURMHZnGC3BQU9XfOq7E11guMIx_3JU",
        authDomain:"zikrmate-a4546.firebaseapp.com",
        databaseURL:"https://zikrmate-a4546-default-rtdb.firebaseio.com",projectId:"zikrmate-a4546"},"tasbih-web");
      const authInstance=auth.getAuth(instance);
      await authInstance.authStateReady();
      return {auth,db,authInstance,database:db.getDatabase(instance)};
    })().catch(e=>{servicePromise=null;throw e;});
    return servicePromise;
  }
  async function connect() {
    const s=await service();
    connectedUser=s.authInstance.currentUser || (await s.auth.signInAnonymously(s.authInstance)).user;
    const prefs=read();prefs.connected=true;save(prefs);
    if(window.TasbihUI)watchCommunity(s);
    return s;
  }
  const ref=(s,path)=>s.db.ref(s.database,path);
  function status(text){const p=paragraph(text);p.setAttribute("role","status");return p;}
  function failure(el){el.textContent="The community request could not be completed. Your local counter is still available.";}
  function connectPanel(back) {
    paragraph("Connect this browser to ZikrMate community to join groups and appear on the leaderboard. Completed cycles can contribute to global totals.");
    const button=action("Connect community",async()=>{
      button.disabled=true;button.textContent="Connecting…";
      const msg=status("Connecting…");
      try {await connect();back();}catch{failure(msg);button.disabled=false;button.textContent="Try again";}
    },"primary");
    row().append(button);
  }
  async function existing() {
    if(!read().connected)return null;
    const s=await service();
    connectedUser=s.authInstance.currentUser;
    return connectedUser?s:null;
  }
  function publishScore(s) {
    const task=async()=>{
      const prefs=read(),p=prefs.profile,uid=connectedUser?.uid;
      if(!p || !uid)return;
      const month=store.day().slice(0,7).replace("-","_"), syncKey=uid+"_"+month;
      const publish=async()=>{
        const latest=read(),baseline=Number(latest.scoreSynced?.[syncKey]||0);
        const local=store.monthCycles(),delta=Math.max(0,local-baseline);
        const result=await s.db.runTransaction(ref(s,"monthly_leaderboards/"+month+"/"+uid),old=>({
          ...(old||{}),name:p.name,city:p.city,state:p.state,country:p.country,
          score:(Number(old?.score)||0)+delta,streak:store.streak()
        }));
        if(!result.committed)throw Error("Ranking update was not committed.");
        const saved=read();saved.scoreSynced={...(saved.scoreSynced||{}),[syncKey]:Math.max(local,baseline)};save(saved);
      };
      if(navigator.locks?.request)await navigator.locks.request("zikrMateScoreSync",publish);
      else await publish();
    };
    const result=scoreQueue.then(task);
    scoreQueue=result.catch(()=>{});
    return result;
  }
  function flushGroup() {
    clearTimeout(syncTimer);
    const batch=pending;pending=null;
    if(!batch)return groupSyncQueue;
    const task=async()=>{
      const s=await existing();
      if(!s || connectedUser?.uid!==batch.uid)throw Error("Group account changed.");
      await contribute(s,batch.id,batch.amount);
    };
    const result=groupSyncQueue.then(task);
    groupSyncQueue=result.catch(()=>{syncError("Group sync failed. Reconnect in Group.");});
    return result;
  }
  document.addEventListener?.("visibilitychange",()=>{
    if(document.visibilityState==="hidden")flushGroup().catch(()=>{});
  });
  window.addEventListener("pagehide",()=>{flushGroup().catch(()=>{});});
  async function onTap(complete) {
    const prefs=read();
    const session={...store.current()};
    if(!prefs.connected)return;
    if(prefs.group && prefs.autoSync && !connectedUser) {
      try {await existing();}catch{syncError("Group sync is unavailable.");}
    }
    if(prefs.group && prefs.autoSync && connectedUser) {
      if(pending && (pending.id!==prefs.group || pending.uid!==connectedUser.uid))flushGroup().catch(()=>{});
      if(!pending)pending={id:prefs.group,uid:connectedUser.uid,amount:0};
      pending.amount++;
      clearTimeout(syncTimer);
      syncTimer=setTimeout(()=>flushGroup().catch(()=>{}),1100);
    }
    if(!complete)return;
    try {
      const s=await existing();if(!s)return;
      const name=session.name;
      const tasks=[publishScore(s)];
      if(connectedUser && store.presets.some(p=>p[0]===name)) {
        const updates={};
        updates["global_stats/predefined_counts/"+name]=s.db.increment(1);
        updates["user_contributions/"+connectedUser.uid+"/"+name]=s.db.increment(session.target||33);
        tasks.push(s.db.update(ref(s,""),updates));
      }
      const results=await Promise.allSettled(tasks);
      if(results.some(r=>r.status==="rejected"))syncError("Some community totals could not be updated.");
    }catch {syncError("Community totals could not be updated.");}
  }
  function profileForm(after) {
    open("Community profile","Leaderboard");
    const p=read().profile||{}, form=element("form"), fields={};
    for(const [name,label,max] of [["name","Display name",40],["city","City",60],["state","State",60],["country","Country",60]]) {
      const l=element("label",label),i=element("input");i.value=p[name]||"";i.maxLength=max;i.required=true;l.append(i);form.append(l);fields[name]=i;
    }
    const submit=element("button","Save and publish profile","dialog-action primary");submit.type="submit";form.append(submit);
    paragraph("Your display name and any location details you enter will appear on the monthly leaderboard.");
    body.append(form);
    form.onsubmit=async e=>{
      e.preventDefault();const profile=Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,v.value.trim()]));
      if(!profile.name)return;
      const msg=status("Saving…");
      try {
        const s=await existing();if(!s)throw Error();
        await s.db.set(ref(s,"user_profiles/"+connectedUser.uid),profile);
        const prefs=read();prefs.profile=profile;save(prefs);
        await publishScore(s);after();
        watchCommunity(s);
      }catch{failure(msg);}
    };
  }
  function tabs(selected,change) {
    const bar=element("div","","community-tabs");
    for(const [key,label] of [["rankings","Rankings"],["global","Global Stats"]])
      bar.append(action(label,()=>change(key),key===selected?"selected":""));
    body.append(bar);
  }
  const reducedMotion=()=>window.matchMedia?.("(prefers-reduced-motion: reduce)").matches||false;
  function animateCount(node,from,to,suffix="") {
    const format=n=>Math.round(n).toLocaleString()+suffix;
    node.textContent=format(to);
    if(reducedMotion()||typeof requestAnimationFrame!=="function"||from===to)return;
    let start;
    function frame(now){
      if(!node.isConnected)return;
      if(start===undefined)start=now;
      const t=Math.min(1,(now-start)/700),ease=1-Math.pow(1-t,3);
      node.textContent=format(from+(to-from)*ease);
      if(t<1)requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }
  function motionProgress(fill,previous,percent) {
    fill.style.width=percent+"%";
    fill.style.setProperty("--progress-from",Math.max(0,previous)/100);
    fill.style.setProperty("--progress-to",Math.max(0,percent)/100);
    fill.style.setProperty("--progress-start-ratio",percent>0?Math.max(0,previous)/percent:0);
    fill.className="community-progress-fill";
  }
  function renderGlobal(s) {
    const goal=element("div","","community-card goal-card"),list=element("div","","global-list");
    body.append(goal,element("p","Worldwide recital count","section-label"),list);
    let counts={},data,previousCounts={},previousPercent=0;
    function refresh() {
      list.replaceChildren();
    for(const [index,[name,ar,target]] of store.presets.entries()) {
        const r=element("div","","global-row"),d=element("div",name);r.style.setProperty("--item-index",Math.min(index,10));
        const total=(Number(counts[name])||0)*target,number=element("strong");
        d.append(element("small",ar));r.append(d,number);list.append(r);
        animateCount(number,previousCounts[name]??0,total);previousCounts[name]=total;
      }
      goal.replaceChildren();
      if(!data || !data.targetName){goal.append(element("p","No active community milestone."));return;}
      const preset=store.presets.find(p=>p[0]===data.targetName),target=Math.max(1,Number(data.milestone)||1000);
      const count=(Number(counts[data.targetName])||0)*(preset?.[2]||33),pct=Math.min(100,count/target*100),done=pct>=100;
      goal.classList.toggle("goal-done",done);
      const meter=element("div","","goal-meter");meter.style.setProperty("--goal-percent",pct+"%");
      meter.append(element("strong",Math.floor(pct)+"%","goal-percent"));
      goal.append(element("small",done?"Milestone completed":data.title||"Community Milestone","section-label"),
        element("h3",data.targetName),meter,
        element("p",count.toLocaleString()+" / "+target.toLocaleString()));
      const track=element("div","","group-progress"),fill=element("i");motionProgress(fill,previousPercent,pct);previousPercent=pct;track.append(fill);goal.append(track);
      const share=action("Share",async()=>{
        const text=done?"Alhamdulillah! ZikrMate community reached "+target.toLocaleString()+" "+data.targetName+"!":
          "Masha-Allah! We are "+Math.floor(pct)+"% towards our goal of "+target.toLocaleString()+" "+data.targetName+" on ZikrMate!";
        try{if(navigator.share)await navigator.share({text});else await navigator.clipboard.writeText(text);}catch{}
      });
      const r=element("div","","action-row");r.append(share);goal.append(r);
    }
    unsubscribe.push(s.db.onValue(ref(s,"global_stats/predefined_counts"),snap=>{counts=snap.val()||{};refresh();},
      ()=>list.replaceChildren(element("p","Global stats unavailable."))));
    unsubscribe.push(s.db.onValue(ref(s,"community_goal"),snap=>{data=snap.val();refresh();},
      ()=>goal.replaceChildren(element("p","Community milestone unavailable."))));
  }
  async function leaderboard(tab="rankings") {
    if(typeof tab!=="string")tab="rankings";
    const monthName=new Intl.DateTimeFormat("en",{month:"long"}).format(new Date());
    open(tab==="global"?"Global Impact":monthName+" Rankings","Community");
    const version=panelVersion;
    const s=await existing().catch(()=>null);
    if(version!==panelVersion)return;
    if(!s){
      paragraph("Join the Global Leaderboard to see rankings and worldwide recital counts.");
      connectPanel(()=>leaderboard());
      return;
    }
    const profile=read().profile;
    if(!profile) {
      paragraph("Complete your profile to join the global ranking.");
      row().append(action("Join leaderboard",()=>profileForm(()=>leaderboard()),"primary"));
      return;
    }
    const badge=element("button","","profile-badge");
    badge.append(element("span",profile.name.charAt(0).toUpperCase(),"profile-initial"));
    const detail=element("span",profile.name);detail.append(element("small",[profile.city,profile.country].filter(Boolean).join(", ")));
    badge.append(detail,element("span","Edit"));badge.onclick=()=>profileForm(()=>leaderboard(tab));body.append(badge);
    const account=element("button",connectedUser?.isAnonymous?"Anonymous account":"Linked account","session-action");
    account.onclick=()=>accountPanel(s,tab);body.append(account);
    tabs(tab,leaderboard);
    if(tab==="global"){renderGlobal(s);return;}
    const list=element("div","","ranking-results");body.append(list);
    async function refreshRankings() {
      if(!list.isConnected)return;
      try {
      const month=store.day().slice(0,7).replace("-","_");
      const snapshot=await window.ZikrCommunitySnapshot.rankings(month,async()=>{
        const snap=await s.db.get(s.db.query(ref(s,"monthly_leaderboards/"+month),s.db.orderByChild("score"),s.db.limitToLast(50)));
        const users=[];snap.forEach(c=>{const u=c.val()||{};users.push({id:c.key,name:u.name,city:u.city,country:u.country,streak:u.streak,score:u.score});});
        return users.reverse();
      });
      if(!list.isConnected)return;
      list.replaceChildren();
      const users=snapshot.users||[];
      const next=snapshot.attemptedAt+window.ZikrCommunitySnapshot.hour;
      const stamp=snapshot.updatedAt?new Date(snapshot.updatedAt).toLocaleTimeString([],{hour:"numeric",minute:"2-digit"}):null;
      list.append(element("p",stamp?"Rankings updated at "+stamp+" · refresh hourly":"Rankings refresh hourly","ranking-updated"));
      if(snapshot.failed)list.append(element("p",stamp?"Showing saved rankings. The next update is due in an hour.":"Rankings unavailable. The next attempt is due in an hour.","ranking-updated"));
      if(!snapshot.failed&&!snapshot.users)list.append(element("p","Rankings are being updated in another tab.","ranking-updated"));
      if(snapshot.users&&!users.length)list.append(element("p","No rankings published this month yet."));
      if(users.length>=3) {
        const podium=element("div","","rank-podium");
        for(const i of [1,0,2]) {
          const u=users[i],p=element("div","","podium-place rank-"+(i+1));
          p.style.setProperty("--item-index",i);const score=element("small");p.append(element("b",["🥇","🥈","🥉"][i]),element("strong",u.name||"Member"),score);
          podium.append(p);
          animateCount(score,0,Number(u.score)||0," cycles");
        }
        list.append(podium);
      }
      users.forEach((u,i)=>{
        if(users.length>=3 && i<3)return;
        const r=element("div","","history-row"+(u.id===connectedUser?.uid?" own-row":"")),d=element("div","#"+(i+1)+"  "+(u.name||"Member")+(u.id===connectedUser?.uid?" · You":""));
        d.append(element("small",[u.city,u.country,"Streak "+(u.streak||0)].filter(Boolean).join(" · ")));
        r.style.setProperty("--item-index",Math.min(i,10));const score=element("strong");r.append(d,score);list.append(r);
        animateCount(score,0,Number(u.score)||0);
      });
      const timer=setTimeout(refreshRankings,Math.max(1000,next-Date.now()+50));unsubscribe.push(()=>clearTimeout(timer));
      }catch{failure(list);}
    }
    await refreshRankings();
  }
  function accountPanel(s,tab) {
    open("Account","Community");
    paragraph(connectedUser?.isAnonymous?"Your current account is anonymous.":"Your account is linked.");
    if(!connectedUser?.isAnonymous)row().append(action("Sign out",()=>confirmAction("Sign out?","Your local counter remains on this browser.","Sign out",async()=>{
      await flushGroup();
      await s.auth.signOut(s.authInstance);stopWatching();if(groupBadgeOff)groupBadgeOff();connectedUser=null;const p=read();delete p.connected;delete p.profile;delete p.group;p.autoSync=false;save(p);
    }),"danger"));
    row().append(action("Back to leaderboard",()=>leaderboard(tab)));
  }
  async function contribute(s,id,amount) {
    if(!connectedUser || !Number.isSafeInteger(amount) || amount<1 || amount>100000)throw Error();
    const member="zikr_challenge_members/"+id+"/"+connectedUser.uid;
    const updates={};
    updates["zikr_challenges/"+id+"/totalCount"]=s.db.increment(amount);
    updates[member+"/count"]=s.db.increment(amount);
    updates[member+"/lastUpdated"]=Date.now();
    await s.db.update(ref(s,""),updates);
  }
  function inputField(parent,label,placeholder,type="text",value="") {
    const l=element("label",label),i=element("input");i.type=type;i.placeholder=placeholder;i.value=value;l.append(i);parent.append(l);return i;
  }
  async function group() {
    open("Group Zikr Challenges","Community");
    const version=panelVersion;
    paragraph("Private family & friends targets via live code.");
    const s=await existing().catch(()=>null);
    if(version!==panelVersion)return;
    if(!s){connectPanel(group);return;}
    const prefs=read();
    if(prefs.group){
      if(inviteCode)paragraph("You already have a group. Leave it before joining the shared challenge.");
      await activeGroup(s,prefs.group);return;
    }
    groupForm(s,!inviteCode);
  }
  function groupForm(s,creating) {
    open("Group Zikr Challenges","Community");
    paragraph("Private family & friends targets via live code.");
    const tabs=element("div","","community-tabs");
    tabs.append(action("Create",()=>groupForm(s,true),creating?"selected":""),action("Join with Code",()=>groupForm(s,false),!creating?"selected":""));
    body.append(tabs);
    const form=element("form"),prefs=read();
    const name=inputField(form,"Member name","Your name","text",prefs.profile?.name||prefs.memberName||"Member");name.maxLength=40;
    let title,zikr,target,code;
    if(creating) {
      title=inputField(form,"Challenge title","Zikr challenge","text","Durood Shareef Circle");title.maxLength=80;
      zikr=inputField(form,"Zikr phrase (Arabic or English)","SubhanAllah","text","صلى الله عليه وسلم");zikr.maxLength=160;
      target=inputField(form,"Target","100000","number","100000");target.min="10";target.max="100000000";
      code=inputField(form,"Custom code (optional)","4–10 letters or numbers");
    } else code=inputField(form,"Challenge code","Enter code","text",inviteCode);
    code.maxLength=10;
    const submit=element("button",creating?"Create":"Join","dialog-action primary");submit.type="submit";form.append(submit);
    const msg=element("p","","dialog-error");form.append(msg);body.append(form);
    form.onsubmit=async e=>{
      e.preventDefault();submit.disabled=true;msg.textContent="Working…";
      try {
        const uid=connectedUser.uid, clean=name.value.trim()||"Member";
        let id;
        if(creating) {
          const t=Number(target.value),ttl=title.value.trim();
          if(ttl.length<2 || !Number.isSafeInteger(t) || t<10 || t>100000000)throw Error("Enter a title and valid target.");
          let c=code.value.trim().toUpperCase();
          if(c && !/^[A-Z0-9]{4,10}$/.test(c))throw Error("Use 4–10 letters or numbers for the code.");
          if(!c)c="Z"+Math.random().toString(36).slice(2,7).toUpperCase().padEnd(5,"X");
          const reservation=await s.db.runTransaction(ref(s,"zikr_challenge_codes/"+c),v=>v===null?s.db.push(ref(s,"zikr_challenges")).key:undefined);
          if(!reservation.committed)throw Error("That code is already in use.");
          id=reservation.snapshot.val();
          const now=Date.now(),updates={};
          updates["zikr_challenges/"+id]={id,code:c,title:ttl,zikrText:zikr.value.trim(),targetCount:t,totalCount:0,memberCount:1,createdBy:uid,creatorName:clean,createdAt:now};
          updates["zikr_challenge_members/"+id+"/"+uid]={uid,name:clean,count:0,lastUpdated:now};
          await s.db.update(ref(s,""),updates);
        } else {
          const c=code.value.trim().toUpperCase();
          if(!/^[A-Z0-9]{4,10}$/.test(c))throw Error("Enter a valid challenge code.");
          id=(await s.db.get(ref(s,"zikr_challenge_codes/"+c))).val();
          if(!id) {
            const matches=await s.db.get(s.db.query(ref(s,"zikr_challenges"),s.db.orderByChild("code"),s.db.equalTo(c)));
            matches.forEach(child=>{if(!id)id=child.key;});
          }
          if(!id || !(await s.db.get(ref(s,"zikr_challenges/"+id))).exists())throw Error("Challenge not found.");
          const member=ref(s,"zikr_challenge_members/"+id+"/"+uid);
          const old=await s.db.get(member);
          if(!old.exists()) {
            await s.db.set(member,{uid,name:clean,count:0,lastUpdated:Date.now()});
            await s.db.runTransaction(ref(s,"zikr_challenges/"+id+"/memberCount"),v=>(Number(v)||0)+1);
          } else await s.db.update(member,{name:clean});
        }
        const next=read();next.group=id;next.memberName=clean;save(next);inviteCode="";watchGroupBadge(s);group();
      } catch(err){msg.textContent=err.message && !/permission|network|firebase/i.test(err.message)?err.message:"Could not complete the request. Try again.";submit.disabled=false;}
    };
  }
  async function activeGroup(s,id) {
    const card=element("div","","community-card group-card"),members=element("div");body.append(card);
    const controls=element("div");controls.hidden=true;
    const cRef=ref(s,"zikr_challenges/"+id),mRef=ref(s,"zikr_challenge_members/"+id);
    let challenge,previousPercent=0;
    const deleteRow=element("div","","action-row");
    const off1=s.db.onValue(cRef,snap=>{
      challenge=snap.val();card.replaceChildren();controls.hidden=!challenge;
      if(!challenge){
        card.append(element("p","This challenge is no longer available."),action("Remove from this browser",()=>{
          const p=read();delete p.group;p.autoSync=false;save(p);watchGroupBadge(s);group();
        }));return;
      }
      const heading=element("div","","group-card-heading"),title=element("div");
      title.append(element("h3",challenge.title),element("p",challenge.zikrText||"","group-phrase"));
      heading.append(title,element("span",challenge.code,"code-badge"));card.append(heading);
      const pct=Math.min(100,(challenge.totalCount||0)/(challenge.targetCount||1)*100);
      const bar=element("div","","group-progress"),fill=element("i");motionProgress(fill,previousPercent,pct);previousPercent=pct;bar.append(fill);
      card.append(element("strong",(challenge.totalCount||0).toLocaleString()+" / "+challenge.targetCount.toLocaleString()+" ("+Math.floor(pct)+"%)","group-total"),bar);
      const share=element("div","","action-row");
      share.append(element("small",(challenge.memberCount||1)+" members","section-label"),
        action("Copy code",async()=>{
          try{await navigator.clipboard.writeText(challenge.code);status("Challenge code copied.");}
          catch{status("Copy unavailable. Code: "+challenge.code);}
        }),
        action("Share",async()=>{
          const url=new URL("tasbih.html",location.href);url.searchParams.set("join",challenge.code);
          const text='Join our ZikrMate Group Challenge: "'+challenge.title+'"\nTarget: '+challenge.targetCount.toLocaleString()+'\nCode: '+challenge.code+'\n'+url.href;
          try{if(navigator.share)await navigator.share({text});else await navigator.clipboard.writeText(text);}catch{}
        }));
      card.append(share);
      deleteRow.replaceChildren();
      if(challenge.createdBy===connectedUser.uid)deleteRow.append(action("Delete challenge",()=>confirmAction("Delete challenge?","This removes the group and its members for everyone.","Delete",async()=>{
        await flushGroup();
        await s.db.update(ref(s,""),{["zikr_challenges/"+id]:null,["zikr_challenge_members/"+id]:null,["zikr_challenge_codes/"+challenge.code]:null});
        const p=read();delete p.group;p.autoSync=false;save(p);watchGroupBadge(s);
      }),"danger"));
    },()=>{controls.hidden=true;card.replaceChildren(element("p","Could not load this challenge."),action("Retry",group));});
    controls.append(element("p","Contribute now","section-label"));
    const quick=element("div","","action-row");
    for(const amount of [1,33,100])quick.append(action("+"+amount,async()=>{
      const msg=status("Adding…");
      try{await contribute(s,id,amount);msg.textContent="Added +"+amount+" to the challenge.";}
      catch{failure(msg);}
    },"primary"));
    controls.append(quick);
    const sendRow=element("div","","action-row");
    if(store.current().count>0)sendRow.append(action("Send current counter (+"+store.current().count+")",async()=>{
      const msg=status("Adding…");
      try{await contribute(s,id,store.current().count);msg.textContent="Current count added.";}catch{failure(msg);}
    }));
    controls.append(sendRow);
    const off2=s.db.onValue(mRef,snap=>{
      members.replaceChildren(element("p","Contributions","section-label"));
      const list=[];snap.forEach(c=>{list.push(c.val());});list.sort((a,b)=>b.count-a.count);
      list.slice(0,25).forEach((m,i)=>{
        const r=element("div","","history-row"+(m.uid===connectedUser?.uid?" own-row":""));
        r.append(element("span","#"+(i+1)+"  "+(m.name||"Member")+(m.uid===connectedUser?.uid?" (You)":"")),element("strong",Number(m.count||0).toLocaleString()));members.append(r);
      });
    },()=>{});
    unsubscribe.push(off1,off2);
    const label=element("label"),check=element("input");check.type="checkbox";check.checked=Boolean(read().autoSync);
    check.onchange=()=>{const p=read();p.autoSync=check.checked;save(p);if(!check.checked)flushGroup().catch(()=>{});};
    label.className="switch-row";label.append(check,document.createTextNode(" Auto-sync Tasbih taps · Adds each tap to this group live"));controls.append(label,members);
    const leaveRow=element("div","","action-row");
    leaveRow.append(action("Leave challenge",()=>confirmAction("Leave group?","Remove your membership from this challenge?","Leave",async()=>{
      await flushGroup();
      await s.db.remove(ref(s,"zikr_challenge_members/"+id+"/"+connectedUser.uid));
      await s.db.runTransaction(ref(s,"zikr_challenges/"+id+"/memberCount"),v=>Math.max(0,(Number(v)||1)-1));
      const p=read();delete p.group;p.autoSync=false;save(p);watchGroupBadge(s);
    }),"danger"));
    controls.append(leaveRow,deleteRow);body.append(controls);
  }
  function selectorProgress() {
    const label=element("label"),check=element("input");check.type="checkbox";check.checked=Boolean(read().showGlobal);
    label.append(check,document.createTextNode(" Show global progress"));body.append(label);
    const output=element("p","","section-label");body.append(output);
    let off;
    async function refresh() {
      if(off){off();off=null;}output.textContent="";
      const p=read();p.showGlobal=check.checked;save(p);
      if(!check.checked)return;
      output.textContent="Loading global progress…";
      try {
        const s=await service();
        if(!check.isConnected || !check.checked)return;
        off=s.db.onValue(ref(s,"global_stats/predefined_counts"),snap=>{
          const count=Number(snap.val()?.[store.current().name]||0);
          output.textContent="Global completed cycles for current dhikr · "+count.toLocaleString();
        },()=>{output.textContent="Global progress unavailable.";});
        unsubscribe.push(()=>off?.());
      }catch{output.textContent="Global progress unavailable.";}
    }
    check.onchange=refresh;if(check.checked)refresh();
  }
  function stopWatching(){for(const off of watchers)off();watchers=[];}
  function watchCommunity(s) {
    if(!window.TasbihUI || !connectedUser)return;
    stopWatching();
    watchers.push(s.db.onValue(ref(s,"community_goal"),snap=>{goalData=snap.val();maybeGoal(s);},()=>{}));
    watchers.push(s.db.onValue(ref(s,"global_stats/predefined_counts"),snap=>{globalCounts=snap.val()||{};maybeGoal(s);},()=>{}));
    watchers.push(s.db.onValue(ref(s,"user_contributions/"+connectedUser.uid),snap=>{myContributions=snap.val()||{};maybeGoal(s);},()=>{}));
    watchGroupBadge(s);
  }
  let groupBadgeOff;
  function watchGroupBadge(s) {
    if(groupBadgeOff){groupBadgeOff();groupBadgeOff=null;}
    const chip=document.querySelector("#groupBtn span"),id=read().group;
    if(chip && !id)chip.textContent="Group";
    if(!chip || !id)return;
    groupBadgeOff=s.db.onValue(ref(s,"zikr_challenges/"+id),snap=>{
      const g=snap.val();
      chip.textContent=g?"Group "+Math.min(100,Math.floor((g.totalCount||0)/Math.max(1,g.targetCount||1)*100))+"%":"Group";
    },()=>{chip.textContent="Group";});
  }
  function maybeGoal(s) {
    const dialog=document.getElementById("tasDialog"),prefs=read();
    if(!dialog || dialog.open || !prefs.profile || !goalData?.targetName)return;
    const name=goalData.targetName,target=Number(goalData.milestone)||1000;
    const unit=store.presets.find(p=>p[0]===name)?.[2]||33;
    if(target<=0 || (Number(globalCounts[name])||0)*unit<target)return;
    const goalId=name+"_"+target;
    if(prefs.lastSeenGoal===goalId)return;
    prefs.lastSeenGoal=goalId;save(prefs);
    open("Masha-Allah","Community milestone");
    const card=element("div","","goal-celebration");
    card.append(element("div","✦","celebration-icon"),element("h3","MASHA-ALLAH"),
      element("p","The community reached "+target.toLocaleString()+" "+name+"!"));
    const mine=Number(myContributions[name])||0;
    if(mine>0)card.append(element("p","Your contribution · "+mine.toLocaleString()+" · "+(mine/target*100).toFixed(2)+"% of the goal"));
    const count=element("small",(Number(goalData.ameenCount)||0).toLocaleString()+" said Alhamdulillah");
    card.append(count,action("ALHAMDULILLAH",async()=>{
      try{await s.db.runTransaction(ref(s,"community_goal/ameenCount"),v=>(Number(v)||0)+1);window.TasbihUI.close();}
      catch{count.textContent="Could not update the community count.";}
    },"primary"));
    body.append(card);
  }
  document.getElementById("tasDialog")?.addEventListener("close",()=>{
    if(servicePromise && read().connected)servicePromise.then(maybeGoal).catch(()=>{});
  });
  if(window.TasbihUI && read().connected)existing().then(s=>{if(s)watchCommunity(s);}).catch(()=>{});
  window.TasbihCommunity={leaderboard,group,onTap,selectorProgress};
  if(window.TasbihUI) {
    const params=new URLSearchParams(location.search);
    const code=(params.get("join")||"").trim().toUpperCase();
    if(/^[A-Z0-9]{4,10}$/.test(code))inviteCode=code;
    if(inviteCode || params.get("panel")==="group")group();
    else if(params.get("panel")==="rankings")leaderboard();
    else if(params.get("panel")==="global")leaderboard("global");
  }
})();
