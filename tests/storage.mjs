import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,readFileSync,writeFileSync,readdirSync,rmSync,mkdirSync,copyFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomBytes,createCipheriv,pbkdf2Sync} from 'node:crypto';

const root=mkdtempSync(join(tmpdir(),'yarnos-migration-'));
const archives=join(root,'backups'),mirror=join(root,'mirror');
Object.assign(process.env,{YARNOS_DATA:root,YARNOS_BACKUPS:archives,YARNOS_BACKUP_MIRROR_DIR:mirror,
 YARNOS_BACKUP_KEEP_DAILY:'2',YARNOS_BACKUP_KEEP_MONTHLY:'2'});
const file=join(root,'mill.sqlite');
const motor={tpm:800,state:'active',quality:'Q1',direction:'S'};
const original={custom:{schema:'old',flags:[1,2]},users:[{login:'test',unit:null,role:'owner',enabled:true,salt:'x',proof:'example'}],
 devices:[{id:'d',client:'c',login:'test',state:'approved'}],logs:[{actor:'test',action:'print',at:'2026-01-01'},{}],
 factory:{companies:['Company'],units:[{code:'U01',name:'कंपनी'}],machines:[{unit:'U01',number:1,revision:3,A:motor,B:{...motor,tpm:''}}],
 workforce:{version:3,people:[{id:'W1',name:'राम',history:[{id:'W1',role:'worker',date:'2026-01-01',amount:1234.56}]}],
 events:[{motor:'U01-M01-A',base:'W1',date:'2026-01-01'}]},
 ledger:[{id:'E1',op:'one',kind:'grade',q:'Q1',tube:20,low:0},{id:'E2',op:'two',kind:'pack',gross:16000,tare:700,g:15000,wage:3750,
 q:'Q1',unit:'U01',serial:'C1',extraField:{x:'unchanged'}},{id:'E3',op:'three',kind:'futureKind',notes:[1,null]}]}};
function legacy(path,data){
 const db=new DatabaseSync(path);
 db.exec('CREATE TABLE workspace(id INTEGER PRIMARY KEY,revision INTEGER NOT NULL,body TEXT NOT NULL)');
 db.prepare('INSERT INTO workspace VALUES(1,?,?)').run(9,JSON.stringify(data));db.close();
}
legacy(file,original);
const store=await import('../server/store.mjs');
after(()=>{store.close();rmSync(root,{force:true,recursive:true})});
function readCopy(path){
 const db=new DatabaseSync(path,{readOnly:true});
 try{return JSON.parse(db.prepare('SELECT body FROM workspace').get().body)}finally{db.close()}
}
function decryptTrial(file,key,folder,pass=''){
 const env={...process.env,YARNOS_DATA:join(root,folder),YARNOS_IMPORT_PASSWORD:pass};
 execFileSync(process.execPath,['server/start.mjs','restore',file,key],{env,stdio:'pipe'});
 const text=execFileSync(process.execPath,['--input-type=module','-e',"import {read} from './server/store.mjs';console.log(JSON.stringify(read().data))"],{env});
 assert.deepEqual(JSON.parse(text),original);
}
test('migration preserves every field, revision, original backup and WAL',()=>{
 assert.deepEqual(store.read(),{revision:9,data:original});
 assert.deepEqual(readCopy(file+'.v30.bak'),original);
 const db=new DatabaseSync(file,{readOnly:true});
 assert.equal(db.prepare('PRAGMA journal_mode').get().journal_mode,'wal');
 assert.equal(db.prepare("SELECT count(*) n FROM sqlite_master WHERE name='workspace'").get().n,0);
 assert.equal(db.prepare('SELECT sum(wage) n FROM cartons').get().n,3750);
 assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[]);db.close();
});
test('duplicate serial and stale revision roll back without activity or ledger residue',()=>{
 const data=store.draft(original);
 data.factory.ledger.push({...data.factory.ledger[1],id:'E4',op:'four'});
 data.logs.unshift({action:'duplicate'});
 assert.throws(()=>store.save(data,9),/UNIQUE/);
 assert.throws(()=>store.save(original,8),/Concurrent/);
 const db=new DatabaseSync(file,{readOnly:true});
 assert.equal(db.prepare('SELECT count(*) n FROM operations').get().n,3);
 assert.equal(db.prepare('SELECT count(*) n FROM activity_log').get().n,2);db.close();
});
test('retention preserves distinct IST days and months, corrupt files and identical mirror',()=>{
 store.backup();
 const filename=readdirSync(archives)[0];
 assert.deepEqual(readFileSync(join(archives,filename)),readFileSync(join(mirror,filename)));
 for(const day of ['01-15','01-30','02-01','02-02','02-03'])copyFileSync(join(archives,filename),join(archives,'YarnOS-2022-'+day+'T00-00-00.000Z.yos'));
 const bad='YarnOS-2024-01-01T00-00-00.000Z.yos';
 writeFileSync(join(archives,bad),'damaged');
 store.prune(join(archives,filename),readFileSync(join(root,'recovery.key')));
 assert.deepEqual(readdirSync(archives).sort(),['YarnOS-2022-02-03T00-00-00.000Z.yos',bad,filename].sort());
 decryptTrial(join(mirror,filename),join(root,'recovery.key'),'current');
 assert.throws(()=>decryptTrial(join(mirror,filename),join(root,'recovery.key'),'current'));
});
test('3.0 archive, browser export, bad key and damaged archive',()=>{
 const salt=randomBytes(16),pass='test-secret-long',key=pbkdf2Sync(pass,salt,600000,32,'sha256');
 const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key,iv);
 const encrypted=Buffer.concat([iv,cipher.update(JSON.stringify(original)),cipher.final(),cipher.getAuthTag()]);
 const path=join(root,'old.yos'),keyPath=join(root,'old.key');
 writeFileSync(path,encrypted);writeFileSync(keyPath,key);
 decryptTrial(path,keyPath,'old');
 assert.throws(()=>decryptTrial(path,join(root,'recovery.key'),'wrong'));
 encrypted[30]^=1;writeFileSync(path,encrypted);
 assert.throws(()=>decryptTrial(path,keyPath,'bad'));
 encrypted[30]^=1;
 writeFileSync(path+'.json',JSON.stringify({salt:salt.toString('base64'),payload:encrypted.toString('base64')}));
 decryptTrial(path+'.json','','browser',pass);
});
test('malformed migration preserves the original workspace',()=>{
 const dir=join(root,'malformed');mkdirSync(dir);
 const path=join(dir,'mill.sqlite'),bad=structuredClone(original);
 bad.factory.ledger.push(bad.factory.ledger[0]);legacy(path,bad);
 assert.throws(()=>execFileSync(process.execPath,['server/start.mjs','backup'],{env:{...process.env,YARNOS_DATA:dir},stdio:'pipe'}));
 assert.deepEqual(readCopy(path),bad);assert.deepEqual(readCopy(path+'.v30.bak'),bad);
});
test('a corrupted latest file never suppresses backups and a disconnected mirror catches up',()=>{
 const at=store.lastCopy();
 assert(at);
 const name='YarnOS-'+at.replaceAll(':','-')+'.yos';
 const target=join(mirror,name);
 rmSync(target);store.retryMirror();
 assert.deepEqual(readFileSync(target),readFileSync(join(archives,name)));
 writeFileSync(join(archives,name),'invalid');
 assert.notEqual(store.lastCopy(),at);
 assert.equal(store.lastCopy(),'2022-02-03T00:00:00.000Z');
});
