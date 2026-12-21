(() => {
  'use strict';
  const rad=n=>n*Math.PI/180, deg=n=>n*180/Math.PI, norm=n=>(n%360+360)%360;
  function direction(lat,lng) {
    const a=rad(lat),b=rad(21.4225),d=rad(39.8262-lng);
    const bearing=norm(deg(Math.atan2(Math.sin(d)*Math.cos(b),Math.cos(a)*Math.sin(b)-Math.sin(a)*Math.cos(b)*Math.cos(d))));
    const h=Math.sin((b-a)/2)**2+Math.cos(a)*Math.cos(b)*Math.sin(d/2)**2;
    return {bearing,distance:6371*2*Math.asin(Math.sqrt(Math.min(1,Math.max(0,h))))};
  }
  if(typeof module!=='undefined' && module.exports){module.exports={direction,norm};return;}
  const $=id=>document.getElementById(id);
  let target=null,heading=null,lastRotation=null,rotation=0,active=false,stream=null,orientationTimer,wasAligned=false;
  const status=t=>$('compassStatus').textContent=t;
  function draw() {
    const relative=target===null?0:norm(target-(heading??0));
    if(lastRotation===null){rotation=relative;lastRotation=relative;}
    let delta=relative-lastRotation;if(delta>180)delta-=360;if(delta< -180)delta+=360;
    rotation+=delta;lastRotation=relative;
    $('qiblaNeedle').style.transform=`rotate(${rotation}deg)`;
    $('compassDial').style.transform=`rotate(${-(heading??0)}deg)`;
    const aligned=heading!==null&&target!==null&&Math.min(relative,360-relative)<3;
    $('compassStage').classList.toggle('aligned',aligned);
    if(aligned&&!wasAligned){navigator.vibrate?.([28,45,28]);window.zmToast?.('Aligned with Qibla');}
    wasAligned=aligned;
  }
  function setLocation(lat,lng) {
    if(!Number.isFinite(lat)||!Number.isFinite(lng)||Math.abs(lat)>90||Math.abs(lng)>180)return;
    const result=direction(lat,lng);target=result.bearing;
    $('bearingValue').textContent=target.toFixed(1)+'°';$('bearingLabel').textContent='Clockwise from true north';
    $('locationInfo').textContent=`${lat.toFixed(4)}°, ${lng.toFixed(4)}° · ${result.distance.toFixed(0)} km to Kaaba`;
    $('qiblaNeedle').hidden=false;$('enableCompass').disabled=false;$('cameraButton').disabled=false;
    status(heading===null?'Bearing shown with north at the top. Enable the compass for device heading.':'Compass active.');draw();
  }
  $('locate').onclick=()=>{
    if(!navigator.geolocation){$('locationInfo').textContent='Location is unavailable. Enter coordinates instead.';return;}
    $('locate').disabled=true;$('locationInfo').textContent='Finding your location…';
    navigator.geolocation.getCurrentPosition(p=>{$('locate').disabled=false;setLocation(p.coords.latitude,p.coords.longitude);},()=>{
      $('locate').disabled=false;$('locationInfo').textContent='Location unavailable or permission denied. Enter coordinates instead.';
    },{enableHighAccuracy:true,timeout:15000,maximumAge:60000});
  };
  $('manualLocation').onsubmit=e=>{e.preventDefault();const f=new FormData(e.currentTarget);setLocation(Number(f.get('lat')),Number(f.get('lng')));};
  function orientation(e) {
    let h=null;
    if(Number.isFinite(e.webkitCompassHeading))h=e.webkitCompassHeading;
    else if(e.absolute&&Number.isFinite(e.alpha))h=360-e.alpha;
    if(h===null)return;
    const screenAngle=screen.orientation?.angle??window.orientation??0;
    heading=norm(h+screenAngle);clearTimeout(orientationTimer);
    const diff=target===null?180:Math.abs(norm(target-heading+180)-180);
    status(diff<3?'Aligned with Qibla · approximate device heading':'Compass active · approximate device heading');draw();
  }
  $('enableCompass').onclick=async()=>{
    if(active){stopCompass();return;}
    try {
      if(typeof DeviceOrientationEvent==='undefined')throw Error();
      if(typeof DeviceOrientationEvent.requestPermission==='function' && await DeviceOrientationEvent.requestPermission()!=='granted')throw Error();
      window.addEventListener('deviceorientationabsolute',orientation);window.addEventListener('deviceorientation',orientation);
      active=true;$('enableCompass').textContent='Stop compass';status('Waiting for a device compass reading…');
      orientationTimer=setTimeout(()=>{if(heading===null){stopCompass();status('Device compass unavailable. Use the displayed bearing.');}},5000);
    }catch{status('Compass permission unavailable or denied. Use the displayed bearing.');}
  };
  function stopCompass(){window.removeEventListener('deviceorientationabsolute',orientation);window.removeEventListener('deviceorientation',orientation);clearTimeout(orientationTimer);active=false;heading=null;$('enableCompass').textContent='Enable compass';draw();status('Compass stopped. Bearing remains available.');}
  function stopCamera(){if(stream){stream.getTracks().forEach(t=>t.stop());stream=null;}$('cameraView').srcObject=null;$('cameraView').hidden=true;$('compassStage').classList.remove('camera-on');$('cameraButton').textContent='Camera view';}
  $('cameraButton').onclick=async()=>{
    if(stream){stopCamera();return;}
    try{if(!navigator.mediaDevices?.getUserMedia)throw Error();stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'},audio:false});$('cameraView').srcObject=stream;$('cameraView').hidden=false;$('compassStage').classList.add('camera-on');$('cameraButton').textContent='Stop camera';}
    catch{status('Camera unavailable or permission denied.');}
  };
  window.addEventListener('pagehide',()=>{stopCamera();stopCompass();});
})();
