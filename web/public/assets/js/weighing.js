function packingPage(page,view,owner,f){
 const opts=view.pool.map(i=>[i.key,[i.transfer||'',i.mid,i.side,i.colour,i.spec].join(' · ')]);
 const final=view.batches.filter(v=>v.final);
 const input='<div id="scaleRow"><button type="button" id="scaleButton" hidden>'+t('scaleConnect')+'</button><small id="scaleStatus" aria-live="polite">'+t('scaleManual')+'</small></div>'+when()+choose('station','station',opts.concat(final.map(b=>['exit:'+b.id,t('final')+' '+b.id+' · '+b.worker])))+
 num('cones','cones',15,1).replace('min="0"','min="1"')+num('gross','gross')+num('tare','tare')+choose('mark','mark5',['1','2'],'',true)+
 '<div id="heatChoice" class="wide"></div><div id="batchChoice"></div><div class="reading" id="netRead"></div>';
 const controls=owner?detail('series','<p>'+seriesOf(f)+'</p>'+formFor('resetSeries','',true,false))+
 formFor('voidPack',box('serial','scan')+box('note','note')):'';
 const recent=owner?livePacks(f).slice(-50):view.recent;
 const pool=view.pool.concat(owner?batches(f).filter(b=>b.final&&!b.closed).map(b=>({...b.station,key:'exit:'+b.id})):[]);
 const tiles=view.pool.slice(0,3).map((s,i)=>'<button type="button" data-st="'+i+'">'+E(s.mid+' '+s.side)+'<br>'+E(s.colour)+'</button>').join('');
 const pad=['7','8','9','4','5','6','1','2','3','.','0','⌫'].map(k=>'<button type="button" data-digit="'+k+'">'+k+'</button>').join('');
 page.innerHTML='<div class="row hero"><div><small>'+t(currentView.me.role)+' · '+E(currentView.me.login)+'</small><h1>'+t('packing')+'</h1></div>'+(owner?jump('floor'):'')+'</div>'+
 '<form id="bench" data-action="pack"><div id="pick">'+(!pool.length?'<p>'+t('checkMotor')+'</p>':'')+
 '<div class="entry" id="packForm">'+hid('op',previewId())+'<div id="tiles">'+tiles+'</div>'+input+'</div></div>'+
 '<div id="pad"><small>'+t('weight')+'</small><div aria-live="polite" id="totalKg"></div><div class="keys">'+pad+'</div><button type="submit" class="primary">'+t('pack')+'</button></div></form>'+
 '<div id="syncStatus"></div>'+controls+panel('latest','<div id="receipts">'+receiptTable(recent)+'</div>');
 const form=el('bench'),get=k=>form.elements.namedItem(k);
 form.addEventListener("input",()=>{form.dataset.dirty="1"});
 form.addEventListener("click",e=>{if(e.target.closest("[data-digit],[data-st]"))form.dataset.dirty="1"});
 let target=get('gross'),draft='',replace=false;
 const shortcuts=form.querySelectorAll('[data-st]');
 function preview(){
   const a=pool.find(i=>i.key===get('station').value);
   const g=a?Math.round(get('gross').value*1000)-Math.round(get('tare').value*1000)-get('cones').value*a.tube:0;
   const valid=g>0&&Number(get('tare').value)>0&&Number(get('cones').value)>0;
   el('totalKg').textContent=valid?kg(g)+' kg':'— kg';
   form.querySelector('button.primary').disabled=!valid;
   el('netRead').innerHTML=ill(2)+(a?'<div>'+E(a.spec)+'<br>'+t('tube')+' '+kg(a.tube)+'</div>':'');
 }
 function select(field){
   target.classList.remove('focusField');
   target=field;target.classList.add('focusField');draft=target.value;replace=true;
 }
 form.onfocusin=e=>{if(e.target.type==='number')select(e.target)};
 form.oninput=e=>{if(e.target.type==='number'){draft=e.target.value;replace=false}preview()};
 for(const key of form.querySelectorAll('[data-digit]'))key.onclick=()=>{
   if(target.readOnly)return;
   const d=key.dataset.digit;
   let next=d==='⌫'?draft.slice(0,-1):(replace?'':draft)+d;
   if(next==='.')next='0.';
   if(!(target===get('cones')?/^\d{0,4}$/:/^\d{0,7}(?:\.\d{0,3})?$/).test(next))return;
   draft=next;replace=false;target.value=next.replace(/\.$/,'');preview();
 };
 for(const tile of shortcuts)tile.onclick=()=>{get('station').value=pool[tile.dataset.st].key;change()};
 function change(){
   const key=get('station').value,s=view.pool.find(r=>r.key===key);
   const source=pool.find(i=>i.key===key);
   const heated=(view.heat||[]).filter(h=>h.unit===source?.unit&&h.q===source?.spec.split('/')[0]);
   el('heatChoice').innerHTML=source?.transfer?hid('heat',source.transfer):heated.length?choose('heat','heatStage',heated.map(h=>[h.id,h.id+' · '+kg(h.left)+' kg']),'',true):'';
   const batchesHere=view.batches.filter(b=>!b.final&&b.worker===s?.worker);
   el('batchChoice').innerHTML=key.startsWith('exit:')?hid('batch',key.slice(5)):
    batchesHere.length?'<p>'+t('stationHint')+'</p>'+choose('batch','batch',[['',t('normal')],...batchesHere.map(b=>[b.id,b.date+' · '+b.worker+(b.left==null?'':' · '+kg(b.left)+' kg')])],'',false).replace('required','')+num('covered','covered','','0.001',true):'';
   for(const tile of shortcuts)tile.classList.toggle('pressed',pool[tile.dataset.st].key===key);
   select(get('gross'));preview();
 }
 if(pool.some(i=>i.key===lastStation))get('station').value=lastStation;
 get('station').onchange=change;change();
 bindScale(form,get("gross"),preview);
 showQueue();
}

