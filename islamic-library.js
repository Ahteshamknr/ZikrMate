(() => {
  "use strict";
  const $=id=>document.getElementById(id);
  const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
  const button=(text,fn,cls="secondary")=>{const b=el("button",text,cls);b.type="button";b.onclick=fn;return b;};
  const info={
    dua:["Duas","Supplications for everyday life, with Arabic, transliteration and translations.","دعاء"],
    hadith:["Hadith","Explore narrated teachings by collection and reference.","حديث"],
    guides:["Islamic guides","Step-by-step learning guides with references and practical checklists.","دليل"],
    names:["Muslim names","Explore names, Arabic spellings, meanings and origins.","أسماء"]
  };
  const section=document.body.dataset.librarySection||new URLSearchParams(location.search).get("section");
  const kind=Object.hasOwn(info,section)?section:"dua";
  const [title,desc,art]=info[kind];
  document.title=title+" | ZikrMate";$("resourceTitle").textContent=title;
  $("resourceDescription").textContent=desc;$("resourceArt").textContent=art;$("resourceArt").lang="ar";
  const storageKey="zikrmate:library:v1:";
  const read=(k,f)=>{try{return JSON.parse(localStorage.getItem(storageKey+k))??f;}catch{return f;}};
  const write=(k,v)=>{try{localStorage.setItem(storageKey+k,JSON.stringify(v));}catch{}};
  let favorites=new Set(read(kind+":favorites",[])),savedOnly=false,items=[],limit=30,version=0,readerVersion=0;
  const books=[
    ["bukhari","Sahih Bukhari"],["muslim","Sahih Muslim"],["tirmidhi","Jami’ al-Tirmidhi"],
    ["abudawud","Sunan Abu Dawud"],["ibnmajah","Sunan Ibn Majah"],["nasai","Sunan al-Nasa’i"],["mishkat","Mishkat al-Masabih"],["nawawi","Forty Nawawi"]
  ];
  const bookName=id=>books.find(b=>b[0]===id)?.[1]||id;
  const editions=new Map();
  let mishkatSource;
  async function getMishkat(lang){
    if(!mishkatSource)mishkatSource=fetch('https://raw.githubusercontent.com/AhmedBaset/hadith-json/v1.2.0/db/by_book/other_books/mishkat_almasabih.json',{signal:AbortSignal.timeout(25000)})
      .then(r=>{if(!r.ok)throw Error('Collection unavailable');return r.json();}).catch(e=>{mishkatSource=null;throw e;});
    const data=await mishkatSource,chapters=new Map(data.chapters.map(c=>[c.id,c.english]));
    return {hadiths:data.hadiths.map(h=>({hadithnumber:h.idInBook,text:lang==='ara'?h.arabic:h.english?.text,chapter:chapters.get(h.chapterId)}))};
  }
  async function getEdition(lang,book) {
    if(book==='mishkat')return getMishkat(lang);
    const key=lang+"-"+book;
    if(!editions.has(key))editions.set(key,(async()=>{
      const base="https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/"+key;
      const urls=[base+".min.json",base+".json","https://raw.githubusercontent.com/fawazahmed0/hadith-api/1/editions/"+key+".json"];
      for(const url of urls)try{
        const r=await fetch(url,{signal:AbortSignal.timeout(25000)});if(!r.ok)continue;
        const data=await r.json();if(Array.isArray(data.hadiths))return data;
      }catch{}
      throw Error("Collection unavailable.");
    })().catch(e=>{editions.delete(key);throw e;}));
    return editions.get(key);
  }
  function options(select,values,first) {
    select.replaceChildren();if(first){const o=el("option",first[1]);o.value=first[0];select.append(o);}
    values.forEach(([v,t])=>{const o=el("option",t);o.value=v;select.append(o);});
  }
  function tag(text){return el("span",text,"resource-tag");}
  function arabic(text,cls){const p=el("p",text,cls);p.lang="ar";p.dir="rtl";return p;}
  function toggle(id) {
    favorites.has(id)?favorites.delete(id):favorites.add(id);
    write(kind+":favorites",[...favorites]);render();
  }
  function switchButton(label,active,fn) {
    const b=button(label,fn);b.setAttribute("aria-pressed",String(active));return b;
  }
  function switches() {
    const root=$("resourceSwitches");root.replaceChildren();
    root.append(switchButton("All",!savedOnly,()=>{savedOnly=false;limit=30;switches();refresh();}),
      switchButton("Bookmarks",savedOnly,()=>{savedOnly=true;limit=30;if(kind==="hadith")$("resourceCategory").value="all";switches();refresh();}));
  }
  function matches() {
    const q=$("resourceSearch").value.trim().toLocaleLowerCase();
    const cat=$("resourceCategory").value,origin=$("resourceOrigin").value;
    return items.filter(n=>{
      if(savedOnly && !favorites.has(n.id))return false;
      if(kind==="names" && ((cat!=="all" && n.gender!==cat)||(origin!=="all" && n.origin!==origin)))return false;
      if(kind!=="names" && kind!=="hadith" && cat!=="all" && n.category!==cat)return false;
      return !q || [n.title,n.name,n.arabic,n.english,n.urdu,n.reference,n.category,n.subtitle,n.meaning,n.origin,n.description,n.text,n.topic,n.number]
        .some(v=>String(v||"").toLocaleLowerCase().includes(q));
    });
  }
  function render() {
    const grid=$("resourceGrid"),list=matches();grid.replaceChildren();
    for(const n of list.slice(0,limit)){
      const card=el("article",undefined,"resource-card"),open=button("",()=>reader(n),"resource-open");
      const label=kind==="names"?n.gender.toLowerCase()+" · "+n.origin:kind==="hadith"?bookName(n.book)+" · #"+n.number:n.category;
      open.append(tag(label),el("h2",n.title||n.name||n.topic));
      if(kind==="dua"||kind==="names") {if(n.arabic)open.append(arabic(n.arabic,"resource-arabic"));}
      const preview=n.subtitle||n.meaning||n.english||n.text||"";
      if(preview)open.append(el("p",preview.length>180?preview.slice(0,177)+"…":preview));
      const mark=button(favorites.has(n.id)?"★":"☆",()=>toggle(n.id),"bookmark-btn");
      mark.setAttribute("aria-label",(favorites.has(n.id)?"Remove bookmark for ":"Bookmark ")+(n.title||n.name||n.topic));
      mark.setAttribute("aria-pressed",String(favorites.has(n.id)));card.append(open,mark);grid.append(card);
    }
    $("resourceStatus").textContent=list.length?"Showing "+Math.min(limit,list.length).toLocaleString()+" of "+list.length.toLocaleString():
      savedOnly?"No bookmarked entries match this view.":"No entries match your search.";
    $("resourceMore").hidden=limit>=list.length;
  }
  function reader(n) {
    const root=$("resourceReader"),run=++readerVersion;root.replaceChildren();
    $("readerKicker").textContent=title+" reader";
    root.append(el("h2",n.title||n.name||n.topic,"reader-title"));
    const actions=el("div",undefined,"button-row"),mark=button(favorites.has(n.id)?"★ Bookmarked":"☆ Bookmark",()=>{
      toggle(n.id);mark.textContent=favorites.has(n.id)?"★ Bookmarked":"☆ Bookmark";
    });
    actions.append(mark);root.append(actions);
    if(kind==="guides"){
      root.append(el("p",n.subtitle,"reader-meta"));
      const checklist=el("section",undefined,"resource-section"),list=el("div",undefined,"guide-checklist");
      const done=new Set(read("checklist:"+n.id,[]));checklist.append(el("h3","Quick checklist"),list);
      n.checklist.forEach(t=>{const l=el("label"),c=el("input");c.type="checkbox";c.checked=done.has(t);
        c.onchange=()=>{c.checked?done.add(t):done.delete(t);write("checklist:"+n.id,[...done]);};
        l.append(c,document.createTextNode(t));list.append(l);
      });root.append(checklist);
      for(const s of n.sections){if(!s.items.length)continue;const sec=el("section",undefined,"resource-section"),ul=el("ul");
        s.items.forEach(t=>ul.append(el("li",t)));sec.append(el("h3",s.title),ul);root.append(sec);}
    } else if(kind==="names"){
      root.append(arabic(n.arabic,"reader-arabic"),el("p",n.gender+" · "+n.origin,"reader-meta"),
        el("h3","Meaning"),el("p",n.meaning,"resource-reader-text"),el("p",n.description,"resource-reader-text"));
    } else if(kind==="dua"){
      if(n.arabic)root.append(arabic(n.arabic,"reader-arabic"));
      for(const [label,value,cls] of [["Transliteration",n.transliteration,""],["English",n.english,""],["Urdu",n.urdu,"urdu"]]){
        if(!value)continue;root.append(el("h3",label),el("p",value,"resource-reader-text "+cls));
      }
      if(n.reference)root.append(el("p",n.reference,"source-note"));
    } else {
      root.append(el("p",bookName(n.book)+" · Hadith "+n.number,"reader-meta"));
      root.append(el("p",n.text,"resource-reader-text"));
      const translations=el("div",undefined,"button-row"),output=el("div");
      for(const [lang,label] of [["ara","Arabic"],["urd","Urdu"]]) {
        if(lang==="urd"&&["nawawi","mishkat"].includes(n.book))continue;
        translations.append(button("Show "+label,async()=>{
          output.textContent="Loading "+label+"…";
          try{const data=await getEdition(lang,n.book);if(run!==readerVersion)return;
            const match=data.hadiths.find(h=>String(h.hadithnumber)===String(n.number));
            output.replaceChildren(el("h3",label),lang==="ara"?arabic(match?.text||"Translation unavailable.","reader-arabic"):
              el("p",match?.text||"Translation unavailable.","resource-reader-text urdu"));
          }catch{if(run===readerVersion)output.textContent=label+" could not be loaded.";}
        }));
      }
      root.append(translations,output,el("p","Source: "+bookName(n.book)+", #"+n.number,"source-note"));
      if(n.grades?.length)root.append(el("p","Source grading: "+n.grades.map(g=>g.grade||g.name||String(g)).join(", "),"source-note"));
    }
    const dialog=$("resourceDialog");if(!dialog.open)dialog.showModal();dialog.scrollTop=0;
  }
  function configure() {
    const category=$("resourceCategory"),origin=$("resourceOrigin");
    if(kind==="hadith"){
      $("categoryLabel").firstChild.textContent="Collection ";
      options(category,books,["all","All collections"]);category.value="bukhari";
      $("resourceSearch").placeholder="Search text or reference number";
    } else if(kind==="names"){
      $("categoryLabel").firstChild.textContent="Gender ";
      options(category,[["BOY","Boys"],["GIRL","Girls"],["ALL","Unisex"]],["all","All names"]);
      $("originLabel").hidden=false;
    } else {
      options(category,[...new Set(items.map(n=>n.category))].sort().map(v=>[v,v]),["all","All categories"]);
    }
    if(kind==="names")options(origin,[...new Set(items.map(n=>n.origin))].sort().map(v=>[v,v]),["all","All origins"]);
  }
  async function loadHadith() {
    const run=++version,chosen=$("resourceCategory").value;
    let selected=chosen==="all"?books.map(b=>b[0]):[chosen];
    if(savedOnly)selected=selected.filter(book=>[...favorites].some(id=>id.startsWith(book+":")));
    items=[];$("resourceGrid").replaceChildren();$("resourceMore").hidden=true;
    if(!selected.length){render();return;}
    $("resourceStatus").textContent="Loading collections…";let failures=0;
    for(const book of selected)try{
      const data=await getEdition("eng",book);if(run!==version)return;
      const chapters=data.metadata?.sections||{},details=data.metadata?.section_details||{};
      const ranges=Object.entries(details).map(([k,v])=>[chapters[k],v]);
      for(const h of data.hadiths){
        const chapter=h.chapter||ranges.find(([,r])=>h.hadithnumber>=r.hadithnumber_first && h.hadithnumber<=r.hadithnumber_last)?.[0];
        items.push({id:book+":"+h.hadithnumber,book,number:h.hadithnumber,topic:chapter||bookName(book)+" #"+h.hadithnumber,
          text:h.text||"",grades:h.grades||[]});
      }
      render();
    }catch{if(run!==version)return;failures++;}
    if(failures)$("resourceStatus").textContent=items.length?"Some collections could not be loaded. Select a collection to retry.":"Hadith collection could not be loaded. Check your connection and select a collection to retry.";
  }
  function refresh(){if(kind==="hadith")loadHadith();else render();}
  $("resourceMore").onclick=()=>{limit+=30;render();};
  $("resourceSearch").oninput=()=>{limit=30;render();};
  $("resourceCategory").onchange=()=>{limit=30;if(kind==="hadith")loadHadith();else render();};
  $("resourceOrigin").onchange=()=>{limit=30;render();};
  $("closeResource").onclick=()=>$("resourceDialog").close();
  $("resourceDialog").addEventListener("close",()=>readerVersion++);
  if(kind==="hadith"){
    configure();switches();
    $("resourceSource").append(document.createTextNode("Collection data from "));
    const a=el("a","Hadith API");a.href="https://github.com/fawazahmed0/hadith-api";a.target="_blank";a.rel="noopener";
    $("resourceSource").append(a,document.createTextNode(". Grades are shown only when provided by the source."));
    const mishkat=el('a','Mishkat source');mishkat.href='https://github.com/AhmedBaset/hadith-json/tree/v1.2.0';mishkat.target='_blank';mishkat.rel='noopener';
    $("resourceSource").append(document.createTextNode(' '),mishkat);
    loadHadith();
  } else {
    const url=kind==="dua"?"duas/index.json":"islamic-data/"+kind+".json";
    fetch(url).then(r=>{if(!r.ok)throw Error();return r.json();}).then(data=>{
      items=kind==="dua"?data.duas||[]:data;configure();switches();render();
    }).catch(()=>{$("resourceStatus").textContent="The library could not be loaded. Refresh to try again.";});
  }
})();
