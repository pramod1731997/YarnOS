// IndexedDB contains ciphertext and routing metadata. Locking clears the in-memory key.
let queueDb,queueSession=null,lockedDrafts=0;
const memoryQueue=new Map();
function openQueue(){
 if(!globalThis.indexedDB)throw Error('Storage unavailable');
 return queueDb??=new Promise((resolve,reject)=>{
   const request=indexedDB.open('yarnos-packing',1);
   request.onupgradeneeded=()=>request.result.createObjectStore('entries',{keyPath:'id'});
   request.onsuccess=()=>resolve(request.result);
   request.onerror=()=>{queueDb=null;reject(request.error)};
 });
}
async function queued(method,arg){
 const db=await openQueue();
 return new Promise((resolve,reject)=>{
   const tx=db.transaction('entries',method==='getAll'?'readonly':'readwrite');
   const store=tx.objectStore('entries'),req=method==='getAll'?store.getAll():store[method](arg);
   tx.oncomplete=()=>resolve(req.result);
   tx.onabort=()=>reject(tx.error);
 });
}
function lockQueue(){
 queueSession=null;lockedDrafts=0;memoryQueue.clear();
}
async function unlockQueue(login,password,publicKey){
 lockQueue();
 const salt=new TextEncoder().encode('YarnOS 3.1\0'+clientId()+'\0'+login);
 const key=await vaultKey(password,salt,true);
 const session={login,key,publicKey};
 queueSession=session;
 const old='yarnos.queue.'+login.length+'.'+login+'.';
 for(const r of await queued('getAll')){
   if(r.as!==login)continue;
   try{
   const bytes=from64(r.payload);
   const raw=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12),additionalData:new TextEncoder().encode(r.id)},key,bytes.slice(12));
   if(queueSession!==session)return;
   const item=JSON.parse(new TextDecoder().decode(raw));
   memoryQueue.set(r.id,{...item,error:r.error});
   }catch{if(queueSession===session)lockedDrafts++;}
 }
 // Migrate each 3.0 draft only after its encrypted write commits.
 for(const k of Object.keys(persistentStore).filter(k=>k.startsWith(old))){
   if(queueSession!==session)return;
   const item=JSON.parse(persistentStore.getItem(k));
   item.station??=offlineView?.entry.pool.find(s=>s.key===item.input.station);
   await enqueue(item);persistentStore.removeItem(k);
 }
}
async function enqueue(item){
 const session=queueSession;
 if(!session||session.login!==item.input.as)throw Error('Locked');
 const {key,publicKey}=session,id=item.input.op,iv=crypto.getRandomValues(new Uint8Array(12));
 const raw=new TextEncoder().encode(JSON.stringify(item));
 const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:new TextEncoder().encode(id)},key,raw);
 const payload=new Uint8Array(12+encrypted.byteLength);
 payload.set(iv);payload.set(new Uint8Array(encrypted),12);
 let wrapped='';
 if(publicKey){
   const rsa=await crypto.subtle.importKey('jwk',publicKey,{name:'RSA-OAEP',hash:'SHA-256'},false,['wrapKey']);
   wrapped=bytesTo64(new Uint8Array(await crypto.subtle.wrapKey('raw',key,rsa,{name:'RSA-OAEP'})));
 }
 await queued('put',{id,as:session.login,ts:item.ts,payload:bytesTo64(payload),wrapped,error:item.error||''});
 if(queueSession===session)memoryQueue.set(id,item);
}
async function removeQueued(id){
 await queued('delete',id);memoryQueue.delete(id);
}
function pendingEntries(){
 return [...memoryQueue.values()].filter(r=>r.input.as===identity).sort((a,b)=>a.ts-b.ts);
}
