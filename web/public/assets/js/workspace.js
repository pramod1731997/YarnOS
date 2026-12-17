// Form controls and report tables. Dynamic user values are escaped here.
const E=escapeText;
const choose=(name,key,items,selected='',optional=false)=>'<label>'+t(key)+'<select name="'+name+'" '+(optional?'':'required')+'>'+
 (optional||!items.length?'<option value="">—</option>':'')+items.map(i=>{
  const [v,label]=Array.isArray(i)?i:[i,i];
  return '<option value="'+E(v)+'" '+(String(v)===String(selected)?'selected':'')+'>'+E(label)+'</option>'
 }).join('')+'</select></label>';
function box(name,key,type='text',value='',optional=false,attrs=''){
 return '<label>'+t(key)+'<input name="'+name+'" type="'+type+'" '+(optional?'':'required')+' value="'+E(value)+'" '+attrs+'></label>'
}
const num=(name,key,value='',step='0.001',opt=false)=>box(name,key,'number',value,opt,'min="0" step="'+step+'"');
const when=(name='date',key='date',v=staffToday())=>box(name,key,'date',v,false,'max="'+staffToday()+'"');
const hid=(k,v)=>'<input type="hidden" name="'+k+'" value="'+E(v)+'">';
const moneyBox=(name='value',key='value',value='')=>num(name,key,value,'0.01');
const detail=(title,content,open=false)=>'<details '+(open?'open':'')+'><summary>'+t(title)+'</summary>'+content+'</details>';
const formFor=(kind,body,open=false,dayField=true)=>detail(kind,'<form class="entry" data-action="'+kind+'">'+hid('op',previewId())+(dayField?when():'')+body+'<button class="primary">'+t(kind)+'</button></form>',open);
const summaryCards=pairs=>'<div class="metrics">'+pairs.map(([k,v])=>'<article><p>'+t(k)+'</p><strong>'+E(v)+'</strong></article>').join('')+'</div>';
const panel=(key,content)=>'<section class="panel"><h2>'+t(key)+'</h2>'+content+'</section>';
const quickButton=(key,id)=>'<button type="button" data-tool="'+key+'" data-id="'+E(id)+'">'+t(key)+'</button>';
const jump=k=>'<button type="button" data-action="'+k+'">'+t(k)+'</button>';
function grid(headers,rows,tool='',ids=[]){
 if(!rows.length)return '<p class="empty">'+t('noRows')+'</p>';
 return '<div class="tablewrap"><table><thead><tr>'+headers.map(k=>'<th>'+t(k)+'</th>').join('')+(tool?'<th></th>':'')+'</tr></thead><tbody>'+rows.map((r,i)=>'<tr>'+r.map(v=>'<td>'+E(v??'—')+'</td>').join('')+(tool?'<td>'+quickButton(tool,ids[i])+'</td>':'')+'</tr>').join('')+'</tbody></table></div>';
}
function listEvents(f,kinds){
 const arr=ledger(f).filter(r=>kinds.includes(r.kind)).reverse();
 return panel('registered',grid(['date','ref','ledger','unit','name','kg','value','note','username'],arr.map(r=>[r.date,r.id,t(r.kind),r.unit,[r.serial,r.q,r.vendor,r.bill,r.mid,r.warp,r.worker,r.name,r.company,r.ref].filter(Boolean).join(' · '),r.g!=null?kg(r.g):'',r.value!=null?cash(r.value):'',r.note,r.actor])));
}
function receiptTable(recent){
 const ordered=recent.slice().reverse();
 return grid(['serial','weight','localRef'],ordered.map(c=>[c.serial,kg(c.g),c.op?.slice(-8)||'—']),'labelPrint',ordered.map(c=>c.serial));
}
function billList(f,kind){
 return rowsOf(f,kind).filter(e=>dueFor(f,e)>0).map(e=>[e.id,[e.id,e.vendor||e.name||e.unit,e.bill||e.month||e.end,cash(dueFor(f,e))].join(' · ')]);
}
function dueGrid(f,kind){
 return panel('balance',grid(['ref','name','due','value','balance'],rowsOf(f,kind).slice().reverse().map(e=>[e.id,[e.vendor||e.name||e.unit,e.bill||e.month||e.end].join(' · '),e.due,cash(e.value+(e.tax||0)),cash(dueFor(f,e))])));
}
let lastStation='',dateFilter=null;
function mountMill(page,data){
 const f=data.factory,owner=data.me.role==='owner';
 if(!owner||screen==='packing')return packingPage(page,owner?entryView(f,data.me):data.entry,owner,f);
 const today=staffToday(),month=today.slice(0,7),a=ledger(f),b=books(f),packs=livePacks(f),d=staffData(f);
 const by=k=>rowsOf(f,k),opts=arr=>arr.map(p=>[p.id,p.id+' · '+p.name]);
 const U=choose('unit','unit',f.units.map(u=>[u.code,u.code+' '+u.name]));
 const M=choose('mid','machines',f.machines.map(machineId)),S=choose('side','motor',['A','B','AB']);
 const Q=choose('q','quality',by('grade').map(q=>[q.q,q.q+' · '+q.name])),C=choose('company','companyName',f.companies);
 const W=choose('worker','worker',opts(d.people)),G=num('kg','kg'),V=moneyBox(),N=box('note','note','text','',true),R=box('note','note');
 const name=box('name','name'),serial=box('serial','scan','text','',false,'autocomplete="off"'),warp=box('warp','warp'),mon=box('month','month','month',month);
 const F=formFor,ref=items=>choose('ref','ref',items);
 const pay=(action,k)=>F(action,ref(billList(f,k))+V+N);
 const log=(...k)=>listEvents(f,k);
 const pair=(left,right)=>'<div class="workpair"><div>'+left+'</div><div>'+right+'</div></div>';
 const stockGrid=panel('inventory',grid(['unit','quality','raw','wip','heatStage','finished'],[...b.stock.values()].map(s=>[s.unit,s.q,kg(s.raw),kg(s.wip),kg(s.heat),kg(s.finished)])));
 let out='';
 switch(screen){
 case 'catalog':
  out=pair(F('grade',box('q','quality','text','',false,'maxlength="12" pattern="[A-Za-z0-9_]+"')+name+num('tube','tube')+num('low','low',0),true,false)+
   qualityEditors(f),
   F('rate',Q+num('tpm','TPM','','0.01')+choose('direction','direction',['Z','S'])+moneyBox('rate','rate'),true)+
   rateTable(f));break;
 case 'purchases':
  out=pair(F('buy',U+C+choose('ref','supplierName',by('vendor').map(v=>[v.id,v.name]))+box('bill','bill')+Q+G+moneyBox('value','net5')+num('gst','gst5',0,'0.01')+choose('order','order5',by('booking').filter(r=>pendingOrder(f,r)).map(r=>[r.id,r.bill+' · '+r.q+' · '+r.vendor]),'',true)+box('due','due','date',today)+N,true),
   F('vendor',name+N,!by('vendor').length,false)+by('vendor').map(v=>setupRename('vendorEdit',v.name,v.id,v.version||v.id)).join('')+pay('payVendor','buy')+F('opening',U+C+Q+G+V+N)+panel('supplierName',grid(['supplierName','value','balance'],by('vendor').map(v=>{
    const bills=by('buy').filter(r=>r.vendor===v.name);return [v.name,cash(total(bills,r=>r.value+(r.tax||0))),cash(total(bills,r=>dueFor(f,r)))]
   }))))+dueGrid(f,'buy')+log('buy','payVendor','opening');break;
 case 'inventory':{
   const transit=[...b.transit.values()].filter(v=>v.left);
   const heat=[...b.heat.values()].filter(h=>h.left);
   out=tracePanel()+stockGrid+pair(F('heatMove',U+choose('to','heatTo',f.units.filter(u=>u.heatEnabled!==false).map(u=>[u.code,u.code+' '+u.name]),'',true)+
    choose('station','sourceMotor',stations(f,data.me).map(s=>[s.key,[s.mid,s.side,s.colour,s.spec].join(' · ')]),'',true)+Q+G+N),F('steamLoss',ref(heat.map(h=>[h.id,[h.id,h.unit,h.q,kg(h.left)].join(' · ')]))+G+R))+
    panel('heatStage',grid(['ref','unit','to','quality','weight'],heat.map(h=>[h.id,h.unit,h.to||h.unit,h.q,kg(h.left)])))+log('heatMove','steamLoss')+pair(F('issue',U+Q+G+N,true)+F('adjust',U+Q+choose('bucket','inventory',[['raw',t('raw')],['wip',t('wip')]])+G+R),
    F('move',U+choose('to','to',f.units.map(u=>u.code))+Q+G+N)+F('receive',ref(transit.map(r=>[r.id,r.id+' → '+r.to+' '+r.q+' · '+kg(r.left)]))+G+N)+
    F('sale',serial+C+name+num('kg','kg','','0.001',true)+V+N))+
    panel('receivable',grid(['ref','name','serial','value','balance'],by('sale').slice().reverse().map(r=>[r.id,r.name,r.serial,cash(r.value),cash(dueFor(f,r))])))+
    pay('collectSale','sale')+panel('inTransit',grid(['ref','unit','to','quality','kg'],transit.map(r=>[r.id,r.unit,r.to,r.q,kg(r.left)])))+
    panel('finished',grid(['serial','date','quality','companyName','weight','balance'],[...b.packed.values()].reverse().map(c=>[c.serial,c.date,c.spec,ownerOf(f,c),kg(c.g),kg(c.left)]),'labelPrint',[...b.packed.keys()].reverse()))+log('issue','adjust','move','receive','allocate','sale','collectSale','voidPack');break
 }
 case 'warping':
  out=scannedPanel(f)+manifestPanel(f)+pair(F('ship',serial+box('warp','warp','text',previewStore.getItem('yarnos.warp')||'')+choose('company','companyName',f.companies,previewStore.getItem('yarnos.consuming'))+num('kg','kg','','0.001',true)+N,true)+F('returnKg',ref([...b.lots.values()].filter(l=>l.left).map(l=>[l.id,l.serial+' · '+l.warp+' · '+kg(l.left)]))+G+N),
   F('consume',warp+Q+G+N)+F('countWarp',mon+warp+Q+G+N,true))+
   panel('balance',grid(['warp','quality','weight','month','difference'],[...b.warps.values()].map(w=>[w.machine,w.q,kg(w.grams),w.checked,w.variance==null?'':kg(w.variance)])))+panel('ship',grid(['date','serial','warp','companyName','cones','gross','weight'],by('ship').slice().reverse().map(r=>[r.date,r.serial,r.warp,r.company,r.cones,r.gross==null?'—':kg(r.gross),kg(r.g)])))+
   panel('warpBook',grid(['date','warp','quality','previous','weight','difference','usage'],by('countWarp').map(r=>{
     const prev=by('countWarp').findLast(e=>e.id<r.id&&e.warp===r.warp&&e.q===r.q);
     const observed=total(by('consume').filter(e=>e.warp===r.warp&&e.q===r.q&&e.id<r.id&&(!prev||e.id>prev.id)),e=>e.g);
     return [r.date,r.warp,r.q,kg(r.previous),kg(r.g),kg(r.variance),kg(observed-r.variance)]
   })))+log('ship','returnKg','consume','countWarp');break;
 case 'payroll':{
   const end=+today.slice(-2)>=15?month+'-15':plusDays(month+'-01',-1);
   const slips=by('payrun').slice().reverse();
   out=engineerPanel(f)+payDesk(f,end)+'<p class="guide">'+t('historyHold')+'</p>'+pair(F('payrun',W+choose('mode','payroll',[['regular',t('period')],['final',t('final')]])+when('start','fromDate',cycle(end).start)+when('end','toDate',end)+moneyBox('recovery','recovery',0)+hid('confirmed','')+'<div class="wide" id="quote"></div>',true,false),
    F('absence',W+N)+F('advance',W+V+N)+pay('payBalance','payrun')+
    F('settleBatch',choose('worker','worker',opts(d.people.filter(p=>p.status==='staffLeft')))+M+S+choose('spec','twist',[...new Set(by('rate').map(r=>r.spec))])+G+R)+
    F('closeBatch',W+ref(batches(f).filter(r=>!r.closed).map(r=>[r.id,r.worker+' · '+r.date+' · '+kg(r.g)+' kg '+(r.spec||'')]))+R))+
    F('voidSlip',ref(slips.map(r=>[r.id,[r.id,r.name,r.end,cash(r.value)].join(' · ')]))+box('adjustment','signedChange','number','',false,'step="0.01"')+R)+
    panel('voided',grid(['ref','replacement','signedChange','note','username','date'],by('voidSlip').map(r=>[r.ref,r.replacement,cash(r.adjustment),r.note,r.actor,r.date])))+
    panel('payslip',grid(['ref','name','toDate','due','wages','recovery','paidNet','balance'],slips.map(r=>[r.id,r.name,r.end,r.due,cash(r.earned),cash(r.recovery),cash(r.value),cash(dueFor(f,r))]),'print',slips.map(r=>r.id)))+
    panel('batch',grid(['worker','date','twist','kg','covered','difference'],batches(f).map(r=>[r.worker,r.date,r.spec||t('staffChange'),kg(r.g),kg(r.used),kg(r.used-r.g)+(r.closed?' ✓':'')])))+
    panel('advance',grid(['worker','balance'],d.people.map(p=>[p.name,cash(advanceLeft(f,p.id))])))+log('absence','advance','payBalance','settleBatch','closeBatch');break
 }
 case 'costs':{
   const mats=new Map();for(const m of by('materials')){const k=m.unit+' · '+m.name;mats.set(k,(mats.get(k)||0)+m.qty)}
   out=pair(F('electric',U+mon+num('kwh','kWh','','0.01')+V+num('share','share','','0.01')+box('due','due','date',today)+N,true)+pay('payBill','electric'),
    F('expense',U+V+R,true)+F('materials',U+name+choose('flow','ledger',[['in',t('incoming')],['out',t('outgoing')]])+num('qty','qty','',1)+moneyBox('value','value',0)+N))+
    dueGrid(f,'electric')+panel('materials',grid(['name','qty'],[...mats]))+log('expense','electric','payBill','materials');break
 }
 case 'service':{
   const active=by('repairJob').filter(j=>!by('finishJob').some(r=>r.ref===j.id));
   const rpmHistory=by('rpmCheck').slice().reverse().sort((a,b)=>b.date.localeCompare(a.date));
   out=F('rpmCheck',choose('mid','machines',f.machines.map(machineId),dashMotor.mid)+
     choose('side','motor',['A','B'],dashMotor.side)+choose('checkedBy','rpmBy',[['owner',t('owner')],['rpmEngineer',t('rpmEngineer')]])+
     '<label>RPM<input type="number" name="rpm" min="1" max="999999" step="1" required></label>',!!dashMotor.mid)+
     detail('rpmLog',grid(['date','machines','motor','rpmCheck','rpmBy','username'],rpmHistory.map(r=>[r.date,r.mid,r.side,r.rpm,t(r.checkedBy),r.actor])))+
     pair(F('repairJob',M+S+R+moneyBox('value','value',0)+box('next','next','date','',true),true),
    F('finishJob',ref(active.map(j=>[j.id,j.mid+' · '+j.side+' · '+j.note]))+num('minutes','minutes','',1)+moneyBox('value','value',0)+R,true))+
    panel('repairJob',grid(['machines','motor','date','note','next'],active.map(r=>[r.mid,r.side,r.date,r.note,r.next])))+log('repairJob','finishJob');break
 }
 case 'alerts':out=notices(f,data)+(standalone?'':quickButton('alertTest',''));break;
 case 'reports':out=reportsPage(f);break;
 case 'backup':out=backupPanel(data);break;
 }
 page.innerHTML=out;
 if(screen==='catalog')bindRates(page,f);
 if(screen==='payroll'){
   el('payEngineer').onclick=()=>{openEngineerForm=true;run('workers')};
   bindQuote(f);bindPayDesk(f)
 }
 if(screen==='inventory')bindTrace(f,b);
 if(screen==='warping'){
  bindScans(f,b);
  const ship=page.querySelector('form[data-action="ship"]');
  const scan=ship.elements.namedItem('serial'),info=document.createElement('p');info.className='wide';
  scan.parentElement.after(info);
  scan.oninput=()=>{const c=b.packed.get(scan.value.trim().toUpperCase());
   info.textContent=c?[c.spec,c.cones+' '+t('cones'),t('gross')+' '+kg(c.gross),t('balance')+' '+kg(c.left)+' kg'].join(' · '):t('badScan')};
  scan.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();ship.elements.namedItem('warp').focus()}};
 }
 if(screen==='reports')bindReports(f);
 if(screen==='backup')bindBackup(data);
}
function slipHTML(q){
 return '<div class="slip"><h2>YarnOS · '+t('payslip')+' '+E(q.id||'')+'</h2><h3>'+E(q.name)+' · '+q.worker+'</h3><p>'+q.start+' — '+q.end+' · '+t('due')+' '+q.due+'</p>'+
 (q.replaces?'<p>'+t('replacement')+' '+E(q.replaces)+' · '+t('signedChange')+' '+cash(q.adjustment)+' · '+E(q.note)+' · '+t('carried')+' '+cash(q.carried)+'</p>':'')+
 grid(['unit','staffFixed','staffEngineer','staffKg','cut','wages'],q.lines.map(l=>[l.unit,cash(l.fixed),cash(l.engineer),cash(l.piece),cash(l.absenceCost),cash(l.earned)]))+
 grid(['twist','kg','rate','wages'],q.details.map(l=>[l.spec,kg(l.g),cash(l.rate),cash(l.wage)]))+
 '<p>'+t('covered')+' '+kg(total(q.lines,r=>r.covered))+' · '+t('final')+' '+kg(total(q.lines,r=>r.approved))+' kg</p>'+
 '<p>'+t('advance')+' '+cash(q.available)+' · '+t('recovery')+' '+cash(q.recovery)+'</p><h2>'+t('paidNet')+' '+cash(q.value)+'</h2><p>'+t('remainingAdvance')+' '+cash(q.available-q.recovery)+'</p>'+
 (q.final?'<p>'+t('priorDue')+' '+cash(q.priorDue)+'</p><h2>'+t('totalDue')+' '+cash(q.value+q.priorDue)+'</h2>':'')+'</div>'
}
function bindQuote(f){
 const form=el('quote').closest('form'),get=k=>form.elements.namedItem(k);
 function suggest(){
   const p=staffData(f).people.find(p=>p.id===get('worker').value);
   if(p&&get('mode').value==='final'){
     const previous=rowsOf(f,'payrun').filter(r=>r.worker===p.id).sort((a,b)=>a.end.localeCompare(b.end)).at(-1);
     get('start').value=previous?plusDays(previous.end,1):p.joined;get('end').value=p.date;
   }
   update();
 }
 get('mode').onchange=suggest;get('worker').onchange=suggest;
 function update(){
  const p=staffData(f).people.find(p=>p.id===get('worker').value),isFinal=get('mode').value==='final';
  get('start').readOnly=!isFinal;
  try{
    insist(p,'payRange');
    const end=day(get('end').value);
    if(!isFinal)get('start').value=[cycle(end).start,p.joined].sort().at(-1);
    const q=payQuote(f,p,get('start').value,end,isFinal);
    q.recovery=rupees(get('recovery').value||0,0);
    insist(q.recovery<=Math.min(q.available,q.earned),'overpaid');
    q.value=q.earned-q.recovery;get('confirmed').value=q.value;el('quote').innerHTML=slipHTML(q);
    form.querySelector('button').disabled=false;
  }catch(err){el('quote').textContent=t(err.rule||'invalid');form.querySelector('button').disabled=true}
 }
 form.oninput=update;update();
}

