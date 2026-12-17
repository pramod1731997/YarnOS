// Only packing can be queued. The server issues the final serial once per operation.
const sendingOps=new Set();
let queuedMsg=false,lastReceipt=null,identity='',offlineView=null,sessionPassword='',syncing=false;
const bytesTo64=b=>{let s='';for(let i=0;i<b.length;i+=16384)s+=String.fromCharCode(...b.subarray(i,i+16384));return btoa(s)};
const from64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function vaultKey(password,salt,extractable=false){
 const enc=new TextEncoder();
 const seed=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveKey']);
 return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:600000},seed,{name:'AES-GCM',length:256},extractable,['encrypt','decrypt']);
}
async function seal(text,password){
 const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
 const body=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},await vaultKey(password,salt),new TextEncoder().encode(text)));
 const payload=new Uint8Array(12+body.length);payload.set(iv);payload.set(body,12);
 return JSON.stringify({salt:bytesTo64(salt),payload:bytesTo64(payload)});
}
async function unseal(text,password){
 const obj=JSON.parse(text),b=from64(obj.payload);
 return new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12)},await vaultKey(password,from64(obj.salt)),b.slice(12)));
}
function clientId(){
 let id=previewStore.getItem('yarnos.client');
 if(!id){id=previewId();previewStore.setItem('yarnos.client',id)}
 return id;
}
function showQueue(){
 const box=el('syncStatus');if(!box||standalone)return;
 const list=pendingEntries();
 const cacheReady=!!(queueSession&&offlineView&&offlineView.until>Date.now()&&persistentStore?.getItem('yarnos.entry.'+identity));
 const hint=currentView?.entry?(lockedDrafts?t('unreadableQueue'):cacheReady?
    t('syncReady')+' · '+t('offlineUntil')+' '+new Date(offlineView.until).toLocaleString(language+'-IN',{timeZone:'Asia/Kolkata'}):t('noCache')):'';
 box.innerHTML=panel('pendingSync',(hint?'<p class="queueHint">'+E(hint)+'</p>':'')+'<div class="row"><b>'+list.length+'</b>'+quickButton('sendNow','')+'</div>'+
   list.map(v=>line(v.input.date+' · '+v.input.station.split('|')[0]+' · '+v.input.gross+' kg',v.input.op.slice(-8)+' · '+t(v.error||'queued'),quickButton('pendingSlip',v.input.op)+(v.error?quickButton('archive',v.input.op):''))).join(''));
}
async function syncPending(manual=false){
 if(syncing||standalone||!persistentStore||navigator.onLine===false)return;
 syncing=true;
 try{
   const list=(await queued('getAll')).sort((a,b)=>a.ts-b.ts);
   for(const r of list){
     if(sendingOps.has(r.id))continue;
     const local=r.as===identity&&memoryQueue.get(r.id);
     if(r.error&&!(manual===true&&local))continue;
     if(!local&&!r.wrapped)continue;
     const input=local?local.input:{action:'pack',as:r.as,id:r.id,client:clientId(),language,wrapped:r.wrapped,payload:r.payload};
     const result=await sendRequest(input,'/access/sync');
     if(result.result==='limited')break;
     if(result.result==='expired'||result.result==='unlockRequired'){
       if(r.as===identity&&signedIn)say(result.result);
       continue;
     }
     if(result.result!=='pack'){
       await queued('put',{...r,error:result.result});
       if(local&&identity===r.as){local.error=result.result;say(result.result)}
       continue;
     }
     await removeQueued(r.id);
     if(r.as===identity&&result.receipt&&currentView?.entry){
       const recent=currentView.entry.recent;
       if(!recent.some(c=>c.serial===result.receipt.serial))recent.push(result.receipt);
       if(recent.length>100)recent.shift();
       const slot=el('receipts');if(slot)slot.innerHTML=receiptTable(recent);
     }
   }
   showQueue();
 }catch{if(signedIn&&pendingEntries().length)say('queued')}finally{syncing=false}
}
async function sharedRequest(input){
 const kind=input.action;
 if(kind==='setup'||kind==='login'){
   identity=input.login.trim().toLowerCase();offlineView=null;sessionPassword=input.password;
 }
 input.as=identity;input.client=clientId();
 const cacheKey='yarnos.entry.'+identity;
 if(kind==='logout'){lockQueue();offlineView=null;sessionPassword='';lastReceipt=null}
 let result;
 if(kind==='pack'&&queueSession?.login===identity&&offlineView?.entry&&offlineView.until>Date.now()){
   return durablePack(input);
 }
 try{
   if(navigator.onLine===false&&offlineView&&['pack','view','language'].includes(kind))throw new TypeError('offline');
   result=await sendRequest(input);
 }
 catch(err){
   if(err.server)throw err;
   if(kind==='init')return {ownerExists:true};
   if(kind==='logout')return {result:kind};
   if(kind==='login'){
     try{
       const cached=JSON.parse(await unseal(previewStore.getItem(cacheKey),sessionPassword));
       if(cached.me.login!==identity||Date.now()>cached.until||cached.me.role==='owner')throw Error();
       offlineView=cached;await unlockQueue(identity,sessionPassword,cached.publicKey);return {result:'login'};
     }catch{return {result:'denied'}}finally{sessionPassword=''}
   }
   if(kind==='view'&&offlineView&&offlineView.until>Date.now())return offlineView;
   if(kind==='language'&&offlineView){offlineView.me.language=input.language;return {result:kind}}
   if(kind==='pack'&&persistentStore&&offlineView?.entry&&offlineView.until>Date.now()){
     const station=offlineView.entry.pool.find(i=>i.key===input.station);
     try{
       const cones=scaled(input.cones,0,1,9999);
       if(!station||scaled(input.gross)<=scaled(input.tare,3,1)+cones*station.tube)return {result:'badNet'};
     }catch{return {result:'badNet'}}
     await enqueue({input,station,ts:Date.now()});
     return {result:'pack',queued:true};
   }
   throw err;
 }
 if(kind==='login'&&result.result!=='login'){
   sessionPassword='';if(result.result==='revoked')persistentStore?.removeItem(cacheKey);
 }
 if(kind==='view'){
   if(result.entry){
     offlineView={...result,until:Date.now()+86400000};
     if(sessionPassword&&persistentStore){
       try{await unlockQueue(identity,sessionPassword,result.publicKey);persistentStore.setItem(cacheKey,await seal(JSON.stringify(offlineView),sessionPassword))}catch{say('failed')}
     }
   }else offlineView=null;
   sessionPassword='';
 }
 return result;
}
// Persist the encrypted draft before sending. An interrupted tab, a lost response
// or a server restart must never turn a valid weighing into an invisible entry.
async function durablePack(input){
 const station=offlineView.entry.pool.find(s=>s.key===input.station);
 if(!station)return {result:'checkMotor'};
 try{
   const cones=scaled(input.cones,0,1,9999);
   if(scaled(input.gross)<=scaled(input.tare,3,1)+cones*station.tube)return {result:'badNet'};
 }catch{return {result:'badNet'}}
 const id=input.op,previous=memoryQueue.get(id);
 if(previous&&postingFingerprint(previous.input)!==postingFingerprint(input))return {result:'conflict'};
 const saved={result:'pack',queued:true};
 sendingOps.add(id);
 try{
   if(!previous)await enqueue({input,station,ts:Date.now()});
   if(navigator.onLine===false)return saved;
   let result;
   try{result=await sendRequest(input)}catch{return saved}
   if(result.result==='expired')return result;
   if(['limited','failed'].includes(result.result))return saved;
   await removeQueued(id);
   return result;
 }finally{sendingOps.delete(id)}
}
function backupPanel(data){
 if(practice)return panel("practice",t("trialOnly"));
 if(!standalone)return pcPanel(data)+panel('backup','<p>'+t('lastCopy')+' · '+E(data.lastCopy?new Date(data.lastCopy).toLocaleString(language+'-IN',{timeZone:'Asia/Kolkata'}):'—')+'</p>'+quickButton('backupNow',''));
 return panel('backup','<p>'+t('backupHint')+'</p><form id="saveLocal">'+box('pass','password','password','',false,'minlength="12" autocomplete="new-password"')+'<button class="primary">'+t('backupNow')+'</button></form>')+
 panel('restoreFile','<form id="loadLocal">'+box('file','restoreFile','file')+box('pass','password','password')+'<button>'+t('restoreFile')+'</button></form>');
}
function bindBackup(){
 if(practice)return;
 if(!standalone)return bindPC();
 for(const id of ['saveLocal','loadLocal'])el(id).onsubmit=async ev=>{
   ev.stopPropagation();ev.preventDefault();
   const fd=new FormData(ev.target),password=fd.get('pass');
   try{
     if(id==='saveLocal')saveBlob(await seal(previewStore.getItem(storageKey),password),'YarnOS-'+staffToday()+'.json','application/json');
     else{
       const s=await unseal(await fd.get('file').text(),password),v=JSON.parse(s);
       if(!v.factory?.units?.length||!v.users.some(u=>u.role==='owner')||!Array.isArray(v.logs))throw Error();
       if(!confirm(t('restoreFile')+'? '+t('replaceWarning')))return;
       previewStore.setItem(storageKey,s);location.reload();
     }
     ev.target.reset();
   }catch{say('failed')}
 };
}
words.replaceWarning=['Replaces all local data. Back up first.','स्थानीय डेटा बदलेगा। पहले बैकअप लें।','स्थानिक माहिती बदलेल. आधी बॅकअप घ्या.'];
async function performTool(tool,id){
 try{
   if(tool==='manifest')return showManifest(currentView.factory,id);
   if(tool==='pendingSlip'){
     const item=pendingEntries().find(r=>r.input.op===id);
     if(item?.station)printBlock(pendingSlip(item),true);else say('checkMotor');
     return;
   }
   if(tool==='alertTest')return say((await request('alertTest')).result);
   if(tool==='backupNow'){const r=await request('backupNow');if(r.result==='backupNow')return run('backup');return say(r.result)}
   if(tool==='sendNow'){await syncPending(true);if(!pendingEntries().length&&!el('bench')?.dataset.dirty)await run('packing');return}
   if(tool==='download'||tool==='archive'){
     if(!id)return exportReport();
     const item=pendingEntries().find(i=>i.input.op===id);
     if(item){
       saveBlob(JSON.stringify(item),'pending-'+id+'.json','application/json');
       if(item.error&&tool==='archive'&&window.confirm(t('correction'))){await removeQueued(id);showQueue()}
     }return
   }
   if(tool==='print'){
     if(id==='report')return printBlock(el('reportBody').innerHTML);
     return printBlock(slipHTML(rowsOf(currentView.factory,'payrun').find(s=>s.id===id)));
   }
   if(tool==='labelPrint'){
     const owner=currentView.me.role==='owner';
     const c=(owner?livePacks(currentView.factory):currentView.entry.recent).find(c=>c.serial===id);
     if(!c)return say('badScan');
     const r=await request('labelPrint',{serial:id,op:previewId()});
     if(r.result!=='labelPrint')return say(r.result);
     printBlock(sticker(c,r.reprint),true);
   }
 }catch{say('failed')}
}
if(!standalone&&'serviceWorker' in navigator){
 navigator.serviceWorker.register('/sw.js').catch(()=>say('failed'));
 window.addEventListener('online',syncPending);
 setInterval(syncPending,10000);
}
if(!standalone){
 const manifest=document.createElement('link');manifest.rel='manifest';manifest.href='/manifest.webmanifest';document.head.appendChild(manifest);
}

