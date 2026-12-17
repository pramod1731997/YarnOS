// Shared domain layer. All stored weights are grams and amounts are paise.
const millActions=['quote','booking','policy5','amend','energy5','prefs5','cancelOrder','gradeEdit','companyEdit','vendorEdit','rateEdit','rpmCheck','dispatchList','collectSale','voidSlip','heatMove','steamLoss','grade','rate','vendor','buy','payVendor','move','receive','issue','pack','resetSeries','allocate','ship','returnKg','consume','countWarp','absence','advance','settleBatch','closeBatch','payrun','payBalance','expense','electric','repairJob','finishJob','payBill','adjust','materials','sale','voidPack','labelPrint','opening','finishYear','reopenYear'];
// A renamed master keeps its original ledger identity. Project current labels on read.
const masterViews=new WeakMap();
function ledger(f){
 const raw=f.ledger||[],old=masterViews.get(raw);
 if(old?.length===raw.length)return old.view;
 const updates=new Map();
 for(const r of raw)if(r.kind==='amend')updates.set(r.ref,r);
 const grades=new Map(),codes=new Map(),vendors=new Map(),companies=new Map();
 for(const e of raw){
   if(e.kind==='gradeEdit'){
     grades.set(e.ref,e);
     for(const code of e.aliases)codes.set(code,e.code);
   }
   if(e.kind==='vendorEdit')vendors.set(e.ref,e);
   if(e.kind==='companyEdit')for(const name of e.aliases)companies.set(name,e.name);
 }
 const current=x=>companies.get(x)||x;
 const spec=s=>s&&s.replace(/^[^/]+/,q=>codes.get(q)||q);
 const view=(!updates.size&&!grades.size&&!vendors.size&&!companies.size)?raw:raw.map(e=>{
   if(['gradeEdit','vendorEdit','companyEdit'].includes(e.kind))return e;
   const revision=updates.get(e.id);
   const v=revision?{...e,...revision.patch,version:revision.id}:{...e};
   if(e.kind==='grade'&&grades.has(e.id)){
     const g=grades.get(e.id);
     Object.assign(v,{original:e.q,name:g.name,tube:g.tube,low:g.low,version:g.id,aliases:g.aliases});
   }
   if(e.kind==='vendor'&&vendors.has(e.id))Object.assign(v,{name:vendors.get(e.id).name,version:vendors.get(e.id).id});
   if(['buy','booking','quote'].includes(e.kind)&&vendors.has(e.ref))v.vendor=vendors.get(e.ref).name;
   if(e.q)v.q=codes.get(e.q)||e.q;
   if(e.spec)v.spec=spec(e.spec);
   if(e.station)v.station={...e.station,spec:spec(e.station.spec)};
   if(e.company)v.company=current(e.company);
   if(e.parts)v.parts=e.parts.map(p=>({...p,company:current(p.company)}));
   return v;
 });
 masterViews.set(raw,{view,length:raw.length});return view;
}
const reservedQuality=(f,q,except)=>rowsOf(f,'grade').some(g=>g.id!==except&&(g.q===q||g.aliases?.includes(q)));
const billKey=s=>s.trim().toUpperCase().replace(/\s+/g,' ');

