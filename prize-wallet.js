'use strict';
(() => {
const SET='municoin.reward.recipient.v1',KEY='municoin.reward.requests.v1',CHAIN=11155111n,UNIT=10n**18n,MUNI='0x675b48375e4553bbe26ecf19549de064697228f6',NFT='0xccc11f28bc848cc661b6fb6eff6d61dc8dd6446b',REWARD='0x4423a6d787a8cc4296da7dff24b765ab95e8282e',TREASURY='0x6dc87a7e974687997a5af8b81a08a0ebccdb6b1b';
const RPCS=['https://ethereum-sepolia-rpc.publicnode.com','https://rpc.sepolia.org'],caps=[250n,100n,25n],prices=[25n,75n,150n].map(n=>n*UNIT);
const $=id=>document.getElementById(id),word=n=>BigInt(n).toString(16).padStart(64,'0'),addr=a=>a.slice(2).toLowerCase().padStart(64,'0');
const valid=a=>typeof a==='string'&&/^0x[0-9a-f]{40}$/i.test(a)&&!['0x'+'0'.repeat(40),MUNI,REWARD,TREASURY,NFT].includes(a.toLowerCase());
function saved(){try{const a=localStorage.getItem(SET);return valid(a)?a.toLowerCase():null;}catch{return null;}}
function uint(v){if(typeof v!=='string'||!/^0x[0-9a-f]{64}$/i.test(v))throw Error('Invalid ABI word');return BigInt(v);}
function format(n){const f=(n%UNIT).toString().padStart(18,'0').replace(/0+$/,'');return (n/UNIT).toLocaleString('en-US')+(f?'.'+f:'')+' MUNI';}
function localPending(a){try{const q=JSON.parse(localStorage.getItem(KEY)||'[]');if(!Array.isArray(q))return null;const rows=q.filter(x=>x?.recipient===a&&['pending','prepared','signing','submitted','uncertain','reverted'].includes(x.state));if(rows.some(x=>!Number.isInteger(x.amount)||x.amount<1||x.amount>3))return null;return rows.reduce((n,x)=>n+x.amount,0);}catch{return null;}}
let serial=0,version=0;
async function rpc(url,method,params=[]){const c=new AbortController(),t=setTimeout(()=>c.abort(),10000);try{const r=await fetch(url,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:++serial,method,params}),signal:c.signal,cache:'no-store'});if(!r.ok)throw Error('RPC HTTP '+r.status);const x=await r.json();if(x.error||x.result===undefined)throw Error(x.error?.message||'RPC unavailable');return x.result;}finally{clearTimeout(t);}}
async function snapshot(url,a){if(BigInt(await rpc(url,'eth_chainId'))!==CHAIN)throw Error('Wrong network');const block=await rpc(url,'eth_blockNumber');if(!/^0x[0-9a-f]+$/i.test(block))throw Error('Invalid block');const call=(to,data)=>rpc(url,'eth_call',[{to,data},block]).then(uint);
const [m,t,max,genesis,...values]=await Promise.all([call(NFT,'0x7a87fd39'),call(NFT,'0x61d027b3'),call(NFT,'0x0c105eab'),call(NFT,'0x6352211e'+word(0)),...[0,1,2].flatMap(i=>[call(NFT,'0xb7fafcd7'+word(i)),call(NFT,'0x1858fe58'+word(i)),call(NFT,'0x7b0e569a'+word(i))])]);
if(m!==BigInt(MUNI)||t!==BigInt(TREASURY)||max!==376n||genesis!==BigInt(NFT))throw Error('Unexpected NFT configuration');const stock=caps.map((c,i)=>{if(values[3*i]!==prices[i]||values[3*i+1]!==c||values[3*i+2]>c)throw Error('Unexpected inventory');return String(values[3*i+2]);});
return {block,stock,call};}
async function refresh(){const v=++version,a=saved();$('prizeRefresh').disabled=true;$('prizeWalletSource').textContent=a?'ARCADE REWARD WALLET':'NO SAVED WALLET';$('prizeWalletAddress').textContent=a||'Choose a reward wallet in Arcade. You can still browse the shop.';
for(const id of ['prizeBalance','prizeEarned','prizePending','prizeOwned'])$(id).textContent='—';
$('prizeEarnedDay').textContent='On-chain · UTC payout day';const n=a?localPending(a):null;if(n!==null)$('prizePending').textContent=n+' MUNI';$('prizeWalletStatus').textContent='Checking public Sepolia data…';
try{let err;for(const url of RPCS){try{const s=await snapshot(url,a);if(v!==version)return;window.dispatchEvent(new CustomEvent('muni:public-stock',{detail:{stock:s.stock,block:s.block}}));if(!a){$('prizeWalletStatus').textContent='Live inventory loaded. Set your reward wallet in Arcade to see your holdings.';return;}
const results=await Promise.allSettled([s.call(MUNI,'0x70a08231'+addr(a)),s.call(NFT,'0x70a08231'+addr(a)),Promise.all([s.call(REWARD,'0x7a87fd39'),s.call(REWARD,'0x61d027b3'),s.call(REWARD,'0x248ec326'),s.call(REWARD,'0xec52e060'+addr(a)),s.call(REWARD,'0xfaa2b4e2')])]);if(v!==version)return;
const [bal,owned,earned]=results;let partial=false;
if(bal.status==='fulfilled'&&bal.value<=1000000n*UNIT)$('prizeBalance').textContent=format(bal.value);else partial=true;
if(owned.status==='fulfilled'&&owned.value<=375n)$('prizeOwned').textContent=String(owned.value);else partial=true;
if(earned.status==='fulfilled'){const [m,t,limit,left,d]=earned.value;if(m===BigInt(MUNI)&&t===BigInt(TREASURY)&&limit===10n*UNIT&&left<=limit&&left%UNIT===0n&&d<=1000000n){$('prizeEarned').textContent=format(limit-left);$('prizeEarnedDay').textContent=new Date(Number(d)*86400000).toISOString().slice(0,10)+' UTC · confirmed payouts';}else partial=true;}else partial=true;
$('prizeWalletStatus').textContent=(partial?'Some wallet readings unavailable · ':'Wallet and inventory checked · ')+'Sepolia block '+BigInt(s.block).toLocaleString('en-US')+'.';return;}catch(e){err=e;}}throw err||Error('No public RPC available');}
catch(e){if(v===version)$('prizeWalletStatus').textContent='Live readings unavailable. Refresh to retry. '+(e.message||e);}finally{if(v===version)$('prizeRefresh').disabled=false;}}
$('prizeRefresh').onclick=()=>{refresh();window.dispatchEvent(new Event('muni:refresh-prize-wallet'));};window.addEventListener('storage',e=>{if(e.key===SET||e.key===KEY||e.key===null)refresh();});window.addEventListener('muni:shop-refreshed',refresh);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});setInterval(()=>{if(!document.hidden)refresh();},60000);refresh();
})();