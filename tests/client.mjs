import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import vm from 'node:vm';
import {webcrypto} from 'node:crypto';
const read=p=>readFileSync('web/public/'+p,'utf8');
const html=read('YarnOS.html');
const scripts=[...html.matchAll(/src="(assets\/js\/[^"]+)"/g)].map(m=>m[1]);
const storage={getItem(k){return this[k]||null},setItem(k,v){this[k]=v},removeItem(k){delete this[k]}};
const ctx=vm.createContext({assert,crypto:webcrypto,TextEncoder,TextDecoder,console,atob,btoa,window:{localStorage:storage},
 location:{protocol:'file:'},navigator:{},document:{getElementById(){return {}},body:{}},AbortSignal});
const run=s=>vm.runInContext(s,ctx);
for(const file of scripts.filter(n=>!n.endsWith('/app.js')))run(read(file));
test('service worker contains all local dependencies and never caches API requests',async()=>{
 const handled=[],sw=vm.createContext({self:{addEventListener:(k,cb)=>handled[k]=cb},URL,location:{origin:'https://unit.test'}});
 vm.runInContext(read('sw.js'),sw);
 const files=JSON.parse(vm.runInContext('JSON.stringify(files)',sw));
 assert.equal(files.length,new Set(files).size);
 assert.match(vm.runInContext('cacheName',sw),/^yarnos-release-50-/);
 for(const [,path] of html.matchAll(/(?:href|src)="([^"]+)"/g))assert(files.includes('/'+path),path);
 for(const path of files.filter(v=>v!=='/'))assert(read(path.slice(1)).length);
 for(const path of ['/api/events','/access','/access/sync'])handled.fetch({request:{method:'GET',url:'https://unit.test'+path},respondWith(){assert.fail('API cached')}});
 assert(scripts.indexOf('assets/js/queue.js')<scripts.indexOf('assets/js/sync.js'));
 assert.equal(scripts.at(-1),'assets/js/app.js');
});
test('translation keys have three languages and every literal UI lookup is registered',()=>{
 const dictionary=JSON.parse(run('JSON.stringify(words)'));
 const missing=new Set();
 for(const script of scripts){
   for(const [,key] of read(script).matchAll(/\b(?:t|say|jump|quickButton|panel|button|detail|formFor|F)\('([\w]+)'/g)){
     if(!dictionary[key])missing.add(key);
   }
 }
 for(const [key,values] of Object.entries(dictionary)){
   if(values.length!==3||values.some(v=>!v?.trim())||values[1]===values[0]||values[2]===values[0])missing.add(key);
 }
 console.log('Translation keys',Object.keys(dictionary).length);
 assert.deepEqual([...missing],[]);
});
test('positive scale readings require stability and valid units',()=>{
 run(`const feed=stabilizer();
 for(const line of ['US,GS,1 kg','-1 kg','0 kg','16.0022 kg','100mg','inf','15 kg 5 kg','1.5g','OL'])assert.equal(scaleGrams(line),null,line);
 assert.equal(feed('ST,GS,+16.000 kg'),null);
 assert.equal(feed('16000g'),null);assert.equal(feed('16 kg'),16000);
 assert.equal(feed('US,GS,16 kg'),null);assert.equal(feed('16 kg'),null);`);
});
test('multilingual pending warning, net weight, no dispatch barcode, first and repeat labels',()=>{
 run(`for(language of ['en','hi','mr']){
   const input={gross:'16',tare:'0.7',cones:'15',op:'local-id'};
   const slip=pendingSlip({input,station:{unit:'U01',mid:'M01',side:'A',workerName:'Rama',colour:'Red',spec:'Q01/800/S',tube:20},ts:0});
   for(const value of ['15.000','local-id','Rama','Q01','U01','M01','Red',t('pendingWarning')])assert(slip.includes(value));
   assert(!slip.includes('<svg'));
   const c={spec:'Q01/800/S',date:'2026-01-01',serial:'C1',cones:15,gross:16000,g:15000};
   assert(!sticker(c,0).includes(t('reprint')));
   for(const n of [1,2])assert(sticker(c,n).includes('(R'+n+')'));
 }`);
});
test('sealed offline upload works after UI lock and rejects tampering or another device',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'yos-envelope-'));
 process.env.YARNOS_DATA=dir;
 const {publicKey,openEnvelope}=await import('../server/envelope.mjs');
 ctx.publicKey=publicKey;
 try{
   const item=await run(`(async()=>{
     const disk=new Map();
     queued=async(method,arg)=>{if(method==='getAll')return [...disk.values()];if(method==='put')disk.set(arg.id,arg);else disk.delete(arg)};
     identity='helper';
     await unlockQueue(identity,'sample-password',publicKey);
     const input={as:identity,action:'pack',op:previewId(),client:clientId(),gross:'16.123',station:'private-test'};
     await enqueue({input,ts:Date.now()});lockQueue();
     assert.equal(pendingEntries().length,0);
     await unlockQueue(identity,'invalid',publicKey);assert.equal(lockedDrafts,1);assert.equal(pendingEntries().length,0);
     return {...disk.get(input.op),client:clientId()};
   })()`);
   assert(!JSON.stringify(item).includes('private-test'));
   assert.equal(openEnvelope(item).gross,'16.123');
   assert.throws(()=>openEnvelope({...item,client:'other'}));
   assert.throws(()=>openEnvelope({...item,id:'forged'}));
   assert.throws(()=>openEnvelope({...item,payload:'damaged'}));
 }finally{(await import('../server/store.mjs')).close();rmSync(dir,{recursive:true,force:true})}
});
test('shared motors, packing by date, voids, cover, weekly readings and filtered totals',()=>{
 run(`(()=>{
   resetOverview();
   const today='2026-12-17',date='2026-12-16',unit='U01',mid='U01-M01',q='Q1';
   const A={state:'active',quality:q},B={state:'active',quality:'Q2'};
   const f=initialFactory();
   f.machines=[{unit,number:1,A,B}];
   f.workforce={people:[{id:1},{id:2}],events:[{motor:mid+'-A',base:1},{motor:mid+'-B',base:1,cover:2}]};
   const pack={kind:'pack',date,unit,mid,side:'AB',q,g:1000,value:100,spec:'Q1/1400/Z'};
   const read={kind:'rpmCheck',date:'2026-12-10',mid,side:'A',rpm:9000};
   f.ledger=[{kind:'opening',date,unit,q,g:17000,value:1700},{kind:'issue',date,unit,q,g:14000,value:1400},
     {...pack,serial:'X'},{...pack,serial:'Y'},{...pack,serial:'Y',kind:'voidPack'},{...pack,date:today,serial:'Z'},
     read,{...read,date:'2026-12-09',rpm:8500},{...read,side:'B',date:'2026-12-11'}];
   const d=overviewData(f,today,date);
   assert.equal(d.g,1000);assert.equal(d.daily.length,1);assert.equal(d.mix.get(pack.spec),1000);
   assert(d.machines[0].shared);assert.equal(d.machines[0].g,1000);
   assert.equal(d.motors[0].reading.rpm,9000);assert(d.motors[0].due);assert(!d.motors[1].due);
   assert.equal(d.cover[0].days,3);assert(d.cover[0].low);
   flowQ='Q2';assert.equal(overviewData(f,today,date).g,0);
   flowUnit='U02';assert.equal(overviewData(f,today,date).machines.length,0);resetOverview();
 })()`)
});
test('rate amendment is scoped to unpaid cartons and preserves the next date',()=>{
 run(`(()=>{
 const f=initialFactory(),spec='CR82/1400/Z',q='CR82',unit='U01';
 const rate={kind:'rate',spec,q,id:'E1',date:'2026-10-01',rate:800};
 const cart={kind:'pack',date:'2026-10-05',id:'E2',unit,q,spec,serial:'1',g:18300,payG:8300,wage:6640,rate:800,value:1,worker:'W1'};
 f.ledger=[rate,cart,{...rate,id:'E3',date:'2026-10-16',rate:1000},{...cart,id:'E4',serial:'2',date:'2026-10-17',rate:1000,wage:8300}];
 const input={action:'rateEdit',date:rate.date,spec,ref:'E1',rate:'9',basis:'4',confirmed:'830',op:crypto.randomUUID(),note:'Original mistake'};
 const save=x=>postMill({factory:f},x,{login:'owner',role:'owner'},k=>({result:k})).result;
 assert.equal(save({...input,basis:'3'}),'rateRefresh');
 assert.equal(save({...input,confirmed:'0'}),'rateRefresh');
 assert.equal(save(input),'rateEdit');
 assert.equal(cart.wage,6640);assert.equal(livePacks(f)[0].wage,7470);
 assert.equal(livePacks(f)[1].wage,8300);
 assert.equal(rateAt(f,spec,'2026-10-05').rate,900);
 assert.equal(rateAt(f,spec,'2026-10-16').rate,1000);
 f.ledger.push({kind:'grade',q,name:'Crimp',tube:80});
 assert.equal(save({action:'rate',date:'2026-10-03',q,tpm:'1400',direction:'Z',rate:'9.50',op:crypto.randomUUID()}),'useRateEdit');
 })()`)
});
test('engineer dashboard matches three machines over two units and both October slips',()=>{
 run(`(()=>{
 const f=initialFactory(),h={date:'2026-10-01',joined:'2026-10-01',role:'staffEngineer',status:'staffActive',service:['U01','U02'],unit:'U01',id:'W1',name:'QA',pay:'staffFee',amountPaise:150000};
 const p={...h,history:[h]};f.workforce={people:[p],events:[]};
 f.machines=['U01','U01','U02'].map(unit=>({unit,created:h.date}));
 assert(engineerPanel(f).includes(cash(450000)));
 assert.equal(payQuote(f,p,h.date,'2026-10-15').earned+payQuote(f,p,'2026-10-16','2026-10-31').earned,450000);
 })()`)
});

test('5.0 capacity, cash limits, weekly stock planning and statistical packing checks',()=>{
 run(`{
 const f={units:[{code:'U01'}],ledger:[],machines:[],companies:['A']};
 const x={unit:'U01',q:'Q',date:'2026-11-13'};
 f.ledger.push({...x,kind:'buy',g:150000,value:1500000},{...x,kind:'issue',g:140000,value:1400000},
 {...x,kind:'policy5',lead:3,days:15,cash:105000,denier:82},{...x,kind:'quote',ref:'V',price:10000,gst:500});
 const p=plan5(f,'2026-11-14')[0];
 assert.equal(p.order,10000);assert.equal(p.gap,170000);assert(p.urgent);
 assert.equal(capacity5(9000,1000,82,200),47.232);
 assert.equal(capacity5(9000,2000,82,200),23.616);
 const band=weightBand(Array(5).fill({mid:'M',spec:'S',cones:15,gross:20000,tare:500}),'M','S');
 assert(band[0]<1300&&band[1]>1300&&band[1]<1700);
 }`);
});
