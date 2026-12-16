import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {randomUUID} from 'node:crypto';
import {performance} from 'node:perf_hooks';

test('10,000 committed carton inserts and indexed unit reports',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'yos-load-'));
 process.env.YARNOS_DATA=dir;
 const {read,save,draft,close}=await import('../server/store.mjs');
 const db=new DatabaseSync(join(dir,'mill.sqlite'),{readOnly:true});
 try{
   const unit='U01',q='Q1',date='2026-11-01';
   const data={users:[],devices:[],logs:[],factory:{units:[{code:unit,name:'Factory'}],companies:[],machines:[],ledger:[
     {id:'E1',kind:'grade',op:randomUUID(),date,q,name:'Grade',tube:20,low:5000}
   ]}};
   save(data,0);
   const writes=[],queries=[];
   const query=db.prepare('SELECT count(*) n,sum(g) g,sum(wage) wages FROM cartons WHERE unit=? AND q=? AND date BETWEEN ? AND ?');
   for(let i=1;i<=10000;i++){
     const record={id:'E'+(i+1),kind:'pack',actor:'bench',op:randomUUID(),unit,q,date,at:new Date().toISOString(),
       mid:'U01-M01',side:'A',worker:'W1',spec:'Q1/800/S',serial:'U01-Q1-M01-2611-'+i,gross:16000,tare:700,
       cones:15,tube:20,g:15000,rate:125,wage:1875,value:400000,covered:0,payG:15000,series:'2026-11'};
     const a=performance.now();
     const state=read(),next=draft(state.data);
     next.factory.ledger.push(record);
     next.logs.unshift({at:record.at,action:'pack',target:record.serial,actor:record.actor});
     save(next,state.revision);
     writes.push(performance.now()-a);
     if(i%100===0){
       const b=performance.now();
       const r=query.get(unit,q,date,'2026-11-30');
       queries.push(performance.now()-b);
       assert.equal(r.n,i);assert.equal(r.g,i*15000);assert.equal(r.wages,i*1875);
     }
   }
   for(const [label,samples] of Object.entries({writes,queries})){
     samples.sort((a,b)=>a-b);
     const pct=n=>samples[Math.ceil(n*samples.length)-1];
     console.log(label,JSON.stringify({count:samples.length,p50:pct(.5),p95:pct(.95),p99:pct(.99),max:pct(1)}));
     assert.ok(pct(.99)<50);
   }
   assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok');
   assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[]);
 }finally{db.close();close();rmSync(dir,{recursive:true,force:true})}
});
