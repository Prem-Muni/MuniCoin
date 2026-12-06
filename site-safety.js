'use strict';
(() => {
 const file=location.pathname.split('/').pop()||'index.html';
 const hash=location.hash;
 if(file==='index.html'&&['#wallet','#ownership','#activity','#onchain','#tokenomics','#statsheading'].includes(hash))location.replace('token.html'+hash);
 else if(file==='index.html'&&hash==='#roadmap')location.replace('roadmap.html');
 else if(file==='arcade.html'&&hash==='#shop')location.replace('prizes.html#shop');
 for(const img of document.querySelectorAll('img[data-art-fallback]')){
  const fail=()=>{img.hidden=true;if(img.dataset.artFallback==='banner')img.parentElement.classList.add('bannerUnavailable');else if(img.nextElementSibling)img.nextElementSibling.hidden=false;};
  img.addEventListener('error',fail,{once:true});if(img.complete&&img.naturalWidth===0)fail();
 }
})();