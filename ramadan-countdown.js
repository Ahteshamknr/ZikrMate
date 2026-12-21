(() => {
  'use strict';
  const $=id=>document.getElementById(id),banner=document.querySelector('.event-banner');
  if(!banner||!window.ZikrHijriDate)return;
  let target,dayKey='';
  function findTarget(now){
    const today=new Date(now.getFullYear(),now.getMonth(),now.getDate());
    dayKey=today.toDateString();
    for(let i=0;i<=400;i++){
      const date=new Date(today.getFullYear(),today.getMonth(),today.getDate()+i),h=ZikrHijriDate.convert(date);
      if(h.month===9&&h.day===1){target=date;$('eventTitle').textContent='Ramadan '+h.year+' AH · expected';
        banner.setAttribute('aria-label','Estimated countdown to Ramadan '+h.year);return;}
    }
  }
  function update(){const now=new Date();if(dayKey!==new Date(now.getFullYear(),now.getMonth(),now.getDate()).toDateString())findTarget(now);
    if(!target)return;const ms=Math.max(0,target-now),values=[Math.floor(ms/86400000),Math.floor(ms%86400000/3600000),Math.floor(ms%3600000/60000),Math.floor(ms%60000/1000)];
    ['cdDays','cdHours','cdMins','cdSecs'].forEach((id,i)=>{const value=String(values[i]).padStart(2,'0');if($(id).textContent!==value)$(id).textContent=value;});}
  let timer;function resume(){clearInterval(timer);if(!document.hidden){update();timer=setInterval(update,1000);}}
  document.addEventListener('visibilitychange',resume);window.addEventListener('pageshow',resume);resume();
})();
