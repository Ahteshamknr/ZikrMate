(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const read = (key, fallback) => {
    try { return JSON.parse(localStorage.getItem("zikrHome:" + key)) ?? fallback; }
    catch { return fallback; }
  };
  const write = (key, value) => {
    try { localStorage.setItem("zikrHome:" + key, JSON.stringify(value)); } catch {}
  };
  const headerIcons = {
    settings:'<circle cx="12" cy="12" r="3"/><path d="m10 3-.6 2.2-2 .9-2-.9-2 3.5 1.7 1.6v2.4L3.4 14l2 3.5 2-.8 2 .9.6 2.4h4l.6-2.4 2-.9 2 .8 2-3.5-1.7-1.3v-2.4l1.7-1.6-2-3.5-2 .9-2-.9L14 3z"/>',
    alerts:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 20a2 2 0 0 0 4 0"/>'
  };
  document.querySelectorAll(".home-header-action").forEach(el=>{
    el.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">' + headerIcons[el.dataset.icon||el.dataset.homeTool] + '</svg>';
  });
  const bell=document.querySelector('[data-icon="alerts"]');
  if(bell&&window.ZikrPreferences)ZikrPreferences.announcements().then(list=>{
    const seen=new Set(ZikrPreferences.read('zikrmateReadAnnouncements',[]));
    if(list.some(a=>!seen.has(String(a.id||a.title)))){const dot=document.createElement('i');dot.className='unread-dot';dot.setAttribute('aria-hidden','true');bell.append(dot);bell.setAttribute('aria-label','Notifications, unread announcements');}
  }).catch(()=>{});
  const dayKey = (d = new Date()) => [d.getFullYear(), String(d.getMonth()+1).padStart(2,"0"), String(d.getDate()).padStart(2,"0")].join("-");
  const icons = {
    Calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-13 4h2m4 0h2m-8 4h2"/>',
    Tasbih:'<path d="M12 3a9 9 0 1 0 9 9M12 7a5 5 0 1 0 5 5M12 11a1 1 0 1 0 1 1M17 3l4 4m-4 0 4-4"/>',
    Prayer:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l4 2"/>',
    Deeniyat:'<path d="M3 5c4-1 7 0 9 2 2-2 5-3 9-2v13c-4-1-7 0-9 2-2-2-5-3-9-2zM12 7v13"/>',
    Quran:'<path d="M4 5c3-1 6 0 8 2 2-2 5-3 8-2v13c-3-1-6 0-8 2-2-2-5-3-8-2zM12 7v13M7 9l2 1m6 0 2-1"/>',
    Qibla:'<circle cx="12" cy="12" r="9"/><path d="m15 9-2 4-4 2 2-4z"/>',
    Rakats:'<path d="m3 7 2 2 3-4m3 2h10M3 14l2 2 3-4m3 2h10M11 20h10"/>',
    Naats:'<path d="M9 18V5l11-2v13M9 8l11-2"/><ellipse cx="6" cy="18" rx="3" ry="2"/><ellipse cx="17" cy="16" rx="3" ry="2"/>',
    Dua:'<path d="M12 20 4 12a5 5 0 0 1 8-6 5 5 0 0 1 8 6z"/>',
    Hadith:'<path d="M6 3h10l4 4v14H6zM15 3v5h5M9 12h8m-8 4h8"/>',
    Guides:'<path d="m2 9 10-5 10 5-10 5zM6 12v5c4 3 8 3 12 0v-5m4-3v7"/>',
    Names:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-5 3-8 8-8s8 3 8 8"/>',
    Zakat:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 12h2m4 0h2m-8 4h2m4 0h2"/>'
  };
  const tiles = [
    ["Tasbih","#36d9dd","tasbih.html"],["Prayer","#5dc9ec","masjid-timings.html"],["Deeniyat","#facc15","deeniyat.html"],
    ["Quran","#2dd4bf","quran.html"],["Qibla","#4ade80","qibla.html"],["Rakats","#38bdf8","rakats.html"],
    ["Naats","#60a5fa","naats.html"],["Dua","#34d399","duas.html"],["Hadith","#fbbf24","hadith.html"],
    ["Guides","#a78bfa","guides.html"],["Names","#f472b6","names.html"],["Zakat","#10b981","zakat.html"]
  ];
  const grid = $("homeTileGrid");
  for (const [name,color,href] of tiles) {
    const el = document.createElement(href ? "a" : "button");
    el.className = "home-tile";
    el.style.setProperty("--tile-color",color);
    if (href) el.href = href;
    else el.dataset.homeTool = name;
    el.innerHTML = '<span class="tile-icon" aria-hidden="true"><svg viewBox="0 0 24 24">' + icons[name] + '</svg></span><span>' + name + '</span>';
    grid.append(el);
  }
  // The mobile app shows Live only when a broadcast is enabled.
  (async()=>{try{
    const base='https://www.gstatic.com/firebasejs/10.12.0/';
    const [app,db]=await Promise.all([import(base+'firebase-app.js'),import(base+'firebase-firestore.js')]);
    const instance=app.getApps().find(a=>a.name==='home-live')||app.initializeApp({apiKey:'AIzaSyADYURMHZnGC3BQU9XfOq7E11guMIx_3JU',projectId:'zikrmate-a4546'},'home-live');
    const data=(await db.getDoc(db.doc(db.getFirestore(instance),'app_config','live'))).data();
    if(!data||!(data.enabled??data.liveEnabled))return;
    const a=document.createElement('a');a.className='home-tile';a.href='live.html';a.style.setProperty('--tile-color','#fb7185');
    a.innerHTML='<span class="tile-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="2"/><path d="M8 8a6 6 0 0 0 0 8m8-8a6 6 0 0 1 0 8M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14"/></svg></span><span>Live</span>';grid.append(a);
  }catch{}})();
  function updateDate() {
    const now = new Date();
    $("homeGregorian").textContent = new Intl.DateTimeFormat("en",{weekday:"long",day:"numeric",month:"long",year:"numeric"}).format(now);
    try {
      const h=window.ZikrHijriDate.convert(now);$("hijriDate").textContent="Today · "+h.day+" "+h.name+" "+h.year+" AH";
    } catch { $("hijriDate").textContent = "Islamic calendar unavailable"; }
  }
  const fard = [["Fajr",2],["Dhuhr",4],["Asr",4],["Maghrib",3],["Isha",4]];
  function updateStats() {
    const records = read("zikr",{}), today = dayKey();
    const count = Number(records[today] || 0);
    let streak = 0, cursor = new Date();
    if (!count) cursor.setDate(cursor.getDate()-1);
    while (Number(records[dayKey(cursor)] || 0)>0 && streak<36600) {
      streak++; cursor.setDate(cursor.getDate()-1);
    }
    const sharedStreak = window.ZikrTasbih ? ZikrTasbih.streak() : streak;
    const sharedCount = window.ZikrTasbih ? ZikrTasbih.today() : count;
    $("homeStreak").textContent = sharedStreak + (sharedStreak===1 ? " day" : " days");
    $("homeZikr").textContent = sharedCount.toLocaleString();
    const salah = read("salah",{})[today] || [];
    const done = window.ZikrRakat ? ZikrRakat.stats(today).categories.Fard.done : fard.reduce((sum,[name,n]) => sum + (salah.includes(name) ? n : 0),0);
    $("homeSalahText").textContent = done + " of 17 fard rakats";
    $("homeSalahBar").style.width = (done/17*100) + "%";
  }
  function increment() {
    if(window.ZikrTasbih) {
      const complete=ZikrTasbih.increment();
      window.TasbihCommunity?.onTap(complete);
      return ZikrTasbih.today();
    }
    const records = read("zikr",{}), today = dayKey();
    records[today] = Number(records[today] || 0) + 1;
    write("zikr",records); updateStats();
    return records[today];
  }
  window.updateHomePrayerSchedule = (entries,next,display) => {
    const box = $("homeSchedule");
    const version=JSON.stringify([entries,next?.name,entries.length?entries.map(([,v,a])=>[display(v),a?display(a):'']):[]]);
    if(box.dataset.version===version)return;
    box.dataset.version=version;
    box.replaceChildren();
    if (!entries.length) {
      const p = document.createElement("p"), a = document.createElement("a");
      p.textContent = "Choose a masjid to view its schedule.";
      a.href = "masjid-timings.html"; a.textContent = "Open masjid finder ↗";
      box.append(p,a); return;
    }
    for (const [name,value,azan] of entries) {
      const row = document.createElement("div"), label = document.createElement("span"), time = document.createElement("strong");
      row.className = "schedule-row" + (next?.name===name ? " is-next" : "");
      label.textContent = name + (next?.name===name ? " · Next" : "");
      time.textContent = display(value) + (azan ? " · Azan " + display(azan) : "");
      row.append(label,time); box.append(row);
    }
  };
  const inspiration = {
    Ayah:[
      ["إِنَّ مَعَ الْعُسْرِ يُسْرًا","Indeed, with hardship will be ease.","Surah Ash-Sharh · 94:6"],
      ["فَاذْكُرُونِي أَذْكُرْكُمْ","So remember Me; I will remember you.","Surah Al-Baqarah · 2:152"],
      ["وَمَنْ يَتَوَكَّلْ عَلَى اللَّهِ فَهُوَ حَسْبُهُ","And whoever relies upon Allah, then He is sufficient for him.","Surah At-Talaq · 65:3"]
    ],
    Hadith:[
      ["خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ","The best among you are those who learn the Quran and teach it.","Sahih al-Bukhari 5027"],
      ["إِنَّمَا الأَعْمَالُ بِالنِّيَّاتِ","Actions are judged by motives, so each person will have what they intended.","Sahih al-Bukhari 1"]
    ],
    Dua:[
      ["رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ","Our Lord, give us good in this world and good in the Hereafter, and protect us from the punishment of the Fire.","Quran 2:201"],
      ["رَبِّ اشْرَحْ لِي صَدْرِي وَيَسِّرْ لِي أَمْرِي","My Lord, expand my chest and ease my task.","Quran 20:25–26"]
    ]
  };
  let active = "Ayah", inspirationText = "";
  function renderInspiration(type) {
    active = type;
    const day = Math.floor(Date.UTC(new Date().getFullYear(),new Date().getMonth(),new Date().getDate())/86400000);
    const list = inspiration[type], [arabic,english,source] = list[day%list.length];
    const content = $("inspirationContent"); content.replaceChildren();
    for (const [cls,txt] of [["inspiration-arabic",arabic],["inspiration-translation",english],["inspiration-source",source]]) {
      const el = document.createElement("div"); el.className = cls; el.textContent = txt;
      if (cls==="inspiration-arabic") { el.lang="ar"; el.dir="rtl"; }
      content.append(el);
    }
    inspirationText = [arabic,english,source].join("\n");
    document.querySelectorAll("[data-inspiration]").forEach(b => b.setAttribute("aria-selected",String(b.dataset.inspiration===type)));
    $("inspirationStatus").textContent = "";
  }
  document.querySelectorAll("[data-inspiration]").forEach(b => b.addEventListener("click",()=>renderInspiration(b.dataset.inspiration)));
  $("copyInspiration").onclick = async () => {
    try { await navigator.clipboard.writeText(inspirationText); $("inspirationStatus").textContent="Copied"; }
    catch { $("inspirationStatus").textContent="Copy unavailable in this browser"; }
  };
  $("shareInspiration").onclick = async () => {
    if (!navigator.share) { $("inspirationStatus").textContent="Sharing unavailable in this browser"; return; }
    try { await navigator.share({text:inspirationText}); } catch {}
  };
  const dialog = $("homeToolDialog"), body = $("homeToolContent");
  const appUrl = "https://play.google.com/store/apps/details?id=com.ahteshamtech.zikrmate";
  function openDialog(title) {
    $("homeToolTitle").textContent = title; body.replaceChildren();
    if (!dialog.open) dialog.showModal();
  }
  function paragraph(text) {
    const p=document.createElement("p"); p.textContent=text; body.append(p); return p;
  }
  function button(label,fn) {
    const b=document.createElement("button"); b.className="tool-button"; b.textContent=label; b.onclick=fn; body.append(b); return b;
  }
  function link(label,url) {
    const a=document.createElement("a"); a.href=url; a.textContent=label; body.append(a); return a;
  }
  function showRakats() {
    openDialog("Rakats");
    paragraph("Track today’s completed fard prayers on this browser.");
    for (const [name,n] of fard) {
      const label=document.createElement("label"), input=document.createElement("input");
      input.type="checkbox"; input.checked=(read("salah",{})[dayKey()]||[]).includes(name);
      input.onchange=()=>{
        const record=read("salah",{}), set=new Set(record[dayKey()]||[]);
        if(input.checked) set.add(name); else set.delete(name);
        record[dayKey()]=[...set]; write("salah",record); updateStats();
      };
      label.append(input,document.createTextNode(" " + name + " · " + n + " fard")); body.append(label);
    }
  }
  function openTool(name) {
    if(name==="increment") { increment(); return; }
    if(name==="Rakats") { showRakats(); return; }
    openDialog(name==="settings" ? "Settings" : name==="alerts" ? "Prayer reminders" : name);
    if(name==="Tasbih") {
      paragraph("Count your zikr throughout the day.");
      const count=document.createElement("div"); count.className="tool-counter";
      const current=()=>Number(read("zikr",{})[dayKey()]||0);
      count.textContent=current(); body.append(count);
      button("Count +1",()=>{count.textContent=increment();});
    } else if(name==="Qibla") {
      paragraph("Find the direction of the Kaaba from your current location.");
      const result=paragraph("");
      button("Use my location",()=>{
        if(!navigator.geolocation) {result.textContent="Location is unavailable.";return;}
        result.textContent="Getting location…";
        navigator.geolocation.getCurrentPosition(pos=>{
          const rad=x=>x*Math.PI/180, lat=rad(pos.coords.latitude), target=rad(21.4225), diff=rad(39.8262-pos.coords.longitude);
          const bearing=(Math.atan2(Math.sin(diff),Math.cos(lat)*Math.tan(target)-Math.sin(lat)*Math.cos(diff))*180/Math.PI+360)%360;
          result.textContent="Qibla bearing: " + bearing.toFixed(1) + "° clockwise from true north.";
        },()=>{result.textContent="Location was unavailable or permission was denied.";});
      });
    } else if(name==="settings") {
      const label=document.createElement("label"), input=document.createElement("input");
      input.type="checkbox"; input.checked=localStorage.getItem("zikrmate24Hour")==="true";
      input.onchange=()=>{localStorage.setItem("zikrmate24Hour",String(input.checked));window.dispatchEvent(new Event("homeClockChanged"));};
      label.append(input,document.createTextNode(" Use 24-hour prayer times")); body.append(label);
      link("Open masjid finder ↗","masjid-timings.html");
    } else if(name==="alerts") {
      paragraph("Manage prayer reminders and Adhan preferences in the ZikrMate app.");
      link("Open ZikrMate on Google Play ↗",appUrl);
    } else if(name==="Dua" || name==="Hadith") {
      const type=name==="Dua" ? "Dua" : "Hadith";
      for(const [ar,en,source] of inspiration[type]) {
        const a=paragraph(ar); a.lang="ar"; a.dir="rtl";
        paragraph(en + " · " + source);
      }
    } else if(name==="Naats") {
      paragraph("Naat collection");
      fetch("naats/index.json").then(r=>{if(!r.ok)throw Error();return r.json();}).then(data=>{
        if(!dialog.open || $("homeToolTitle").textContent!==name) return;
        for(const item of (data.naats||[]).slice(0,20)) {
          if(!item.lyricsUrl || !/^[a-z0-9-]+\.txt$/i.test(item.lyricsUrl.split("/").pop())) continue;
          const b=document.createElement("button"); b.className="tool-button"; b.textContent=item.title;
          b.onclick=async()=>{try {const r=await fetch("naats/lyrics/" + item.lyricsUrl.split("/").pop());if(!r.ok)throw Error();const text=await r.text();openDialog(item.title);paragraph(text).style.whiteSpace="pre-wrap";}catch{paragraph("Lyrics unavailable.");}};
          body.append(b);
        }
      }).catch(()=>paragraph("Naat collection unavailable."));
    } else if(name==="Zakat") {
      paragraph("Estimate 2.5% of eligible zakatable wealth when it meets your applicable nisab and holding requirements.");
      const label=document.createElement("label"), input=document.createElement("input"), result=paragraph("");
      label.textContent="Eligible wealth (your currency)"; input.type="number";input.min="0";input.step="any";label.append(input);body.prepend(label);
      input.oninput=()=>{result.textContent=input.value && Number(input.value)>=0 ? "Estimated amount: " + (Number(input.value)*.025).toFixed(2) : "";};
    } else if(name==="Deeniyat") {
      paragraph("Arabic reading practice");
      paragraph("ا Alif · ب Ba · ت Ta · ث Tha · ج Jim · ح Ha · خ Kha");
      link("Read the Qur’an ↗","quran.html");
    } else if(name==="Names") {
      paragraph("A few Muslim names and their meanings");
      paragraph("Maryam · Maryam"); paragraph("Yusuf · Joseph"); paragraph("Amina · Trustworthy");
    } else if(name==="Guides") {
      paragraph("Explore the essentials");
      link("Find a masjid and prayer times ↗","masjid-timings.html");
      body.append(document.createElement("br"));
      link("Open the Qur’an reader ↗","quran.html");
      paragraph("More detailed guides are available in the app.");
      link("Open ZikrMate on Google Play ↗",appUrl);
    }
  }
  document.addEventListener("click",e=>{
    const target=e.target.closest("[data-home-tool]");
    if(target) openTool(target.dataset.homeTool);
  });
  dialog.addEventListener("click",e=>{if(e.target===dialog) dialog.close();});
  function refreshDay(){updateDate();updateStats();renderInspiration(active);}
  refreshDay();
  window.addEventListener("tasbih:change",updateStats);
  window.addEventListener("rakat:change",updateStats);
  window.addEventListener("tasbih:sync-error",e=>{
    let notice=$("homeTasbihNotice");
    if(!notice) {
      notice=document.createElement("p");notice.id="homeTasbihNotice";notice.setAttribute("role","status");
      document.querySelector(".home-progress-grid").after(notice);
    }
    notice.textContent=e.detail;
  });
  let lastDay=dayKey();
  setInterval(()=>{if(dayKey()!==lastDay){lastDay=dayKey();refreshDay();}},30000);
})();
