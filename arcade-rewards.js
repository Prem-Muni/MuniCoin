'use strict';
(() => {
 const KEY='municoin.arcade.preview.v1', CAP=10, labels={catch:'Coin Catch',memory:'Memory Match',snake:'Muni Snake',reflex:'Neon Reflex'};
 const $=id=>document.getElementById(id);
 function tier(game,score,completed){
  if(completed!==true||!Number.isSafeInteger(score)||score<0)return 0;
  switch(game){
   case 'catch':return score>=200?2:score>=100?1:0;
   case 'memory':return score>=700?2:score>=100?1:0;
   case 'snake':return score>=15?3:score>=10?2:score>=5?1:0;
   case 'reflex':return score>0&&score<=300?3:score>0&&score<=400?2:score>0&&score<=600?1:0;
   default:return 0;
  }
 }
 const day=()=>new Date().toISOString().slice(0,10);
 let storageOK=true;
 function read(){try{const v=JSON.parse(localStorage.getItem(KEY)||'null');if(v&&v.day===day()){if(!Number.isInteger(v.total)||v.total<0||v.total>CAP)throw Error('Invalid preview data');return v.total;}return 0;}catch{storageOK=false;return 0;}}
 function draw(){const total=read();$('rewardToday').textContent=storageOK?total+' / '+CAP:'Unavailable';$('rewardRemaining').textContent=storageOK?String(CAP-total):'—';$('rewardProgress').value=storageOK?total:0;const next=new Date();next.setUTCHours(24,0,0,0);$('rewardReset').textContent='Next preview reset: '+next.toLocaleString()+' (00:00 UTC).';}
 function result(detail){
  const {game,score,completed}=detail||{};if(!Object.hasOwn(labels,game))return;
  let message;
  const amount=tier(game,score,completed), before=read();
  if(!storageOK)message='Preview storage unavailable. No simulated units recorded.';
  else if(completed!==true)message='Incomplete round — no simulated reward.';
  else if(!amount)message='No reward tier reached this round.';
  else {
   const earned=Math.min(amount,CAP-before);
   if(!earned)message='Daily preview cap reached. Keep playing for practice!';
   else try{localStorage.setItem(KEY,JSON.stringify({day:day(),total:before+earned}));message='+'+earned+' simulated reward unit'+(earned===1?'':'s')+(earned<amount?' (daily cap applied)':'')+'. No MUNI paid.';}catch{storageOK=false;message='Preview storage unavailable. No simulated units recorded.';}
  }
  $('reward-'+game).textContent=message;$('rewardStatus').textContent=labels[game]+': '+message;draw();
 }
 window.addEventListener('muni:practice-result',e=>result(e.detail));
 window.addEventListener('muni:practice-start',e=>{if(Object.hasOwn(labels,e.detail?.game))$('reward-'+e.detail.game).textContent='';});
 window.addEventListener('storage',e=>{if(e.key===KEY||e.key===null)draw();});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)draw();});
 setInterval(draw,60000);draw();
})();