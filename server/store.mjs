import {DatabaseSync} from 'node:sqlite';
import {readFileSync,writeFileSync,existsSync,mkdirSync,renameSync,readdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {homedir} from 'node:os';
import {randomBytes,createCipheriv,createDecipheriv,pbkdf2Sync} from 'node:crypto';
export const home=resolve(process.env.YARNOS_DATA||join(homedir(),'YarnOS-data'));
const copies=resolve(process.env.YARNOS_BACKUPS||join(home,'backups'));
mkdirSync(home,{recursive:true,mode:0o700});
const path=join(home,'mill.sqlite');
const db=new DatabaseSync(path);
db.exec('PRAGMA busy_timeout=5000; PRAGMA synchronous=FULL; CREATE TABLE IF NOT EXISTS workspace(id INTEGER PRIMARY KEY CHECK(id=1),revision INTEGER NOT NULL,body TEXT NOT NULL)');
export const read=()=>db.prepare('SELECT body,revision FROM workspace WHERE id=1').get()||{revision:0,body:null};
export function save(body,rev){
 const result=rev?db.prepare('UPDATE workspace SET body=?, revision=revision+1 WHERE id=1 AND revision=?').run(body,rev):db.prepare('INSERT OR IGNORE INTO workspace VALUES (1,1,?)').run(body);
 if(!result.changes)throw Error('Concurrent edit');
}
const keyfile=join(home,'recovery.key');
function openCopy(buffer,key){
 const iv=buffer.subarray(0,12),tag=buffer.subarray(-16);
 const dec=createDecipheriv('aes-256-gcm',key,iv);dec.setAuthTag(tag);
 return Buffer.concat([dec.update(buffer.subarray(12,-16)),dec.final()]).toString();
}
export function backup(){
 const {body}=read();if(!body)return null;
 mkdirSync(copies,{recursive:true,mode:0o700});
 if(!existsSync(keyfile))writeFileSync(keyfile,randomBytes(32),{mode:0o600,flag:'wx'});
 const key=readFileSync(keyfile),iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key,iv);
 const output=Buffer.concat([iv,cipher.update(body,'utf8'),cipher.final(),cipher.getAuthTag()]);
 const now=new Date().toISOString(),dest=join(copies,'YarnOS-'+now.replaceAll(':','-')+'.yos');
 writeFileSync(dest+'.tmp',output,{mode:0o600});
 if(openCopy(readFileSync(dest+'.tmp'),key)!==body)throw Error('Copy verification failed');
 renameSync(dest+'.tmp',dest);return now;
}
export function lastCopy(){
 try{
 const filename=readdirSync(copies).filter(n=>/^YarnOS-\d{4}-\d\d-\d\dT\d\d-\d\d-\d\d\.\d{3}Z\.yos$/.test(n)).sort().at(-1);
 return filename?filename.slice(7,-4).replace(/T(..)-(..)-(..)/,'T$1:$2:$3'):null;
 }catch{return null}
}
export function restore(file,keyPath){
 if(read().body)throw Error('Restore into an empty YARNOS_DATA folder. Existing records were not changed.');
 let body;
 if(file.endsWith('.yos'))body=openCopy(readFileSync(file),readFileSync(keyPath||keyfile));
 else{
   const env=JSON.parse(readFileSync(file,'utf8'));
   const key=pbkdf2Sync(process.env.YARNOS_IMPORT_PASSWORD||'',Buffer.from(env.salt,'base64'),600000,32,'sha256');
   body=openCopy(Buffer.from(env.payload,'base64'),key);
 }
 const data=JSON.parse(body);
 if(!data.factory?.units?.length||!data.users?.some(u=>u.role==='owner')||!Array.isArray(data.logs))throw Error('Not a YarnOS backup');
 save(body,0);
}
