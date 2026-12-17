function dashArt(m){
const bank=(w,dx)=>'<g transform="translate('+dx+' 0)"><path d="M0 62H150V73H0Z" fill="#486477"/><rect y="19" width="150" height="44" rx="3" fill="#1b3241" stroke="#7491a3"/><path d="M0 41H150M1 60H149" stroke="#7291a2" stroke-width="3"/>'+[0,1].map(t=>Array.from({length:12},(_,j)=>'<g transform="translate('+(5+j*12)+' '+(23+t*20)+')"><path stroke="#abc4cc" stroke-width="1.6" d="M4 0V15"/><path fill="'+w+'" d="M1 4H7L9 15H-1Z"/><path stroke="#fff" opacity=".6" d="M1 6H7M1 9H7M0 12H8"/></g>').join('')).join('')+'<path d="M3 19V8H147V19" stroke="#7892a8" stroke-width="3" fill="none"/><rect y="63" width="150" height="4" fill="'+w+'"/><path stroke="#7996a7" stroke-width="7" d="M7 72V79M143 72V79"/></g>'
return '<svg viewBox="0 0 340 86" aria-hidden="true">'+bank(m.w[0],3)+bank(m.w[1],187)+'<rect x="155" y="12" width="30" height="62" rx="3" fill="#6c8292"/><rect x="159" y="18" width="22" height="25" rx="2" fill="#0d1a22"/><circle cx="170" cy="29" r="5" fill="'+(m.inspect?'#ffc878':'#68dec4')+'"/><path stroke="#223c4d" stroke-width="2" d="M161 52H179M161 57H179M161 62H179"/></svg>'}

