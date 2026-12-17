import {DatabaseSync} from 'node:sqlite';
import {readFileSync,writeFileSync,existsSync,mkdirSync,renameSync,readdirSync,unlinkSync,copyFileSync,statSync,constants} from 'node:fs';
import {resolve,join} from 'node:path';
import {homedir} from 'node:os';
import {randomBytes,createCipheriv,createDecipheriv,pbkdf2Sync} from 'node:crypto';
import {isDeepStrictEqual} from 'node:util';
import {columns,events,initialize,destination} from './schema.mjs';

export const home=resolve(process.env.YARNOS_DATA||join(homedir(),'YarnOS-data'));
const copies=resolve(process.env.YARNOS_BACKUPS||join(home,'backups'));
mkdirSync(home,{recursive:true,mode:0o700});
const path=join(home,'mill.sqlite');
const db=new DatabaseSync(path);
db.exec('PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON;');
const statements=new Map();
function sql(source){
 if(!statements.has(source))statements.set(source,db.prepare(source));
 return statements.get(source);
}
function transaction(fn){
 db.exec('BEGIN IMMEDIATE');
 try{const result=fn();db.exec('COMMIT');return result}
 catch(err){db.exec('ROLLBACK');throw err}
}
const get=k=>sql('SELECT value FROM meta WHERE key=?').get(k)?.value;
const put=(k,v)=>sql('INSERT INTO meta VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').run(k,String(v));
const revision=()=>Number(get('revision')||0);
function upsert(table,pos,item){
 const fields=columns[table],extra={...item};
 const values=fields.map(k=>{
   const v=extra[k];
   if(v!=null)delete extra[k];
   return v??null;
 });
 const keys=['extra',...fields].map(k=>'"'+k+'"');
 sql(`INSERT INTO ${table}(pos,${keys}) VALUES(?,${keys.map(()=>'?')})
 ON CONFLICT(pos) DO UPDATE SET ${keys.map(k=>k+'=excluded.'+k)}`).run(pos,JSON.stringify(extra),...values);
}
function rows(table,reverse=false){
 return sql('SELECT * FROM '+table+' ORDER BY pos '+(reverse?'DESC':'ASC')).all().map(({pos,extra,...row})=>{
   const item=JSON.parse(extra);
   for(const [k,v] of Object.entries(row))if(v!==null&&columns[table].includes(k))item[k]=v;
   return {pos,item};
 });
}
const list=(table,reverse)=>rows(table,reverse).map(r=>r.item);
function assemble(){
 const data=JSON.parse(get('layout'));
 data.users=list('accounts');data.devices=list('devices');data.logs=list('activity_log',true);
 const f=data.factory;
 if(!f)return data;
 f.units=list('units');f.companies=list('companies').map(r=>r.name);f.machines=list('machines');
 for(const {machine,side,...motor} of list('motors'))f.machines[machine][side]=motor;
 if(f.workforce){
   const w=f.workforce;
   w.people=list('workers');w.events=list('assignments');
   const map=new Map(w.people.map(p=>[p.id,p.history=[]]));
   for(const {worker,...h} of list('worker_history'))map.get(worker).push(h);
 }
 if(f.ledger){
   for(const table of Object.keys(events))for(const {pos,item} of rows(table))f.ledger[pos]=item;
   if(f.ledger.length!==sql('SELECT count(*) n FROM operations').get().n)throw Error('Incomplete ledger');
 }
 return data;
}
function masters(data,previous){
 const {users,devices,logs,factory,...layout}=data;
 function sync(table,next,old=[]){
   next.forEach((item,i)=>{if(!old[i]||JSON.stringify(item)!==JSON.stringify(old[i]))upsert(table,i,item)});
 }
 sync('accounts',users,previous?.users);
 sync('devices',devices,previous?.devices);
 if(factory){
   const {units,companies,machines,workforce,ledger,...other}=factory,prior=previous?.factory;
   const f=layout.factory=other;
   if(ledger)f.ledger=[];
   sync('units',units,prior?.units);
   const names=a=>a?.map(name=>({name}));
   sync('companies',names(companies),names(prior?.companies));
   const parents=a=>a?.map(({A,B,...m})=>m);
   const motors=a=>a?.flatMap((m,machine)=>['A','B'].map(side=>({...m[side],machine,side})));
   sync('machines',parents(machines),parents(prior?.machines));
   sync('motors',motors(machines),motors(prior?.machines));
   if(workforce){
     const {people,events,...rest}=workforce;
     f.workforce=rest;
     const staff=a=>a?.map(({history,...p})=>p);
     const history=a=>a?.flatMap(p=>p.history.map(h=>({...h,worker:p.id})));
     sync('workers',staff(people),staff(prior?.workforce?.people));
     sync('worker_history',history(people),history(prior?.workforce?.people));
     sync('assignments',events,prior?.workforce?.events);
   }
 }
 const encoded=JSON.stringify(layout);
 if(get('layout')!==encoded)put('layout',encoded);
}
function append(item,pos){
 sql('INSERT INTO operations VALUES(?,?,?,?)').run(pos,item.id,item.op,item.kind);
 upsert(destination(item.kind),pos,item);
}
function populate(data,rev){
 masters(data);
 data.logs.slice().reverse().forEach((r,i)=>upsert('activity_log',i,r));
 data.factory?.ledger?.forEach(append);
 put('revision',rev);put('schema',31);
 if(!isDeepStrictEqual(assemble(),data))throw Error('Migration round-trip mismatch');
}
const legacy=sql("SELECT 1 FROM sqlite_master WHERE type='table' AND name='workspace'").get();
if(legacy){
 const dest=path+'.v30.bak';
 // SQLite VACUUM INTO includes committed WAL pages. Never replace an earlier recovery file.
 if(!existsSync(dest))db.prepare('VACUUM INTO ?').run(dest);
 transaction(()=>{
   const before=db.prepare('SELECT * FROM workspace WHERE id=1').get();
   const copy=new DatabaseSync(dest,{readOnly:true});
   try{
     if(copy.prepare('PRAGMA integrity_check').get().integrity_check!=='ok'||
       before?.body!==copy.prepare('SELECT body FROM workspace WHERE id=1').get()?.body)throw Error('Check migration backup before retry');
   }finally{copy.close()}
   initialize(db);
   if(before)populate(JSON.parse(before.body),before.revision);
   db.exec('DROP TABLE workspace');
 });
}
db.exec('PRAGMA journal_mode=WAL; PRAGMA synchronous=NORMAL;');
initialize(db);
let cached;
export function read(){
 const rev=revision();
 if(cached?.revision===rev)return cached;
 return transaction(()=>cached={revision:revision(),data:revision()?assemble():null});
}
// The browser rules only append ledger events and prepend audit rows.
// Copy the mutable masters and array spines, sharing immutable history between requests.
export function draft(data){
 if(!data)return {users:[],devices:[],logs:[]};
 const {logs,factory,...top}=data;
 const result={...structuredClone(top),logs:logs.slice()};
 if(factory){
   const {ledger,...rest}=factory;
   result.factory=structuredClone(rest);
   if(ledger)result.factory.ledger=ledger.slice();
 }
 return result;
}
export function save(data,rev){
 const previous=read().data;
 transaction(()=>{
   if(revision()!==rev)throw Error('Concurrent edit');
   if(!previous)populate(JSON.parse(JSON.stringify(data)),1);
   else{
     masters(data,previous);
     sql(`UPDATE devices SET sync_hash=NULL,sync_until=NULL WHERE sync_hash IS NOT NULL AND
       (state!='approved' OR login IN (SELECT login FROM accounts WHERE json_extract(extra,'$.enabled')!=1))`).run();
     const a=data.factory.ledger||[];
     for(let i=previous.factory?.ledger?.length||0;i<a.length;i++)append(a[i],i);
     for(let i=data.logs.length-previous.logs.length-1;i>=0;i--)upsert('activity_log',data.logs.length-1-i,data.logs[i]);
     put('revision',rev+1);
   }
 });
 cached={revision:rev+1,data};
}
const keyfile=join(home,'recovery.key');
function openCopy(buffer,key){return openRaw(buffer,key).toString()}
function openRaw(buffer,key){
 const iv=buffer.subarray(0,12),tag=buffer.subarray(-16);
 const dec=createDecipheriv('aes-256-gcm',key,iv);dec.setAuthTag(tag);
 return Buffer.concat([dec.update(buffer.subarray(12,-16)),dec.final()]);
}
export function backup(){
 const {data}=read();if(!data)return null;
 const body=JSON.stringify({format:'YarnOS31',data});
 mkdirSync(copies,{recursive:true,mode:0o700});
 if(!existsSync(keyfile))writeFileSync(keyfile,randomBytes(32),{mode:0o600,flag:'wx'});
 const key=readFileSync(keyfile),iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key,iv);
 const output=Buffer.concat([iv,cipher.update(body,'utf8'),cipher.final(),cipher.getAuthTag()]);
 const now=new Date().toISOString(),dest=join(copies,'YarnOS-'+now.replaceAll(':','-')+'.yos');
 writeFileSync(dest+'.tmp',output,{mode:0o600});
 if(openCopy(readFileSync(dest+'.tmp'),key)!==body)throw Error('Copy verification failed');
 renameSync(dest+'.tmp',dest);
 const mirror=process.env.YARNOS_BACKUP_MIRROR_DIR;
 if(mirror&&resolve(mirror)!==copies){
   mkdirSync(mirror,{recursive:true,mode:0o700});
   const target=join(mirror,dest.slice(copies.length+1));
   copyFileSync(dest,target+'.tmp',constants.COPYFILE_EXCL);
   if(!readFileSync(target+'.tmp').equals(output))throw Error('Mirror copy failed');
   renameSync(target+'.tmp',target);
 }
 prune(dest,key);
 return now;
}
const verified=new Map();
function validArchive(file,key){
 try{
   const info=statSync(file,{bigint:true});
   const stamp=[info.ino,info.ctimeNs,info.mtimeNs,info.size].join(':');
   const prev=verified.get(file);
   if(prev?.stamp===stamp&&prev.key.equals(key))return true;
   const parsed=JSON.parse(openCopy(readFileSync(file),key));
   const data=parsed.format==='YarnOS31'?parsed.data:parsed;
   if(!data.factory||!Array.isArray(data.users)||!Array.isArray(data.logs))return false;
   verified.set(file,{stamp,key});return true;
 }catch{return false}
}
export function lastCopy(){
 try{
   const key=readFileSync(keyfile);
   for(const name of readdirSync(copies).filter(n=>archivePattern.test(n)).sort().reverse()){
     const at=name.slice(7,-4).replace(/T(..)-(..)-(..)/,'T$1:$2:$3');
     if(Date.parse(at)<=Date.now()&&validArchive(join(copies,name),key))return at;
   }
 }catch{/* No verified backup for this workspace yet. */}
 return null;
}
// A temporarily disconnected mirror must not suppress another attempt until tomorrow.
export function retryMirror(){
 const mirror=process.env.YARNOS_BACKUP_MIRROR_DIR;
 if(!mirror||resolve(mirror)===copies)return;
 const at=lastCopy();
 if(!at)return;
 const name='YarnOS-'+at.replaceAll(':','-')+'.yos';
 const file=join(copies,name),target=join(mirror,name);
 if(validArchive(target,readFileSync(keyfile)))return;
 if(existsSync(target))throw Error('Invalid mirror archive. Preserve it and verify the drive.');
 mkdirSync(mirror,{recursive:true,mode:0o700});
 const temp=target+'.'+randomBytes(6).toString('hex')+'.tmp';
 copyFileSync(file,temp,constants.COPYFILE_EXCL);
 if(!readFileSync(temp).equals(readFileSync(file)))throw Error('Mirror verification failed');
 renameSync(temp,target);
}
export function latestBytes(){
 const date=lastCopy();
 if(!date)throw Error('No verified backup');
 return {date,bytes:readFileSync(join(copies,'YarnOS-'+date.replaceAll(':','-')+'.yos'))};
}
export function restore(file,keyPath){
 if(read().data)throw Error('Restore into an empty YARNOS_DATA folder. Existing records were not changed.');
 let body;
 if(file.toLowerCase().endsWith('.yos'))body=openCopy(readFileSync(file),readFileSync(keyPath||keyfile));
 else{
   const env=JSON.parse(readFileSync(file,'utf8'));
   const key=pbkdf2Sync(process.env.YARNOS_IMPORT_PASSWORD||'',Buffer.from(env.salt,'base64'),600000,32,'sha256');
   const archiveKey=env.format==='YarnOS32'?openRaw(Buffer.from(env.wrapped,'base64'),key):key;
   body=openCopy(Buffer.from(env.payload,'base64'),archiveKey);
 }
 const parsed=JSON.parse(body);
 const data=parsed.format==='YarnOS31'?parsed.data:parsed;
 if(!data.factory?.units?.length||!data.users?.some(u=>u.role==='owner')||!Array.isArray(data.logs))throw Error('Not a YarnOS backup');
 save(data,0);
}
const archivePattern=/^YarnOS-\d{4}-\d\d-\d\dT\d\d-\d\d-\d\d\.\d{3}Z\.yos$/;
function keep(name,fallback){
 const n=process.env[name]??String(fallback);
 if(!/^\d{1,5}$/.test(n))throw Error('Invalid '+name);
 return Number(n);
}
export function prune(latest,key){
 const daily=keep('YARNOS_BACKUP_KEEP_DAILY',30),monthly=keep('YARNOS_BACKUP_KEEP_MONTHLY',12);
 const days=new Set(),months=new Set();
 for(const name of readdirSync(copies).filter(n=>archivePattern.test(n)).sort().reverse()){
   const file=join(copies,name);
   const time=Date.parse(name.slice(7,-4).replace(/T(..)-(..)-(..)/,'T$1:$2:$3'));
   if(!Number.isFinite(time))continue;
   // Only count verified files belonging to this recovery key.
   if(!validArchive(file,key))continue;
   const day=new Date(time+19800000).toISOString().slice(0,10),month=day.slice(0,7);
   const protect=days.size<daily&&!days.has(day)||months.size<monthly&&!months.has(month);
   days.add(day);months.add(month);
   if(!protect&&file!==latest){unlinkSync(file);verified.delete(file)}
 }
}

// Server-only digests are excluded from view models and portable backups.
if(!db.prepare("SELECT 1 FROM pragma_table_info('devices') WHERE name='sync_hash'").get()){
 transaction(()=>{
   db.exec('ALTER TABLE devices ADD COLUMN sync_hash TEXT; ALTER TABLE devices ADD COLUMN sync_until INTEGER');
 });
}
export function registerSync(id,hash,until){
 sql("UPDATE devices SET sync_hash=?,sync_until=? WHERE id=? AND state='approved'").run(hash,until,id);
}
export function authorizeSync(client,login,hash){
 return sql(`SELECT d.id FROM devices d JOIN accounts a ON a.login=d.login
   WHERE d.client=? AND d.login=? AND d.state='approved' AND d.sync_hash=? AND d.sync_until>?
   AND a.role IN ('worker','helper') AND json_extract(a.extra,'$.enabled')=1`).get(client,login,hash,Date.now())?.id;
}
export function close(){db.close()}
