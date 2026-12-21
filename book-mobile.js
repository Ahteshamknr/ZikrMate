(() => {
  'use strict';
  const options=document.querySelector('.book-options');if(!options)return;
  const phone=window.matchMedia('(max-width:700px)');
  function adapt(){options.open=!phone.matches;}
  adapt();phone.addEventListener('change',adapt);
  options.addEventListener('toggle',()=>requestAnimationFrame(()=>window.dispatchEvent(new Event('resize'))));
})();