// The event list is append-only. Index payment references once per revision.
const paymentCache=new WeakMap();
function paymentIndex(f){
 const a=ledger(f);let index=paymentCache.get(a);
 if(index?.size===a.length)return index;
 const paid=new Map(),voided=new Set();
 for(const r of a){
   if(r.kind==='voidSlip')voided.add(r.ref);
   if(['payVendor','payBill','payBalance','collectSale'].includes(r.kind))paid.set(r.ref,(paid.get(r.ref)||0)+r.value);
 }
 index={size:a.length,paid,voided};paymentCache.set(a,index);return index;
}
const isVoided=(f,id)=>paymentIndex(f).voided.has(id);
function rowsOf(f,kind){
 const entries=ledger(f).filter(r=>r.kind===kind);
 return kind==='payrun'?entries.filter(r=>!isVoided(f,r.id)):entries;
}
const total=(a,fn)=>a.reduce((s,v)=>s+fn(v),0);
const kg=g=>(g/1000).toFixed(3);
const cash=p=>'₹'+(p/100).toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2});
const portion=(value,g,base)=>Number((BigInt(value)*BigInt(g)+BigInt(Math.floor(base/2)))/BigInt(base));
const costOf=(grams,rate)=>portion(rate,grams,1000);
const fyOf=date=>Number(date.slice(0,4))-(Number(date.slice(5,7))<4?1:0);
const isoDay=d=>d.toISOString().slice(0,10);
const plusDays=(d,n)=>isoDay(new Date(Date.parse(d)+86400000*n));
const monthEnd=month=>isoDay(new Date(Date.UTC(+month.slice(0,4),+month.slice(5,7),0)));
function lastFriday(month){
 let d=monthEnd(month);
 while(new Date(d).getUTCDay()!==5)d=plusDays(d,-1);
 return d;
}
function insist(ok,key='invalid'){if(!ok)throw Object.assign(new Error(key),{rule:key})}
function day(s){
 insist(/^20\d\d-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s))&&isoDay(new Date(s))===s);
 return s;
}
function scaled(v,places=3,min=1,max=999999999){
 const s=String(v??'').trim();
 insist(/^\d+(\.\d+)?$/.test(s)&&(s.split('.')[1]||'').length<=places);
 const n=Math.round(Number(s)*10**places);
 insist(Number.isSafeInteger(n)&&n>=min&&n<=max);
 return n;
}
const rupees=(v,min=1)=>scaled(v,2,min,9999999999);
const clean=(v,len=80)=>{const s=String(v??'').trim();insist(s&&s.length<=len);return s};
const personAt=(p,d)=>p?.history.findLast(h=>h.date<=d);
const gradeOf=(f,q)=>rowsOf(f,'grade').find(r=>r.q===q);
const specOf=m=>[m.quality,m.tpm,m.direction].join('/');
// Rate amendments are separate ledger events. Keep original cartons and slips immutable.
function effectiveRates(f){
 const map=new Map();
 for(const r of ledger(f))if(r.kind==='rate'||r.kind==='rateEdit')map.set(r.spec+'|'+r.date,r);
 return [...map.values()].sort((a,b)=>a.date.localeCompare(b.date));
}
const rateAt=(f,spec,d)=>effectiveRates(f).findLast(r=>r.spec===spec&&r.date<=d);
function rateImpact(f,spec,date,rate){
 const until=effectiveRates(f).find(r=>r.spec===spec&&r.date>date)?.date;
 const inside=r=>r.spec===spec&&r.date>=date&&(!until||r.date<until);
 const packs=livePacks(f).filter(r=>inside(r)&&r.payG>0&&r.rate!==rate);
 insist(!packs.some(r=>locked(f,r.date)||payLocked(f,r.worker,r.date))&&
   !rowsOf(f,'settleBatch').some(r=>inside(r)&&r.rate!==rate),'rateLocked');
 const delta=total(packs,r=>costOf(r.payG,rate)-r.wage);
 insist(Number.isSafeInteger(delta));
 return {packs,delta,until};
}
// The ledger is append-only. Index allocations once per view instead of scanning it for each carton.
const allocationCache=new WeakMap();
function assignmentOf(f,c){
 const entries=ledger(f);
 let cache=allocationCache.get(entries);
 if(!cache||cache.size!==entries.length){
   const companies=new Map();
   for(const e of entries)if(e.kind==='allocate')companies.set(e.serial,e);
   cache={size:entries.length,companies};allocationCache.set(entries,cache);
 }
 return cache.companies.get(c.serial)||c;
}
function companyWeights(f,c){
 const row=assignmentOf(f,c);
 return row.parts || (row.company?[{company:row.company,g:c.g}]:[]);
}
function ownerOf(f,c){
 const parts=companyWeights(f,c);
 return parts.length<2?(parts[0]?.company||''):parts.map(p=>p.company+' '+kg(p.g)+' kg').join(' + ');
}
function livePacks(f){
 const dead=new Set(rowsOf(f,'voidPack').map(r=>r.serial));
 const changes=new Map();
 for(const e of rowsOf(f,'rateEdit'))for(const id of e.packIds)changes.set(id,e.rate);
 return rowsOf(f,'pack').filter(c=>!dead.has(c.serial)).map(c=>{
   const rate=changes.get(c.id);
   return rate?{...c,rate,wage:costOf(c.payG,rate)}:c;
 });
}
function books(f,stockOnly=false){
 const heat=new Map(),stock=new Map(),transit=new Map(),packed=new Map(),warps=new Map(),lots=new Map();
 const slot=(u,q)=>{const k=u+'|'+q;if(!stock.has(k))stock.set(k,{unit:u,q,raw:0,wip:0,heat:0,finished:0,rawValue:0,wipValue:0});return stock.get(k)};
 const warp=(machine,q)=>{const k=machine+'|'+q;if(!warps.has(k))warps.set(k,{machine,q,grams:0});return warps.get(k)};
 for(const e of ledger(f)){
   const s=e.unit&&e.q?slot(e.unit,e.q):null;
   switch(e.kind){
    case 'opening':case 'buy':case 'receive':
     s.raw+=e.g;s.rawValue+=e.value;
     if(e.kind==='receive'){const a=transit.get(e.ref);a.left-=e.g;a.value-=e.value}
     break;
    case 'move':case 'issue':case 'adjust':
     if(e.bucket==='wip'){s.wip-=e.g;s.wipValue-=e.value;break}
     s.raw-=e.g;s.rawValue-=e.value;
     if(e.kind==='move')transit.set(e.id,{...e,left:e.g});
     if(e.kind==='issue'){s.wip+=e.g;s.wipValue+=e.value}
     break;
    case 'heatMove':
     s.wip-=e.g;s.wipValue-=e.value;slot(e.to||e.unit,e.q).heat+=e.g;
     heat.set(e.id,{...e,left:e.g});break;
    case 'steamLoss':{
     const h=heat.get(e.ref);h.left-=e.g;h.value-=e.value;slot(h.to||h.unit,e.q).heat-=e.g;break
    }
    case 'pack':
     if(e.heat){const h=heat.get(e.heat);h.left-=e.g;h.value-=e.value;slot(h.to||h.unit,e.q).heat-=e.g}
     else{s.wip-=e.g;s.wipValue-=e.value}
     slot(e.packedAt||e.unit,e.q).finished+=e.g;
     if(!stockOnly)packed.set(e.serial,{...e,left:e.g});break;
    case 'voidPack':
     if(e.heat){const h=heat.get(e.heat);h.left+=e.g;h.value+=e.value;slot(h.to||h.unit,e.q).heat+=e.g}
     else{s.wip+=e.g;s.wipValue+=e.value}
     slot(e.packedAt||e.unit,e.q).finished-=e.g;packed.delete(e.serial);break;
    case 'sale':case 'ship':
     s.finished-=e.g;if(stockOnly)break;packed.get(e.serial).left-=e.g;
     if(e.kind==='ship'){lots.set(e.id,{...e,left:e.g});warp(e.warp,e.q).grams+=e.g}break;
    case 'returnKg':
     s.finished+=e.g;if(stockOnly)break;packed.get(e.serial).left+=e.g;
     lots.get(e.ref).left-=e.g;warp(e.warp,e.q).grams-=e.g;break;
    case 'consume':case 'countWarp':{
     if(stockOnly)break;
     const w=warp(e.warp,e.q);
     let taken=e.kind==='consume'?e.g:w.grams-e.g;
     w.grams-=taken;
     if(e.kind==='countWarp'){w.checked=e.month;w.variance=e.variance;w.date=e.date}
     for(const lot of lots.values()){
       if(taken<=0)break;
       if(lot.warp===e.warp&&lot.q===e.q){const part=Math.min(taken,lot.left);lot.left-=part;taken-=part}
     }
     break;
    }
   }
 }
 return {heat,stock,transit,packed,warps,lots,slot,warp};
}
const dueFor=(f,b)=>b.kind==='payrun'&&isVoided(f,b.id)?0:(b.value+(b.tax||0))-(b.carried||0)-(paymentIndex(f).paid.get(b.id)||0);
const seriesOf=f=>rowsOf(f,'resetSeries').at(-1)?.month||rowsOf(f,'pack')[0]?.series||staffToday().slice(0,7);
function stations(f,user){
 const items=[],d=staffData(f);
 for(const m of f.machines){
   if(user.role!=='owner'&&m.unit!==user.unit)continue;
   const mid=machineId(m),pair=[];
   for(const side of ['A','B']){
     const a=staffLatest(d,mid+'-'+side),p=d.people.find(p=>p.id===(a.cover||a.base));
     const motor=m[side],q=gradeOf(f,motor.quality);
     if(!q||!p||p.status!=='staffActive'||p.unit!==m.unit||motor.state!=='active'||(user.role==='worker'&&p.link!==user.login))continue;
     const item={mid,side,unit:m.unit,worker:p.id,workerName:p.name,colour:p.colour,spec:specOf(motor),tube:q.tube,since:[a.date,m.created,motor.since].filter(Boolean).sort().at(-1),version:q.version,fullCone:m.fullCone||0,spindles:m.spindles};
     items.push(item);pair.push(item);
   }
   if(pair.length===2&&pair[0].worker===pair[1].worker&&pair[0].spec===pair[1].spec)
     items.push({...pair[0],side:'AB',since:pair.map(v=>v.since).sort()[1]});
 }
 return items.map(s=>({...s,key:[s.mid,s.side,s.worker,s.spec,s.since,...(s.version?[s.version]:[])].join('|')}));
}
function batches(f){
 const out=rowsOf(f,'settleBatch').map(r=>({...r,final:true}));
 for(const p of staffData(f).people)for(const h of p.history){
   if(h.cutoff)out.push({id:h.at,worker:p.id,date:h.date,unit:h.unit,g:h.cutoff.onGrams+h.cutoff.offGrams,final:false});
 }
 if(!out.length)return out;
 const covered=new Map(),closed=new Set(rowsOf(f,'closeBatch').map(e=>e.ref));
 for(const c of livePacks(f))if(c.batch)covered.set(c.batch,(covered.get(c.batch)||0)+c.covered);
 for(const b of out){
   b.used=covered.get(b.id)||0;
   b.closed=closed.has(b.id);
 }
 return out;
}
function entryView(f,user){
 const pool=stations(f,user),recentPacks=livePacks(f);for(const s of pool)s.band=weightBand(recentPacks,s.mid,s.spec);
 const pending=[...books(f,true).heat.values()].filter(h=>h.left);
 for(const h of pending)if(h.station&&(user.role==='owner'||user.role==='helper'&&user.unit===h.to)){
    pool.push({...h.station,key:'heat:'+h.id,transfer:h.id});
 }
 const list=batches(f).filter(b=>!b.closed&&b.g>0&&(user.role==='owner'||(!b.final&&pool.some(s=>s.worker===b.worker))));
 const heat=pending.filter(h=>!h.station&&(pool.some(s=>s.unit===h.unit&&s.spec.split('/')[0]===h.q)||user.role==='owner'))
  .map(({id,unit,q,left})=>({id,unit,q,left}));
 return {pool,heat,batches:list.map(({worker,id,date,final,g,used})=>({worker,id,date,final,left:Math.max(0,g-used)})),
   recent:livePacks(f).filter(r=>r.actor===user.login&&(r.packedAt||r.unit)===user.unit).slice(-100).map(receipt)};
}
const receipt=({date,serial,spec,cones,gross,g,op})=>({date,serial,spec,cones,gross,g,op});
const locked=(f,date)=>ledger(f).findLast(e=>['finishYear','reopenYear'].includes(e.kind)&&e.year===fyOf(date))?.kind==='finishYear';
function postMill(db,x,user,record){
 try{
 const f=db.factory,kind=x.action,a=ledger(f),isOwner=user.role==='owner';
 insist(isOwner||kind==='pack'||kind==='labelPrint','denied');
 insist(/^[a-zA-Z0-9-]{12,80}$/.test(x.op));
 const prior=a.find(e=>e.op===x.op);
 if(prior){
   insist((prior.kind===kind||kind==='dispatchList'&&prior.kind==='ship'&&prior.manifest===prior.id)&&prior.actor===user.login,'conflict');
   if(prior.fingerprint)insist(prior.fingerprint===postingFingerprint(x),'conflict');
   if(prior.kind==='pack')insist(!a.some(v=>v.kind==='voidPack'&&v.serial===prior.serial),'badScan');
   return {result:kind,id:prior.id,replacement:prior.replacement,reprint:prior.reprint,receipt:kind==='pack'?receipt(prior):undefined};
 }
 const date=day(x.date||staffToday());insist(date<=staffToday(),'staffOrder');
 if(kind!=='reopenYear'&&kind!=='labelPrint')insist(!locked(f,date),'yearLock');
 const e={fingerprint:postingFingerprint(x),id:'E'+String(a.length+1).padStart(6,'0'),op:x.op,kind,date,at:new Date().toISOString(),actor:user.login};
 const b=books(f,kind==='pack'),person=staffData(f).people.find(p=>p.id===x.worker);
 const ref=k=>{const r=a.find(v=>v.id===x.ref&&v.kind===k);insist(r&&(k==='vendor'||r.date<=date));e.ref=r.id;return r};
 function unit(u=x.unit){insist(f.units.some(v=>v.code===u));e.unit=u}
 function quality(q=x.q){insist(gradeOf(f,q),'needGrade');e.q=q}
 function company(){insist(f.companies.includes(x.company));e.company=x.company}
 function stockCost(s,bucket){insist(e.g<=s[bucket],'shortStock');return portion(s[bucket+'Value'],e.g,s[bucket])}
 function carton(){
   const c=b.packed.get(clean(x.serial).toUpperCase());
   insist(c&&date>=c.date,'badScan');
   Object.assign(e,{serial:c.serial,unit:c.unit,q:c.q});return c
 }
 if(x.note)e.note=clean(x.note,200);
 switch(kind){
 case 'quote':case 'booking':
   company();unit();quality();e.vendor=ref('vendor').name;
   e.price=rupees(x.price);e.gst=scaled(x.gst||0,2,0,10000);
   if(kind==='booking'){
     e.g=scaled(x.kg);e.due=day(x.due);insist(e.due>=date);
     e.bill=clean(x.bill);
     insist(!a.some(z=>z.kind==='booking'&&z.company===e.company&&z.ref===e.ref&&billKey(z.bill)===billKey(e.bill)),'conflict');
   }break;
 case 'cancelOrder':{
   const order=ref('booking');e.company=order.company;insist(e.note&&pendingOrder(f,order)>0);break
 }
 case 'policy5':
   unit();quality();e.days=scaled(x.days,0,1,365);e.lead=scaled(x.lead,0,0,180);e.cash=rupees(x.cash,0);
   e.denier=scaled(x.denier,2,1,10000000)/100;break;
 case 'prefs5':
   insist(isAdmin(user),'denied');
   e.summary=x.summary==='yes';e.alerts=x.alerts==='yes';e.hour=scaled(x.hour,0,0,23);
   break;
 case 'energy5':{
   const meter=ref('electric');e.unit=meter.unit;
   insist(!locked(f,meter.month+'-01'),'yearLock');
   for(const k of ['heatPct','loomPct','warpPct'])e[k]=scaled(x[k],2,0,10000);
   insist(e.heatPct<=meter.share&&e.loomPct+e.warpPct+meter.share===10000);break
 }
 case 'amend':{
   const old=a.find(r=>r.id===x.ref);
   insist(old&&['buy','expense','repairJob','electric','sale','payVendor','payBill','collectSale','finishJob','quote','booking'].includes(old.kind));
   insist((old.version||old.id)===x.basis,'stale');
   insist(e.note&&!locked(f,old.date)&&(!old.month||!locked(f,old.month+'-01')),'yearLock');
   e.ref=old.id;
   const price=['booking','quote'].includes(old.kind);
   const key=price?'price':'value',amount=rupees(x.value);
   if(old.kind==='buy'&&old.value!==amount){
     insist(!old.order&&!a.slice(a.findIndex(z=>z.id===old.id)+1).some(r=>r.q===old.q&&r.unit===old.unit&&['move','issue','adjust'].includes(r.kind)),'stockOrder');
   }
   if(old.kind==='booking')insist(!a.some(r=>r.order===old.id)&&pendingOrder(f,old)>0,'stockOrder');
   if(['payVendor','payBill','collectSale'].includes(old.kind))insist(amount<=old.value+dueFor(f,a.find(r=>r.id===old.ref)),'overpaid');
   const patch={[key]:amount};
   if(old.kind==='buy')patch.tax=portion(amount,old.gst||0,10000);
   if(['buy','electric','sale'].includes(old.kind))insist(amount+(patch.tax||0)>=old.value+(old.tax||0)-dueFor(f,old),'overpaid');
   if(old.due&&x.due){patch.due=day(x.due);insist(patch.due>=old.date)}
   insist(old[key]!==amount||patch.due&&old.due!==patch.due,'noChange');
   e.patch=patch;e.before=old.id+' '+cash(old[key])+' '+(old.due||'');e.after=old.id+' '+cash(amount)+' '+(patch.due||old.due||'');break
 }
 case 'gradeEdit':{
   const g=a.find(r=>r.kind==='grade'&&r.id===x.ref);
   insist(g&&(g.version||g.id)===x.basis,'stale');
   insist(e.note);e.ref=g.id;e.code=clean(x.code,12).toUpperCase();
   insist(/^[A-Z0-9_]+$/.test(e.code)&&!reservedQuality(f,e.code,g.id),'conflict');
   e.name=clean(x.name);e.tube=scaled(x.tube,3,1,5000);e.low=scaled(x.low||0,3,0);
   e.aliases=[...new Set([...(g.aliases||[]),g.q,e.code])];
   e.before=[g.q,g.name,kg(g.tube),kg(g.low)].join(' · ');
   e.after=[e.code,e.name,kg(e.tube),kg(e.low)].join(' · ');
   insist(e.before!==e.after,'noChange');
   for(const m of f.machines)for(const side of ['A','B'])if(m[side].quality===g.q){
      m[side].quality=e.code;m.revision++;
   }
   break
 }
 case 'vendorEdit':{
   const v=a.find(r=>r.kind==='vendor'&&r.id===x.ref);
   insist(v&&(v.version||v.id)===x.basis,'stale');
   e.ref=v.id;e.name=clean(x.name);insist(e.note&&e.name!==v.name,'noChange');
   insist(!a.some(r=>r.kind==='vendor'&&r.id!==v.id&&r.name.toLowerCase()===e.name.toLowerCase()),'conflict');
   e.before=v.name;e.after=e.name;break
 }
 case 'companyEdit':{
   const idx=f.companies.indexOf(x.ref);
   insist(idx>=0&&x.basis===String(a.length),'stale');
   e.ref=x.ref;e.name=clean(x.name,80);insist(e.name!=='*');insist(e.note&&e.name!==e.ref,'noChange');
   const prior=a.findLast(r=>r.kind==='companyEdit'&&r.name===x.ref);
   const names=new Set([...(prior?.aliases||[]),e.ref]);
   const same=n=>n.toLowerCase()===e.name.toLowerCase()&&!names.has(n);
   insist(!f.companies.some(same)&&!a.some(r=>r.kind==='companyEdit'&&r.aliases.some(same)),'conflict');
   e.before=e.ref;e.after=e.name;e.aliases=[...names,e.name];f.companies[idx]=e.name;for(const u of db.users)if(u.scope===x.ref)u.scope=e.name;
   break
 }
 case 'rpmCheck':{
   const m=f.machines.find(m=>machineId(m)===x.mid);
   insist(m&&['A','B'].includes(x.side)&&['owner','rpmEngineer'].includes(x.checkedBy));
   insist(!m.created||date>=m.created,'staffOrder');unit(m.unit); e.mid=x.mid; e.side=x.side; e.checkedBy=x.checkedBy;
   e.rpm=scaled(x.rpm,0,1,99999);
   break
 }
 case 'dispatchList':return dispatchList(f,b,e,x,record);
 case 'voidSlip':return reissue(f,e,x,record);
 case 'heatMove':
   unit();quality();e.g=scaled(x.kg);e.value=stockCost(b.slot(e.unit,e.q),'wip');
   if(x.to&&x.to!==e.unit){
     insist(f.units.some(u=>u.code===x.to&&u.heatEnabled!==false));
     const source=stations(f,user).find(s=>s.key===x.station);
     insist(source&&source.unit===e.unit&&source.spec.split('/')[0]===e.q&&source.since<=date,'checkMotor');
     e.to=x.to;e.station={...source};
   }break;
 case 'steamLoss':{
   const h=b.heat.get(ref('heatMove').id);
   unit(h.unit);quality(h.q);e.g=scaled(x.kg);
   insist(e.g<=h.left&&e.note,'invalid');e.value=portion(h.value,e.g,h.left);break;
 }
 case 'grade':
   e.q=clean(x.q,12).toUpperCase();insist(/^[A-Z0-9_]+$/.test(e.q)&&!reservedQuality(f,e.q),'conflict');
   e.name=clean(x.name);e.tube=scaled(x.tube,3,1,5000);e.low=scaled(x.low||0,3,0);break;
 case 'rate':
   quality();insist(['S','Z'].includes(x.direction));e.spec=[e.q,scaled(x.tpm,2)/100,x.direction].join('/');
   e.rate=rupees(x.rate);
   insist(!effectiveRates(f).some(r=>r.spec===e.spec&&r.date===date),'useRateEdit');
   insist(!rateImpact(f,e.spec,date,e.rate).packs.length,'useRateEdit');break;
 case 'rateEdit':{
   const prior=rateAt(f,x.spec,date);
   insist(prior&&prior.id===x.ref&&x.basis===String(a.length),'rateRefresh');
   insist(e.note);e.ref=prior.id;e.q=prior.q;e.spec=prior.spec;
   e.rate=rupees(x.rate);e.oldRate=prior.rate;insist(e.rate!==prior.rate,'sameRate');
   const impact=rateImpact(f,e.spec,date,e.rate);
   insist(x.confirmed===String(impact.delta),'rateRefresh');
   e.packIds=impact.packs.map(p=>p.id);e.delta=impact.delta;
   break
 }
 case 'vendor':
   e.name=clean(x.name);insist(!rowsOf(f,kind).some(r=>r.name.toLowerCase()===e.name.toLowerCase()),'conflict');break;
 case 'opening':case 'buy':
   unit();quality();company();e.g=scaled(x.kg);e.value=rupees(x.value,kind==='opening'?0:1);
   if(kind==='buy'){
     if(x.order){
       const o=a.find(r=>r.kind==='booking'&&r.id===x.order);
       insist(o&&o.date<=date&&o.unit===e.unit&&o.company===e.company&&o.q===e.q&&o.ref===x.ref&&pendingOrder(f,o)>=e.g,'conflict');
       e.order=o.id;e.price=o.price;e.gst=o.gst;e.value=costOf(e.g,o.price);
       insist(e.value===rupees(x.value));
     }else if(x.gst)e.gst=scaled(x.gst,2,0,10000);
     if(e.gst)e.tax=portion(e.value,e.gst,10000);
     e.vendor=ref('vendor').name;e.bill=clean(x.bill);e.due=day(x.due);insist(e.due>=date);
     insist(!rowsOf(f,'buy').some(r=>r.ref===e.ref&&r.company===e.company&&billKey(r.bill)===billKey(e.bill)&&r.q===e.q&&r.unit===e.unit&&fyOf(r.date)===fyOf(date)),'conflict');
   }break;
 case 'collectSale':case 'payVendor':case 'payBill':case 'payBalance':{
   const bill=ref(({payVendor:'buy',payBill:'electric',payBalance:'payrun',collectSale:'sale'})[kind]);
   e.unit=bill.unit;e.value=rupees(x.value);insist(e.value<=dueFor(f,bill),'overpaid');break;
 }
 case 'issue':case 'move':case 'adjust':{
   unit();quality();e.g=scaled(x.kg);
   if(kind==='move'){insist(x.to!==e.unit&&f.units.some(u=>u.code===x.to));e.to=x.to}
   if(kind==='adjust'){insist(['raw','wip'].includes(x.bucket)&&e.note);e.bucket=x.bucket}
   e.value=stockCost(b.slot(e.unit,e.q),e.bucket||'raw');break;
 }
 case 'receive':{
   const m=ref('move'),lot=b.transit.get(m.id);
   unit(m.to);quality(m.q);e.g=scaled(x.kg);insist(e.g<=lot.left,'shortStock');
   e.value=portion(lot.value,e.g,lot.left);break;
 }
 case 'pack':{
   const batch=x.batch?batches(f).find(v=>v.id===x.batch&&!v.closed):null;
   insist(!x.batch||batch,'conflict');
   const route=b.heat.get(x.heat);
   let s=stations(f,user).find(i=>i.key===x.station);
   if(route?.station){
     insist((isOwner||user.role==='helper'&&route.to===user.unit)&&x.station==='heat:'+route.id&&!batch?.final,'checkMotor');
     s=route.station;e.packedAt=route.to;
   }
   if(batch?.final){insist(isOwner,'denied');s=batch.station}
   insist(s&&date>=s.since,'checkMotor');
   const p=staffData(f).people.find(p=>p.id===s.worker),h=personAt(p,date);
   insist(h&&(h.status!=='staffLeft'||batch?.final),'checkMotor');
   unit(s.unit);quality(s.spec.split('/')[0]);
   Object.assign(e,{worker:s.worker,colour:s.colour,mid:s.mid,side:s.side,spec:s.spec,tube:s.tube});
   e.cones=scaled(x.cones,0,1,9999);e.gross=scaled(x.gross);e.tare=scaled(x.tare,3,1);
   const machine=f.machines.find(m=>machineId(m)===s.mid);
   insist(e.cones<=(machine?.spindles||400),'packLimit');
   const band5=weightBand(livePacks(f),s.mid,s.spec);
   if(band5&&((e.gross-e.tare)/e.cones<band5[0]||(e.gross-e.tare)/e.cones>band5[1]))e.weightChecked=true;
   if(x.mark){insist(['1','2'].includes(x.mark));e.mark=x.mark}
   if(x.override==='checked')e.weightChecked=true;
   e.g=e.gross-e.tare-e.cones*e.tube;insist(e.g>0,'badNet');
   if(x.heat){
     const h=b.heat.get(x.heat);
     insist(h&&h.unit===e.unit&&h.q===e.q&&date>=h.date&&e.g<=h.left,'shortStock');
     e.heat=h.id;e.value=portion(h.value,e.g,h.left);
   }else e.value=stockCost(b.slot(e.unit,e.q),'wip');
   // A delayed helper entry may arrive after another device issued or packed yarn.
   // The balance must cover it on the packing date and on every later date.
   const history=a.filter(r=>r.unit===e.unit&&r.q===e.q&&!r.heat&&
    (['issue','pack','voidPack','heatMove'].includes(r.kind)||(r.kind==='adjust'&&r.bucket==='wip')));
   if(!e.heat&&history.some(r=>r.date>date)){
     const delta=new Map();for(const h of history){
       delta.set(h.date,(delta.get(h.date)||0)+(['issue','voidPack'].includes(h.kind)?h.g:-h.g));
     }
     let free=total([...delta].filter(([d])=>d<=date),([,amount])=>amount);
     insist(free>=e.g,'shortStock');
     for(const d of [...delta.keys()].filter(d=>d>date).sort()){
       free+=delta.get(d);insist(free>=e.g,'shortStock');
     }
   }
   e.covered=0;insist(batch||!x.covered,'checkMotor');
   if(batch){
     insist(batch.worker===e.worker&&date>=batch.date&&batch.unit===e.unit,'checkMotor');e.batch=batch.id;
     e.covered=batch.final?e.g:scaled(x.covered||kg(e.g));
     insist(e.covered<=e.g&&(batch.final||batch.used+e.covered<=batch.g),'tooMuch');
   }
   e.payG=h.pay==='staffKg'&&!batch?.final?e.g-e.covered:0;
   e.rate=rateAt(f,s.spec,date)?.rate||0;
   insist(!e.payG||e.rate,'needRate');
   if(!batch?.final)insist(!payLocked(f,e.worker,date),'paidLock');
   e.wage=costOf(e.payG,e.rate);insist(Number.isSafeInteger(e.wage));e.series=seriesOf(f);
   // SQL and printed carton numbers use the permanent code even after a rename.
   const permanent=gradeOf(f,e.q).original||e.q;
   const prefix=e.mid.split('-')[0]+'-'+permanent+'-'+e.mid.split('-')[1]+'-'+e.series.slice(2).replace('-','')+'-';
   e.serial=prefix+String(1+rowsOf(f,'pack').filter(c=>c.serial.startsWith(prefix)).length).padStart(4,'0');
   break;
 }
 case 'resetSeries':
   e.month=staffToday().slice(0,7);insist(e.month>seriesOf(f),'conflict');break;
 case 'labelPrint':{const c=carton();insist(isOwner||(c.actor===user.login&&(c.packedAt||c.unit)===user.unit),'denied');
   e.reprint=rowsOf(f,'labelPrint').filter(r=>r.serial===e.serial).length;break}
 case 'voidPack':case 'allocate':case 'ship':case 'sale':{
   const c=carton();
   if(kind==='allocate'){
     insist(!locked(f,c.date),'yearLock');insist(e.note);
     const before=assignmentOf(f,c);
     if(x.basis!==undefined)insist(before.id===x.basis,'staffReload');
     insist(before.date<=date,'stockOrder');
     e.previous=ownerOf(f,c);
     if(x.shares){
       const list=parseList(x.shares);
       const unique=new Set();
       e.parts=list.map(item=>{
         insist(item&&f.companies.includes(item.company)&&!unique.has(item.company),'conflict');
         unique.add(item.company);
         return {company:item.company,g:scaled(item.kg)};
       });
       insist(total(e.parts,p=>p.g)===c.g,'splitMismatch');
       if(e.parts.length===1)e.company=e.parts[0].company;
     }else company();
     break
   }
   if(kind==='voidPack'){
     insist(e.note&&!payLocked(f,c.worker,c.date)&&!locked(f,c.date)&&!a.some(r=>r.serial===c.serial&&['ship','sale'].includes(r.kind)),'paidLock');
     e.value=c.value;e.g=c.g;if(c.packedAt)e.packedAt=c.packedAt;if(c.heat)e.heat=c.heat;break
   }
   company();e.unit=c.packedAt||c.unit;e.g=x.kg?scaled(x.kg):c.left;insist(e.g>0&&e.g<=c.left,'badScan');
   if(kind==='ship'){e.warp=clean(x.warp).toUpperCase();e.cones=e.g===c.g?c.cones:null;e.gross=e.g===c.g?c.gross:null}
   else {e.name=clean(x.name);e.value=rupees(x.value)}
   break;
 }
 case 'returnKg':{
   const lot=b.lots.get(ref('ship').id);e.g=scaled(x.kg);
   insist(e.g<=lot.left&&e.g<=b.warp(lot.warp,lot.q).grams,'shortStock');
   Object.assign(e,{warp:lot.warp,unit:lot.unit,q:lot.q,serial:lot.serial});break
 }
 case 'consume':case 'countWarp':{
   quality();e.warp=clean(x.warp).toUpperCase();e.g=scaled(x.kg,3,kind==='countWarp'?0:1);
   const w=b.warp(e.warp,e.q);
   if(kind==='countWarp'&&(!w.checked||w.checked<x.month)&&Math.abs(w.grams-e.g)>Math.max(5000,w.grams*.25))insist(e.note,'reviewCount');
   if(kind==='consume')insist(w.grams>=e.g,'shortStock');
   else {e.month=day(x.month+'-01').slice(0,7);insist(!locked(f,e.month+'-01'),'yearLock');insist(e.month<=date.slice(0,7));insist(!w.checked||w.checked<e.month,'conflict');e.variance=e.g-w.grams;e.previous=w.grams}
   break
 }
 case 'electric':case 'expense':case 'materials':case 'repairJob':{
   if(kind==='repairJob'){
    const m=f.machines.find(m=>machineId(m)===x.mid);insist(m);unit(m.unit);e.mid=x.mid;
    e.side=clean(x.side,2);insist(['A','B','AB'].includes(e.side));if(x.next){e.next=day(x.next);insist(e.next>=date)}
   }else unit();
   e.value=rupees(x.value,kind==='repairJob'||kind==='materials'?0:1);
   if(kind==='electric'){
    e.kwh=scaled(x.kwh,2);e.share=scaled(x.share,2,0,10000);e.due=day(x.due);
    e.month=day(x.month+'-01').slice(0,7);
    insist(e.month<=date.slice(0,7)&&e.due>=date);
    insist(!locked(f,e.month+'-01'),'yearLock');
    insist(!a.some(r=>r.kind===kind&&r.unit===e.unit&&r.month===e.month),'conflict');
   }else if(kind==='materials'){
     insist(['in','out'].includes(x.flow));e.name=clean(x.name).toUpperCase();e.qty=scaled(x.qty,0)*(x.flow==='out'?-1:1);
     insist(total(rowsOf(f,kind).filter(r=>r.name===e.name&&r.unit===e.unit),r=>r.qty)+e.qty>=0,'shortStock');
   }else insist(e.note);
   break;
 }
 case 'finishJob':{
   const job=ref('repairJob');insist(!a.some(r=>r.kind===kind&&r.ref===e.ref),'conflict');
   e.unit=job.unit;e.mid=job.mid;e.minutes=scaled(x.minutes,0,0);e.value=rupees(x.value,0);insist(e.note);break;
 }
 case 'finishYear':case 'reopenYear':{
   e.year=scaled(x.year,0,2000,2099);insist(e.year<fyOf(staffToday())&&e.note);
   insist(locked(f,e.year+'-04-01')===(kind==='reopenYear'),'conflict');
   if(kind==='finishYear'){
     const balances=new Map(),key=(company,q)=>JSON.stringify([company,q]);
     for(const r of a)if(['opening','buy'].includes(r.kind)&&fyOf(r.date)===e.year){
        const k=key(r.company,r.q);balances.set(k,(balances.get(k)||0)+r.g);
     }
     for(const c of livePacks(f))if(fyOf(c.date)===e.year){
       const parts=companyWeights(f,c);insist(parts.length,'reviewFY');
       for(const p of parts){const k=key(p.company,c.q);balances.set(k,(balances.get(k)||0)-p.g)}
     }
     insist([...balances.values()].every(n=>n>=0),'reviewFY');
   }
   break;
 }
 default:payEntry(f,e,x,person);
 }
 if(e.serial&&['ship','sale','returnKg'].includes(kind))insist(!a.some(r=>r.serial===e.serial&&['ship','sale','returnKg'].includes(r.kind)&&r.date>date),'stockOrder');
 if(e.unit&&e.q&&['buy','opening','move','issue','receive','adjust','voidPack','heatMove','steamLoss'].includes(kind))
   insist(!a.some(r=>r.unit===e.unit&&r.q===e.q&&r.date>date&&['buy','opening','move','issue','receive','pack','adjust','voidPack','heatMove','steamLoss'].includes(r.kind)),'stockOrder');
 if(e.warp)insist(!a.some(r=>r.warp===e.warp&&r.q===e.q&&r.date>date),'stockOrder');
 if(e.heat)insist(!a.some(r=>(r.heat===e.heat||r.ref===e.heat)&&r.date>date),'stockOrder');
 if(kind==='pack')e.q=gradeOf(f,e.q).original||e.q;
 f.ledger??=[];f.ledger.push(e);
 return {...record(kind,e.before?e.before+' → '+e.after:e.serial||e.id,user.login,undefined,e.before?{reason:e.note,ref:e.ref}:{}),id:e.id,reprint:e.reprint,receipt:kind==='pack'?receipt(e):undefined};
 }catch(err){if(err.rule)return {result:err.rule};throw err}
}

