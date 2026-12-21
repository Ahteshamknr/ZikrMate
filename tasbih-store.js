// Shared browser state for the home screen and Tasbih page.
(() => {
  "use strict";
  const key = "zikrMateTasbih:v1";
  const presets = [
    ["SubhanAllah","سُبْحَانَ ٱللَّٰهِ",33],
    ["Alhamdulillah","ٱلْحَمْدُ لِلَّٰهِ",33],
    ["Allahu Akbar","ٱللَّٰهُ أَكْبَرُ",33],
    ["SubhanAllahi wa bihamdihi","سُبْحَانَ ٱللَّٰهِ وَبِحَمْدِهِ",100],
    ["Astaghfirullah","أَسْتَغْفِرُ ٱللَّٰهَ",100],
    ["La ilaha illallah","لَا إِلَٰهَ إِلَّا ٱللَّٰهُ",100],
    ["Durood Ibrahim","اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ",10],
    ["Durood 100","اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ",100],
    ["Durood 313","اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ",313],
    ["Hasbunallah","حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ",100],
    ["La hawla wala quwwata","لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِٱللَّٰهِ",100]
  ];
  const day = (d = new Date()) => [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");
  const month = () => day().slice(0,7);
  const ordinal = s => Date.parse(s + "T00:00:00Z") / 86400000;
  function ramadan() {
    try {
      const parts=new Intl.DateTimeFormat("en-u-ca-islamic-umalqura",{month:"numeric"}).formatToParts(new Date());
      return Number(parts.find(p=>p.type==="month")?.value)===9;
    } catch {return false;}
  }
  function initial() {
    let old = {};
    try { old=JSON.parse(localStorage.getItem("zikrHome:zikr"))||{}; } catch {}
    const dates=Object.keys(old).filter(d=>/^\d{4}-\d{2}-\d{2}$/.test(d) && Number(old[d])>0).sort();
    const lastDay=dates.at(-1)||"";
    let streak=lastDay?1:0;
    for(let i=dates.length-1;i>0 && ordinal(dates[i])-ordinal(dates[i-1])===1;i--)streak++;
    return {active:"SubhanAllah",sessions:[{name:"SubhanAllah",target:33,count:0,custom:false}],
      cycles:0,history:[],monthly:{},daily:old,streak,lastDay,graceMonth:month(),graceUsed:0,
      graceTotal:2+(ramadan()?1:0),earnedGrace:0,vibrate:true,amoled:false};
  }
  function read() {
    try { const saved=JSON.parse(localStorage.getItem(key)); if(saved && Array.isArray(saved.sessions) && saved.sessions.length) return saved; } catch {}
    return initial();
  }
  let state=read();
  function refreshGrace() {
    state.earnedGrace=Number(state.earnedGrace)||0;
    if(state.graceMonth!==month()) {
      const cycleDay=state.streak?((state.streak-1)%30)+1:0;
      state.graceMonth=month();state.graceUsed=0;
      state.graceTotal=2+(cycleDay===30?1:0)+(ramadan()?1:0)+state.earnedGrace;
    }
    if(!Number.isFinite(state.graceTotal))state.graceTotal=2+(ramadan()?1:0)+state.earnedGrace;
  }
  refreshGrace();
  if(!state.monthly) {
    state.monthly={};
    for(const h of state.history||[]) {const m=day(new Date(h.time)).slice(0,7);state.monthly[m]=(state.monthly[m]||0)+1;}
  }
  const current = () => state.sessions.find(s=>s.name===state.active)||state.sessions[0];
  function save(reason) {
    try { localStorage.setItem(key,JSON.stringify(state)); } catch {}
    window.dispatchEvent(new CustomEvent("tasbih:change",{detail:{reason}}));
  }
  function updateStreak() {
    const today=day();
    refreshGrace();
    if(state.lastDay===today) return;
    const diff=state.lastDay ? ordinal(today)-ordinal(state.lastDay) : 1;
    if(diff===1) state.streak=(state.streak||0)+1;
    else if(diff>1 && state.graceUsed<state.graceTotal) {state.graceUsed++;state.streak=(state.streak||0)+1;}
    else state.streak=1;
    state.lastDay=today;
  }
  function increment() {
    updateStreak();
    const s=current(), today=day();
    state.daily[today]=Number(state.daily[today]||0)+1;
    s.count++;
    const complete=s.target>0 ? s.count>=s.target : s.count%33===0;
    if(complete) {
      const amount=s.target||33;
      state.cycles++;
      if(state.cycles>=1000 && !state.earnedGrace){state.earnedGrace=1;state.graceTotal++;}
      state.monthly[month()]=(state.monthly[month()]||0)+1;
      state.history.unshift({id:Date.now()+":"+Math.random().toString(36).slice(2,8),time:Date.now(),name:s.name,target:amount});
      if(s.target>0) s.count=0;
    }
    save(complete?"complete":"increment");
    return complete;
  }
  function undo() {
    const s=current();
    if(s.count<=0) return;
    s.count--;
    const today=day();
    if(state.daily[today]>0) state.daily[today]--;
    save("undo");
  }
  function reset() {current().count=0;state.cycles=0;save("reset");}
  function select(name,target,custom=false) {
    name=String(name||"").trim().slice(0,80);
    if(!name || !Number.isSafeInteger(target) || target<0) return false;
    let s=state.sessions.find(x=>x.name===name);
    if(!s) {s={name,target,count:0,custom};state.sessions.push(s);}
    else {s.target=target;if(target>0 && s.count>=target) s.count=0;}
    state.active=name;save("select");return true;
  }
  function rename(oldName,newName) {
    newName=String(newName||"").trim().slice(0,80);
    const s=state.sessions.find(x=>x.name===oldName);
    if(!s || !newName || state.sessions.some(x=>x.name===newName && x!==s) || presets.some(x=>x[0]===newName)) return false;
    s.name=newName;s.custom=true;if(state.active===oldName)state.active=newName;save("rename");return true;
  }
  function remove(name) {
    const s=state.sessions.find(x=>x.name===name);
    if(!s) return;
    state.sessions=state.sessions.filter(x=>x!==s);
    if(!state.sessions.length)state.sessions.push({name:"SubhanAllah",target:33,count:0,custom:false});
    if(state.active===name)state.active=state.sessions[0].name;
    save("delete");
  }
  function setting(name,value) {
    if(!["vibrate","amoled"].includes(name)) return;
    state[name]=Boolean(value);save("setting");
  }
  function clearHistory() {state.history=[];save("history");}
  window.addEventListener("storage",e=>{
    if(e.key===key) {state=read();refreshGrace();window.dispatchEvent(new CustomEvent("tasbih:change",{detail:{reason:"external"}}));}
  });
  window.ZikrTasbih={presets,day,get:()=>state,current,increment,undo,reset,select,rename,remove,setting,clearHistory,
    monthCycles:()=>Number(state.monthly[month()]||0),
    graceLeft:()=>{refreshGrace();return Math.max(0,state.graceTotal-state.graceUsed);},
    today:()=>Number(state.daily[day()]||0),
    streak:()=>{refreshGrace();if(!state.lastDay)return 0;const diff=ordinal(day())-ordinal(state.lastDay);return diff<=1 || (diff===2 && state.graceUsed<state.graceTotal) ? state.streak : 0;}};
})();
