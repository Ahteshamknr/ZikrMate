(() => {
  "use strict";
  const $=id=>document.getElementById(id);
  const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
  const btn=(text,fn,cls="secondary")=>{const b=el("button",text,cls);b.type="button";b.onclick=fn;return b;};
  const ar=text=>{const n=el("span",text,"arabic");n.lang="ar";n.dir="rtl";return n;};
  const key="zikrmate:deeniyat:v1";
  let mastered=new Set(),letters=[],tab="alphabet",selected=0,strokes=[],quizScore=0,quizTotal=0;
  let clips={},audio=null,voiceRun=0,speed=1;
  try {mastered=new Set(JSON.parse(localStorage.getItem(key))||[]);}catch{}
  try {const saved=Number(localStorage.getItem(key+":speed"));if([.75,1,1.2].includes(saved))speed=saved;}catch{}
  const dots=[0,1,2,3,1,0,1,0,1,0,1,0,3,0,1,0,1,0,1,1,2,0,0,0,1,0,0,2];
  const spoken=["ألف","باء","تاء","ثاء","جيم","حاء","خاء","دال","ذال","راء","زاي","سين","شين","صاد","ضاد","طاء","ظاء","عين","غين","فاء","قاف","كاف","لام","ميم","نون","هاء","واو","ياء"];
  const vowels=[["َ","Fatha","a"],["ِ","Kasra","i"],["ُ","Damma","u"],["ْ","Sukoon","stop"],["ّ","Shadda","double"],["ً","Tanween Fath","an"],["ٍ","Tanween Kasr","in"],["ٌ","Tanween Damm","un"]];
  const words=["بَ","تِ","مُ","نَا","بَاب","مِن","كِتَاب","سَلَام"];
  function speechStatus(message) {
    $("learnStatus").textContent=message;
    const detail=$("letterSpeechStatus");if(detail)detail.textContent=message;
  }
  function stopVoice() {
    voiceRun++;
    if(audio){audio.pause();audio=null;}
    if("speechSynthesis" in window)speechSynthesis.cancel();
    speechStatus("");
  }
  function speak(text) {
    stopVoice();
    const url=clips[String(text).normalize("NFC")];
    if(url){
      const run=voiceRun,player=new Audio(url);audio=player;player.playbackRate=speed;
      speechStatus("Playing pronunciation…");
      player.onended=()=>{if(run===voiceRun){audio=null;speechStatus("");}};
      player.onerror=()=>{if(run===voiceRun){audio=null;speechStatus("Audio could not be played. Please try again.");}};
      player.play().catch(()=>{if(run===voiceRun)speechStatus("Audio could not be played. Please try again.");});
      return;
    }
    if(!("speechSynthesis" in window)){speechStatus("Speech playback is unavailable in this browser.");return;}
    const voice=speechSynthesis.getVoices().find(v=>v.lang.toLowerCase().startsWith("ar"));
    if(!voice){speechStatus("This custom phrase needs an Arabic speech voice on your device.");return;}
    speechStatus("");
    const u=new SpeechSynthesisUtterance(text);u.lang="ar";u.voice=voice;u.rate=speed;speechSynthesis.speak(u);
  }
  function listen(fn,label="Listen") {
    const b=btn("",fn,"secondary voice-button");
    const icon=document.createElementNS("http://www.w3.org/2000/svg","svg");
    icon.setAttribute("viewBox","0 0 24 24");icon.setAttribute("aria-hidden","true");
    icon.innerHTML='<path d="M3 9h4l5-4v14l-5-4H3zM16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14" />';
    b.append(icon,el("span",label));return b;
  }
  function hearLetters(indices) {
    stopVoice();const run=voiceRun;
    function playAt(i) {
      if(run!==voiceRun || i>=indices.length){if(run===voiceRun){audio=null;speechStatus("");}return;}
      const url=clips[spoken[indices[i]].normalize("NFC")];
      if(!url){speechStatus("Letter audio is unavailable.");return;}
      const player=new Audio(url);audio=player;player.playbackRate=speed;
      speechStatus("Playing letters…");
      player.onended=()=>playAt(i+1);
      player.onerror=()=>{if(run===voiceRun)speechStatus("Audio could not be played. Please try again.");};
      player.play().catch(()=>{if(run===voiceRun)speechStatus("Audio could not be played. Please try again.");});
    }
    playAt(0);
  }
  function progress() {
    const count=letters.filter(l=>mastered.has(l.letter)).length;
    $("progressText").textContent=count+" of "+letters.length+" letters mastered";
    $("progressFill").style.width=(count/letters.length*100||0)+"%";
  }
  function toggle(l) {
    if(mastered.has(l.letter))mastered.delete(l.letter);else mastered.add(l.letter);
    try{localStorage.setItem(key,JSON.stringify([...mastered]));}catch{}
    progress();
  }
  function heading(title,desc) {
    const h=el("div",undefined,"section-heading");h.append(el("h2",title),el("p",desc));return h;
  }
  function showLetter(i) {
    selected=(i+letters.length)%letters.length;const l=letters[selected],root=$("letterDetail");root.replaceChildren();
    const d=el("div",undefined,"detail-letter");d.append(ar(l.letter),el("h2",l.name),el("p","Sound · "+l.sound));
    const forms=el("div",undefined,"forms");
    ["Isolated","Beginning","Middle","Ending"].forEach((name,j)=>{const f=el("div",undefined,"form-cell");f.append(ar(l.forms[j]),el("span",name));forms.append(f);});
    const actions=el("div",undefined,"button-row");
    const mastery=btn(mastered.has(l.letter)?"✓ Mastered · Undo":"Mark mastered",()=>{toggle(l);showLetter(selected);},"primary");
    actions.append(listen(()=>speak(spoken[selected]),"Hear letter"),mastery);
    const nav=el("div",undefined,"button-row");nav.append(btn("← Previous",()=>showLetter(selected-1)),el("span",(selected+1)+" / "+letters.length,"subtle"),btn("Next →",()=>showLetter(selected+1)));
    const speech=el("p","","subtle");speech.id="letterSpeechStatus";speech.setAttribute("role","status");
    root.append(d,forms,actions,speech,nav);
    if(!$("letterDialog").open)$("letterDialog").showModal();
  }
  function alphabet(panel) {
    panel.append(heading("Arabic alphabet","Select a letter to study its sound and connected forms."));
    const grid=el("div",undefined,"letter-grid");
    letters.forEach((l,i)=>{
      const b=btn("",()=>showLetter(i),"letter-tile");
      b.append(ar(l.letter),el("small",l.name));
      if(mastered.has(l.letter))b.append(el("span","✓","master-mark"));
      grid.append(b);
    });panel.append(grid);
  }
  function selectLetter() {
    const s=el("select");s.setAttribute("aria-label","Choose Arabic letter");
    letters.forEach((l,i)=>{const o=el("option",l.letter+" · "+l.name);o.value=i;s.append(o);});return s;
  }
  function practice(panel) {
    panel.append(heading("Reading practice","Explore vowels, join letters and practise short words."));
    const grid=el("div",undefined,"practice-grid");
    function card(title,desc) {const c=el("section",undefined,"study-card");c.append(el("h3",title),el("p",desc));grid.append(c);return c;}
    const marks=card("Harakat & vowels","Select a reading mark to see it on Ba.");
    const display=ar("بَ");display.classList.add("arabic-display");
    const choices=el("div",undefined,"choice-grid");let mark=0;
    vowels.forEach(([m,name],i)=>{const b=btn(name,()=>{mark=i;display.textContent="ب"+m;highlight(choices,i);});b.setAttribute("aria-pressed",String(!i));choices.append(b);});
    marks.append(display,choices,listen(()=>speak("ب"+vowels[mark][0]),"Hear sound"));
    const sound=card("Sound builder","Combine a letter with a short vowel.");
    const ls=selectLetter(),vs=el("select");vs.setAttribute("aria-label","Choose vowel");
    vowels.slice(0,3).forEach(([m,n],i)=>{const o=el("option",n);o.value=i;vs.append(o);});
    const result=ar("اَ");result.classList.add("arabic-display");
    const update=()=>{result.textContent=letters[+ls.value].letter+vowels[+vs.value][0];};
    ls.onchange=vs.onchange=update;sound.append(ls,vs,result,listen(()=>speak(result.textContent),"Hear sound"));update();
    const builder=card("Two-letter builder","Choose two letters and see how they join.");
    const first=selectLetter(),second=selectLetter();second.value="22";
    const joined=ar("");joined.classList.add("arabic-display");
    const join=()=>{joined.textContent=letters[+first.value].letter+letters[+second.value].letter;};
    first.onchange=second.onchange=join;
    builder.append(first,second,joined,listen(()=>hearLetters([+first.value,+second.value]),"Hear letters"),
      listen(()=>speak(joined.textContent),"Hear word"));join();
    const ladder=card("Syllable ladder","Read each short vowel in sequence.");
    const ladderSelect=selectLetter(),line=ar("");line.classList.add("arabic-display");
    const ladderUpdate=()=>{line.textContent=vowels.slice(0,3).map(v=>letters[+ladderSelect.value].letter+v[0]).join("  ");};
    ladderSelect.onchange=ladderUpdate;ladder.append(ladderSelect,line,btn("Listen",()=>speak(line.textContent)));ladderUpdate();
    const reading=card("Guided reading","Try reading aloud before listening.");
    const word=ar(words[0]);word.classList.add("arabic-display");let w=0;
    reading.append(word,listen(()=>speak(word.textContent),"Hear word"),btn("Next word →",()=>{w=(w+1)%words.length;word.textContent=words[w];}));
    const self=card("Read without help","Read the word aloud, then reveal the pronunciation.");
    const reveal=ar("بَاب");reveal.classList.add("arabic-display");let ri=0;
    const revealButton=listen(()=>speak(words[ri+4]),"Hear word");
    self.append(reveal,revealButton,btn("Next word",()=>{ri=(ri+1)%4;reveal.textContent=words[ri+4];}));
    const guide=card("Reading routine","Use these steps for each word.");
    const list=el("ol");["Identify the letter shapes","Count and locate the dots","Apply the vowel marks","Blend the sounds smoothly"].forEach(t=>list.append(el("li",t)));guide.append(list);
    const tips=card("Pronunciation tips","Practise slowly and listen to a qualified reciter.");
    ["Throat letters ح خ ع غ come from different parts of the throat.","Keep ص ض ط ظ distinct from س د ت ز.","Compare ب ت ث and notice their dots.","Arabic reads from right to left."].forEach(t=>tips.append(el("p",t)));
    panel.append(grid);
  }
  function highlight(parent,i){[...parent.children].forEach((b,j)=>b.setAttribute("aria-pressed",String(i===j)));}
  function trace(panel) {
    panel.append(heading("Tracing studio","Trace the guide with your finger, mouse or stylus."));
    const card=el("section",undefined,"study-card"),select=selectLetter(),board=el("div",undefined,"trace-board");
    const ghost=ar(letters[0].letter);ghost.classList.add("ghost");
    const canvas=el("canvas");canvas.width=1000;canvas.height=500;canvas.setAttribute("aria-label","Letter tracing drawing area");
    const ctx=canvas.getContext("2d");let active=null,color="#40dcc3",width=9;strokes=[];
    function redraw(){ctx.clearRect(0,0,1000,500);for(const s of strokes){ctx.strokeStyle=s.color;ctx.lineWidth=s.width;ctx.lineCap=ctx.lineJoin="round";ctx.beginPath();s.points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));if(s.points.length===1)ctx.lineTo(s.points[0][0]+.1,s.points[0][1]);ctx.stroke();}}
    function point(e){const r=canvas.getBoundingClientRect();return [(e.clientX-r.left)*1000/r.width,(e.clientY-r.top)*500/r.height];}
    canvas.onpointerdown=e=>{if(active)return;canvas.setPointerCapture(e.pointerId);active={id:e.pointerId,color,width,points:[point(e)]};strokes.push(active);redraw();};
    canvas.onpointermove=e=>{if(active?.id!==e.pointerId)return;active.points.push(point(e));redraw();};
    const finish=e=>{if(active?.id===e.pointerId)active=null;};canvas.onpointerup=canvas.onpointercancel=finish;
    select.onchange=()=>{ghost.textContent=letters[+select.value].letter;strokes=[];active=null;redraw();};
    const row=el("div",undefined,"button-row"),ink=el("input");ink.type="color";ink.value=color;ink.setAttribute("aria-label","Ink colour");ink.oninput=()=>color=ink.value;
    const size=el("input");size.type="range";size.min=3;size.max=24;size.value=width;size.setAttribute("aria-label","Brush size");size.oninput=()=>width=+size.value;
    row.append(ink,size,btn("Undo",()=>{strokes.pop();redraw();}),btn("Clear",()=>{strokes=[];redraw();}),listen(()=>speak(spoken[+select.value]),"Hear letter"));
    board.append(ghost,canvas);card.append(select,row,board);panel.append(card);
  }
  function quiz(panel) {
    panel.append(heading("Quizzes & challenges","Practise letter recognition, listening, shapes and dots."));
    const card=el("section",undefined,"study-card"),mode=el("select");
    mode.setAttribute("aria-label","Quiz type");
    [["name","Letter names"],["dots","Count dots"],["shape","Identify shape"],["listen","Listening"]].forEach(([v,t])=>{const o=el("option",t);o.value=v;mode.append(o);});
    const area=el("div"),score=el("p",undefined,"subtle");card.append(mode,score,area);panel.append(card);
    function next(){
      const i=Math.floor(Math.random()*letters.length),l=letters[i],type=mode.value;
      area.replaceChildren();score.textContent="Correct "+quizScore+" / "+quizTotal;
      const prompt=el("div",undefined,"arabic-display arabic");prompt.dir="rtl";prompt.lang="ar";
      const options=el("div",undefined,"quiz-options"),feedback=el("p",undefined,"subtle");
      let answer,values;
      if(type==="dots"){prompt.textContent=l.letter;answer=String(dots[i]);values=["0","1","2","3"];}
      else if(type==="listen"){prompt.textContent="";answer=l.letter;values=[l.letter];}
      else {prompt.textContent=type==="shape"?l.forms[2]:l.letter;answer=l.name;values=[l.name];}
      if(values.length===1){const pool=letters.map((x,j)=>type==="listen"?x.letter:x.name).filter(x=>x!==answer);
        while(values.length<4){const v=pool.splice(Math.floor(Math.random()*pool.length),1)[0];if(v&&!values.includes(v))values.push(v);}}
      values.sort(()=>Math.random()-.5);
      if(type==="listen")area.append(btn("▶ Play letter",()=>speak(spoken[i])));else area.append(prompt);
      let answered=false;
      values.forEach(v=>options.append(btn(v,()=>{
        if(answered)return;answered=true;quizTotal++;if(v===answer)quizScore++;
        feedback.textContent=v===answer?"Correct!":"The answer is "+answer+".";
        [...options.children].forEach(b=>{b.disabled=true;if(b.textContent===answer)b.classList.add("correct");else if(b.textContent===v)b.classList.add("incorrect");});
        score.textContent="Correct "+quizScore+" / "+quizTotal;
      })));
      area.append(options,feedback,btn("Next question →",next,"primary"));
    }
    mode.onchange=next;next();
  }
  function render() {
    const panel=$("learningPanel");panel.replaceChildren();
    document.querySelectorAll("[data-tab]").forEach(b=>b.setAttribute("aria-selected",String(b.dataset.tab===tab)));
    ({alphabet,practice,trace,quiz})[tab](panel);
  }
  document.querySelectorAll("[data-tab]").forEach(b=>b.onclick=()=>{tab=b.dataset.tab;render();});
  $("continueLesson").onclick=()=>{const i=letters.findIndex(l=>!mastered.has(l.letter));if(letters.length)showLetter(i<0?0:i);};
  $("closeLetter").onclick=()=>$("letterDialog").close();
  $("voiceSpeed").value=String(speed);
  $("voiceSpeed").onchange=()=>{speed=Number($("voiceSpeed").value);if(audio)audio.playbackRate=speed;try{localStorage.setItem(key+":speed",String(speed));}catch{}};
  $("stopVoice").onclick=stopVoice;
  fetch("deeniyat-voice.json").then(r=>{if(!r.ok)throw Error();return r.json();}).then(data=>{clips=data;}).catch(()=>{});
  $("letterDialog").addEventListener("close",()=>{if(tab==="alphabet")render();});
  fetch("deeniyat-letters.json").then(r=>{if(!r.ok)throw Error();return r.json();}).then(data=>{letters=data;progress();render();})
    .catch(()=>{$("learningPanel").textContent="Lessons could not be loaded. Refresh the page to try again.";});
})();
