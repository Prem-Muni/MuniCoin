'use strict';
(() => {
 const nav=document.querySelector('.tokenTabs');if(!nav)return;
 const map={wallet:'wallet',treasury:'treasury','reward-ledger':'treasury','reward-review':'approvals',onchain:'network',statsheading:'network',ownership:'network',activity:'network',tokenomics:'network'};
 const links=[...nav.querySelectorAll('[data-token-tab]')],views=[...document.querySelectorAll('[data-token-view]')];
 function select(hash,scroll=false){const id=hash.replace(/^#/,'')||'wallet',view=map[id]||'wallet';views.forEach(x=>x.hidden=x.dataset.tokenView!==view);links.forEach(x=>{if(x.dataset.tokenTab===view)x.setAttribute('aria-current','page');else x.removeAttribute('aria-current');});if(scroll){const root=['wallet','treasury','reward-review','onchain'].includes(id);const dest=root?nav:document.getElementById(id);dest?.scrollIntoView({block:'start'});}return view;}
 nav.addEventListener('click',e=>{const a=e.target.closest('[data-token-tab]');if(!a)return;e.preventDefault();const hash=a.getAttribute('href');if(location.hash!==hash)history.pushState(null,'',hash);select(hash,true);});
 window.addEventListener('hashchange',()=>select(location.hash,true));window.addEventListener('popstate',()=>select(location.hash,true));select(location.hash,!!location.hash);
 const count=document.getElementById('approvalTabCount'),waiting=document.getElementById('queueWaiting');function update(){const m=waiting?.textContent.match(/^\d+/);const n=m?Number(m[0]):0;count.hidden=!n;count.textContent=n?String(n):'';}if(waiting&&count){new MutationObserver(update).observe(waiting,{childList:true,characterData:true,subtree:true});update();}
})();