Object.assign(words,{
 pairPC:['Pair Windows PC','विंडोज़ पीसी जोड़ें','विंडोज पीसी जोडा'],
 unpairPC:['Revoke PC pairing','पीसी हटाएँ','पीसीची जोडणी काढा'],
 pairingCode:['One-time display · PC pairing code','पीसी कोड · सिर्फ अभी दिखेगा','पीसी कोड · फक्त एकदाच दिसेल'],
 pcInfo:['Pairing replaces the previous receiver. Install the script on your PC and enter only the pairing code. It runs at 01:15 and on sign-in. Keep each backup password separately.','नई जोड़ी पुरानी को बदलती है। पीसी पर स्क्रिप्ट में केवल कोड डालें। यह 01:15 और लॉगिन पर चलेगी। हर बैकअप पासवर्ड अलग रखें।','नवीन जोडणी जुनी बदलते. पीसीवर स्क्रिप्टमध्ये फक्त कोड द्या. ती ०१:१५ व लॉगिनवेळी चालेल. प्रत्येक बॅकअप पासवर्ड स्वतंत्र ठेवा.'],
 pcDownload:['Download Windows receiver','विंडोज़ स्क्रिप्ट डाउनलोड करें','विंडोज स्क्रिप्ट डाउनलोड करा'],
 pcTransfer:['Last PC transfer (check your local disk)','पिछला पीसी ट्रांसफर (डिस्क जाँचें)','शेवटचे हस्तांतरण (डिस्क तपासा)'],
 pcMissing:['No PC paired','पीसी जुड़ा नहीं','पीसी जोडलेला नाही'],
 pairingDone:['Copy now. Do not share the code.','अभी कॉपी करें। कोड साझा न करें।','आता प्रत घ्या. कोड कुणालाही देऊ नका.'],
 pcPending:['No transfer yet','ट्रांसफर बाकी','हस्तांतरण बाकी']
});
function pcPanel(data){
 const owner=box('password','ownerPassword','password','',false,'autocomplete="current-password"');
 const pass=box('pass','backupPass','password','',false,'minlength="12" maxlength="128" autocomplete="new-password"');
 const credentials=owner+pass+box('repeat','passAgain','password','',false,'autocomplete="new-password"');
 const form=(action,inputs)=>'<form data-vault="'+action+'" class="entry">'+inputs+'<button class="primary">'+t(action)+'</button></form>';
 const recent=data.paired?.lastFetched;
 const state=recent?new Date(recent).toLocaleString(language+'-IN',{timeZone:'Asia/Kolkata'}):t(data.paired?'pcPending':'pcMissing');
 return '<div class="workpair"><div>'+panel('protectedCopy','<p>'+t('copyHint')+'</p>'+form('downloadVault',credentials))+
 panel('verifyCopy','<p>'+t('localTest')+'</p>'+form('verifyCopy',box('file','restoreFile','file','',false,'accept=".json"')+pass)+'<output id="checkResult"></output>')+'</div>'+
 '<div>'+panel('pairPC','<p>'+t('pcInfo')+'</p><p>'+t('pcTransfer')+' · '+E(state)+'</p><p><a href="/Backup-YarnOS.ps1" download>'+t('pcDownload')+'</a></p>'+
 detail('pairPC',form('pairPC',credentials))+'<div id="pcSecret"></div>'+detail('unpairPC',form('unpairPC',owner)))+'</div></div>';
}
async function inspectCopy(file,pass){
 const env=JSON.parse(await file.text());
 if(env.format!=='YarnOS32')throw Error();
 const wrapped=from64(env.wrapped),payload=from64(env.payload);
 const unsealBytes=(k,b)=>crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12)},k,b.slice(12));
 const raw=await unsealBytes(await vaultKey(pass,from64(env.salt)),wrapped);
 const key=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['decrypt']);
 const doc=JSON.parse(new TextDecoder().decode(await unsealBytes(key,payload)));
 if(doc.format!=='YarnOS31'||!doc.data?.users?.some(r=>r.role==='owner')||!doc.data.factory?.units?.length)throw Error();
 return [t('copyVerified'),t('totalUnits')+' '+doc.data.factory.units.length,t('cartonCount')+' '+livePacks(doc.data.factory).length].join(' · ');
}
function bindPC(){
 for(const form of el('page').querySelectorAll('[data-vault]'))form.onsubmit=async event=>{
  event.preventDefault();event.stopPropagation();
  const action=form.dataset.vault,fd=new FormData(form),pass=fd.get('pass'),password=fd.get('password');
  const btn=form.querySelector('button');btn.disabled=true;say('');
  try{
   if(action==='verifyCopy'){
    const out=el('checkResult');out.textContent='…';
    try{out.textContent=await inspectCopy(fd.get('file'),pass)}catch{out.textContent=t('badCopy')}
    return;
   }
   if(action!=='unpairPC'&&(pass!==fd.get('repeat')||pass===password))return say('checkPass');
   if(action!=='downloadVault'&&!confirm(t('confirmPost')))return;
   const response=await request(action,{password,...(pass?{pass}:{})});
   if(!form.isConnected)return;
   if(response.result!==action)return say(response.result);
   if(response.file)saveBlob(JSON.stringify(response.file),'YarnOS-'+response.file.date.replaceAll(':','-')+'.json','application/json');
   if(action==='pairPC'){
    const node=el('pcSecret');
    node.innerHTML='<p>'+t('pairingDone')+'</p>'+box('token','pairingCode','text',response.token,true,'readonly autocomplete="off"');
    node.querySelector('input').select();
   }
   if(action==='unpairPC')await run('backup');
   say('saved');
  }catch{say('failed')}finally{form.reset();btn.disabled=false}
 };
}
