import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawn,spawnSync} from 'node:child_process';
import {createHash,randomUUID} from 'node:crypto';
import {once} from 'node:events';
import {DatabaseSync} from 'node:sqlite';

test('Encrypted PC pairing, role isolation, independent restore, replacement and revocation',async()=>{
 const home=mkdtempSync(join(tmpdir(),'yos-portable-'));
 const port=42000+Math.floor(Math.random()*8000),url='http://127.0.0.1:'+port;
 const env={...process.env,YARNOS_DATA:home,YARNOS_BACKUPS:home+'/copies',YARNOS_PORT:String(port),YARNOS_CERT:'',YARNOS_KEY:'',YARNOS_BACKUP_MIRROR_DIR:''};
 const node=process.execPath,server='server/start.mjs';
 const proc=spawn(node,[server],{env,stdio:['ignore','pipe','inherit']});
 const password=randomUUID(),pass=randomUUID();
 function client(login){
  let cookie='';
  return async(action,fields={},expect=action)=>{
   const r=await fetch(url+'/access',{method:'POST',headers:{Origin:url,cookie,'Content-Type':'application/json','X-YarnOS':'1'},
    body:JSON.stringify({action,login,as:login,client:login,label:'PC',language:'en',...fields})});
   if(r.headers.has('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0];
   const body=await r.json();if(expect!=='view')assert.equal(body.result,expect);return body;
  };
 }
 const owner=client('owner'),staff=client('staff');
 const pull=token=>fetch(url+'/api/pc-copy',{headers:{Authorization:'Bearer '+token}});
 try{
  await once(proc.stdout,'data');
  await owner('setup',{password,setup:readFileSync(home+'/setup.txt','utf8')});
  await owner('add',{login:'staff',role:'helper',unit:'U01',password});
  await staff('login',{password});
  await staff('pairPC',{password,pass},'denied');
  await staff('downloadVault',{password,pass},'denied');
  await owner('pairPC',{password:'incorrect-password',pass},'denied');
  await owner('pairPC',{password,pass:password},'checkPass');
  const {token,file}=await owner('pairPC',{password,pass});
  assert.equal(token.length,64);assert.equal(file.format,'YarnOS32');
  assert(!JSON.stringify(await owner('view')).includes(token));
  assert(!JSON.stringify(await staff('view')).includes('paired'));
  assert(!readFileSync(home+'/paired-pc.json','utf8').includes(token));
  assert.equal((await pull('0'.repeat(64))).status,403);
  await owner('addCompany',{name:'Needle and Yarn'});
  const {file:manual}=await owner('downloadVault',{password,pass});
  const r=await pull(token),body=await r.text();
  assert.equal(r.status,200);assert.equal(createHash('sha256').update(body).digest('hex'),r.headers.get('x-yarnos-sha256'));
  assert(!body.includes('Needle and Yarn'));assert(!body.includes(pass));
  assert.equal(JSON.parse(body).payload,manual.payload);
  const restore=(name,content,secret=pass)=>{
   const path=join(home,name+'.json');
   writeFileSync(path,content);
   return spawnSync(node,[server,'restore',path],{env:{...env,YARNOS_DATA:join(home,name),YARNOS_IMPORT_PASSWORD:secret},stdio:'ignore'}).status;
  };
  assert.equal(restore('manual',JSON.stringify(manual)),0);
  assert.equal(restore('scheduled',body),0);
  for(const name of ['scheduled','manual']){
    const db=new DatabaseSync(join(home,name,'mill.sqlite'),{readOnly:true});
    assert.equal(db.prepare('SELECT name FROM companies').get().name,'Needle and Yarn');
    assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok');db.close();
  }
  assert.notEqual(restore('wrong',body,'no'),0);
  const tampered=JSON.parse(body);tampered.payload='0000'+tampered.payload.slice(4);
  assert.notEqual(restore('damaged',JSON.stringify(tampered)),0);
  assert((await owner('view')).paired.lastFetched);
  const next=await owner('pairPC',{pass,password});
  assert.equal((await pull(token)).status,403);
  await owner('unpairPC',{password});
  assert.equal((await pull(next.token)).status,403);
 }finally{proc.kill();await once(proc,'exit');rmSync(home,{recursive:true,force:true})}
});