function engineerPanel(f){
 const today=staffToday();
 const people=staffData(f).people.filter(p=>p.role==='staffEngineer'&&p.status!=='staffLeft');
 const rows=people.map(p=>{
   const machines=f.machines.filter(m=>p.service.includes(m.unit)&&(!m.created||m.created<=today));
   const due=total(rowsOf(f,'payrun').filter(s=>s.worker===p.id),r=>dueFor(f,r));
   return [p.name,p.service.map(code=>code+' × '+machines.filter(m=>m.unit===code).length).join(', '),
     machines.length,cash(salaryPaise(p)),cash(salaryPaise(p)*machines.length),cash(due)];
 });
 const control='<button type="button" id="payEngineer">+ '+t('addEngineer')+'</button>';
 const contents=rows.length?grid(['name','unit','machines','staffFee','engineerMonth','amountDue'],rows):
   '<strong>'+t('staffFee')+' · '+cash(150000)+' '+words3('default','डिफ़ॉल्ट','मूळ दर')+'</strong>';
 return panel('engineerPay','<div class="row">'+control+jump('workers')+'</div><p>'+t('engineerInfo')+'</p>'+contents);
}
function rateTable(f){
 const rates=effectiveRates(f).reverse();
 return panel('rate','<p>'+t('rateHint')+'</p>'+rates.map(r=>line(r.spec+' · '+cash(r.rate)+'/kg',
   r.date+' · '+gradeOf(f,r.q).name,'<button type="button" data-rate-id="'+E(r.id)+'">'+t('rateButton')+'</button>')).join('')+
   '<div id="rateEditor"></div>')+
   detail('rateHistory',grid(['date','twist','previousRate','newRate','cartonCount','rateDelta','note','username','postedAt'],
     rowsOf(f,'rateEdit').reverse().map(r=>[r.date,r.spec,cash(r.oldRate),cash(r.rate),r.packIds.length,cash(r.delta),r.note,r.actor,new Date(r.at).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})])));
}
function bindRates(page,f){
 const slot=el('rateEditor'),rates=effectiveRates(f);
 for(const btn of page.querySelectorAll('[data-rate-id]'))btn.onclick=()=>{
   const r=rates.find(row=>row.id===btn.dataset.rateId);
   const next=rates.find(row=>row.spec===r.spec&&row.date>r.date);
   const max=next?plusDays(next.date,-1):staffToday();
   slot.innerHTML='<h3>'+E(r.spec)+' · '+cash(r.rate)+'/kg</h3><form class="entry" data-action="rateEdit">'+
     hid('ref',r.id)+hid('basis',ledger(f).length)+hid('op',previewId())+hid('spec',r.spec)+hid('confirmed','')+
     box('date','rateEffective','date',r.date,false,'min="'+r.date+'" max="'+max+'"')+
     box('rate','newRate','number',(r.rate/100).toFixed(2),false,'step="0.01" min="0.01"')+
     box('note','note','text','',false,'maxlength="200"')+
     '<p class="wide" aria-live="polite"></p><button class="primary" disabled>'+t('rateEdit')+'</button>'+
     '<button type="button">'+t('cancel')+'</button></form>';
   const form=slot.querySelector('form'),get=k=>form.elements.namedItem(k);
   const submit=form.querySelector('.primary'),review=form.querySelector('p');
   form.querySelector('button[type=button]').onclick=()=>{slot.innerHTML='';btn.focus()};
   function previewRate(){
     submit.disabled=true;get('confirmed').value='';
     try{
       const rate=rupees(get('rate').value),date=day(get('date').value);
       insist(date>=r.date&&date<=max);insist(rate!==r.rate,'sameRate');
       insist(!locked(f,date),'yearLock');
       const {packs,delta}=rateImpact(f,r.spec,date,rate);
       review.textContent=cash(r.rate)+' → '+cash(rate)+' / kg · '+t('cartonCount')+' '+packs.length+' · '+t('rateDelta')+' '+cash(delta);
       get('confirmed').value=String(delta);submit.disabled=!get('note').value.trim();
     }catch(err){review.textContent=t(err.rule||'invalid')}
   }
   form.oninput=previewRate;form.onchange=previewRate;
   form.onsubmit=event=>{
     previewRate();
     if(submit.disabled||!window.confirm(review.textContent+'\n'+t('confirmPost'))){
       event.preventDefault();event.stopPropagation();
     }
   };
   slot.scrollIntoView({block:'center'});get('rate').focus();get('rate').select();
 };
}

