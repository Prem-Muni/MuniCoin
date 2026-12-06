'use strict';
(() => {
const NFT='0xccc11f28bc848cc661b6fb6eff6d61dc8dd6446b', MUNI='0x675b48375e4553bbe26ecf19549de064697228f6', CHAIN=11155111n;
const RPCS=['https://ethereum-sepolia-rpc.publicnode.com','https://rpc.sepolia.org'];
const editions=[{name:'Pixel Pass',rarity:'Common',price:25,cap:250,image:'pixel-pass.webp'},{name:'Neon Drift',rarity:'Rare',price:75,cap:100,image:'neon-drift.webp'},{name:'Golden Dragon',rarity:'Legendary',price:150,cap:25,image:'golden-dragon.webp'},{name:'Muni Genesis',rarity:'Mythic',price:0,cap:1,image:'genesis-grand-prize.webp'}];
const $=id=>document.getElementById(id), valid=a=>typeof a==='string'&&/^0x[0-9a-f]{40}$/i.test(a), word=n=>BigInt(n).toString(16).padStart(64,'0'), addr=a=>a.slice(2).toLowerCase().padStart(64,'0');
const uint=x=>{if(typeof x!=='string'||!/^0x[0-9a-f]{64}$/i.test(x))throw Error('Invalid contract response');return BigInt(x);};
const address=x=>{uint(x);if(!/^0x0{24}/i.test(x))throw Error('Invalid address response');return '0x'+x.slice(-40).toLowerCase();};
const say=s=>$('collectionStatus').textContent=s;
const SET='municoin.reward.recipient.v1';function saved(){try{const a=localStorage.getItem(SET);return valid(a)?a.toLowerCase():null;}catch{return null;}}
let mode='saved', target=null, generation=0, loading=false, requestId=0;
function provider(){const p=window.ethereum;return p?.providers?.find(x=>x.isMetaMask)||(p?.isMetaMask?p:null);}
function clear(){ $('collectionEmpty').hidden=true;$('collectionCards').replaceChildren();for(const id of ['collectionCount','collectionEditions','collectionTotal'])$(id).textContent='—';$('collectionSnapshot').textContent='';}
function controls(){ $('collectionRefresh').disabled=!target||loading;$('collectionSource').textContent=mode==='saved'?'ARCADE REWARD WALLET':mode==='wallet'?'METAMASK WALLET':'PUBLIC WALLET LOOKUP';$('collectionTarget').textContent=target||'No wallet selected';}
async function publicCall(url,method,params=[]){const c=new AbortController(),t=setTimeout(()=>c.abort(),10000);try{const r=await fetch(url,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:++requestId,method,params}),signal:c.signal,cache:'no-store'});if(!r.ok)throw Error('RPC HTTP '+r.status);const x=await r.json();if(x.error||x.result===undefined)throw Error(x.error?.message||'RPC response unavailable');return x.result;}finally{clearTimeout(t);}}
async function sources(){const list=[];const p=provider();if(p&&(mode==='wallet'||mode==='saved')){try{if(BigInt(await p.request({method:'eth_chainId'}))===CHAIN)list.push((method,params=[])=>p.request({method,params}));}catch{}}
 for(const url of RPCS)list.push((method,params=[])=>publicCall(url,method,params));return list;}
