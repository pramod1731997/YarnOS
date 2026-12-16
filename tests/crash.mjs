import {test} from 'node:test';
import {spawn,execFileSync} from 'node:child_process';
import {once} from 'node:events';
import {mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {DatabaseSync} from 'node:sqlite';
import assert from 'node:assert/strict';

// Terminate an isolated test writer between SQL statements. Never use a factory path.
test('abrupt exit leaves the committed transaction and rolls back the unfinished one',async()=>{
 const root=mkdtempSync(join(tmpdir(),'yos-crash-'));
 const env={...process.env,YARNOS_DATA:root};
 const child=spawn(process.execPath,['--input-type=module','-e',`
   import {save,home} from './server/store.mjs';
   import {DatabaseSync} from 'node:sqlite';
   import {join} from 'node:path';
   save({users:[],devices:[],logs:[{actor:'owner',action:'committed'}],
     factory:{units:[{code:'U01',name:'Original'}],companies:[],machines:[]}},0);
   const db=new DatabaseSync(join(home,'mill.sqlite'));
   db.exec("BEGIN IMMEDIATE;UPDATE units SET name='Partial' WHERE code='U01'; DELETE FROM activity_log");
   process.send('dirty');
   setInterval(()=>{},1000);
 `],{env,stdio:['ignore','ignore','inherit','ipc']});
 try{
   const [ready]=await Promise.race([once(child,'message'),once(child,'exit')]);
   assert.equal(ready,'dirty');
   const exit=once(child,'exit');child.kill('SIGKILL');await exit;
   const snapshot=JSON.parse(execFileSync(process.execPath,['--input-type=module','-e',
     "import {read,close} from './server/store.mjs';console.log(JSON.stringify(read()));close()"],{env}));
   assert.equal(snapshot.revision,1);
   assert.equal(snapshot.data.factory.units[0].name,'Original');
   assert.equal(snapshot.data.logs[0].action,'committed');
   const db=new DatabaseSync(join(root,'mill.sqlite'),{readOnly:true});
   try{assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok')}finally{db.close()}
 }finally{
   if(child.exitCode===null&&child.signalCode===null)child.kill();
   rmSync(root,{recursive:true,force:true});
 }
});