// Keep the date on packing only. Motor assignments and balances are current.
let flowUnit,flowQ,dashView,dashDate,dashFilter,dashMotor;
function resetOverview(){
 flowUnit=flowQ=dashFilter='all'; dashView='overview'; dashDate='';dashMotor={};
}
resetOverview();
function rpmIndex(f){
 const index=new Map();
 for(const e of rowsOf(f,'rpmCheck')){
   const key=e.mid+'-'+e.side;
   if(!index.has(key)||index.get(key).date<=e.date)index.set(key,e);
 }
 return index;
}
const rpmNeeded=(reading,today)=>!reading||plusDays(reading.date,7)<=today;
function overviewData(f,today,date){
 const byUnit=r=>flowUnit==='all'||r.unit===flowUnit;
 const byQuality=r=>flowQ==='all'||r.q===flowQ;
 const matches=r=>byUnit(r)&&byQuality(r);
 const booksNow=books(f);
 for(const u of f.units)for(const q of rowsOf(f,'grade'))booksNow.slot(u.code,q.q);
 const stock=[...booksNow.stock.values()].filter(matches);
 const packs=livePacks(f).filter(matches),daily=packs.filter(r=>r.date===date);
 const packed=new Map(),mix=new Map();
 for(const r of daily){
   packed.set(r.mid,(packed.get(r.mid)||0)+r.g);
   mix.set(r.spec,(mix.get(r.spec)||0)+r.g);
 }
 const staff=staffData(f),people=new Map(staff.people.map(p=>[p.id,p]));
 const rpm=rpmIndex(f),assignments=new Map(staff.events.map(a=>[a.motor,a]));
 const machines=f.machines.filter(byUnit).map(m=>{
   const id=machineId(m);
   const motors=['A','B'].map(side=>{
     const key=id+'-'+side,a=assignments.get(key),p=people.get(a?.cover||a?.base);
     const reading=rpm.get(key),motor=m[side],active=motor.state==='active';
     return {side,p,reading,motor,active,cover:!!a?.cover,match:byQuality({q:motor.quality}),
       due:active&&rpmNeeded(reading,today),color:/^(?:[a-z]+|#[0-9a-f]{6})$/i.test(p?.colour||'')?p.colour:'#93aabd'};
   });
   return {id,m,motors,g:packed.get(id)||0,shared:!!(motors[0].p&&motors[1].p&&motors[0].p.id!==motors[1].p.id)};
 }).filter(x=>x.motors.some(s=>s.match)||x.g).sort((a,b)=>a.id.localeCompare(b.id,'en',{numeric:true}));
 const motors=machines.flatMap(x=>x.motors).filter(s=>s.match);
 const bills=rowsOf(f,'buy').filter(matches).map(b=>({...b,left:dueFor(f,b)})).filter(b=>b.left>0).sort((a,b)=>a.due.localeCompare(b.due));
 const use=new Map(),since=plusDays(today,-14);
 for(const r of rowsOf(f,'issue'))if(matches(r)&&r.date>=since&&r.date<today){
   const key=r.unit+'|'+r.q;use.set(key,(use.get(key)||0)+r.g);
 }
 const cover=stock.map(r=>{
   const used=use.get(r.unit+'|'+r.q)||0;
   const days=used?14*r.raw/used:null;
   return {...r,days,low:r.raw<=(gradeOf(f,r.q)?.low||0)||(days!==null&&days<=3)};
 }).sort((a,b)=>Number(b.low)-Number(a.low)||(a.days??Infinity)-(b.days??Infinity));
 return {packs,daily,machines,motors,bills,cover,mix,g:total(daily,r=>r.g),
   weights:['raw','wip','finished'].map(k=>total(stock,r=>r[k])).concat(total([...booksNow.warps.values()].filter(byQuality),r=>r.grams))};
}
function home(page,f){
 const w=words3,today=staffToday(),date=dashDate||today,d=overviewData(f,today,date);
 const kgText=g=>Number(kg(g)).toLocaleString('en-IN',{maximumFractionDigits:3})+' kg';
 const factory=dashView==='factory',analytics=dashView==='analytics';
 const labels={overview:w('Overview','सारांश','आढावा'),factory:w('Factory','फैक्टरी','कारखाना'),analytics:w('Analytics','विश्लेषण','विश्लेषण')};
 const tab=(key,name)=>'<button type="button" data-dash="'+key+'" aria-pressed="'+(dashView===key)+'">'+name+'</button>';
 const link=(key,txt)=>'<button type="button" data-stage="1" data-action="'+key+'">'+txt+' ↗</button>';
 const card=(title,body,more='')=>'<section class="yd-card"><div class="yd-title"><h2>'+title+'</h2>'+more+'</div>'+body+'</section>';
 const row=(a,b,c='')=>'<div class="yd-item"><span>'+E(a)+'<small>'+E(c)+'</small></span><b>'+E(b)+'</b></div>';
 const none='<p>'+t('noRows')+'</p>';
 const due=d.motors.filter(s=>s.due).length,active=d.motors.filter(s=>s.active).length;
 const low=d.cover.filter(s=>s.low),shared=d.machines.filter(s=>s.shared).length;
 const previous=total(d.packs.filter(r=>r.date===plusDays(date,-1)),r=>r.g);
 const diff=previous?((d.g-previous)*100/previous).toFixed(1):null;
 const delta=diff===null?'': ' · '+(+diff>0?'+':'')+diff+'% '+w('vs prior day','पिछले दिन से','मागील दिवसापेक्षा');
 const dueSum=total(d.bills,r=>r.left);
 const outstanding=w('Supplier dues','सप्लायर बकाया','पुरवठादार बाकी');
 const stat=(title,num,desc,attr)=>'<button type="button" '+attr+'><small>'+title+'</small><strong>'+num+'</strong><small>'+desc+'</small></button>';
 const machineCount=d.machines.length+' '+t('machines');
 const summary=stat(t('netOutput'),kgText(d.g),date+delta,'data-action="packing"')+
   stat(w('Cartons','कार्टन','कार्टन'),d.daily.length,total(d.daily,r=>r.cones)+' '+t('cones'),'data-action="inventory"')+
   (factory?stat(t('motorRun'),active+' / '+d.motors.length,machineCount,'data-action="floor" data-stage="1"'):
   stat(t('raw'),kgText(d.weights[0]),low.length+' · '+t('low'),'data-action="inventory"'))+
   (factory?stat(t('rpmDue'),due,w('Weekly','साप्ताहिक','साप्ताहिक'),'data-filter="rpm"'):
   stat(outstanding,cash(dueSum),d.bills.length+' · '+t('purchases'),'data-action="purchases"'));
 const filters=choose('focusUnit','unit',[['all',t('all')],...f.units.map(u=>[u.code,u.code+' · '+u.name])],flowUnit)+
 choose('focusGrade','quality',[['all',t('allGrades')],...rowsOf(f,'grade').map(g=>[g.q,g.q+' · '+g.name])],flowQ)+when('packDay','packingDate',date);
 const heading='<div class="yd-head"><div><small>YARNOS &nbsp; / &nbsp; '+t('owner')+'</small><h1>'+
 (factory?w('Machine floor','मशीन फ्लोर','मशीन विभाग'):analytics?w('Business overview','व्यापार सारांश','व्यवसाय आढावा'):w('Factory overview','फैक्टरी सारांश','कारखान्याचा आढावा'))+
 '</h1></div><div class="yd-tabs">'+Object.keys(labels).map(k=>tab(k,labels[k])).join('')+'</div></div>'+
 '<div class="yd-controls">'+filters+link('centre',t('refreshData'))+'</div>'+
 '<p class="yd-note">'+w('Date filters packing only. Stock, bills and manually recorded motor states are current.','तारीख केवल पैकिंग की है। स्टॉक, बिल और दर्ज मोटर स्थिति वर्तमान हैं।','तारीख फक्त पॅकिंगसाठी आहे. साठा, बिले व नोंदवलेली मोटर स्थिती सध्याची आहे.')+'</p>';
 const floorCards=()=>{
   const ms=factory?d.machines.filter(x=>dashFilter==='all'||(dashFilter==='shared'?x.shared:x.motors.some(s=>s.match&&s.due))):d.machines.slice(0,3);
   return '<div class="yd-grid">'+(ms.map(x=>{
     const inspect=x.motors.some(s=>s.due);
     const motor=s=>'<details class="yd-side"><summary><b style="border-color:'+s.color+'">'+s.side+'</b><span>'+E(s.p?.name||'—')+
       '<small>'+E(s.motor.quality||'—')+' · '+E(s.motor.tpm)+' '+s.motor.direction+'</small></span></summary>'+
       '<p>'+E(s.p?.colour||'—')+' · '+t(s.motor.state)+(s.cover?' · '+w('Temporary','अस्थायी','तात्पुरते'):'')+'</p>'+
       '<p>'+(s.reading?s.reading.rpm+' RPM · '+s.reading.date+' · '+t(s.reading.checkedBy):'RPM —')+'</p>'+
       (s.due?'<strong>'+t('rpmDue')+'</strong>':'')+'<button type="button" data-action="service" data-rpm="'+E(x.id)+'" data-side="'+s.side+'">'+t('rpmCheck')+'</button></details>';
     return '<article class="yd-machine"><div class="yd-title"><b>'+E(x.id)+' '+E(x.m.label||'')+'</b><b>'+kgText(x.g)+'</b></div><small>'+x.m.spindles+' '+t('spindles')+(x.shared?' · '+w('Shared','साझा','सामायिक'):'')+'</small>'+
       dashArt({w:x.motors.map(s=>s.color),inspect})+'<div class="yd-pair">'+x.motors.map(motor).join('')+'</div>'+
       '<div class="yd-title"><small>'+(inspect?t('rpmDue'):'')+'</small>'+button('edit',x.id)+'</div></article>';
   }).join('')||none)+'</div>';
 };
 const action=(label,value,attr)=>'<button type="button" class="yd-task" '+attr+'><span>'+label+'</span><b>'+value+' ↗</b></button>';
 const tasks=card(w('Needs attention','ध्यान दें','लक्ष द्या'),
   action(t('rpmDue'),due,'data-filter="rpm"')+action(t('low'),low.length,'data-dash="analytics"')+
   action(w('Bills due within 3 days or overdue','तीन दिनों में देय और बकाया','तीन दिवसांत देय व थकीत'),cash(total(d.bills.filter(r=>r.due<=plusDays(today,3)),r=>r.left)),'data-action="purchases"')+
   action(t('alerts')+' · '+t('all'),notices(f,currentView,true),'data-action="alerts"'));
 const supply=()=>card(w('Raw yarn cover','धागा कितने दिन चलेगा','साठा किती दिवस पुरेल'),
  '<p>'+w('Based on issues over 14 complete days. A dash means no recorded use.','पिछले 14 पूरे दिनों के इश्यू पर आधारित। — यानी खपत दर्ज नहीं।','मागील 14 पूर्ण दिवसांच्या वापरावर आधारित. — म्हणजे वापराची नोंद नाही.')+'</p>'+
  (d.cover.map(r=>row((r.low?'⚠ ':'')+r.unit+' · '+r.q,r.days===null?'—':r.days.toFixed(1)+' '+w('days','दिन','दिवस'),kgText(r.raw))).join('')||none),link('inventory',t('inventory')));
 const payments=()=>card(outstanding,d.bills.map(r=>row(r.vendor,cash(r.left),[r.unit,r.bill,r.due].join(' · '))).join('')||none,link('purchases',t('purchases')));
 const stages='<div class="yd-stock">'+['raw','wip','finished','atWarp'].map((k,i)=>'<button class="stage s'+i+'" data-stage="1" data-action="'+['inventory','floor','packing','warping'][i]+'">'+ill(i)+'<span>'+t(k)+(i===3?' · '+t('all'):'')+'</span><b>'+kgText(d.weights[i])+'</b></button>').join('')+'</div>';
 let body='';
 if(factory){
   body='<div class="yd-head"><div class="yd-tabs">'+[['all',t('all')+' · '+d.machines.length],['shared',w('Shared','साझा','सामायिक')+' · '+shared],['rpm',t('rpmDue')+' · '+due]].map(([k,v])=>'<button data-filter="'+k+'" aria-pressed="'+(dashFilter===k)+'">'+v+'</button>').join('')+'</div>'+link('floor',t('floor'))+'</div>'+
     '<p>'+w('Select A or B for details. Kg refers to the machine. Both motors are shown for context.','A या B खोलें। वजन मशीन का है। दोनों मोटर दिखाई गई हैं।','A किंवा B उघडा. वजन मशीनचे आहे. दोन्ही मोटर दाखवल्या आहेत.')+'</p>'+floorCards();
 }else if(analytics){
   const mix=card(w('Packing by twist','ट्विस्ट अनुसार पैकिंग','ट्विस्टनुसार पॅकिंग'),[...d.mix].sort((a,b)=>b[1]-a[1]).map(([k,v])=>row(k,kgText(v))+'<progress value="'+v+'" max="'+d.g+'"></progress>').join('')||none);
   const cost=card(t('costs')+' · '+today.slice(0,7),'<p>'+t('estimate')+' · '+w('All qualities','सभी क्वालिटी','सर्व गुणवत्ता')+'</p>'+f.units.filter(u=>flowUnit==='all'||u.code===flowUnit).map(u=>{
     const r=processing(f,u.code,today.slice(0,7)+'-01',today);
     return row(u.code,r.full===null?'—':cash(r.full)+' / kg',kgText(r.g)+' · '+cash(r.cost+r.raw));
   }).join(''),link('reports',t('reports')));
   body=productionTrend(d.packs,date)+'<div class="yd-split">'+mix+cost+supply()+payments()+'</div>'+stages;
 }else{
   body='<div class="yd-split">'+card(labels.factory,action(t('motorRun'),active+' / '+d.motors.length,'data-dash="factory"')+
    action(w('Shared machines','साझा मशीनें','सामायिक मशीन'),shared,'data-filter="shared"')+action(t('packed'),kgText(d.g),'data-dash="analytics"'),tab('factory',machineCount+' ↗'))+tasks+'</div>'+
    floorCards()+productionTrend(d.packs,date)+stages+panel('latest',receiptTable(d.daily.slice(-4)))+
    '<div class="quick">'+['insights','packing','inventory','warping','payroll'].map(jump).join('')+'</div>';
 }
 page.innerHTML='<div class="yd yd-'+dashView+'">'+heading+'<div class="yd-band">'+summary+'</div>'+body+'</div>';
 if(!livePacks(f).length&&dashView==='overview')page.insertAdjacentHTML('afterbegin',setupSteps(f));
 const bind=(name,fn)=>{page.querySelector('[name='+name+']').onchange=e=>{fn(e.target.value);home(page,f)}};
 bind('focusUnit',v=>flowUnit=v);bind('focusGrade',v=>flowQ=v);bind('packDay',v=>dashDate=v&&v<=today?v:'');
 for(const b of page.querySelectorAll('[data-dash],[data-filter]'))b.onclick=()=>{
   dashView=b.dataset.dash||'factory';dashFilter=b.dataset.filter||'all';home(page,f);window.scrollTo(0,0);
 };
 for(const b of page.querySelectorAll('[data-rpm]'))b.onclick=()=>{dashMotor={mid:b.dataset.rpm,side:b.dataset.side}};
}
