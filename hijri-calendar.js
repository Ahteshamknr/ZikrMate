(() => {
  'use strict';
  const {convert,occasions}=window.ZikrHijriDate;
  const $=id=>document.getElementById(id),today=new Date(),dateAt=(y,m,d)=>new Date(y,m,d,12);
  const fmt=(d,options)=>new Intl.DateTimeFormat('en',options).format(d);
  const hijri=h=>`${h.day} ${h.name} ${h.year} AH`;
  const same=(a,b)=>a.getFullYear()===b.getFullYear()&&a.getMonth()===b.getMonth()&&a.getDate()===b.getDate();
  let month=dateAt(today.getFullYear(),today.getMonth(),1),selected=dateAt(today.getFullYear(),today.getMonth(),today.getDate());
  const match=h=>occasions.filter(o=>o[1]===h.day&&o[2]===h.month);
  function detail(){const h=convert(selected),events=match(h);$('selectedHijri').textContent=hijri(h);
    $('selectedGregorian').textContent=fmt(selected,{weekday:'long',day:'numeric',month:'long',year:'numeric'});
    const box=$('selectedEvents');box.replaceChildren();
    for(const [title,,,desc] of events){const p=document.createElement('p');p.textContent=title+' · '+desc;box.append(p);}
    if(!events.length){const p=document.createElement('p');p.textContent='No listed occasion on this date.';box.append(p);}}
  function draw(){const y=month.getFullYear(),m=month.getMonth(),last=dateAt(y,m+1,0).getDate();
    $('monthTitle').textContent=fmt(month,{month:'long',year:'numeric'});
    const grid=$('calendarGrid');grid.replaceChildren();
    for(let i=0;i<month.getDay();i++){const blank=document.createElement('span');blank.className='cal-blank';grid.append(blank);}
    for(let d=1;d<=last;d++){const date=dateAt(y,m,d),h=convert(date),b=document.createElement('button');b.type='button';b.className='cal-day';
      b.setAttribute('aria-label',fmt(date,{dateStyle:'full'})+', '+hijri(h));b.setAttribute('aria-pressed',String(same(date,selected)));
      if(same(date,today))b.classList.add('today');if(match(h).length)b.classList.add('occasion');
      const g=document.createElement('strong'),n=document.createElement('small');g.textContent=d;n.textContent=h.day+' '+h.name;b.append(g,n);
      b.onclick=()=>{selected=date;draw();detail();};grid.append(b);}}
  function move(n){month=dateAt(month.getFullYear(),month.getMonth()+n,1);selected=month;draw();detail();}
  $('prevMonth').onclick=()=>move(-1);$('nextMonth').onclick=()=>move(1);
  $('todayButton').onclick=()=>{month=dateAt(today.getFullYear(),today.getMonth(),1);selected=dateAt(today.getFullYear(),today.getMonth(),today.getDate());draw();detail();};
  $('todayHijri').textContent=hijri(convert(today));$('todayGregorian').textContent=fmt(today,{weekday:'long',day:'numeric',month:'long',year:'numeric'});
  const upcoming=$('upcomingEvents');let count=0;
  for(let i=0;i<400&&count<6;i++){const d=dateAt(today.getFullYear(),today.getMonth(),today.getDate()+i),events=match(convert(d));
    for(const [title,,,desc,major] of events){const b=document.createElement('button');b.className='occasion-row';b.type='button';
      const name=document.createElement('strong'),date=document.createElement('small');name.textContent=title;date.textContent=fmt(d,{day:'numeric',month:'short',year:'numeric'})+(major?' · Key occasion':'');b.append(name,date);
      b.title=desc;b.onclick=()=>{selected=d;month=dateAt(d.getFullYear(),d.getMonth(),1);draw();detail();$('calendarGrid').scrollIntoView({block:'center'});};upcoming.append(b);count++;}}
  draw();detail();
})();
