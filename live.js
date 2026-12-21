(() => {
  'use strict';
  const $=id=>document.getElementById(id),video=$('liveVideo'),placeholder=$('livePlaceholder');
  let hls=null,stream='',loadId=0;
  const status=t=>$('liveStatus').textContent=t;
  function clear(){if(hls){hls.destroy();hls=null;}video.pause();video.removeAttribute('src');video.load();}
  function offline(title,detail){clear();placeholder.hidden=false;$('placeholderTitle').textContent=title;$('placeholderText').textContent=detail;}
  function manifest(url){try{const u=new URL(url,location.href);if(!['https:','http:'].includes(u.protocol))return '';if(/\.m3u8$/i.test(u.pathname)||/\.(mp4|webm)$/i.test(u.pathname))return u.href;
    u.pathname=u.pathname.replace(/\/$/,'')+'/index.m3u8';return u.href;}catch{return '';}}
  function loadHls(){return new Promise((resolve,reject)=>{if(window.Hls)return resolve(window.Hls);const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/hls.js@1/dist/hls.min.js';s.onload=()=>window.Hls?resolve(window.Hls):reject(Error());s.onerror=reject;document.head.append(s);});}
  async function play(){const id=++loadId;clear();if(!stream)return;const url=manifest(stream);if(!url){offline('Stream unavailable','The live stream address is unavailable.');return;}
    placeholder.hidden=true;status('Loading live stream…');
    try{if(/\.m3u8(?:\?|$)/i.test(url)&&!video.canPlayType('application/vnd.apple.mpegurl')){
      const Hls=await loadHls();if(id!==loadId)return;if(!Hls.isSupported())throw Error();hls=new Hls();hls.loadSource(url);hls.attachMedia(video);
      hls.on(Hls.Events.ERROR,(_,data)=>{if(data.fatal&&id===loadId){offline('Playback unavailable','Try again when the stream is online.');status('Playback failed.');}});
    }else video.src=url;
    await video.play().catch(()=>{});
    }catch{if(id===loadId){offline('Playback unavailable','This browser could not start the stream.');status('Playback failed.');}}}
  video.addEventListener('playing',()=>{placeholder.hidden=true;status('Live playback');});
  video.addEventListener('waiting',()=>status('Buffering…'));
  video.addEventListener('error',()=>{if(stream){offline('Playback unavailable','Try again when the stream is online.');status('Playback failed.');}});
  async function refresh(){const id=++loadId;stream='';offline('Checking live status','Please wait…');status('Checking live status…');
    try{const base='https://www.gstatic.com/firebasejs/10.12.0/';const [app,db]=await Promise.all([import(base+'firebase-app.js'),import(base+'firebase-firestore.js')]);
      const instance=app.getApps().find(a=>a.name==='live-page')||app.initializeApp({apiKey:'AIzaSyADYURMHZnGC3BQU9XfOq7E11guMIx_3JU',projectId:'zikrmate-a4546'},'live-page');
      const snap=await db.getDoc(db.doc(db.getFirestore(instance),'app_config','live'));if(id!==loadId)return;
      const data=snap.data()||{};stream=String(data.stream_url||data.streamUrl||'').trim();
      if(!(data.enabled??data.liveEnabled)||!stream){stream='';offline('No live broadcast right now','Check back when a broadcast is scheduled.');status('Offline');return;}
      $('liveTitle').textContent=data.title||'Live Now';status('Broadcast available');await play();
    }catch{if(id===loadId){offline('Live status unavailable','Check your connection and try again.');status('Unable to load live status.');}}}
  $('refreshLive').onclick=refresh;$('fullscreenLive').onclick=()=>{const wrap=$('liveVideoWrap');if(document.fullscreenElement)document.exitFullscreen?.();else wrap.requestFullscreen?.();};
  window.addEventListener('pagehide',clear);refresh();
})();
