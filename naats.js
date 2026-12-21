(() => {
  "use strict";
  const $=id=>document.getElementById(id);
  const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
  const button=(text,fn,cls="secondary")=>{const b=el("button",text,cls);b.type="button";b.onclick=fn;return b;};
  const prefix="zikrmate:naats:v1:";
  const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(prefix+key))??fallback;}catch{return fallback;}};
  const write=(key,value)=>{try{localStorage.setItem(prefix+key,JSON.stringify(value));return true;}catch{return false;}};
  let bookmarks=new Set(read("bookmarks",[])),saved=read("saved",{}),items=[],filter="all",initial="All",limit=48,readerVersion=0;
  let current=null,fontSize=Number(read("fontSize",18));
  const collator=new Intl.Collator(undefined,{sensitivity:"base",numeric:true});
  const letter=n=>(n.title.match(/[\p{L}\p{N}]/u)?.[0]||"#").toLocaleUpperCase();
  const validPath=p=>typeof p==="string" && /^lyrics\/[a-z0-9-]+\.txt$/i.test(p);
  function message(text){$("libraryStatus").textContent=text;}
  function bookmark(item) {
    if(bookmarks.has(item.id))bookmarks.delete(item.id);else bookmarks.add(item.id);
    if(!write("bookmarks",[...bookmarks])){message("Unable to save bookmarks on this device.");return;}
    render();
  }
  function initials() {
    const root=$("naatLetters");root.replaceChildren();
    const letters=["All",...new Set(items.map(letter))].sort((a,b)=>a==="All"?-1:b==="All"?1:collator.compare(a,b));
    for(const c of letters){const b=button(c,()=>{initial=c;limit=48;initials();render();},"");b.setAttribute("aria-pressed",String(c===initial));root.append(b);}
  }
  function matches() {
    const query=$("naatSearch").value.trim().toLocaleLowerCase();
    const source=filter==="saved"?Object.values(saved).map(x=>x.item):items;
    return source.filter(n=>(filter!=="bookmarks"||bookmarks.has(n.id)) &&
      (initial==="All"||letter(n)===initial) &&
      (!query||[n.title,n.author,n.category].some(v=>String(v||"").toLocaleLowerCase().includes(query))))
      .sort((a,b)=>($("naatSort").value==="za"?-1:1)*collator.compare(a.title,b.title));
  }
  function render() {
    const grid=$("naatGrid"),list=matches();grid.replaceChildren();
    for(const n of list.slice(0,limit)) {
      const card=el("article",undefined,"naat-tile"),open=button("",()=>reader(n),"naat-open");
      const cover=el("span",letter(n),"naat-cover"),info=el("span");
      info.append(el("strong",n.title,"naat-title"),el("small",n.author||"Naat library"));open.append(cover,info);
      const mark=button(bookmarks.has(n.id)?"★":"☆",()=>bookmark(n),"bookmark-btn");
      mark.setAttribute("aria-label",(bookmarks.has(n.id)?"Remove bookmark for ":"Bookmark ")+n.title);
      mark.setAttribute("aria-pressed",String(bookmarks.has(n.id)));card.append(open,mark);grid.append(card);
    }
    message(list.length?("Showing "+Math.min(limit,list.length)+" of "+list.length+" naats"):
      filter==="saved"?"No saved lyrics match this view.":filter==="bookmarks"?"No bookmarked naats match this view.":"No naats match your search.");
    $("moreNaats").hidden=limit>=list.length;
    document.querySelectorAll("[data-filter]").forEach(b=>b.setAttribute("aria-selected",String(b.dataset.filter===filter)));
  }
  async function lyrics(item) {
    if(saved[item.id]?.text)return saved[item.id].text;
    if(item.lyrics)return item.lyrics;
    if(!validPath(item.lyricsUrl))throw Error("No lyrics available.");
    const r=await fetch("naats/"+item.lyricsUrl);if(!r.ok)throw Error("Lyrics could not be loaded.");return (await r.text()).trim();
  }
  function mediaUrl(raw) {
    try{const u=new URL(raw);return ["https:","http:"].includes(u.protocol)?u.href:"";}catch{return "";}
  }
  async function reader(item) {
    current=item;const version=++readerVersion,root=$("naatReader");root.replaceChildren();
    const title=el("h2",item.title,"reader-title"),meta=el("p",item.author||"Naat library","reader-meta"),actions=el("div",undefined,"button-row");
    const status=el("p","Loading lyrics…","reader-message");status.setAttribute("role","status");
    const text=el("div",undefined,"lyrics-text");text.dir="auto";text.style.fontSize=fontSize+"px";
    const mark=button(bookmarks.has(item.id)?"★ Bookmarked":"☆ Bookmark",()=>{
      bookmark(item);mark.textContent=bookmarks.has(item.id)?"★ Bookmarked":"☆ Bookmark";
    });
    const save=button(saved[item.id]?"✓ Saved lyrics":"Save lyrics",async()=>{
      if(saved[item.id]){delete saved[item.id];write("saved",saved);save.textContent="Save lyrics";status.textContent="Saved lyrics removed.";render();return;}
      try{
        const content=await lyrics(item);if(!content)throw Error();
        saved[item.id]={item,text:content};
        if(!write("saved",saved)){delete saved[item.id];throw Error("Storage is full.");}
        save.textContent="✓ Saved lyrics";status.textContent="Lyrics saved on this device.";render();
      }catch(e){status.textContent=e.message==="Storage is full."?e.message:"Could not save lyrics.";}
    });
    const share=button("Share",async()=>{
      const url=new URL(location.href);url.searchParams.set("id",item.id);
      try{if(navigator.share)await navigator.share({title:item.title,url:url.href});else {await navigator.clipboard.writeText(url.href);status.textContent="Link copied.";}}
      catch{status.textContent="Sharing was unavailable.";}
    });
    const resize=delta=>{fontSize=Math.max(14,Math.min(30,fontSize+delta));text.style.fontSize=fontSize+"px";write("fontSize",fontSize);};
    actions.append(mark,save,share,button("A−",()=>resize(-2)),button("A+",()=>resize(2)));
    const sequence=matches(),position=sequence.findIndex(n=>n.id===item.id),navigation=el("div",undefined,"button-row reader-navigation");
    if(position>=0){
      const previous=button("← Previous",()=>reader(sequence[position-1]));
      const next=button("Next →",()=>reader(sequence[position+1]));
      previous.disabled=position===0;next.disabled=position===sequence.length-1;
      navigation.append(previous,el("span",(position+1)+" / "+sequence.length,"reader-message"),next);
    }
    root.append(title,meta,actions);
    const url=mediaUrl(item.mediaUrl);
    if(url){
      if(/\.(mp3|m4a|ogg|wav)(\?|$)/i.test(url)){const audio=el("audio");audio.controls=true;audio.preload="none";audio.src=url;root.append(audio);}
      else {const link=el("a","Open recording ↗","secondary");link.href=url;link.target="_blank";link.rel="noopener";root.append(link);}
    }
    root.append(status,text,navigation);
    if(!$("naatDialog").open)$("naatDialog").showModal();
    $("naatDialog").scrollTop=0;
    try{const content=await lyrics(item);if(version!==readerVersion)return;text.textContent=content;status.textContent=content?"":"Lyrics are unavailable.";}
    catch{if(version===readerVersion)status.textContent="Could not load lyrics. Try reopening when connected.";}
  }
  document.querySelectorAll("[data-filter]").forEach(b=>b.onclick=()=>{filter=b.dataset.filter;initial="All";limit=48;initials();render();});
  $("naatSearch").oninput=()=>{limit=48;render();};$("naatSort").onchange=()=>{limit=48;render();};
  $("moreNaats").onclick=()=>{limit+=48;render();};
  $("closeNaat").onclick=()=>$("naatDialog").close();
  $("naatDialog").addEventListener("close",()=>{readerVersion++;$("naatReader").replaceChildren();current=null;});
  async function load() {
    try{
      const r=await fetch("naats/index.json");if(!r.ok)throw Error();const data=await r.json();
      items=Array.isArray(data)?data:data.naats||[];write("index",items);
    }catch{items=read("index",[]);}
    $("naatCount").textContent=items.length.toLocaleString()+" naats";
    initials();render();
    if(!items.length){message("Library could not be loaded.");return;}
    const id=new URLSearchParams(location.search).get("id"),item=items.find(n=>n.id===id);
    if(item)reader(item);
  }
  load();
})();
