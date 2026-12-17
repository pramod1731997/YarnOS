// A paired machine can only fetch the most recent encrypted snapshot.
// Its bearer token cannot unlock an archive or authenticate to the application.
import {createHash,createCipheriv,randomBytes,timingSafeEqual,pbkdf2} from 'node:crypto';
import {promisify} from 'node:util';
import {join} from 'node:path';
import {readFileSync,writeFileSync,renameSync,existsSync,unlinkSync} from 'node:fs';
import {backup,home,latestBytes,save,draft,read} from './store.mjs';

const config=join(home,'paired-pc.json');
const derive=promisify(pbkdf2);
const hash=b=>createHash('sha256').update(b).digest('hex');
const key=()=>readFileSync(join(home,'recovery.key'));
function configuration(){
 if(!existsSync(config))return null;
 return JSON.parse(readFileSync(config,'utf8'));
}
function update(info){
 const temp=config+'.'+randomBytes(6).toString('hex')+'.tmp';
 writeFileSync(temp,JSON.stringify(info),{mode:0o600,flag:'wx'});
 renameSync(temp,config);
}
export function pairing(){
 const info=configuration();
 return info?{since:info.since,lastFetched:info.lastFetched||null}:null;
}
async function wrap(password){
 const secret=key(),salt=randomBytes(16),iv=randomBytes(12);
 const cipher=createCipheriv('aes-256-gcm',await derive(password,salt,600000,32,'sha256'),iv);
 const encrypted=Buffer.concat([iv,cipher.update(secret),cipher.final(),cipher.getAuthTag()]);
 return {salt:salt.toString('base64'),wrapped:encrypted.toString('base64')};
}
function packageCopy(envelope){
 const {date,bytes}=latestBytes();
 return {format:'YarnOS32',date,...envelope,payload:bytes.toString('base64')};
}
function audit(device,user,action){
 const {revision,data}=read(),db=draft(data);
 db.logs.unshift({at:new Date().toISOString(),actor:user.login,deviceId:device.id,device:device.label,action,target:'PC'});
 save(db,revision);
}
export async function portable(action,x,user,device){
 const denied={result:'denied'};
 if(user?.role!=='owner'||!user.enabled||device?.state!=='approved'||device.login!==user.login||!x.password)return denied;
 const proof=await derive(x.password,user.salt,600000,32,'sha256');
 const expected=Buffer.from(user.proof,'base64');
 if(expected.length!==proof.length||!timingSafeEqual(proof,expected))return denied;
 if(action==='unpairPC'){
   if(existsSync(config))unlinkSync(config);
   audit(device,user,action);return {result:action};
 }
 if(!x.pass||x.pass.length<12||x.pass.length>128||x.pass===x.password)return {result:'checkPass'};
 audit(device,user,action);
 backup();
 const envelope=await wrap(x.pass);
 const file=packageCopy(envelope);
 if(action==='downloadVault')return {result:action,file};
 const token=randomBytes(32).toString('hex');
 update({digest:hash(token),keyId:hash(key()),envelope,since:new Date().toISOString()});
 return {result:action,token,file};
}
export function sendCopy(req,res){
 const reject=()=>{res.writeHead(403);res.end()};
 res.setHeader('Cache-Control','no-store');
 const token=/^Bearer ([0-9a-f]{64})$/.exec(req.headers.authorization||'')?.[1];
 if(!token)return reject();
 const info=configuration();
 if(!info||!timingSafeEqual(Buffer.from(hash(token)),Buffer.from(info.digest))||hash(key())!==info.keyId)return reject();
 const bytes=Buffer.from(JSON.stringify(packageCopy(info.envelope)));
 res.writeHead(200,{'Content-Type':'application/octet-stream','Content-Length':bytes.length,
  'X-YarnOS-SHA256':hash(bytes),'Content-Disposition':'attachment; filename="YarnOS-backup.json"'});
 res.once('finish',()=>{
   try{
    const current=configuration();
    if(current?.digest===info.digest)update({...current,lastFetched:new Date().toISOString()});
   }catch{console.warn('Could not update last PC transfer time')}
 });
 res.end(bytes);
}
