// Pay runs are immutable snapshots. No posted slip is recomputed on collection.
function cycle(date){
 const month=date.slice(0,7),first=+date.slice(8)<=15,end=first?month+'-15':monthEnd(month);
 return {start:month+(first?'-01':'-16'),end,due:first?month+'-26':plusDays(end,11)};
}
const payLocked=(f,id,date)=>rowsOf(f,'payrun').some(r=>r.worker===id&&(r.final||r.start<=date&&date<=r.end));
function advanceLeft(f,id,through=staffToday()){
 return total(rowsOf(f,'advance').filter(e=>e.worker===id&&e.date<=through),e=>e.value)
       -total(rowsOf(f,'payrun').filter(e=>e.worker===id),e=>e.recovery);
}
function payQuote(f,p,start,end,final=false){
 day(start);day(end);insist(start<=end&&end<=staffToday()&&start>=p.joined,'payRange');
 const c=cycle(end);
 if(!final)insist(p.status!=='staffLeft'||end<p.date,'payRange');
 if(!final)insist(start===(p.joined>c.start?p.joined:c.start)&&end===c.end,'payRange');
 if(final)insist(p.status==='staffLeft'&&end===p.date,'payRange');
 insist(p.status!=='staffLeft'||end<=p.date,'payRange');
 const earlier=rowsOf(f,'payrun').filter(e=>e.worker===p.id);
 insist(!batches(f).some(b=>!b.final&&b.worker===p.id&&b.date<=end&&!b.closed&&b.used<b.g),'reviewCut');
 insist(!earlier.some(r=>r.final||r.start<=end&&r.end>=start),'paidLock');
 if(final){
   let next=p.joined;
   for(const r of earlier.sort((a,b)=>a.start.localeCompare(b.start))){
     insist(r.start===next,'payRange');next=plusDays(r.end,1);
   }
   insist(next===start,'payRange');
 }
 const lines={},get=u=>lines[u]??={unit:u,fixed:0,piece:0,absent:0,absenceCost:0,engineer:0,g:0,covered:0,approved:0,earned:0};
 const absent=new Set(rowsOf(f,'absence').filter(r=>r.worker===p.id).map(r=>r.date));
 const group=new Map(),fees=new Map();
 for(let d=start;d<=end;d=plusDays(d,1)){
   insist(!locked(f,d),'yearLock');
   const h=personAt(p,d);insist(h,'payRange');
   const m=d.slice(0,7),len=Number(monthEnd(m).slice(8));
   if(h.pay==='staffFixed'){
     const l=get(h.unit),k=[h.unit,m,salaryPaise(h),cycle(d).start].join('|');
     const g=group.get(k)||{l,days:0,rate:salaryPaise(h),divisor:+d.slice(8)<=15?15:len-15,first:+d.slice(8)<=15};
     g.days++;group.set(k,g);
     if(absent.has(d)){l.absent++;l.absenceCost+=Math.round(g.rate/30)}
   }else if(h.role==='staffEngineer'){
     for(const u of h.service){
       const n=f.machines.filter(a=>a.unit===u&&(!a.created||a.created<=d)).length;
       const k=u+'|'+m;
       const fee=fees.get(k)||{unit:u,numerator:0,len};
       fee.numerator+=salaryPaise(h)*n;fees.set(k,fee);
     }
   }
 }
 for(const fee of fees.values())get(fee.unit).engineer+=portion(fee.numerator,1,fee.len);
 for(const g of group.values()){
   // Allocate an odd paise once, even across two half-month slips.
   const half=g.first?Math.round(g.rate/2):Math.floor(g.rate/2);
   g.l.fixed+=portion(half,g.days,g.divisor);
 }
 const packs=livePacks(f).filter(r=>r.worker===p.id&&r.date>=start&&r.date<=end);
 const breakdown={};
 for(const r of packs){
   const l=get(r.unit);l.g+=r.g;l.covered+=r.covered;l.piece+=r.wage;
   const k=r.spec+' · '+cash(r.rate);
   const line=breakdown[k]??={spec:r.spec,rate:r.rate,g:0,wage:0};
   line.g+=r.payG;line.wage+=r.wage;
 }
 if(final)for(const b of rowsOf(f,'settleBatch').filter(r=>r.worker===p.id)){
   const l=get(b.unit);l.approved+=b.g;l.piece+=b.wage;
   breakdown[b.id]={spec:b.spec,rate:b.rate,g:b.g,wage:b.wage};
 }
 get(p.unit);
 for(const l of Object.values(lines)){
   l.engineer=Math.round(l.engineer);
   l.earned=Math.max(0,l.fixed-l.absenceCost)+l.engineer+l.piece;
 }
 return {worker:p.id,name:p.name,start,end,due:final?end:c.due,final,lines:Object.values(lines),details:Object.values(breakdown),
   priorDue:total(earlier,r=>dueFor(f,r)),earned:total(Object.values(lines),l=>l.earned),available:advanceLeft(f,p.id)};
}
function payEntry(f,e,x,p){
 insist(p);e.worker=p.id;
 const h=personAt(p,e.date);insist(h,'payRange');e.unit=h.unit;
 const finalised=rowsOf(f,'payrun').some(r=>r.worker===p.id&&r.final);
 switch(e.kind){
 case 'advance':
   insist(!finalised&&h.status!=='staffLeft','paidLock');e.value=rupees(x.value);break;
 case 'absence':
   insist(!payLocked(f,p.id,e.date)&&!rowsOf(f,'absence').some(r=>r.worker===p.id&&r.date===e.date),'paidLock');break;
 case 'settleBatch':{
   insist(!finalised&&p.status==='staffLeft'&&p.role==='worker'&&p.pay==='staffKg'&&e.date===p.date&&e.note,'payRange');
   const m=f.machines.find(m=>machineId(m)===x.mid&&m.unit===p.unit),rate=rateAt(f,x.spec,e.date);
   insist(m&&rate&&['A','B','AB'].includes(x.side),'needRate');
   insist(!rowsOf(f,'settleBatch').some(b=>b.worker===p.id&&b.mid===x.mid&&b.spec===x.spec&&
     (b.station.side===x.side||b.station.side==='AB'||x.side==='AB')),'reviewFinal');
   e.mid=x.mid;e.spec=x.spec;e.g=scaled(x.kg);e.rate=rate.rate;e.wage=costOf(e.g,e.rate);
   e.station={mid:x.mid,side:x.side,unit:p.unit,worker:p.id,colour:p.colour,spec:e.spec,tube:gradeOf(f,e.spec.split('/')[0]).tube,since:e.date};
   break
 }
 case 'closeBatch':{
   const b=batches(f).find(v=>v.id===x.ref&&v.worker===p.id&&!v.closed);
   insist(b&&e.date>=b.date&&e.note);e.ref=b.id;e.variance=b.used-b.g;break
 }
 case 'payrun':{
   const final=x.mode==='final',end=day(x.end),start=final?x.start:[cycle(end).start,p.joined].sort().at(-1);
   insist(end<=e.date&&!locked(f,start)&&!locked(f,end),'payRange');
   const quote=payQuote(f,p,start,end,final);
   e.recovery=rupees(x.recovery||0,0);
   insist(e.recovery<=Math.min(quote.available,quote.earned,advanceLeft(f,p.id,e.date)),'overpaid');
   Object.assign(e,quote);e.value=e.earned-e.recovery;
   insist(Number(x.confirmed)===e.value,'staffReload');
   break
 }
 default:insist(false);
 }
}
function processing(f,unit,from,to){
 const local=ledger(f).filter(r=>{if(r.unit!==unit)return false;if(r.kind==='electric')return r.month>=from.slice(0,7)&&r.month<=to.slice(0,7);return r.date>=from&&r.date<=to});
 const prod=livePacks(f).filter(r=>r.unit===unit&&r.date>=from&&r.date<=to);
 const parts={power:total(local.filter(r=>r.kind==='electric'),r=>portion(r.value,r.share,10000)),
   repairs:total(local.filter(r=>['repairJob','finishJob'].includes(r.kind)),r=>r.value),
   other:total(local.filter(r=>['expense','materials'].includes(r.kind)),r=>r.value),
   wages:total(rowsOf(f,'payrun').filter(r=>r.end>=from&&r.end<=to),r=>r.lines.find(l=>l.unit===unit)?.earned||0)};
 const g=total(prod,r=>r.g),cost=total(Object.values(parts),n=>n),raw=total(prod,r=>r.value);
 return {...parts,g,cost,raw,per:g?portion(cost,1000,g):null,full:g?portion(cost+raw,1000,g):null};
}

