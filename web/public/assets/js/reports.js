function notices(f,data,countOnly=false){
 const today=staffToday(),month=today.slice(0,7),items=[],b=books(f);
 const warn=(key,text,target)=>items.push(line(t(key),text,jump(target)));
 if(isAdmin(data.me)&&!standalone&&(!data.lastCopy||Date.now()-Date.parse(data.lastCopy)>36*3600000))warn('lastCopy',data.lastCopy||'—','backup');
 if(isAdmin(data.me)&&data.paired&&(!data.paired.lastFetched||Date.now()-Date.parse(data.paired.lastFetched)>48*3600000))warn('pcTransfer',data.paired.lastFetched||'—','backup');
 for(const o of rowsOf(f,'booking'))if(o.due<=today&&pendingOrder(f,o))warn('booking',o.bill+' · '+kg(pendingOrder(f,o))+' kg','insights');
 for(const p of plan5(f,today))if(p.urgent)warn('plan5',p.p.unit+' · '+p.p.q+' · '+kg(p.gap)+' kg','insights');
 const checks=rpmIndex(f);
 for(const m of f.machines)for(const side of ['A','B']){
   const key=machineId(m)+'-'+side;
   if(m[side].state==='active'&&rpmNeeded(checks.get(key),today))warn('rpmDue',key,'service');
 }
 if(seriesOf(f)<month)warn('resetSeries',seriesOf(f)+' → '+month,'packing');
 for(const q of rowsOf(f,'grade'))for(const u of f.units){
   const g=b.slot(u.code,q.q).raw;
   if(g<=q.low)warn('low',u.code+' · '+q.q+' · '+kg(g),'inventory');
 }
 for(const e of ledger(f)){
   if(['buy','electric','payrun'].includes(e.kind)&&dueFor(f,e)>0&&e.due<=plusDays(today,3))
     warn(e.kind,[e.vendor||e.name||e.unit,e.due,cash(dueFor(f,e))].join(' · '),{buy:'purchases',electric:'costs',payrun:'payroll'}[e.kind]);
   if(e.kind==='repairJob'&&(!rowsOf(f,'finishJob').some(j=>j.ref===e.id)||(e.next&&e.next<=today&&!rowsOf(f,'repairJob').some(j=>j.mid===e.mid&&j.date>=e.next&&j.id!==e.id))))
     warn('service',e.mid+' · '+e.note+' · '+(e.next||e.date),'service');
 }
 for(const w of b.warps.values())if(today>=plusDays(lastFriday(month),-2)&&w.checked!==month)warn('countWarp',w.machine+' · '+w.q+' · '+lastFriday(month),'warping');
 for(const x of b.transit.values())if(x.left)warn('inTransit',x.id+' → '+x.to+' · '+kg(x.left),'inventory');
 for(const h of batches(f))if(!h.closed)warn('batch',h.worker+' · '+kg(h.g-h.used),'payroll');
 const end=+today.slice(8)>=16?month+'-15':plusDays(month+'-01',-1);
 for(const p of staffData(f).people)if(p.joined<=end&&p.status!=='staffLeft'&&!payLocked(f,p.id,end))warn('payroll',p.name+' · '+cycle(end).due,'payroll');
 const free=livePacks(f).filter(c=>!ownerOf(f,c));
 if(free.length)warn('freeKg',kg(total(free,r=>r.g)),'inventory');
 if(!standalone&&(!data.lastCopy||Date.now()-Date.parse(data.lastCopy)>86400000))warn('backup',data.lastCopy||'—','backup');
 return countOnly?items.length:panel('alerts',items.join('')||'✓');
}
function reportsPage(f){
 const today=staffToday(),fy=fyOf(today),[start,end]=dateFilter||[fy+'-04-01',today];
 const range=r=>r.date>=start&&r.date<=end,buys=ledger(f).filter(r=>['buy','opening'].includes(r.kind)&&range(r)),cs=livePacks(f).filter(range);
 const compare=[];
 for(const co of f.companies)for(const q of rowsOf(f,'grade')){
   const bought=total(buys.filter(b=>b.q===q.q&&b.company===co),r=>r.g);
   const made=total(cs.filter(c=>c.q===q.q),c=>companyWeights(f,c).find(p=>p.company===co)?.g||0);
   if(bought||made)compare.push([co,q.q,kg(bought),kg(made),kg(bought-made)+(made>bought?' ⚠':'')]);
 }
 const totals=f.units.map(u=>{
   const r=processing(f,u.code,start,end);
   return [u.code,kg(r.g),cash(r.power),cash(r.wages),cash(r.repairs),cash(r.other),r.per==null?'—':cash(r.per),r.full==null?'—':cash(r.full)];
 });
 const ev=ledger(f).filter(range);
 const energy=ev.filter(r=>r.kind==='electric');
 const warping=ev.filter(r=>r.kind==='ship');
 const years=[...new Set([fy-1,...ledger(f).map(r=>fyOf(r.date))])].filter(y=>y<fy);
 const lockFields=choose('year','fy',years)+box('note','note');
 const staff=staffData(f).people.map(p=>{
   const items=cs.filter(c=>c.worker===p.id);
   return [p.id,p.name,items.length,kg(total(items,c=>c.g)),kg(total(items,c=>c.covered)),cash(total(items,c=>c.wage))];
 });
 return '<section><form id="dates" class="entry">'+when('from','fromDate',start)+when('to','toDate',end)+'<button>'+t('filter')+'</button></form><div class="actions">'+quickButton('download','')+quickButton('print','report')+'</div></section>'+
 '<div id="reportBody"><h2>'+start+' — '+end+'</h2>'+
 panel('costs','<p>'+t('estimate')+'</p>'+grid(['unit','weight','power','wages','repairs','other','perCost','fullCost'],totals))+
 panel('companyName',grid(['companyName','quality','rawIn','allocated','difference'],compare)+'<p>'+t('freeKg')+' · '+kg(total(cs.filter(c=>!ownerOf(f,c)),c=>c.g))+'</p>')+
 panel('workers',grid(['ref','name','cartonCount','weight','covered','staffKg'],staff))+
 panel('machines',grid(['machines','qty','cones','weight'],f.machines.map(m=>{
   const items=cs.filter(c=>c.mid===machineId(m));return [machineId(m),items.length,total(items,c=>c.cones),kg(total(items,c=>c.g))];
 })))+
 panel('power',grid(['unit','month','kWh','share','value','power'],energy.map(r=>[r.unit,r.month,(r.kwh/100).toFixed(2),(r.share/100)+'%',cash(r.value),cash(Math.round(r.value*r.share/10000))])))+
 panel('ship',grid(['date','warp','serial','companyName','weight'],warping.map(r=>[r.date,r.warp,r.serial,r.company,kg(r.g)])))+
 panel('ledger',grid(['date','ref','ledger','unit','companyName','quality','serial','kg','value','username'],ev.slice().reverse().map(r=>[r.date,r.id,t(r.kind),r.unit,r.kind==='pack'?ownerOf(f,r):r.company,r.q,r.serial,r.g==null?'':kg(r.g),r.value==null?'':cash(r.value),r.actor])))+'</div>'+
 formFor('finishYear',lockFields,false,false)+formFor('reopenYear',lockFields,false,false)+listEvents(f,['finishYear','reopenYear']);
}
function bindReports(f){
 el('dates').onsubmit=ev=>{
  ev.preventDefault();ev.stopPropagation();
  const fd=new FormData(ev.target);if(fd.get('from')>fd.get('to'))return say('invalid');
  dateFilter=[fd.get('from'),fd.get('to')];run('reports');
 }
}
function saveBlob(data,name,type){
 const a=document.createElement('a'),url=URL.createObjectURL(new Blob([data],{type}));
 a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),5000);
}
function exportReport(){
 const safe=v=>'"'+(/^[\s]*[=+@\-]/.test(v)?"'":'')+v.replaceAll('"','""')+'"';
 const result=Array.from(el('reportBody').querySelectorAll('h2,tr'),r=>r.cells?Array.from(r.cells,c=>safe(c.textContent)).join(','):safe(r.textContent)).join('\r\n');
 saveBlob('\ufeff'+result,'YarnOS-'+staffToday()+'.csv','text/csv;charset=utf-8');
}