// A reader may submit the same operation again after losing the first response.
// Exclude transport fields so the encrypted retry and live request compare alike.
function postingFingerprint(input){
 const keys='action date worker unit ref q kg bill due month name company to bucket rate tpm direction gross tare cones heat station batch covered serial warp share kwh value recovery confirmed end start mode note mid side minutes next qty flow adjustment tube low year shares cartons basis'.split(' ');
 if(input.action==='rateEdit'||input.action==='settleBatch')keys.push('spec');
 if(input.action==='gradeEdit')keys.push('code');
 if(input.action==='rpmCheck')keys.push('checkedBy','rpm');
 for(const k of 'price gst order days lead cash denier alerts summary hour heatPct loomPct warpPct mark'.split(' '))if(input[k])keys.push(k);
 if(input.override)keys.push('override');
 const text=JSON.stringify(keys.filter(k=>input[k]!==undefined).map(k=>[k,input[k]]));
 return typeof ledgerDigest==='function'?ledgerDigest(text):text;
}
function parseList(s){
 let a;
 try{a=JSON.parse(s)}catch{insist(false)}
 insist(Array.isArray(a)&&a.length>0&&a.length<=100);
 return a;
}
// Validate the entire scanned list before appending even the first shipment.
// One normal ship row per carton preserves all existing FIFO/return calculations.
function dispatchList(f,booksNow,e,x,record){
 insist(f.companies.includes(x.company));
 const warp=clean(x.warp).toUpperCase(),picked=new Set(),a=ledger(f);
 const latest=new Map();
 for(const r of a){
   if(!r.warp||r.warp!==warp)continue;
   if(!latest.has(r.q)||r.date>latest.get(r.q))latest.set(r.q,r.date);
 }
 const list=parseList(x.cartons).map((item,i)=>{
   const c=item&&booksNow.packed.get(item.serial);
   insist(c&&c.left>0&&c.left===item.left&&c.date<=e.date,'staleScan');
   insist(!picked.has(c.serial),'conflict');picked.add(c.serial);
   insist(!(latest.get(c.q)>e.date)&&!a.some(r=>r.serial===c.serial&&['ship','sale','returnKg'].includes(r.kind)&&r.date>e.date),'stockOrder');
   const row={...e,kind:'ship',id:'E'+String(a.length+i+1).padStart(6,'0'),manifest:e.id,
     warp,company:x.company,serial:c.serial,unit:c.packedAt||c.unit,q:c.q,g:c.left,
     cones:c.g===c.left?c.cones:null,gross:c.g===c.left?c.gross:null};
   if(i){row.op=crypto.randomUUID();delete row.fingerprint}
   return row;
 });
 f.ledger??=[];f.ledger.push(...list);
 return {...record('dispatchList',e.id+' · '+warp+' · '+list.length),id:e.id};
}

