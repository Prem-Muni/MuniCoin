'use strict';
(() => {
const el=id=>document.getElementById(id);
const keys={memory:'municoin.arcade.memory.best.v1',snake:'municoin.arcade.snake.best.v1',reflex:'municoin.arcade.reflex.best.v1'};
function readBest(key){try{const raw=localStorage.getItem(key);if(raw===null)return 0;const n=Number(raw);return Number.isFinite(n)&&n>0?n:0;}catch{return 0;}}
function saveBest(key,n){try{localStorage.setItem(key,String(n));}catch{}}
function deck(random=Math.random){const a=Array.from({length:16},(_,i)=>i%8);for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function memoryScore(moves,seconds){return Math.max(100,1000-20*Math.max(0,moves-8)-2*Math.max(0,Math.floor(seconds)));}
const SIZE=18,DIR={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};
const equal=(a,b)=>a[0]===b[0]&&a[1]===b[1];
function nextFood(body,random=Math.random){const occupied=new Set(body.map(p=>p.join(',')));const open=[];for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++)if(!occupied.has(x+','+y))open.push([x,y]);return open.length?open[Math.floor(random()*open.length)]:null;}
function snakeStep(body,dir,food){const head=[body[0][0]+dir[0],body[0][1]+dir[1]],eat=!!food&&equal(head,food);if(head.some(v=>v<0||v>=SIZE)||body.slice(0,eat?body.length:body.length-1).some(p=>equal(p,head)))return {crash:true};return {crash:false,eat,body:[head,...(eat?body:body.slice(0,-1))]};}
function average(values){return Math.round(values.reduce((a,b)=>a+b,0)/values.length);}
const symbols=['🦊','🐢','🐉','🐱','💎','🌙','⚡','⭐'];
const memoryCards=[...document.querySelectorAll('.memoryCard')];
let mb=readBest(keys.memory),mDeck=[],mOpen=[],mMatched=new Set(),mMoves=0,mStart=0,mActive=false,mDelay=null;
el('memoryBest').textContent=mb;
function memoryPaint(){memoryCards.forEach((button,i)=>{const matched=mMatched.has(i),open=mOpen.includes(i)||matched;button.textContent=open?symbols[mDeck[i]]:'?';button.classList.toggle('faceUp',open);button.classList.toggle('matched',matched);button.disabled=!mActive||matched||mOpen.includes(i)||mOpen.length===2;button.setAttribute('aria-label','Card '+(i+1)+(open?', '+symbols[mDeck[i]]+(matched?', matched':''):', face down'));});el('memoryMoves').textContent=mMoves;el('memoryPairs').textContent=(mMatched.size/2)+'/8';}
function memoryEnd(completed=false){if(!mActive)return;mActive=false;clearTimeout(mDelay);mDelay=null;mOpen=[];el('memoryStart').disabled=false;el('memoryStop').disabled=true;memoryPaint();if(completed){const score=memoryScore(mMoves,(performance.now()-mStart)/1000);if(score>mb){mb=score;saveBest(keys.memory,mb);}el('memoryBest').textContent=mb;el('memoryStatus').textContent='All pairs found! '+score+' practice points in '+mMoves+' moves.';}else el('memoryStatus').textContent='Round ended. No completed score recorded.';}
function memoryStart(){if(mActive)return;mDeck=deck();mOpen=[];mMatched=new Set();mMoves=0;mStart=performance.now();mActive=true;el('memoryStart').disabled=true;el('memoryStop').disabled=false;el('memoryStatus').textContent='Find eight matching pairs.';memoryPaint();}
function memoryHit(i){if(!mActive||mOpen.length>=2||mOpen.includes(i)||mMatched.has(i))return;mOpen.push(i);if(mOpen.length===2){mMoves++;const [a,b]=mOpen;if(mDeck[a]===mDeck[b]){mMatched.add(a);mMatched.add(b);mOpen=[];if(mMatched.size===16){memoryEnd(true);return;}el('memoryStatus').textContent='Match found!';}else{el('memoryStatus').textContent='Not a match. Try again.';mDelay=setTimeout(()=>{mOpen=[];mDelay=null;if(mActive)memoryPaint();},700);}}memoryPaint();}
memoryCards.forEach((b,i)=>b.addEventListener('click',()=>memoryHit(i)));el('memoryStart').addEventListener('click',memoryStart);el('memoryStop').addEventListener('click',()=>memoryEnd());
const canvas=el('snakeBoard'),ctx=canvas.getContext('2d'),unit=canvas.width/SIZE;
let sb=readBest(keys.snake),body=[[5,9],[4,9],[3,9]],food=[11,9],dir=DIR.right,queued=dir,turned=false,sActive=false,sCoins=0,sTimer=null;
el('snakeBest').textContent=sb;
function snakePaint(){if(!ctx)return;ctx.fillStyle='#101a21';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.fillStyle='#1a2a30';for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++)if((x+y)%2===0)ctx.fillRect(x*unit,y*unit,unit,unit);if(food){ctx.fillStyle='#ffd483';ctx.beginPath();ctx.arc((food[0]+.5)*unit,(food[1]+.5)*unit,unit*.36,0,Math.PI*2);ctx.fill();}body.forEach(([x,y],i)=>{ctx.fillStyle=i===0?'#b8ffe4':'#55ba91';ctx.fillRect(x*unit+1,y*unit+1,unit-2,unit-2);});el('snakeScore').textContent=sCoins*10;el('snakeCoins').textContent=sCoins;}
function snakeEnd(message='Round ended.'){if(!sActive)return;sActive=false;clearTimeout(sTimer);sTimer=null;el('snakeStart').disabled=false;el('snakeStop').disabled=true;const score=sCoins*10;if(score>sb){sb=score;saveBest(keys.snake,sb);}el('snakeBest').textContent=sb;el('snakeStatus').textContent=message+' '+score+' practice points.';}
function snakeTick(){if(!sActive)return;dir=queued;turned=false;const result=snakeStep(body,dir,food);if(result.crash){snakeEnd('Collision!');return;}body=result.body;if(result.eat){sCoins++;food=nextFood(body);}snakePaint();if(!food){snakeEnd('Board cleared!');return;}sTimer=setTimeout(snakeTick,Math.max(75,190-sCoins*5));}
function snakeStart(){if(sActive||!ctx)return;body=[[5,9],[4,9],[3,9]];food=nextFood(body);dir=DIR.right;queued=dir;turned=false;sCoins=0;sActive=true;el('snakeStart').disabled=true;el('snakeStop').disabled=false;el('snakeStatus').textContent='Collect coins and avoid collisions.';snakePaint();sTimer=setTimeout(snakeTick,190);canvas.focus({preventScroll:true});}
function snakeTurn(name){const v=DIR[name];if(!sActive||!v||turned||equal(v,dir)||v[0]===-dir[0]&&v[1]===-dir[1])return;queued=v;turned=true;}
el('snakeStart').addEventListener('click',snakeStart);el('snakeStop').addEventListener('click',()=>snakeEnd());document.querySelectorAll('[data-dir]').forEach(b=>b.addEventListener('click',()=>snakeTurn(b.dataset.dir)));snakePaint();
if(!ctx){el('snakeStart').disabled=true;el('snakeStatus').textContent='Canvas is unavailable in this browser.';}
let rb=readBest(keys.reflex),rValues=[],rActive=false,rState='idle',rTimer=null,rGo=0;
const pad=el('reflexPad');
el('reflexBest').textContent=rb?rb+' ms':'—';
function setPad(state,label){rState=state;pad.dataset.state=state;pad.textContent=label;}
function reflexEnd(completed=false){if(!rActive)return;rActive=false;clearTimeout(rTimer);rTimer=null;pad.disabled=true;el('reflexStart').disabled=false;el('reflexStop').disabled=true;setPad('idle',completed?'Session complete':'Ready to play?');if(completed){const avg=average(rValues);if(!rb||avg<rb){rb=avg;saveBest(keys.reflex,rb);}el('reflexBest').textContent=rb+' ms';el('reflexStatus').textContent='Five rounds complete. Average: '+avg+' ms.';}else el('reflexStatus').textContent='Session ended. No new record saved.';}
function reflexWait(){if(!rActive)return;clearTimeout(rTimer);setPad('wait','Wait for green…');rTimer=setTimeout(()=>{if(!rActive)return;setPad('go','TAP NOW!');rGo=performance.now();},1200+Math.random()*2400);}
function reflexStart(){if(rActive)return;rActive=true;rValues=[];el('reflexRound').textContent='0/5';el('reflexAverage').textContent='—';el('reflexStatus').textContent='Wait for the signal. Early taps do not count.';el('reflexStart').disabled=true;el('reflexStop').disabled=false;pad.disabled=false;reflexWait();pad.focus({preventScroll:true});}
function reflexHit(){if(!rActive)return;if(rState==='wait'){clearTimeout(rTimer);setPad('early','Too soon!');el('reflexStatus').textContent='Early tap. Retrying the same round.';rTimer=setTimeout(reflexWait,900);return;}if(rState!=='go')return;const ms=Math.max(1,Math.round(performance.now()-rGo));rValues.push(ms);el('reflexRound').textContent=rValues.length+'/5';el('reflexAverage').textContent=average(rValues)+' ms';if(rValues.length===5){reflexEnd(true);return;}setPad('idle',ms+' ms');el('reflexStatus').textContent='Nice! Next signal shortly.';rTimer=setTimeout(reflexWait,900);}
el('reflexStart').addEventListener('click',reflexStart);el('reflexStop').addEventListener('click',()=>reflexEnd());pad.addEventListener('click',reflexHit);
let selected='play';const stages=['play','memory','snake','reflex'];
function choose(id){if(!stages.includes(id))return;if(id!==selected){if(selected==='play'&&!el('stop').disabled)el('stop').click();memoryEnd();snakeEnd();reflexEnd();}selected=id;stages.forEach(s=>el(s).hidden=s!==id);document.querySelectorAll('[data-game]').forEach(a=>{if(a.dataset.game===id)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current');});}
document.querySelectorAll('[data-game]').forEach(a=>a.addEventListener('click',()=>choose(a.dataset.game)));
window.addEventListener('hashchange',()=>choose(location.hash.slice(1)));
choose(stages.includes(location.hash.slice(1))?location.hash.slice(1):'play');
document.addEventListener('keydown',e=>{if(e.altKey||e.ctrlKey||e.metaKey||e.target?.matches('input,textarea,select,[contenteditable=true]'))return;if(selected==='snake'&&sActive){const name={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',w:'up',a:'left',s:'down',d:'right'}[e.key.length===1?e.key.toLowerCase():e.key];if(name){e.preventDefault();snakeTurn(name);}}if(selected==='reflex'&&rActive&&e.code==='Space'){e.preventDefault();if(!e.repeat)reflexHit();}});
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(!el('stop').disabled)el('stop').click();memoryEnd();snakeEnd();reflexEnd();}});
})();