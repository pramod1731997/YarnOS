import assert from 'node:assert/strict';
import {spawn,execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {mkdtempSync,readFileSync,readdirSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {once} from 'node:events';
import {createServer} from 'node:http';
import {randomUUID,randomBytes,publicEncrypt,createPublicKey,createCipheriv} from 'node:crypto';
function envelope(input,publicKey){
 const secret=randomBytes(32),iv=randomBytes(12);
 const cipher=createCipheriv('aes-256-gcm',secret,iv);
 cipher.setAAD(Buffer.from(input.op));
 const payload=Buffer.concat([iv,cipher.update(JSON.stringify({input})),cipher.final(),cipher.getAuthTag()]);
 const key=createPublicKey({key:publicKey,format:'jwk'});
 return {id:input.op,payload:payload.toString('base64'),wrapped:publicEncrypt({key,oaepHash:'sha256'},secret).toString('base64')};
}
const root=mkdtempSync(join(tmpdir(),'yos-test-')),port=20000+Math.floor(Math.random()*20000),address=(process.env.TEST_TLS?'https':'http')+'://127.0.0.1:'+port;
const deliveries=[];
const hook=createServer(async(req,res)=>{
 const chunks=[];for await(const c of req)chunks.push(c);
 deliveries.push(JSON.parse(Buffer.concat(chunks).toString()));res.end('ok');
});
hook.listen(0,'127.0.0.1');await once(hook,'listening');
const env={...process.env,YARNOS_ALERT_WEBHOOK_URL:'http://127.0.0.1:'+hook.address().port,YARNOS_TELEGRAM_CHAT_ID:'',YARNOS_BACKUP_MIRROR_DIR:'',YARNOS_DATA:root,YARNOS_PORT:String(port),YARNOS_BACKUPS:join(root,'backups'),YARNOS_HOST:'127.0.0.1',YARNOS_CERT:process.env.TEST_CERT||'',YARNOS_KEY:process.env.TEST_KEY||''};
const child=spawn(process.execPath,['server/start.mjs'],{env,stdio:['ignore','pipe','inherit']});
let count=0;
function client(as){
 let cookie='',client=randomUUID();
 const call=async(action,args={},expected=action,silent=false)=>{
 const r=await fetch(address+'/access'+(silent?'/sync':''),{method:'POST',headers:{Origin:address,'Content-Type':'application/json','X-YarnOS':'1',Cookie:silent?cookie.split('; ').filter(s=>s.startsWith('yos_sync_')).join('; '):cookie},
 body:JSON.stringify({action,client,as,language:'en',op:randomUUID(),...args})});
 const c=r.headers.getSetCookie();if(c.length)cookie=c.map(s=>s.split(';')[0]).join('; ');
 const data=await r.json();count++;
 if(expected!=='view')assert.equal(data.result,expected,action+' expected '+expected+' got '+data.result);
 else assert(data.me,JSON.stringify(data));return data;
 };
 call.events=async()=>{
   const response=await fetch(address+'/api/events',{headers:{Cookie:cookie},signal:AbortSignal.timeout(15000)});
   assert.equal(response.status,200);
   const reader=response.body.pipeThrough(new TextDecoderStream()).getReader();
   let buffer='';
   return async kind=>{
     if(!kind)return reader.cancel();
     while(!buffer.includes('"'+kind+'"')){
       const {done,value}=await reader.read();assert(!done);buffer+=value;
     }
     assert(!buffer.includes('password'));buffer='';
   };
 };
 call.client=client;
 return call;
}
try{
 await once(child.stdout,'data');
 const own=client('owner'),helper=client('helper'),pwd='test-credentials-123';
 const user={login:'owner',password:pwd};
 const setup=readFileSync(join(root,'setup.txt'),'utf8');
 const sw=await(await fetch(address+'/sw.js')).text();
 for(const path of JSON.parse(sw.match(/const files=(.*);/)[1]))assert.equal((await fetch(address+path)).status,200,path);
 await own('setup',{...user,setup:'bad'},'denied');await own('setup',{...user,setup});
 await own('alertTest',{},'alertSent');
 assert.equal(deliveries[0].code,'test');
 const observe=await own.events();
 await own('add',{login:'helper',password:pwd,role:'helper',unit:'U01'});
 await helper('login',{login:'helper',password:pwd});
 await helper('addCompany',{name:'Bad'},'denied');
 await helper('backupNow',{},'denied');
 const unit='U01',q='Q01',date='2026-10-01',company='Company A',mid='U01-M01';
 await own('addCompany',{name:company});await own('addCompany',{name:'Company B'});
 const grade=await own('grade',{date,q,tube:'0.020',low:'20',name:'Yarn'});
 await own('addMachines',{unit,start:'1',count:'3',spindles:'400',created:date});
 const rpm={mid,date,side:'A',rpm:'9200',checkedBy:'rpmEngineer',op:randomUUID()};
 await helper('rpmCheck',rpm,'denied');await own('rpmCheck',{...rpm,side:'AB'},'invalid');
 await own('rpmCheck',{...rpm,rpm:'0'},'invalid');await own('rpmCheck',rpm);await own('rpmCheck',rpm);
 assert.equal((await own('view')).factory.ledger.filter(e=>e.kind==='rpmCheck'&&e.rpm===9200).length,1);
 const machine={target:mid,revision:'1',spindles:'400',Aquality:q,Atpm:'800',Adirection:'S',Astate:'active',Bquality:q,Btpm:'800',Bdirection:'S',Bstate:'active'};
 await own('saveMachine',machine);
 const profile={unit,fullName:'Rama',role:'worker',colour:'Red',pay:'staffKg',amount:'0',status:'staffActive',date};
 let version=0;const staff=(args)=>own('staffSave',{version:String(version++),...args});
 await staff(profile);
 const worker='W0001';
 const assign=(side,mode,d=date)=>own('staffAssign',{version:String(version++),id:worker,mode,motor:mid+'-'+side,date:d});
 await assign('A','staffRegular');await assign('B','staffRegular');
 await own('rate',{date,q,tpm:'800',direction:'S',rate:'3.25'});
 const vendor=await own('vendor',{date,name:'Mill'});
 const invoice=await own('buy',{date,unit,q,ref:vendor.id,company,kg:'200',value:'20000',bill:'Inv1',due:'2026-11-01'});
 await own('payVendor',{date,ref:invoice.id,value:'5000'});
 await own('payVendor',{date,ref:invoice.id,value:'16000'},'overpaid');
 const m=await own('move',{date,unit,q,kg:'40',to:'U02'});
 await observe('transfer_updated');
 await own('receive',{date,kg:'20',ref:m.id});
 await own('receive',{date,kg:'25',ref:m.id},'shortStock');
 await own('issue',{date,unit,q,kg:'160'});
 await own('issue',{date,unit,q,kg:'10'},'shortStock');
 await observe();
 const station=(await helper('view')).entry.pool[0].key;
 const entry={date,gross:'16',tare:'0.7',cones:'15',station};
 const first=(await helper('pack',entry)).receipt;
 assert.equal(first.g,15000);
 const note='Fix setup error';
 const edit={basis:grade.id,ref:grade.id,code:'PTY82',tube:'0.080',low:'22',name:'Crimp',note};
 await helper('gradeEdit',edit,'denied');
 await own('gradeEdit',edit);
 await own('gradeEdit',edit,'stale');
 await helper('pack',entry,'checkMotor');
 const current=(await helper('view')).entry.pool[0];
 assert.equal(current.spec,'PTY82/800/S');
 await own('vendorEdit',{basis:vendor.id,ref:vendor.id,name:'Updated mill',note});
 await own('companyEdit',{basis:String((await own('view')).factory.ledger.length),ref:company,name:'Company C',note});
 const transfer=await own('heatMove',{date,unit,q:'PTY82',to:'U02',station:current.key,kg:'25'});
 const dest=client('dest');
 await own('add',{role:'helper',unit:'U02',login:'dest',password:pwd});
 await dest('login',{login:'dest',password:pwd});
 const pack={...entry,station:'heat:'+transfer.id,heat:transfer.id};
 await helper('pack',pack,'checkMotor');
 assert((await dest('view')).entry.pool.some(v=>v.key===pack.station));
 const second=(await dest('pack',pack)).receipt;
 assert.equal(second.g,14100);
 await dest('pack',pack,'shortStock');
 const f=(await own('view')).factory, cartons=f.ledger.filter(x=>x.kind==='pack');
 assert.equal(cartons.length,2);
 assert.equal(cartons[0].serial,first.serial);
 assert.equal(cartons[0].g,15000);
 assert.equal(cartons[1].worker,worker);
 assert.equal(cartons[1].unit,unit);
 assert.equal(cartons[1].packedAt,'U02');
 assert.notEqual(second.serial,first.serial);
 assert.equal(f.machines[0].A.quality,'PTY82');
 console.log('PASS',count,'API calls, edits, old labels, cross-unit packing, stale entries and stock limits');
}finally{hook.close();child.kill();await once(child,'exit');rmSync(root,{recursive:true,force:true})}
