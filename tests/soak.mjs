// Run an actual long-lived helper session. Isolated test database and local HTTP only.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn,execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {mkdtempSync,readFileSync,readdirSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {once} from 'node:events';
import {DatabaseSync} from 'node:sqlite';
import {randomUUID} from 'node:crypto';
import {setTimeout as delay} from 'node:timers/promises';
import {performance} from 'node:perf_hooks';
const duration=Number(process.env.YARNOS_SOAK_SECONDS||2);
test('sustained packing, session expiry, replay, backups and durable receipts',async()=>{
 const root=mkdtempSync(join(tmpdir(),'yos-soak-')),port=20000+Math.floor(Math.random()*20000);
 const env={...process.env,YARNOS_DATA:root,YARNOS_PORT:String(port),YARNOS_BACKUPS:join(root,'backups'),
   YARNOS_HOST:'127.0.0.1',YARNOS_CERT:'',YARNOS_KEY:'',YARNOS_ALERT_WEBHOOK_URL:'',YARNOS_BACKUP_MIRROR_DIR:''};
 const address='http://127.0.0.1:'+port;
 // Count live VM contexts inside the child without touching the production service.
 const probe="import {getHeapStatistics as stats} from 'node:v8';setInterval(()=>process.send({contexts:stats().number_of_native_contexts,heap:stats().used_heap_size}),500).unref()";
 const child=spawn(process.execPath,['--import','data:text/javascript,'+encodeURIComponent(probe),'server/start.mjs'],{env,stdio:['ignore','pipe','inherit','ipc']});
 let contexts=0,peakHeap=0;
 child.on('message',v=>{contexts=Math.max(contexts,v.contexts);peakHeap=Math.max(peakHeap,v.heap)});
 function client(as){
   let cookie='',client=randomUUID();
   return async(action,args={},expected=action,silent=false)=>{
     const r=await fetch(address+'/access'+(silent?'/sync':''),{method:'POST',headers:{Origin:address,'Content-Type':'application/json','X-YarnOS':'1',Cookie:cookie},
       body:JSON.stringify({action,client,as,language:'en',op:randomUUID(),...args})});
     const cookies=r.headers.getSetCookie();
     if(cookies.length)cookie=cookies.map(v=>v.split(';')[0]).join('; ');
     const data=await r.json();
     if(expected==='view')assert.equal(data.me?.login,as);
     else assert.equal(data.result,expected,action+' '+data.result);
     return data;
   }
 }
 let db;
 try{
   await once(child.stdout,'data');
   const own=client('owner'),staff=client('helper'),password=randomUUID();
   const unit='U01',q='Q1',date='2026-01-01',company='A',mid='U01-M01';
   const user={login:'owner',password,label:'PC'};
   await own('setup',{...user,setup:readFileSync(join(root,'setup.txt'),'utf8')});
   await own('add',{login:'helper',password,role:'helper',unit});
   await own('addCompany',{name:company});
   await own('grade',{date,q,tube:'0.02',low:'1',name:'Test'});
   await own('addMachines',{unit,start:'1',count:'12',spindles:'400',created:date});
   await own('saveMachine',{target:mid,revision:'1',spindles:'400',Aquality:q,Atpm:'800',Adirection:'S',Astate:'active',Bquality:q,Btpm:'800',Bdirection:'S',Bstate:'active'});
   await own('staffSave',{version:'0',unit,fullName:'Test',role:'worker',colour:'Red',pay:'staffKg',status:'staffActive',date});
   await own('staffAssign',{version:'1',id:'W0001',mode:'staffRegular',motor:mid+'-A',date});
   await own('rate',{date,q,tpm:'800',direction:'S',rate:'3.25'});
   await own('opening',{date,unit,q,company,kg:'900000',value:'90000000'});
   await own('issue',{date,unit,q,kg:'900000'});
   await staff('login',{login:'helper',password,label:'Tablet'});
   const profile=await staff('view'),station=profile.entry.pool[0].key;
   const start=Date.now(),times=[];
   let verifiedExpiry=false,last=0,i=0;
   db=new DatabaseSync(join(root,'mill.sqlite'),{readOnly:true});
   function verify(handle){
     const {n,g,wage,serials}=handle.prepare('SELECT count(*) n,sum(g) g,sum(wage) wage,count(DISTINCT serial) serials FROM cartons').get();
     assert.equal(n,i);assert.equal(serials,i);assert.equal(g,i*15000);assert.equal(wage,i*4875);
     assert.equal(handle.prepare('PRAGMA quick_check').get().quick_check,'ok');
     assert.equal(handle.prepare('PRAGMA foreign_key_check').all().length,0);
   }
   do{
     const age=(Date.now()-start)/1000;
     if(age>1801&&!verifiedExpiry){await staff('view',{},'expired');verifiedExpiry=true}
     const row={station,date,op:randomUUID(),gross:'16',cones:'15',tare:'0.7'};
     const t=performance.now(),result=await staff('pack',row,'pack',true);
     times.push(performance.now()-t);i++;
     assert.equal(result.receipt.g,15000);
     if(i%17===1)assert.deepEqual((await staff('pack',row,'pack',true)).receipt,result.receipt);
     if(i%41===1)await staff('pack',{...row,op:randomUUID(),gross:'0.5'},'badNet',true);
     if(age-last>=300){
       verify(db);last=age;
       const r=execFileSync(process.execPath,['server/start.mjs','backup'],{env,encoding:'utf8'});
       console.log(JSON.stringify({count:i,elapsed:age,verifiedExpiry,contexts,peakHeap,backup:r.trim()}));
     }
     await delay(duration>5?290:20);
   }while(Date.now()-start<duration*1000);
   if(duration>1803)assert(verifiedExpiry);
   verify(db);
   assert(contexts>0&&contexts<10,'VM context leak: '+contexts);
   await own('login',user);
   await own('revoke',{target:profile.me.device});
   await staff('pack',{date,station,gross:'16',tare:'0.7',cones:'15'},'expired',true);
   await own('backupNow');
   const file=readdirSync(env.YARNOS_BACKUPS).sort().at(-1);
   const restored=join(root,'restore');
   execFileSync(process.execPath,['server/start.mjs','restore',join(env.YARNOS_BACKUPS,file),join(root,'recovery.key')],{env:{...env,YARNOS_DATA:restored}});
   const copy=new DatabaseSync(join(restored,'mill.sqlite'),{readOnly:true});
   verify(copy);copy.close();
   times.sort((a,b)=>a-b);
   console.log(JSON.stringify({count:i,verifiedExpiry,contexts,peakHeap,seconds:(Date.now()-start)/1000,p50:times[Math.floor(i*.5)],p95:times[Math.floor(i*.95)],p99:times[Math.floor(i*.99)],max:times.at(-1)}));
 }finally{
   db?.close();child.kill();if(child.exitCode===null)await once(child,'exit');rmSync(root,{recursive:true,force:true});
 }
});
