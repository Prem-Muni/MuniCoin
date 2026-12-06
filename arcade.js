'use strict';
const $=id=>document.getElementById(id), tiles=[...document.querySelectorAll('.tile')], KEY='municoin.arcade.coincatch.best.v1';
let best=0,score=0,target=-1,deadline=0,nextMove=0,running=false,tickId=null;
try{const n=Number(localStorage.getItem(KEY));if(Number.isSafeInteger(n)&&n>=0)best=n;}catch{}
$('best').textContent=String(best);
function pick(previous,random=Math.random){const n=Math.floor(random()*8);return previous<0?Math.floor(random()*9):n>=previous?n+1:n;}
function paint(){tiles.forEach((t,i)=>{t.classList.toggle('active',running&&i===target);t.setAttribute('aria-label','Tile '+(i+1)+(running&&i===target?' — coin':''));});}
function move(now){target=pick(target);nextMove=now+Math.max(420,1150-score*2);paint();}
function finish(){if(!running)return;const completed=performance.now()>=deadline;running=false;clearInterval(tickId);tickId=null;target=-1;paint();tiles.forEach(t=>t.disabled=true);$('start').disabled=false;$('stop').disabled=true;if(score>best){best=score;try{localStorage.setItem(KEY,String(best));}catch{}$('best').textContent=String(best);}$('gameStatus').textContent='Round complete: '+score+' practice points. No on-chain MUNI awarded.';window.dispatchEvent(new CustomEvent('muni:practice-result',{detail:{game:'catch',score,completed}}));}
function tick(now=performance.now()){if(!running)return;const remaining=deadline-now;$('timer').textContent=Math.max(0,Math.ceil(remaining/1000))+'s';if(remaining<=0){finish();return;}if(now>=nextMove)move(now);}
function start(){if(running)return;window.dispatchEvent(new CustomEvent('muni:practice-start',{detail:{game:'catch'}}));score=0;target=-1;running=true;const now=performance.now();deadline=now+30000;$('score').textContent='0';$('timer').textContent='30s';$('gameStatus').textContent='Catch the glowing coin!';$('start').disabled=true;$('stop').disabled=false;tiles.forEach(t=>t.disabled=false);move(now);tickId=setInterval(tick,50);}
function hit(i,now=performance.now()){if(!running)return false;if(now>=deadline){tick(now);return false;}if(now>=nextMove)move(now);if(i!==target)return false;score+=10;$('score').textContent=String(score);move(now);return true;}
tiles.forEach((t,i)=>t.addEventListener('click',()=>hit(i)));$('start').addEventListener('click',start);$('stop').addEventListener('click',finish);document.addEventListener('keydown',e=>{if(running&&!e.repeat&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&/^[1-9]$/.test(e.key)){e.preventDefault();hit(Number(e.key)-1);}});document.addEventListener('visibilitychange',()=>{if(running)tick();});