// Record a new void event and a linked replacement in one atomic operation.
// Payments remain on their original references. Only the unpaid remainder moves.
function reissue(f,e,x,record){
 const old=rowsOf(f,'payrun').find(r=>r.id===x.ref);
 insist(old&&e.note&&e.date>=old.date,'invalid');
 for(let d=old.start;d<=old.end;d=plusDays(d,1))insist(!locked(f,d),'yearLock');
 insist(!locked(f,old.date),'yearLock');
 const adjustment=(x.adjustment?.startsWith('-')?-1:1)*rupees(x.adjustment?.replace(/^[+-]/,''),0);
 const carried=old.value-dueFor(f,old);
 const value=old.value+adjustment;
 insist(Number.isSafeInteger(value)&&value>=carried,'overpaid');
 const replacement='E'+String(f.ledger.length+2).padStart(6,'0');
 const lines=old.lines.map(l=>({...l}));
 const line=lines.find(l=>l.unit===old.unit);
 insist(line&&line.earned+adjustment>=0,'overpaid');
 line.earned+=adjustment;
 Object.assign(e,{ref:old.id,worker:old.worker,unit:old.unit,adjustment,replacement,status:'VOIDED'});
 const slip={...old,id:replacement,op:crypto.randomUUID(),at:e.at,actor:e.actor,date:e.date,
   replaces:old.id,adjustment,carried,note:e.note,value,earned:old.earned+adjustment,lines};
 f.ledger.push(e,slip);
 return {...record(e.kind,old.id+' → '+replacement,undefined,undefined,
   {ref:old.id,replacement,reason:e.note,adjustment}),id:e.id,replacement};
}
