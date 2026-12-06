'use strict';
(() => {
const BUYER='0x7fa2913114b0604200c960429aa7e0e569b722da',NFT='0xccc11f28bc848cc661b6fb6eff6d61dc8dd6446b',MUNI='0x675b48375e4553bbe26ecf19549de064697228f6',TREASURY='0x6dc87a7e974687997a5af8b81a08a0ebccdb6b1b',CHAIN='0xaa36a7',PRICE=25n*10n**18n,KEY='municoin.owner.diagnostic.v1',OLD='municoin.nft.sepolia.pending.v1';
const $=id=>document.getElementById(id),say=s=>$('diagStatus').textContent=s,word=n=>BigInt(n).toString(16).padStart(64,'0'),addr=a=>a.slice(2).padStart(64,'0'),hashOK=h=>typeof h==='string'&&/^0x[0-9a-f]{64}$/i.test(h);
const approveData='0x095ea7b3'+addr(NFT)+word(PRICE),buyData='0x14107f3c'+word(0);
let p=null,busy=false,kind=null;
function uint(v){if(typeof v!=='string'||!/^0x[0-9a-f]{64}$/i.test(v))throw Error('Invalid ABI response');return BigInt(v);}
function address(v){uint(v);if(!/^0x0{24}/i.test(v))throw Error('Invalid address response');return '0x'+v.slice(-40).toLowerCase();}
const req=(method,params=[])=>p.request({method,params});
async function context(){if(!p)throw Error('Connect the test-only wallet first.');const [id,as]=await Promise.all([req('eth_chainId'),req('eth_accounts')]);if(BigInt(id)!==BigInt(CHAIN)||as[0]?.toLowerCase()!==BUYER)throw Error('Only the existing test-only Account 1 on Sepolia is supported.');}
function render(){ $('diagConnect').disabled=busy;$('diagReview').disabled=busy||!kind;$('diagReview').textContent=kind==='approve'?'Review exact 25 MUNI approval':kind==='buy'?'Preview Pixel Pass purchase':'Review test request';$('diagRefresh').disabled=busy||!p;}
function pending(){const s=localStorage.getItem(KEY);if(!s)return null;const x=JSON.parse(s);if(!x||!['approve','buy'].includes(x.kind)||!(x.hash===null||hashOK(x.hash)))throw Error('Invalid diagnostic pending record. Stop and inspect wallet activity.');return x;}
function link(h){$('diagTx').href='https://sepolia.etherscan.io/tx/'+h;$('diagTx').hidden=false;}
async function settle(){const x=pending();if(!x)return;if(!x.hash)throw Error('Previous request outcome unknown. Do not retry; inspect MetaMask activity.');link(x.hash);
 const [receipt,tx]=await Promise.all([req('eth_getTransactionReceipt',[x.hash]),req('eth_getTransactionByHash',[x.hash])]);
 if(!receipt||!tx)throw Error('Previous request pending or unavailable. Do not resubmit.');
 const to=x.kind==='approve'?MUNI:NFT,data=x.kind==='approve'?approveData:buyData;
 if(receipt.transactionHash?.toLowerCase()!==x.hash.toLowerCase()||tx.hash?.toLowerCase()!==x.hash.toLowerCase()||tx.from?.toLowerCase()!==BUYER||tx.to?.toLowerCase()!==to||tx.input?.toLowerCase()!==data||BigInt(tx.value)!==0n)throw Error('Prior transaction does not match diagnostic. Stop.');
 if(BigInt(receipt.status)!==1n&&BigInt(receipt.status)!==0n)throw Error('Unknown receipt status');
 if(BigInt(receipt.status)===0n){localStorage.removeItem(KEY);throw Error('Prior transaction reverted. Diagnostic stopped; no retry requested.');}
 if(x.kind==='buy')throw Error('A purchase was actually submitted. Diagnostic stopped. Check NFT ownership and transaction details.');
 const approvalTopic='0x8c5be1e5ebec7d5bd14f71427d1e84f3dd0314c0f7b2291e5b200ac8c7c3b925';
 if(!receipt.logs?.some(l=>l.address?.toLowerCase()===MUNI&&l.topics?.[0]?.toLowerCase()===approvalTopic&&l.topics?.[1]?.toLowerCase()==='0x'+addr(BUYER)&&l.topics?.[2]?.toLowerCase()==='0x'+addr(NFT)&&uint(l.data)===PRICE))throw Error('Expected exact approval event not found. Stop.');
 localStorage.removeItem(KEY);
}
async function inspect(){await context();if(localStorage.getItem(OLD))throw Error('Existing shop request may be pending. Check MetaMask activity before testing.');await settle();
 const call=(to,data)=>req('eth_call',[{to,data},'latest']);
 const [code,token,treasury,price,left,allow,balance]=await Promise.all([req('eth_getCode',[NFT,'latest']),call(NFT,'0x7a87fd39').then(address),call(NFT,'0x61d027b3').then(address),call(NFT,'0xb7fafcd7'+word(0)).then(uint),call(NFT,'0x7b0e569a'+word(0)).then(uint),call(MUNI,'0xdd62ed3e'+addr(BUYER)+addr(NFT)).then(uint),call(MUNI,'0x70a08231'+addr(BUYER)).then(uint)]);
 if(!/^0x[0-9a-f]+$/i.test(code)||token!==MUNI||treasury!==TREASURY||price!==PRICE||left===0n||left>250n||balance<PRICE)throw Error('Unexpected configuration, inventory or balance. Stop.');
 await context();if(allow!==0n&&allow!==PRICE)throw Error('Unexpected existing allowance. Stop and review it independently.');
 return allow===PRICE?'buy':'approve';
}
async function refresh(){if(busy)return;busy=true;kind=null;render();try{kind=await inspect();say(kind==='buy'?'Exact approval exists. Open the purchase preview, inspect alerts and cancel without signing.':'No current approval. Review exact 25 MUNI approval; cancel if any alert appears.');}catch(e){say(e.message||String(e));}finally{busy=false;render();}}
async function connect(){if(busy)return;busy=true;kind=null;render();try{if(!navigator.locks)throw Error('Browser lock support unavailable. Diagnostic disabled.');if(!confirm('Use only a test-only wallet with no real assets on any network. Keep wallet protection enabled and cancel on any security alert. Continue to wallet connection?')){say('Cancelled.');return;}const e=window.ethereum;p=e?.providers?.find(x=>x.isMetaMask)||(e?.isMetaMask?e:null);if(!p)throw Error('MetaMask not detected.');await req('eth_requestAccounts');await context();say('Test wallet connected.');}catch(e){p=null;say(e.message||String(e));}finally{busy=false;render();if(p)await refresh();}}
async function review(){if(busy||!kind)return;busy=true;const selected=kind;kind=null;render();let requested=false;try{await navigator.locks.request('municoin-owner-diagnostic',{ifAvailable:true},async lock=>{if(!lock)throw Error('Diagnostic running in another tab.');const actual=await inspect();if(actual!==selected)throw Error('Allowance changed; check status again.');
 const tx={from:BUYER,to:actual==='approve'?MUNI:NFT,data:actual==='approve'?approveData:buyData,value:'0x0',chainId:CHAIN};
 await req('eth_estimateGas',[{from:tx.from,to:tx.to,data:tx.data,value:tx.value}]);
 if(!confirm(actual==='buy'?'Open purchase preview ONLY. Cancel in MetaMask regardless of result; do not sign or override alerts.':'Review exact 25 testnet MUNI approval. Cancel if ANY security alert appears. Confirm only if there is no warning and the spender and amount match.')){say('Cancelled before wallet request.');return;}
 await context();if(pending()||localStorage.getItem(OLD))throw Error('Unresolved wallet request. Stop.');
 localStorage.setItem(KEY,JSON.stringify({kind:actual,hash:null}));requested=true;
 const h=await req('eth_sendTransaction',[tx]);if(!hashOK(h))throw Error('Wallet returned an unexpected hash');localStorage.setItem(KEY,JSON.stringify({kind:actual,hash:h}));link(h);say(actual==='buy'?'Purchase submitted unexpectedly. Stop; inspect the transaction.':'Approval submitted. Check status after confirmation.');});
 }catch(e){if(requested&&Number(e.code)===4001){const x=pending();if(x&&!x.hash)localStorage.removeItem(KEY);say('Wallet request cancelled. Diagnostic stopped.');}else say((requested?'Request outcome uncertain. Do not retry until checked. ':'')+(e.message||e));}finally{busy=false;render();}}
$('diagConnect').addEventListener('click',connect);$('diagReview').addEventListener('click',review);$('diagRefresh').addEventListener('click',refresh);render();
})();