// Setup forms use the same authenticated, audited posting route as normal entries.
function setupRename(kind,name,ref,basis){
 return '<details class="setupEdit"><summary>'+E(name)+' · '+t('edit')+'</summary>'+
 '<form class="entry" data-action="'+kind+'">'+hid('ref',ref)+hid('basis',basis)+hid('op',previewId())+
 box('name','name','text',name,false,'maxlength="80"')+box('note','note','text','',false,'maxlength="200"')+
 '<button class="primary">'+t(kind)+'</button></form></details>';
}
function qualityEditors(f){
 const grades=rowsOf(f,'grade');
 return panel('quality','<p>'+t('gradeHelp')+'</p>'+grades.map(g=>
   '<details class="setupEdit"><summary>'+E(g.q+' · '+g.name)+' · '+t('edit')+'</summary>'+
   '<form class="entry" data-action="gradeEdit">'+hid('op',previewId())+hid('ref',g.id)+hid('basis',g.version||g.id)+
   box('code','quality','text',g.q,false,'maxlength="12" pattern="[A-Za-z0-9_]+"')+
   box('name','name','text',g.name,false,'maxlength="80"')+
   box('tube','tube','number',kg(g.tube),false,'min="0.001" max="5" step="0.001"')+
   num('low','low',kg(g.low))+box('note','note','text','',false,'maxlength="200"')+
   '<button class="primary">'+t('gradeEdit')+'</button></form></details>'+
   '<p>'+t('tube')+' '+kg(g.tube)+' · '+t('low')+' '+kg(g.low)+' · '+t('serial')+' '+E(g.original||g.q)+'</p>'
 ).join('')+(grades.length?'':'<p>'+t('noRows')+'</p>'));
}
function setupHub(f){
 const history=ledger(f).filter(e=>e.before&&e.after).reverse();
 return panel('setupCentre','<div class="setupLinks">'+['catalog','purchases','floor','workers','payroll','people','service','activity'].map(jump).join('')+
   (practice?'':'<p><a class="practiceLink" target="_blank" rel="noopener" href="?practice=1">'+t('practice')+' ↗</a></p>'))+
   qualityEditors(f)+detail('setupLog',grid(['postedAt','ledger','previous','name','note','username'],history.map(r=>[new Date(r.at).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'}),t(r.kind),r.before,r.after,r.note,r.actor])));
}
