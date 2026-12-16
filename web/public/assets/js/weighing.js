function packingPage(page,view,owner,f){
 const opts=view.pool.map(i=>[i.key,[i.mid,i.side,i.colour,i.spec].join(' · ')]);
 const final=view.batches.filter(v=>v.final);
 const input=when()+choose('station','station',opts.concat(final.map(b=>['exit:'+b.id,t('final')+' '+b.id+' · '+b.worker])))+
 num('cones','cones',15,1).replace('min="0"','min="1"')+num('gross','gross')+num('tare','tare')+
 '<div id="batchChoice"></div><div class="reading" id="netRead"></div>';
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
   const valid=g>0&&get('tare').value!==''&&Number(get('cones').value)>0;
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
   const d=key.dataset.digit;
   let next=d==='⌫'?draft.slice(0,-1):(replace?'':draft)+d;
   if(next==='.')next='0.';
   if(!(target===get('cones')?/^\d{0,4}$/:/^\d{0,7}(?:\.\d{0,3})?$/).test(next))return;
   draft=next;replace=false;target.value=next.replace(/\.$/,'');preview();
 };
 for(const tile of shortcuts)tile.onclick=()=>{get('station').value=pool[tile.dataset.st].key;change()};
 function change(){
   const key=get('station').value,s=view.pool.find(r=>r.key===key);
   const batchesHere=view.batches.filter(b=>!b.final&&b.worker===s?.worker);
   el('batchChoice').innerHTML=key.startsWith('exit:')?hid('batch',key.slice(5)):
    batchesHere.length?'<p>'+t('stationHint')+'</p>'+choose('batch','batch',[['',t('normal')],...batchesHere.map(b=>[b.id,b.date+' · '+b.worker])],'',false).replace('required','')+num('covered','covered','','0.001',true):'';
   for(const tile of shortcuts)tile.classList.toggle('pressed',pool[tile.dataset.st].key===key);
   select(get('gross'));preview();
 }
 if(pool.some(i=>i.key===lastStation))get('station').value=lastStation;
 get('station').onchange=change;change();
 showQueue();
}
