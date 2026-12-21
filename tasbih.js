(() => {
  "use strict";
  const store=window.ZikrTasbih, $=id=>document.getElementById(id);
  const dialog=$("tasDialog"), body=$("dialogBody");
  let arabic=false, showSavedProgress=true, completionTimer, pulseTimer;
  const svgNS="http://www.w3.org/2000/svg";
  const svgEl=(tag,attrs)=>{
    const el=document.createElementNS(svgNS,tag);
    for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);
    return el;
  };
  const stops=[[0,[0,229,255]],[.35,[0,229,181]],[.70,[255,202,40]],[1,[255,215,0]]];
  function blend(a,b,t){return a.map((v,i)=>Math.round(v+(b[i]-v)*t));}
  function rgb(a){return "rgb("+a.join(",")+")";}
  function spectrum(t) {
    t=Math.max(0,Math.min(1,t));
    for(let i=1;i<stops.length;i++)if(t<=stops[i][0]){
      const [lo,a]=stops[i-1],[hi,b]=stops[i];return blend(a,b,(t-lo)/(hi-lo));
    }
    return stops[3][1];
  }
  function point(r,angle){const a=angle*Math.PI/180;return [140+r*Math.cos(a),140+r*Math.sin(a)];}
  const beads=[];
  for(let i=0;i<33;i++){
    const [cx,cy]=point(132,-90+i*360/33);
    const group=svgEl("g",{}),halo=svgEl("circle",{cx,cy,r:0}),core=svgEl("circle",{cx,cy,r:1.8,fill:"rgba(255,255,255,.16)"});
    group.append(halo,core);$("beadOrbit").append(group);beads.push({halo,core});
  }
  for(let i=0;i<120;i++){
    const a=-90+i*3,b=a+3.25,[x1,y1]=point(117,a),[x2,y2]=point(117,b);
    $("arcColors").append(svgEl("path",{d:"M "+x1+" "+y1+" A 117 117 0 0 1 "+x2+" "+y2,
      fill:"none",stroke:rgb(spectrum(i/119)),"stroke-width":6}));
  }
  function drawRing(fraction,success=false) {
    const session=store.current(),remaining=session.target?session.target-session.count:33-session.count%33;
    const near=!success && (fraction>=.85 || fraction>0 && remaining>=1 && remaining<=3);
    const lit=success?33:fraction>0?Math.max(1,Math.floor(fraction*33)):0;
    beads.forEach(({halo,core},i)=>{
      const tip=i===lit-1 && !success,base=success?[255,215,0]:near?blend(spectrum(i/32),[255,215,0],.45):spectrum(i/32);
      halo.setAttribute("r",i<lit?(tip?5.8:4.4):0);
      halo.setAttribute("fill",rgb(base));halo.setAttribute("opacity",tip?.55:.32);
      halo.setAttribute("class",tip?"bead-halo":"");
      core.setAttribute("r",i<lit?(tip?3.6:2.8):1.8);
      core.setAttribute("fill",i<lit?(tip?"white":rgb(base)):"rgba(255,255,255,.16)");
    });
    $("ringProgress").style.strokeDashoffset=String(100-(success?1:fraction)*100);
    const tip=$("ringTip"),[x,y]=point(117,-90+360*(success?1:fraction));
    tip.setAttribute("transform","translate("+x+" "+y+")");
    tip.setAttribute("visibility",fraction>0||success?"visible":"hidden");
    tip.style.setProperty("--ring",success?"#ffd700":rgb(spectrum(fraction)));
  }
  let ringValue=0,ringVelocity=0,ringFrame=0,ringTarget=0,lastFrame=0;
  const reducedMotion=matchMedia("(prefers-reduced-motion: reduce)");
  function animateRing(target,success=false) {
    ringTarget=Math.max(0,Math.min(1,target));
    if(ringFrame)cancelAnimationFrame(ringFrame);
    if(success || reducedMotion.matches) {
      ringValue=success?1:ringTarget;ringVelocity=0;ringFrame=0;drawRing(ringValue,success);return;
    }
    lastFrame=0;
    const frame=time=>{
      const dt=lastFrame?Math.min(.032,(time-lastFrame)/1000):.016;lastFrame=time;
      // Damped spring for the same soft approach as the app's progress ring.
      const force=(ringTarget-ringValue)*110-ringVelocity*18;
      ringVelocity+=force*dt;ringValue=Math.max(0,Math.min(1,ringValue+ringVelocity*dt));
      if(Math.abs(ringTarget-ringValue)<.0005 && Math.abs(ringVelocity)<.003) {
        ringValue=ringTarget;ringVelocity=0;ringFrame=0;drawRing(ringValue);return;
      }
      drawRing(ringValue);ringFrame=requestAnimationFrame(frame);
    };
    ringFrame=requestAnimationFrame(frame);
  }
  function element(tag,text,cls) {
    const el=document.createElement(tag);
    if(text!==undefined)el.textContent=text;
    if(cls)el.className=cls;
    return el;
  }
  function open(title,kicker="Tasbih") {
    window.dispatchEvent(new Event("tasbih:panel"));
    $("dialogTitle").textContent=title;$("dialogKicker").textContent=kicker;
    body.replaceChildren();
    if(!dialog.open)dialog.showModal();
    return body;
  }
  function action(text,fn,cls="") {
    const b=element("button",text,"dialog-action "+cls);b.type="button";b.onclick=fn;return b;
  }
  function paragraph(text,cls) {const p=element("p",text,cls);body.append(p);return p;}
  function row() {const r=element("div","","action-row");body.append(r);return r;}
  function confirmAction(title,message,label,fn) {
    open(title);paragraph(message);
    const r=row();
    r.append(action("Cancel",()=>dialog.close()),action(label,async()=>{
      try {await fn();dialog.close();} catch {paragraph("The action could not be completed. Try again.","dialog-error");}
    },"danger"));
  }
  function render(reason="") {
    const s=store.current(), state=store.get(), preset=store.presets.find(p=>p[0]===s.name);
    const fraction=s.target ? Math.min(1,s.count/s.target) : (s.count%33)/33;
    const remaining=s.target?s.target-s.count:33-s.count%33;
    const near=fraction>0 && (fraction>=.85 || remaining>=1 && remaining<=3);
    const color=near?"#ffca28":rgb(spectrum(fraction));
    document.documentElement.style.setProperty("--ring",color);
    $("tasName").textContent=arabic && preset ? preset[1] : s.name;
    $("tasName").dir=arabic && preset ? "rtl" : "ltr";
    $("arabicBtn").hidden=!preset;
    $("arabicBtn").textContent=arabic?"EN":"عربي";
    $("arabicBtn").setAttribute("aria-pressed",String(arabic && !!preset));
    $("countDisplay").textContent=String(s.count).padStart(4,"0");
    $("countDisplay").classList.toggle("near",near);
    $("targetText").textContent="Target: "+(s.target||"∞");
    $("orbitTarget").textContent=s.target||"Free";
    $("cycleText").textContent="Total: "+state.cycles.toLocaleString();
    $("streakNumber").textContent=store.streak();
    $("streakBtn").classList.toggle("streak-active",store.streak()>0);
    $("streakBtn").setAttribute("aria-label","View streak, "+store.streak()+" days");
    $("vibrateBtn").setAttribute("aria-pressed",String(state.vibrate));
    $("vibrateLabel").textContent=state.vibrate?"Vibrate":"Mute";
    $("themeBtn").setAttribute("aria-pressed",String(state.amoled));
    document.body.classList.toggle("amoled",state.amoled);
    $("tapBtn").classList.toggle("near",near);
    animateRing(fraction,reason==="complete");
    if(reason==="complete") {
      clearTimeout(completionTimer);
      $("tapBtn").classList.add("success");
      $("counterStatus").textContent="Target complete";
      completionTimer=setTimeout(()=>{
        $("tapBtn").classList.remove("success");
        $("counterStatus").textContent="";
        const c=store.current();animateRing(c.target?c.count/c.target:(c.count%33)/33);
      },350);
    } else if(reason) {
      clearTimeout(completionTimer);$("tapBtn").classList.remove("success");$("counterStatus").textContent="";
    }
  }
  function feedback(complete=false) {
    if(store.get().vibrate && typeof navigator.vibrate==="function") {
      try {navigator.vibrate(complete?[60,50,60,50,100]:16);} catch {}
    }
  }
  function tap() {
    const complete=store.increment();feedback(complete);
    if(!reducedMotion.matches)$("countDisplay").animate([{transform:"scale(1.12) translateY(-5px)"},{transform:"scale(1) translateY(0)"}],{duration:260,easing:"cubic-bezier(.2,1.4,.4,1)"});
    const b=$("tapBtn");b.classList.remove("pulse");void b.offsetWidth;b.classList.add("pulse");
    clearTimeout(pulseTimer);pulseTimer=setTimeout(()=>b.classList.remove("pulse"),430);
    if(window.TasbihCommunity)window.TasbihCommunity.onTap(complete);
  }
  function targetDialog(create=false) {
    if(typeof create!=="boolean")create=false;
    open(create?"Create custom tasbeh":"Set target");
    const form=element("form"), nameLabel=element("label","Tasbeh name"), name=element("input");
    name.value=create?"":store.current().name;name.maxLength=80;name.placeholder="Tasbeh name";nameLabel.append(name);form.append(nameLabel);
    const label=element("p","Quick pick","section-label"), grid=element("div","","preset-grid");
    form.append(label,grid);
    const targetLabel=element("label","Target count"), input=element("input");
    input.type="number";input.min="0";input.step="1";input.value=create?33:store.current().target;
    targetLabel.append(input);form.append(targetLabel);
    const choices=[33,100,0,99,313,1000];
    function highlight(){grid.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(Number(b.dataset.value)===Number(input.value))));}
    for(const n of choices) {
      const b=element("button",n===0?"Free":n.toLocaleString(),"preset-button");b.type="button";b.dataset.value=n;
      b.onclick=()=>{input.value=n;highlight();};grid.append(b);
    }
    input.oninput=highlight;highlight();
    const error=element("p","","dialog-error");form.append(error);
    const submit=element("button","Save target","dialog-action primary");submit.type="submit";form.append(submit);
    form.onsubmit=e=>{
      e.preventDefault();const target=Number(input.value), n=name.value.trim()||(target===0?"Be Hisaab Zikr":store.current().name);
      if(!Number.isSafeInteger(target)||target<0||(target>0 && target<11 && target!==10)) {error.textContent="Choose Free or a target of at least 11.";return;}
      if(create && (!name.value.trim() || store.presets.some(p=>p[0]===n) || store.get().sessions.some(s=>s.name===n))) {error.textContent="Enter a unique custom name.";return;}
      const preset=store.presets.find(p=>p[0]===n);
      if(!store.select(n,target,!preset)){error.textContent="Unable to save target.";return;}
      arabic=false;dialog.close();
    };
    body.append(form);
  }
  function selectDialog() {
    open("Your dhikr, your choice","Select tasbeh");
    paragraph("Recommended","section-label");
    const saved=store.get().sessions;
    function addSession(name,ar,target) {
      const s=saved.find(x=>x.name===name), r=element("div","","session-row"+(store.current().name===name?" active":""));
      const select=element("button",name,"session-select");
      select.append(element("small",ar));
      select.onclick=()=>{store.select(name,target,false);arabic=false;dialog.close();};r.append(select);
      r.append(element("span",String(target),"code-badge"));
      if(store.current().name===name)r.append(element("span","✓","selected-check"));
      body.append(r);
    }
    for(const [name,ar,target] of store.presets)addSession(name,ar,target);
    row().append(action(showSavedProgress?"Hide Progress":"Show Progress",()=>{showSavedProgress=!showSavedProgress;selectDialog();}));
    if(saved.length){
      paragraph("Your saved tasbehs","section-label");
      for(const s of saved){
        const card=element("div","","saved-session"+(store.current().name===s.name?" active":""));
        const r=element("div","","session-row"),select=element("button",s.name,"session-select");
        select.append(element("small","Target: "+(s.target||"Free")));
        select.onclick=()=>{store.select(s.name,s.target,s.custom);arabic=false;dialog.close();};
        r.append(select);
        if(showSavedProgress && s.target)r.append(element("span",Math.floor(s.count/s.target*100)+"%","code-badge"));
        r.append(action("Edit",()=>renameDialog(s.name)),action("Delete",()=>confirmAction("Delete tasbeh?","Remove this saved tasbeh?","Delete",()=>store.remove(s.name)),"danger"));
        card.append(r);
        if(showSavedProgress && s.target){const track=element("div","","group-progress"),fill=element("i");fill.style.width=Math.min(100,s.count/s.target*100)+"%";track.append(fill);card.append(track);}
        body.append(card);
      }
    }
    row().append(action("Create custom tasbeh",()=>targetDialog(true),"primary"));
  }
  function renameDialog(oldName) {
    open("Rename tasbeh");
    const label=element("label","New name"), input=element("input");input.value=oldName;input.maxLength=80;label.append(input);body.append(label);
    const error=element("p","","dialog-error");body.append(error);
    row().append(action("Save",()=>{
      if(store.rename(oldName,input.value)){selectDialog();}else error.textContent="Enter a unique custom name.";
    },"primary"));
  }
  function historyDialog() {
    open("Zikr history");
    const history=store.get().history;
    const total=history.reduce((sum,h)=>sum+h.target,0);
    const today=store.day(), todayTotal=history.filter(h=>store.day(new Date(h.time))===today).reduce((sum,h)=>sum+h.target,0);
    const stats=element("div","","stat-pair");
    for(const [label,n] of [["Completed zikr",total],["Today",todayTotal]]) {
      const box=element("div",label,"stat-box");box.prepend(element("strong",n.toLocaleString()));stats.append(box);
    }
    body.append(stats);
    if(!history.length)paragraph("Completed targets and free-mode cycles will appear here.");
    let last="";
    for(const h of history) {
      const date=new Date(h.time), day=store.day(date);
      if(day!==last){paragraph(day===today?"Today":date.toLocaleDateString(undefined,{dateStyle:"medium"}),"section-label");last=day;}
      const r=element("div","","history-row"), detail=element("div",h.name);
      detail.append(element("small",date.toLocaleTimeString(undefined,{hour:"numeric",minute:"2-digit"})));
      r.append(detail,element("strong","+"+h.target));body.append(r);
    }
    if(history.length)row().append(action("Clear history",()=>confirmAction("Clear history?","This removes completed history from this browser.","Clear",()=>store.clearHistory()),"danger"));
  }
  function streakDialog() {
    open("Streak","Daily consistency");
    const state=store.get(), streak=store.streak(), cycle=streak?((streak-1)%30)+1:0;
    const color=cycle===30?"#ffd700":cycle>=25?"#00bfa5":cycle>=20?"#00e5ff":cycle>=15?"#ab47bc":cycle>=10?"#ec407a":cycle>=5?"#ef5350":streak?"#ff5722":"#9e9e9e";
    const rank=streak>=30?"Zikr-Ka-Ameen":streak>=25?"Tasbih-Ka-Rakhwala":streak>=15?"Yaad-e-Ilahi":streak>=5?"Zikr-Barhta-Hua":streak?"Pehla-Zikr":"Intezaar-Mein";
    const panel=element("div","","streak-panel");panel.style.setProperty("--fire",color);body.append(panel);
    const medal=element("div","","fire-medal");
    medal.innerHTML='<span class="fire-sparks" aria-hidden="true"><i></i><i></i><i></i></span><svg viewBox="0 0 24 24" aria-hidden="true"><path class="flame-outer" d="M12 22c-5 0-8-3.5-8-8 0-4 3-7 6-10 0 4 2 5 3 6 2-2 3-5 3-8 4 5 5 9 5 12 0 5-4 8-9 8z"/><path class="flame-inner" d="M12 21c-3 0-4-2-4-4 0-2 2-4 4-6 0 3 3 4 3 7 0 2-1 3-3 3z"/></svg>';
    panel.append(medal,element("strong",String(streak),"streak-number"),element("span","DAY CONSECUTIVE STREAK","streak-caption"),element("span","★ "+rank,"streak-rank"));
    const stats=element("div","","streak-stats");
    const grace=store.graceLeft();
    for(const [label,n] of [["ACTIVE",streak+" Days"],["30-D GOAL",cycle+" / 30"],["GRACE LEFT",grace+" Days"]]) {
      const box=element("div",label,"stat-box");box.append(element("strong",n));stats.append(box);
    }
    panel.append(stats,element("p","THIS WEEK’S CONSISTENCY","section-label"));
    const week=element("div","","streak-week"), monday=new Date();
    monday.setDate(monday.getDate()-(monday.getDay()+6)%7);
    for(let i=0;i<7;i++){
      const d=new Date(monday);d.setDate(d.getDate()+i);
      const key=store.day(d),done=Number(state.daily[key]||0)>0;
      const cell=element("div","","week-day"+(done?" done":"")+(key===store.day()?" today":""));
      cell.append(element("span",["Mon","Tue","Wed","Thu","Fri","Sat","Sun"][i]),element("b",done?"✓":"·"));week.append(cell);
    }
    panel.append(week,element("p","30-DAY MILESTONE CYCLE · "+cycle+" / 30 Days","section-label"));
    const track=element("div","","streak-track"),fill=element("i");fill.style.width=cycle/30*100+"%";track.append(fill);panel.append(track);
    const milestones=element("div","","streak-milestones");
    for(const n of [5,10,15,20,25,30])milestones.append(element("span",(streak>=n?"● ":"○ ")+n,streak>=n?"achieved":""));
    panel.append(milestones);
    const wisdom=streak===0?"Start today — every persistent step draws you closer to Allah.":streak<5?"MashaAllah! The deeds most beloved to Allah are those done consistently.":streak<15?"SubhanAllah! You are nurturing a steadfast bond with the Divine.":streak<30?"Remarkable perseverance — constancy in Dhikr purifies the heart.":"Alhamdulillah — you are Zikr-Ka-Ameen, crowned in steadfast devotion.";
    panel.append(element("p","✦  "+wisdom,"streak-wisdom"));
  }
  $("tapBtn").onclick=tap;
  document.addEventListener("keydown",e=>{
    if(e.code==="Space" && e.target===document.body && !$("tasDialog").open){e.preventDefault();tap();}
  });
  $("selectBtn").onclick=selectDialog;
  $("arabicBtn").onclick=()=>{arabic=!arabic;render();};
  $("targetBtn").onclick=$("targetPill").onclick=targetDialog;
  $("vibrateBtn").onclick=()=>{store.setting("vibrate",!store.get().vibrate);feedback();};
  $("resetBtn").onclick=()=>confirmAction("Reset counter?","Clear the current count and total cycles? Completed history will remain.","Reset",()=>store.reset());
  $("undoBtn").onclick=()=>{store.undo();feedback();};
  $("historyBtn").onclick=historyDialog;
  $("streakBtn").onclick=streakDialog;
  $("themeBtn").onclick=()=>store.setting("amoled",!store.get().amoled);
  $("closeDialog").onclick=()=>dialog.close();
  dialog.addEventListener("click",e=>{if(e.target===dialog)dialog.close();});
  $("leaderBtn").onclick=()=>window.TasbihCommunity ? window.TasbihCommunity.leaderboard() : (open("Leaderboard"),paragraph("Community is unavailable."));
  $("groupBtn").onclick=()=>window.TasbihCommunity ? window.TasbihCommunity.group() : (open("Group"),paragraph("Community is unavailable."));
  window.addEventListener("tasbih:change",e=>render(e.detail.reason));
  window.TasbihUI={open,element,action,paragraph,row,confirmAction,body,close:()=>dialog.close()};
  render();
  // Screen wake lock is available on some browsers while the page is visible.
  let wake;
  async function keepAwake() {
    if(document.visibilityState!=="visible" || !("wakeLock" in navigator))return;
    try {wake=await navigator.wakeLock.request("screen");wake.addEventListener("release",()=>{wake=null;});} catch {}
  }
  document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible"&&!wake)keepAwake();});
  keepAwake();
})();
