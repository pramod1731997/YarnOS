const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const ctx=vm.createContext({assert,console,crypto});
for(const file of ['language','factory','workers','mill','payroll','labels'])vm.runInContext(fs.readFileSync('web/public/assets/js/'+file+'.js','utf8'),ctx);
vm.runInContext(String.raw`
const f=initialFactory(),db={factory:f},user={login:'test',role:'owner'},rec=result=>({result});
function post(action,x={},expect=action){
 const r=postMill(db,{action,op:crypto.randomUUID(),...x},user,rec);
 assert.equal(r.result,expect,action+' '+r.result);return r;
}
const unit='U01',q='Q1',company='Alpha',date='2026-01-01';
f.companies=[company];
f.machines=[1,2,3].map(number=>({number,unit,created:date,A:newMotor(),B:newMotor()}));
const person=(role,pay,amount,id)=>{const h={role,pay,amount,id,date,joined:date,status:'staffActive',unit,service:[unit],name:id};return {...h,history:[h]}};
const engineer=person('staffEngineer','staffFee',1500,'E'),helper=person('helper','staffFixed',15000,'H');
f.workforce={people:[engineer,helper],events:[]};
const a=payQuote(f,engineer,date,'2026-01-15'),b=payQuote(f,engineer,'2026-01-16','2026-01-31');
assert.equal(a.earned+b.earned,450000);
post('absence',{date,worker:'H'});assert.equal(payQuote(f,helper,date,'2026-01-15').earned,700000);
post('payrun',{date:'2026-01-26',worker:'H',end:'2026-01-15',confirmed:'700000'});
post('grade',{date,q,tube:'0.01',low:'5',name:'Test'});
post('opening',{date,q,unit,company,kg:'50',value:'5000'});
post('adjust',{date,q,unit,kg:'0.5',note:'Loss',bucket:'raw'});
post('issue',{date,q,unit,kg:'25'});
post('materials',{date,unit,name:'Box',qty:'10',value:'200',flow:'in'});
post('materials',{date,unit,name:'Box',qty:'11',value:'0',flow:'out'},'shortStock');
post('electric',{date,unit,kwh:'1000',month:'2026-01',due:'2026-02-02',share:'35',value:'10000'});
post('expense',{date,unit,value:'1000',note:'Transport'});
const summary=processing(f,unit,date,'2026-01-31');
assert.equal(summary.cost,1170000);assert.equal(summary.per,null);
assert.equal(books(f).slot(unit,q).raw,24500);
post('finishYear',{year:'2025',note:'Done'});
post('issue',{date,q,unit,kg:'1'},'yearLock');
post('reopenYear',{year:'2025',note:'Correct'});
post('issue',{date,q,unit,kg:'1'});
assert.equal(books(f).slot(unit,q).wip,26000);
f.ledger.push({kind:'pack',series:'2025-12',unit,q,serial:'U01-Q1-M01-2512-0001',date,g:1000,value:10000});
assert.equal(seriesOf(f),'2025-12');
post('resetSeries');assert.equal(seriesOf(f),staffToday().slice(0,7));post('resetSeries',{},'conflict');
post('sale',{date,serial:'U01-Q1-M01-2512-0001',company,name:'Customer',value:'200'});
assert.equal(books(f).slot(unit,q).finished,0);
assert.equal(codeWidths.length,107);
const escapeText=s=>s;
const xml=barcode('AB');
assert.equal((xml.match(/<rect /g)||[]).length,16);
assert(xml.includes('viewBox="0 0 81 58"'));
console.log('PASS engineer, helper absence, costing, loss, materials, closing, reset, sale and barcode structure');
`,ctx)
