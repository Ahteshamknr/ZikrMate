(() => {
  'use strict';
  // Conversion and occasions follow the Android calendar helper.
  const months=['Muharram','Safar',"Rabi' al-Awwal","Rabi' al-Thani",'Jumada al-Awwal','Jumada al-Thani','Rajab',"Sha'ban",'Ramadan','Shawwal',"Dhu al-Qi'dah",'Dhu al-Hijjah'];
  const occasions=[
    ['Islamic New Year',1,1,'First day of Muharram marking the Hijrah of Prophet Muhammad (PBUH).',true],
    ['Day of Ashura',10,1,'Fasting day of salvation for Prophet Musa (AS).',true],
    ['Mawlid an-Nabi (PBUH)',12,3,'Birth of Prophet Muhammad (PBUH).',true],
    ["Isra and Mi'raj",27,7,'The Night Journey and Heavenly Ascension of Prophet Muhammad (PBUH).',true],
    ["Shab-e-Barat (Laylat al-Bara'ah)",15,8,'Night of reflection and forgiveness.',true],
    ['First Day of Ramadan',1,9,'Beginning of the month of fasting.',true],
    ['Battle of Badr',17,9,'Commemoration of the Battle of Badr.',false],
    ['Conquest of Makkah',20,9,'Commemoration of the conquest of Makkah.',false],
    ['Laylat al-Qadr',27,9,'A traditional date associated with the Night of Decree. The precise night is not known.',true],
    ['Eid al-Fitr',1,10,'Festival marking the completion of Ramadan.',true],
    ['Start of Hajj Pilgrimage',8,12,'Yawm at-Tarwiyah, the departure for Mina.',false],
    ['Day of Arafah',9,12,'A day of immense forgiveness and devotion.',true],
    ['Eid al-Adha',10,12,'Festival of sacrifice honoring Prophet Ibrahim (AS).',true],
    ['Days of Tashreeq',11,12,'Days of eating, drinking and remembrance.',false]
  ];
  const trunc=Math.trunc;
  function convert(date){
    let y=date.getFullYear(),m=date.getMonth()+1;const d=date.getDate();
    if(m<3){y--;m+=12;}
    const a=Math.floor(y/100),b=2-a+Math.floor(a/4);
    const jd=trunc(365.25*(y+4716))+trunc(30.6001*(m+1))+d+b-1524;
    const l=jd-1948440+10632,n=trunc((l-1)/10631),l2=l-10631*n+354;
    const j=trunc((10985-l2)/5316)*trunc(50*l2/17719)+trunc(l2/5670)*trunc(43*l2/15238);
    const l3=l2-trunc((30-j)/15)*trunc(17719*j/50)-trunc(j/16)*trunc(15238*j/43)+29;
    const month=trunc(24*l3/709),day=l3-trunc(709*month/24),year=30*n+j-30;
    return {day,month,year,name:months[month-1]||months[0]};
  }
  const api={convert,occasions};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else window.ZikrHijriDate=api;
})();