async function snapshot(rpc,wallet,isCurrent){
 if(BigInt(await rpc('eth_chainId'))!==CHAIN)throw Error('Wrong RPC network');
 const block=await rpc('eth_blockNumber');if(typeof block!=='string'||!/^0x[0-9a-f]+$/i.test(block))throw Error('Invalid block');
 const call=d=>{if(!isCurrent())throw Error('Refresh superseded');return rpc('eth_call',[{to:NFT,data:d},block]);};
 const [n,b,muni,max,genesis]=await Promise.all([call('0xa2309ff8').then(uint),call('0x70a08231'+addr(wallet)).then(uint),call('0x7a87fd39').then(address),call('0x0c105eab').then(uint),call('0x6352211e'+word(0)).then(address)]);
 if(n>375n||b>n+1n||muni!==MUNI||max!==376n||genesis!==NFT)throw Error('Unexpected collection contract configuration');
 const ids=[];if(wallet===genesis)ids.push(0);
 if(BigInt(ids.length)<b){for(let i=1;i<=Number(n);i+=8){const batch=Array.from({length:Math.min(8,Number(n)-i+1)},(_,j)=>i+j);const owners=await Promise.all(batch.map(id=>call('0x6352211e'+word(id)).then(address)));for(let j=0;j<batch.length;j++)if(owners[j]===wallet)ids.push(batch[j]);if(BigInt(ids.length)===b)break;}}
 if(BigInt(ids.length)!==b)throw Error('Ownership count mismatch');
 const items=[];for(let i=0;i<ids.length;i+=4){const batch=await Promise.all(ids.slice(i,i+4).map(async id=>{const [e,s]=await Promise.all([call('0x4be185f0'+word(id)).then(uint),call('0xa97e51a6'+word(id)).then(uint)]);if(e>3n||s<1n||s>BigInt(editions[Number(e)].cap)||(id===0)!==(e===3n))throw Error('Unexpected edition metadata');return {id,edition:Number(e),serial:Number(s)};}));items.push(...batch);}
 return {items,block};
}
function node(tag,text,cls){const el=document.createElement(tag);if(text!==undefined)el.textContent=text;if(cls)el.className=cls;return el;}
function display(items,block,wallet){
 const cards=items.map(item=>{const e=editions[item.edition],name=item.id===0?'Muni Genesis #000':e.name+' #'+item.serial;
 const card=node('article',undefined,'panel ownedCard');card.dataset.edition=String(item.edition);
 const img=node('img');img.src='arcade-art/'+e.image;img.alt=name+' original artwork';img.loading='lazy';img.addEventListener('error',()=>{img.replaceWith(node('p','Artwork temporarily unavailable','muted'));},{once:true});
 const body=node('div',undefined,'ownedCardBody');body.append(node('small',e.rarity.toUpperCase()+' · '+item.serial+' OF '+e.cap,'editionLabel'),node('h3',name),node('p','Token ID #'+item.id),node('p',item.id===0?'Permanently reserved':e.price+' MUNI · Original claim price'),node('p','✓ Ownership verified','ownedVerified'));
 const link=node('a','View NFT on Etherscan ↗');link.href='https://sepolia.etherscan.io/nft/'+NFT+'/'+item.id;link.target='_blank';link.rel='noopener noreferrer';body.append(link);card.append(img,body);return card;});
 $('collectionCards').replaceChildren(...cards);$('collectionEmpty').hidden=items.length!==0;$('collectionCount').textContent=String(items.length);$('collectionEditions').textContent=new Set(items.map(x=>x.edition)).size+' / '+(wallet===NFT?4:3);$('collectionTotal').textContent=items.reduce((n,x)=>n+editions[x.edition].price,0).toLocaleString('en-US')+' MUNI';
 $('collectionSnapshot').textContent='Verified at Sepolia block '+BigInt(block).toLocaleString('en-US')+' · '+new Date().toLocaleTimeString()+'. Original artwork is served from the approved site files.';
 say(items.length?'Ownership verified · '+items.length+' collectible'+(items.length===1?'':'s'):'No MUNI NFTs found at the verified block.');
}
async function refresh(wallet=target){if(!valid(wallet))return;wallet=wallet.toLowerCase();target=wallet;const v=++generation;loading=true;controls();clear();say('Checking on-chain ownership…');const current=()=>v===generation;
 try{let error;for(const rpc of await sources()){if(!current())return;try{const data=await snapshot(rpc,wallet,current);if(!current())return;display(data.items,data.block,wallet);return;}catch(e){error=e;}}throw error||Error('No Sepolia RPC available');}
 catch(e){if(current()){clear();say('Unable to verify collection. Refresh to retry. '+(e.message||e));}}finally{if(current()){loading=false;controls();}}}
async function useWallet(){mode='wallet';const v=++generation;target=null;loading=false;clear();controls();try{const p=provider();if(!p)throw Error('No MetaMask provider found. Enter a public wallet address instead.');const [accounts,chain]=await Promise.all([p.request({method:'eth_accounts'}),p.request({method:'eth_chainId'})]);if(v!==generation)return;if(BigInt(chain)!==CHAIN||!valid(accounts[0]))throw Error('No authorized Sepolia wallet. Enter a public wallet address instead.');$('collectionAddress').value=accounts[0];await refresh(accounts[0]);}catch(e){if(v===generation){$('collectionAddress').value='';say(e.message||String(e));}}}
$('collectionForm').addEventListener('submit',e=>{e.preventDefault();const a=$('collectionAddress').value.trim();if(!valid(a)){say('Enter a complete 0x public wallet address (42 characters).');return;}mode='manual';refresh(a);});
function useSaved(){mode='saved';const a=saved();if(!a){++generation;target=null;loading=false;clear();controls();$('collectionAddress').value='';say('Set a reward wallet in Arcade or view another public wallet below.');return;}$('collectionAddress').value=a;refresh(a);}
$('collectionUseSaved').addEventListener('click',useSaved);$('collectionUseWallet').addEventListener('click',useWallet);$('collectionRefresh').addEventListener('click',()=>mode==='wallet'?useWallet():refresh());
const p=provider();p?.on?.('accountsChanged',()=>{if(mode==='wallet')useWallet();});p?.on?.('chainChanged',()=>{if(mode==='wallet')useWallet();});p?.on?.('disconnect',()=>{if(mode==='wallet'){++generation;target=null;loading=false;clear();$('collectionAddress').value='';controls();say('Wallet disconnected. Enter a public address to view NFTs.');}});
window.addEventListener('muni:shop-refreshed',()=>{if(mode==='wallet'&&!loading)useWallet();else if((mode==='manual'||mode==='saved')&&target&&!loading)refresh();});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&target&&!loading){if(mode==='wallet')useWallet();else refresh();}});
setInterval(()=>{if(!document.hidden&&target&&!loading){if(mode==='wallet')useWallet();else refresh();}},60000);
window.addEventListener('storage',e=>{if((e.key===SET||e.key===null)&&mode==='saved')useSaved();});useSaved();
})();