// Never erase an in-progress weighing or machine edit during invalidation.
let updates=null,refreshTimer;
function closeUpdates(){
 updates?.close();updates=null;clearTimeout(refreshTimer);
}
function connectUpdates(){
 if(standalone||updates||!window.EventSource)return;
 updates=new window.EventSource('/api/events');
 updates.onmessage=e=>{
   const kinds=JSON.parse(e.data);
   if(kinds.includes('expired')){closeUpdates();if(signedIn)loginForm('expired');return}
   scheduleView();
 };
 updates.onopen=scheduleView;
}
function scheduleView(){
 clearTimeout(refreshTimer);
 refreshTimer=setTimeout(async()=>{
   if(!signedIn||editId||!['centre','floor','packing'].includes(screen))return;
   if(busy)return scheduleView();
   const before=currentView,where=screen;
   try{
     const data=await request('view');
     if(busy||before!==currentView||where!==screen||!data.me||editId)return;
     if(where==='packing'){
       const entry=data.entry||entryView(data.factory,data.me);
       const form=el('bench');
       if(form?.dataset.dirty){
         el('receipts').innerHTML=receiptTable(data.entry?entry.recent:livePacks(data.factory).slice(-50));
         currentView=data;
         return;
       }
     }
     draw(data);
   }catch{/* Keep the cached display until reconnect. */}
 },180);
}
