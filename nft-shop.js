'use strict';
(() => {
const NFT='0xccc11f28bc848cc661b6fb6eff6d61dc8dd6446b', MUNI='0x675b48375e4553bbe26ecf19549de064697228f6', TREASURY='0x6dc87a7e974687997a5af8b81a08a0ebccdb6b1b', CHAIN='0xaa36a7', UNIT=10n**18n;
const prices=[25n,75n,150n].map(n=>n*UNIT), caps=[250n,100n,25n], names=['Pixel Pass','Neon Drift','Golden Dragon'];
const $=id=>document.getElementById(id), buttons=[...document.querySelectorAll('[data-nft-edition]')], KEY='municoin.nft.sepolia.pending.v1', scan='https://sepolia.etherscan.io';
const word=n=>BigInt(n).toString(16).padStart(64,'0'), addr=a=>a.slice(2).toLowerCase().padStart(64,'0');
const validAddress=a=>typeof a==='string'&&/^0x[0-9a-f]{40}$/i.test(a), validHash=h=>typeof h==='string'&&/^0x[0-9a-f]{64}$/i.test(h);
function uint(x){if(typeof x!=='string'||!/^0x[0-9a-f]{64}$/i.test(x))throw Error('Invalid contract response');return BigInt(x);}
function address(x){uint(x);if(!/^0x0{24}/i.test(x))throw Error('Invalid address response');return '0x'+x.slice(-40).toLowerCase();}
function format(n){const f=(n%UNIT).toString().padStart(18,'0').replace(/0+$/,'');return (n/UNIT).toLocaleString('en-US')+(f?'.'+f:'');}
let p=null,account=null,chain=null,ready=false,busy=false,refreshing=false,version=0,stock=[],balance=0n,allowance=0n,pending=null,storageOK=true;
function say(s){$('nftStatus').textContent=s;}
function loadPending(){try{const raw=localStorage.getItem(KEY);pending=raw?JSON.parse(raw):null;if(pending&&(!validAddress(pending.from)||!['approve','buy','revoke'].includes(pending.kind)||(pending.hash!==null&&!validHash(pending.hash))))throw Error('Invalid pending record');}catch{storageOK=false;}}
try{localStorage.setItem(KEY+'.test','1');localStorage.removeItem(KEY+'.test');}catch{storageOK=false;}loadPending();
function savePending(v){if(v)localStorage.setItem(KEY,JSON.stringify(v));else localStorage.removeItem(KEY);pending=v;}
function render(){
 const good=chain===BigInt(CHAIN)&&!!account,blocked=busy||refreshing||!!pending||!storageOK;
 $('nftConnect').disabled=true;$('nftConnect').textContent='Wallet connection paused';
 $('nftSwitch').hidden=!account||good;$('nftSwitch').disabled=busy;
 $('nftRefresh').disabled=!p||busy||refreshing;
 $('nftRevoke').disabled=!good||!ready||blocked||allowance===0n;
 $('nftWallet').textContent=account?(good?'Sepolia · '+account+(ready?' · '+format(balance)+' MUNI · Approval: '+format(allowance)+' MUNI':' · Checking contract…'):'Wrong network · Switch to Sepolia'):'Wallet not connected.';
 buttons.forEach((b,i)=>{const s=$('nftStock'+i);s.textContent=ready?String(stock[i])+' of '+caps[i]+' remaining':'Live inventory — unavailable until verified';b.disabled=true;b.textContent='Purchases paused for review';if(false)b.textContent=pending?'Transaction pending':!good?'Connect wallet to claim':!ready?'Checking contract':stock[i]===0n?'Sold out':account===TREASURY?'Treasury cannot purchase':balance<prices[i]?'Insufficient MUNI':allowance===prices[i]?'Claim · '+format(prices[i])+' MUNI':'Approve '+format(prices[i])+' MUNI';});
 $('nftUnlock').hidden=!pending||!!pending.hash||busy;
 if(pending?.hash){$('nftTx').href=scan+'/tx/'+pending.hash;$('nftTx').hidden=false;}
}
async function request(method,params=[]){if(!p)throw Error('Connect MetaMask first.');return p.request({method,params});}
async function context(){const [id,as]=await Promise.all([request('eth_chainId'),request('eth_accounts')]);return {chain:BigInt(id),account:validAddress(as[0])?as[0].toLowerCase():null};}
async function checked(from){const c=await context();if(c.chain!==BigInt(CHAIN)||!c.account||c.account!==from||account!==from)throw Error('Wallet or network changed. Reconnect to Sepolia.');}
const call=(to,data)=>request('eth_call',[{to,data},'latest']);
const readUint=async(to,data)=>uint(await call(to,data));
async function inspect(from){
 await checked(from);
 const [code,muni,treasury,genesis,max,b,a,...values]=await Promise.all([
 request('eth_getCode',[NFT,'latest']),call(NFT,'0x7a87fd39'),call(NFT,'0x61d027b3'),call(NFT,'0x6352211e'+word(0)),readUint(NFT,'0x0c105eab'),readUint(MUNI,'0x70a08231'+addr(from)),readUint(MUNI,'0xdd62ed3e'+addr(from)+addr(NFT)),
 ...[0,1,2].flatMap(i=>[readUint(NFT,'0xb7fafcd7'+word(i)),readUint(NFT,'0x1858fe58'+word(i)),readUint(NFT,'0x7b0e569a'+word(i))])]);
 if(typeof code!=='string'||code==='0x'||address(muni)!==MUNI||address(treasury)!==TREASURY||address(genesis)!==NFT||max!==376n)throw Error('Unexpected NFT contract configuration. Purchases disabled.');
 const remaining=[];for(let i=0;i<3;i++){if(values[i*3]!==prices[i]||values[i*3+1]!==caps[i]||values[i*3+2]>caps[i])throw Error('Unexpected NFT price or cap. Purchases disabled.');remaining.push(values[i*3+2]);}
 await checked(from);return {balance:b,allowance:a,stock:remaining};
}
async function settle(){loadPending();if(!pending)return false;if(!pending.hash){say('Previous wallet request has no transaction hash. Check MetaMask activity before unlocking.');return false;}
 if(chain!==BigInt(CHAIN)){say('Switch to Sepolia to check the pending transaction.');return false;}
 const r=await request('eth_getTransactionReceipt',[pending.hash]);if(!r){say('Transaction pending or not found. Refresh to check again; do not submit another.');return false;}
 if(BigInt(r.status)!==0n&&BigInt(r.status)!==1n)throw Error('Unknown receipt status');
 const old=pending;savePending(null);$('nftTx').href=scan+'/tx/'+old.hash;$('nftTx').hidden=false;
 say(BigInt(r.status)===0n?'Transaction reverted. No purchase completed by this transaction.':old.kind==='approve'?'Approval confirmed. Select Claim for the same collectible to purchase.':old.kind==='revoke'?'Approval revoked.':'NFT purchase transaction confirmed on Sepolia. Check your wallet and explorer.');return true;
}
async function refresh(){const v=++version;refreshing=true;ready=false;account=null;chain=null;render();try{if(!p)return;const c=await context();if(v!==version)return;account=c.account;chain=c.chain;loadPending();if(!account||chain!==BigInt(CHAIN)){say(account?'Switch MetaMask to Sepolia.':'Connect MetaMask to continue.');return;}const hadPending=!!pending;await settle();if(v!==version)return;const data=await inspect(account);if(v!==version)return;({balance,allowance,stock}=data);ready=true;if(!storageOK)say('Browser storage unavailable or invalid. Transactions disabled for safety.');else if(!hadPending&&!pending)say(account===TREASURY?'Treasury wallet is connected. The treasury cannot purchase NFTs.':'Contract configuration verified. Choose an edition to approve or claim.');}catch(e){if(v===version)say('Unable to verify live state: '+(e.message||e));}finally{if(v===version){refreshing=false;render();if(ready)window.dispatchEvent(new Event('muni:shop-refreshed'));}}}
function provider(){return null;/* Wallet interactions temporarily disabled during security review. */}
function previouslySupportedProvider(){const e=window.ethereum;return e?.providers?.find(x=>x.isMetaMask)||(e?.isMetaMask?e:null);}
function attach(q){if(p===q)return;p=q;q.on?.('accountsChanged',refresh);q.on?.('chainChanged',refresh);q.on?.('disconnect',()=>{++version;ready=false;account=null;chain=null;refreshing=false;say('Wallet disconnected.');render();});}
async function connect(){try{const q=provider();if(!q)throw Error('Open this page in a browser with MetaMask.');attach(q);await request('eth_requestAccounts');await refresh();}catch(e){say(e.message||String(e));}}
async function send(i,revoke=false){say('Website transactions paused for security review.');return;}
async function inactiveSend(i,revoke=false){if(busy||refreshing||!ready||!storageOK)return;loadPending();if(pending||!storageOK){render();return;}busy=true;render();let requested=false;try{
 const from=account;const s=await inspect(from);let kind,to,data;
 if(revoke){if(s.allowance===0n)throw Error('No approval to revoke.');kind='revoke';to=MUNI;data='0x095ea7b3'+addr(NFT)+word(0);}
 else {if(from===TREASURY)throw Error('Treasury cannot purchase.');if(s.stock[i]===0n)throw Error('Sold out.');if(s.balance<prices[i])throw Error('Insufficient MUNI.');
 if(s.allowance!==prices[i]){kind='approve';to=MUNI;data='0x095ea7b3'+addr(NFT)+word(prices[i]);}else{kind='buy';to=NFT;data='0x14107f3c'+word(i);}}
 const tx={from,to,data,value:'0x0',chainId:CHAIN};await request('eth_estimateGas',[{from,to,data,value:'0x0'}]);
 const label=kind==='revoke'?'Revoke the NFT contract MUNI allowance':kind==='approve'?'Approve exactly '+format(prices[i])+' testnet MUNI for '+names[i]:'Purchase '+names[i]+' for '+format(prices[i])+' testnet MUNI';
 if(!confirm(label+' on Sepolia from '+from+'? Test ETH gas applies.')){say('Cancelled.');return;}
 await checked(from);loadPending();if(pending||!storageOK)throw Error('Another transaction is pending or storage unavailable.');
 savePending({kind,from,hash:null});requested=true;say('Review the '+kind+' transaction in MetaMask.');render();
 const hash=await request('eth_sendTransaction',[tx]);if(!validHash(hash))throw Error('Unexpected wallet transaction hash');savePending({...pending,hash});render();say('Submitted. Checking Sepolia confirmation…');
 for(let n=0;n<12&&pending;n++){await new Promise(r=>setTimeout(r,4000));if((await context()).chain!==BigInt(CHAIN))break;if(await settle())break;}
 }catch(e){if(requested&&Number(e.code)===4001&&!pending?.hash){savePending(null);say('Transaction rejected in MetaMask.');}else say((requested?'Transaction outcome uncertain; check MetaMask activity before retrying. ':'Not submitted: ')+(e.message||e));}finally{busy=false;render();if(!pending&&account&&chain===BigInt(CHAIN)){const saved=$('nftStatus').textContent;await refresh();if(ready)say(saved);}}}
$('nftConnect').addEventListener('click',()=>say('Wallet connection paused for security review.'));$('nftSwitch').addEventListener('click',async()=>{try{await request('wallet_switchEthereumChain',[{chainId:CHAIN}]);await refresh();}catch(e){say('Enable Sepolia in MetaMask and retry. '+(e.message||e));}});
$('nftRefresh').addEventListener('click',refresh);$('nftRevoke').addEventListener('click',()=>send(0,true));buttons.forEach((b,i)=>b.addEventListener('click',()=>send(i)));
$('nftUnlock').addEventListener('click',()=>{if(!busy&&pending&&!pending.hash&&confirm('Only unlock after checking MetaMask Activity and confirming the prior request was never submitted. Unlock?')){savePending(null);refresh();}});
window.addEventListener('storage',e=>{if(e.key===KEY){loadPending();render();}});
render();say('NFT purchases paused while the MetaMask classification is reviewed. Public collection lookup remains available.');
async function publicInventory(){for(const url of ['https://ethereum-sepolia-rpc.publicnode.com','https://rpc.sepolia.org']){try{
 const rpc=async(method,params)=>{const c=new AbortController(),t=setTimeout(()=>c.abort(),9000);try{const r=await fetch(url,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params}),signal:c.signal});if(!r.ok)throw Error('RPC error');const x=await r.json();if(x.error||x.result===undefined)throw Error('RPC response');return x.result;}finally{clearTimeout(t);}};
 if(BigInt(await rpc('eth_chainId',[]))!==BigInt(CHAIN))continue;const block=await rpc('eth_blockNumber',[]);
 const read=async d=>uint(await rpc('eth_call',[{to:NFT,data:d},block]));
 const vals=await Promise.all([0,1,2].map(i=>read('0x7b0e569a'+word(i))));
 if(vals.some((n,i)=>n>caps[i]))throw Error('Inventory mismatch');
 vals.forEach((n,i)=>$('nftStock'+i).textContent=n+' of '+caps[i]+' remaining · Sepolia block '+BigInt(block).toLocaleString('en-US'));return;
 }catch{}}for(let i=0;i<3;i++)$('nftStock'+i).textContent='Public inventory unavailable';}
publicInventory();
})();