(() => {
  'use strict';
  const $=id=>document.getElementById(id),store=window.ZikrRakat;
  const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
  let date=store.day(),chartVersion='';
  const display=d=>new Intl.DateTimeFormat(undefined,{weekday:'short',day:'numeric',month:'short'}).format(new Date(d+'T12:00:00'));
  const status=t=>$('trackerStatus').textContent=t;
  function render(){
    const focusKey=document.activeElement?.dataset.focusKey;
    const state=store.get(),stats=store.stats(date),done=new Set(state.logs[date]||[]);
    $('selectedDate').textContent=display(date);$('dateHint').textContent=date===store.day()?'Today':'Previous day';
    $('nextDate').disabled=date>=store.day();$('todayDate').disabled=date===store.day();
    const week=$('weekStrip');week.replaceChildren();
    for(let i=6;i>=0;i--){const d=store.shift(store.day(),-i),s=store.stats(d),b=el('button',undefined,'week-day');b.type='button';b.dataset.focusKey='day:'+d;b.setAttribute('aria-pressed',String(d===date));
      b.append(el('small',new Intl.DateTimeFormat(undefined,{weekday:'short'}).format(new Date(d+'T12:00:00'))),el('strong',String(Number(d.slice(-2)))),el('span',s.done+'/'+s.total));
      b.onclick=()=>{date=d;render();};week.append(b);}
    $('progressText').textContent=stats.done+' / '+stats.total+' rakats';$('rakatProgress').style.width=(stats.total?stats.done/stats.total*100:0)+'%';
    const categories=$('categoryStats');categories.replaceChildren();
    for(const [name,s] of Object.entries(stats.categories)){const pill=el('div',undefined,'category-stat');pill.dataset.category=name;pill.append(el('small',name),el('strong',s.done+' / '+s.total));categories.append(pill);}
    const cards=$('prayerCards');cards.replaceChildren();
    for(const plan of store.plans(state.settings)){
      const card=el('article',undefined,'prayer-tool-card'),head=el('div',undefined,'prayer-tool-head');
      const count=plan.groups.filter(g=>done.has(g.id)).reduce((a,g)=>a+g.count,0),total=plan.groups.reduce((a,g)=>a+g.count,0);
      head.append(el('h3',plan.name),el('span',count+' / '+total));card.append(head);
      for(const g of plan.groups){const label=el('label',undefined,'group-toggle');label.dataset.category=g.category;
        const input=el('input');input.type='checkbox';input.dataset.focusKey='group:'+g.id;input.checked=done.has(g.id);input.onchange=()=>store.toggle(date,g.id);
        const copy=el('span');copy.append(el('strong',g.title),el('small',g.category+(g.note?' · '+g.note:'')));
        label.append(input,copy,el('b',g.count+' rakat'));card.append(label);}
      cards.append(card);
    }
    $('markFard').disabled=stats.categories.Fard.done===stats.categories.Fard.total;$('resetDay').disabled=!done.size;
    $('includeNafl').checked=state.settings.includeNafl;$('includeGhair').checked=state.settings.includeGhairMuakkadah;$('witrCount').value=state.settings.witrRakats;
    const chart=$('chartContent'),signature=JSON.stringify(state.settings);
    if(chartVersion!==signature){chartVersion=signature;chart.replaceChildren();
    for(const p of store.plans(state.settings)){const row=el('article',undefined,'chart-row'),head=el('div',undefined,'chart-head');
      head.append(el('h3',p.name),el('span',p.groups.reduce((n,g)=>n+g.count,0)+' rakats','chart-total'));row.append(head);
      for(const g of p.groups){const line=el('div',undefined,'chart-line');line.dataset.category=g.category;
        const label=el('span',g.title+(g.note?' · '+g.note:''),'chart-label');line.append(el('span',g.category,'chart-badge'),label,el('strong',String(g.count)));row.append(line);}chart.append(row);}}
    if(focusKey)[...document.querySelectorAll('[data-focus-key]')].find(n=>n.dataset.focusKey===focusKey)?.focus({preventScroll:true});
  }
  for(const b of document.querySelectorAll('[data-tab]'))b.onclick=()=>{
    for(const t of document.querySelectorAll('[data-tab]')){const selected=t===b;t.setAttribute('aria-selected',String(selected));$(t.dataset.tab+'Panel').hidden=!selected;}
    status('');if(b.dataset.tab==='circle')window.RakatCircle?.open();
  };
  $('previousDate').onclick=()=>{date=store.shift(date,-1);render();};$('nextDate').onclick=()=>{if(date<store.day())date=store.shift(date,1);render();};
  $('todayDate').onclick=()=>{date=store.day();render();};$('markFard').onclick=()=>{store.markFard(date);status('Fard prayers marked complete.');};
  $('resetDay').onclick=()=>{if(confirm('Clear all marks for '+display(date)+'?')){store.clear(date);status('Selected day cleared.');}};
  $('includeNafl').onchange=e=>store.settings({includeNafl:e.target.checked});$('includeGhair').onchange=e=>store.settings({includeGhairMuakkadah:e.target.checked});
  $('witrCount').onchange=e=>store.settings({witrRakats:Number(e.target.value)});
  $('shareProgress').onclick=async()=>{const s=store.stats(date),text=`ZikrMate · ${display(date)}: ${s.done}/${s.total} rakats completed.`;
    try{if(navigator.share)await navigator.share({text});else if(navigator.clipboard){await navigator.clipboard.writeText(text);status('Progress copied.');}else status(text);}catch(e){if(e.name!=='AbortError')status(text);}};
  window.addEventListener('rakat:change',render);render();
})();