// Company owners share purchasing authority within a named company.
// Only the founding administrator can create accounts and retrieve full backups.
const isAdmin=u=>u?.role==='owner'&&u.admin!==false;
const validScope=(f,s)=>s==='*'||f.companies.includes(s);
function pendingOrder(f,o){
 if(rowsOf(f,'cancelOrder').some(r=>r.ref===o.id))return 0;
 return o.g-total(rowsOf(f,'buy').filter(r=>r.order===o.id),r=>r.g);
}
function companyAllowed(f,scope,x){
 if(!f.companies.includes(scope))return false;
 if(['buy','booking','quote'].includes(x.action))return x.company===scope;
 const r=ledger(f).find(z=>z.id===x.ref);
 if(!r||r.company!==scope)return false;
 return x.action==='payVendor'&&r.kind==='buy'||x.action==='cancelOrder'&&r.kind==='booking'||
   x.action==='amend'&&['buy','booking','quote'].includes(r.kind);
}
function companyView(f,scope){
 const a=ledger(f),permitted=a.filter(r=>['buy','booking','opening','quote'].includes(r.kind)&&r.company===scope);
 const ids=new Set(permitted.map(r=>r.id));
 const entries=a.filter(r=>ids.has(r.id)||r.kind==='amend'&&ids.has(r.ref)||['payVendor','cancelOrder'].includes(r.kind)&&ids.has(r.ref))
   .map(({op,fingerprint,actor,...r})=>r);
 const weights=[];
 for(const c of livePacks(f))for(const p of companyWeights(f,c))if(p.company===scope)weights.push({q:c.q,date:c.date,g:p.g,unit:c.unit});
 return {companies:[scope],units:f.units.map(({code})=>({code})),machines:[],weights,
  ledger:[...a.filter(r=>['vendor','grade'].includes(r.kind)).map(({id,kind,date,name,q})=>({id,kind,date,name,q})),...entries]};
}
function weightBand(packs,mid,spec){
 const history=packs.filter(c=>c.mid===mid&&c.spec===spec&&c.cones>0).slice(-30);
 if(history.length<5)return null;
 const median=values=>values.sort((a,b)=>a-b)[Math.floor(values.length/2)];
 const weights=history.map(c=>(c.gross-c.tare)/c.cones);
 const typical=median(weights),mad=median(weights.map(w=>Math.abs(w-typical)));
 const tolerance=Math.max(typical*0.15,4.45*mad);
 return [typical-tolerance,typical+tolerance];
}
function dailyStats(f,date){
 const rows=livePacks(f).filter(r=>r.date===date);
 return f.units.map(({code})=>{
  const local=rows.filter(r=>r.unit===code);
  return {unit:code,count:local.length,g:total(local,r=>r.g),cones:total(local,r=>r.cones),
   flagged:local.filter(r=>r.weightChecked).length,issued:total(rowsOf(f,'issue').filter(r=>r.date===date&&r.unit===code),r=>r.g)};
 });
}