// Accept one complete positive kg/g reading. Reject unstable, overloaded, negative
// or ambiguous frames. Scales with a different protocol use manual entry.
function scaleGrams(line){
 const m=/^\s*(?:(ST|US)[ ,]+)?(?:(?:GS|NT|G|N)[ ,]+)?\+?\s*(\d{1,6}(?:\.\d{1,3})?)\s*(kg|g)\s*$/i.exec(line);
 if(!m||m[1]?.toUpperCase()==='US')return null;
 const grams=m[3].toLowerCase()==='kg'?Math.round(Number(m[2])*1000):Number(m[2]);
 return Number.isSafeInteger(grams)&&grams>0&&grams<=999999999?grams:null;
}
function stabilizer(){
 let last,count=0;
 return line=>{
   const value=scaleGrams(line);
   count=value&&last===value?count+1:1;last=value;
   return count>=3?value:null;
 };
}
let disconnectScale=()=>{};
function bindScale(form,gross,preview){
 if(!navigator.serial)return;
 const button=el('scaleButton'),status=el('scaleStatus');
 let port,reader,watchdog,stopped=false;
 button.hidden=false;
 async function stop(){
   stopped=true;clearTimeout(watchdog);
   const active=reader;reader=null;
   if(active)try{await active.cancel()}catch{}
 }
 disconnectScale=stop;
 button.onclick=async()=>{
   if(port)return stop();
   button.disabled=true;stopped=false;
   try{
     port=await navigator.serial.requestPort();
     if(stopped)return;
     await port.open({baudRate:9600,dataBits:8,stopBits:1,parity:'none'});
     if(stopped)return;
     reader=port.readable.getReader();
     const stream=reader,decoder=new TextDecoder(),feed=stabilizer();
     let buffer='';
     function render(value){
       gross.value=value?kg(value):'';
       status.textContent=t(value?'scaleReady':'scaleWaiting');
       preview();
     }
     button.textContent=t('scaleStop');button.disabled=false;
     gross.readOnly=true;form.dataset.dirty='1';render(null);
     try{
       while(!stopped){
         const {done,value}=await stream.read();
         if(done||stopped)break;
         buffer+=decoder.decode(value,{stream:true});
         const lines=buffer.split(/[\r\n]+/);buffer=lines.pop();
         if(buffer.length>256)throw Error('frame');
         for(const line of lines){
           if(!line.trim())continue;
           render(feed(line));clearTimeout(watchdog);
           watchdog=setTimeout(()=>{feed('');render(null)},2500);
         }
       }
     }finally{stream.releaseLock()}
   }catch{/* Access denied or unplugged. Always restore manual input below. */}
   finally{
     clearTimeout(watchdog);reader=null;
     if(port)try{await port.close()}catch{}
     port=null;
     if(gross.readOnly)gross.value='';
     gross.readOnly=false;button.disabled=false;button.textContent=t('scaleConnect');
     status.textContent=t('scaleManual');
     if(form.isConnected)preview();
   }
 };
}
