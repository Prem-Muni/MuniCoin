'use strict';
(() => {
const MUNI='0x675b48375e4553bbe26ecf19549de064697228f6',NFT='0xccc11f28bc848cc661b6fb6eff6d61dc8dd6446b',TREASURY='0x6dc87a7e974687997a5af8b81a08a0ebccdb6b1b',CHAIN=11155111n,UNIT=10n**18n,BUDGET=100n*UNIT;
const RPCS=['https://ethereum-sepolia-rpc.publicnode.com','https://rpc.sepolia.org'];
const editions=[{name:'Pixel Pass',price:25n,cap:250n},{name:'Neon Drift',price:75n,cap:100n},{name:'Golden Dragon',price:150n,cap:25n}];
const $=id=>document.getElementById(id),word=n=>BigInt(n).toString(16).padStart(64,'0'),addr=a=>a.slice(2).toLowerCase().padStart(64,'0');
function uint(x){if(typeof x!=='string'||!/^0x[0-9a-f]{64}$/i.test(x))throw Error('Invalid contract response');return BigInt(x);}
function address(x){uint(x);if(!/^0x0{24}/i.test(x))throw Error('Invalid contract address');return '0x'+x.slice(-40).toLowerCase();}
function format(n){const f=(n%UNIT).toString().padStart(18,'0').replace(/0+$/,'');return (n/UNIT).toLocaleString('en-US')+(f?'.'+f:'');}
function totals(values,minted,balance){
 if(balance<0n||balance>1000000n*UNIT)throw Error('Unexpected treasury balance');
 const rows=editions.map((e,i)=>{const [price,cap,remaining]=values[i];if(price!==e.price*UNIT||cap!==e.cap||remaining<0n||remaining>cap)throw Error('Unexpected price or supply for '+e.name);const sold=cap-remaining;return {name:e.name,sold,remaining,proceeds:sold*price};});
 const sold=rows.reduce((n,r)=>n+r.sold,0n);if(sold!==minted)throw Error('Paid mint counts do not reconcile');
 return {rows,sold,proceeds:rows.reduce((n,r)=>n+r.proceeds,0n),balance,coverage:balance<BUDGET?balance:BUDGET};
}
let requestId=0,busy=false,last=null;
async function rpc(url,method,params=[]){const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),10000);try{const response=await fetch(url,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:++requestId,method,params}),signal:controller.signal,cache:'no-store'});if(!response.ok)throw Error('RPC HTTP '+response.status);const x=await response.json();if(x.error||x.result===undefined)throw Error(x.error?.message||'RPC response unavailable');return x.result;}finally{clearTimeout(timer);}}
async function snapshot(url){
 if(BigInt(await rpc(url,'eth_chainId'))!==CHAIN)throw Error('Wrong RPC chain');
 const block=await rpc(url,'eth_blockNumber');if(typeof block!=='string'||!/^0x[0-9a-f]+$/i.test(block))throw Error('Invalid block number');
 const call=(to,data)=>rpc(url,'eth_call',[{to,data},block]);
 const read=(to,data)=>call(to,data).then(uint);
 const [muni,treasury,genesis,max,supply,balance,minted]=await Promise.all([call(NFT,'0x7a87fd39').then(address),call(NFT,'0x61d027b3').then(address),call(NFT,'0x6352211e'+word(0)).then(address),read(NFT,'0x0c105eab'),read(MUNI,'0x18160ddd'),read(MUNI,'0x70a08231'+addr(TREASURY)),read(NFT,'0xa2309ff8')]);
 if(muni!==MUNI||treasury!==TREASURY||genesis!==NFT||max!==376n||supply!==1000000n*UNIT)throw Error('Unexpected deployed contract configuration');
 const values=await Promise.all(editions.map((_,i)=>Promise.all([read(NFT,'0xb7fafcd7'+word(i)),read(NFT,'0x1858fe58'+word(i)),read(NFT,'0x7b0e569a'+word(i))])));
 return {...totals(values,minted,balance),block,source:new URL(url).hostname,time:new Date()};
}
function show(s){$('treasuryBalance').textContent=format(s.balance);$('treasuryProceeds').textContent=format(s.proceeds);$('treasurySold').textContent=s.sold.toString();$('treasuryCoverage').textContent=format(s.coverage)+' / 100 MUNI';$('treasuryProgress').value=Number(s.coverage)/Number(UNIT);
 const rows=s.rows.map(r=>{const tr=document.createElement('tr');for(const value of [r.name,r.sold.toString(),r.remaining.toString(),format(r.proceeds)]){const td=document.createElement('td');td.textContent=value;tr.append(td);}return tr;});$('treasuryRows').replaceChildren(...rows);
}
async function refresh(){if(busy)return;busy=true;$('treasuryRefresh').disabled=true;$('treasuryStatus').textContent=last?'Refreshing treasury · previous snapshot shown…':'Fetching public Sepolia data…';
 try{let error;for(const url of RPCS){try{const s=await snapshot(url);if(last&&BigInt(s.block)<BigInt(last.block))throw Error('RPC snapshot older than previous block');last=s;show(s);$('treasuryStatus').textContent='Verified Sepolia block '+BigInt(s.block).toLocaleString('en-US')+' · '+s.time.toLocaleString()+' · '+s.source;return;}catch(e){error=e;}}throw error||Error('No RPC available');}
 catch(e){$('treasuryStatus').textContent=(last?'STALE · Last verified block '+BigInt(last.block).toLocaleString('en-US')+' at '+last.time.toLocaleString()+'. ':'Live treasury data unavailable. ')+(e.message||e)+' · Refresh to retry.';}finally{busy=false;$('treasuryRefresh').disabled=false;}}
$('treasuryRefresh').addEventListener('click',refresh);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});setInterval(()=>{if(!document.hidden)refresh();},60000);refresh();
})();