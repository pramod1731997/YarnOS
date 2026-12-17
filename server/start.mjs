import {portable,pairing,sendCopy} from './portable.mjs';
import {publicKey,openEnvelope} from './envelope.mjs';
import {notify,inspectAlerts} from './alerts.mjs';
import {subscribe,publish} from './events.mjs';
import {spawn} from 'node:child_process';
import http from 'node:http';
import https from 'node:https';
import {readFileSync,existsSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join,extname} from 'node:path';
import {randomBytes,webcrypto,createHash} from 'node:crypto';
import vm from 'node:vm';
import {registerSync,authorizeSync,read,draft,save,home,backup,restore,lastCopy,retryMirror} from './store.mjs';
if(process.argv[2]==='restore'){restore(process.argv[3],process.argv[4]);console.log('Restored to',home);process.exit()}
if(process.argv[2]==='backup'){console.log(backup()||'No records yet');process.exit()}
const root=fileURLToPath(new URL('../web/public/',import.meta.url));
const readText=p=>readFileSync(join(root,p),'utf8');
const html=readText('YarnOS.html');
const allowed=new Set(['sw.js','manifest.webmanifest','icon.svg',...Array.from(html.matchAll(/(?:src|href)="([^"]+)"/g),m=>m[1])]);
const scripts=['database','language','auth','factory','workers','mill','payroll'];
const code=scripts.map(n=>readText('assets/js/'+n+'.js')).join('\n');
// Requests are serialized below. Reuse one trusted domain context so each ledger
// entry does not keep a separate VM, earlier workspace and request credentials alive.
const localStorage={getItem(){},setItem(){},removeItem(){}};
const runtime=vm.createContext({ledgerDigest:s=>createHash("sha256").update(s).digest("hex"),window:{localStorage},location:{protocol:'file:'},crypto:webcrypto,btoa,TextEncoder});
new vm.Script(code).runInContext(runtime,{timeout:3000});
const rules=new vm.Script('sessionId=authenticated;localRequest(payload,working,persist).then(result=>({result,device:sessionId}))');
async function evaluate(id,x,body,persist){
 Object.assign(runtime,{authenticated:id,payload:x,working:draft(body),persist});
 try{return await rules.runInContext(runtime,{timeout:3000})}
 finally{Object.assign(runtime,{authenticated:null,payload:null,working:null,persist:null})}
}
const sessions=new Map(),limits=new Map();
const setupPath=join(home,'setup.txt');
if(!read().data&&!existsSync(setupPath))writeFileSync(setupPath,randomBytes(12).toString('hex'),{mode:0o600});
const tls=Boolean(process.env.YARNOS_CERT&&process.env.YARNOS_KEY);
const host=tls?(process.env.YARNOS_HOST||'127.0.0.1'):'127.0.0.1';
const port=Number(process.env.YARNOS_PORT||8787);
const json=(res,r,status=200)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(r))};
const digest=value=>createHash('sha256').update(value).digest('hex');
const syncName=login=>'yos_sync_'+digest(login).slice(0,24);
const cookie=req=>(req.headers.cookie||'').match(/(?:^|; *)yarnos=([a-f0-9]{64})/)?.[1];
const deny=res=>json(res,{result:'denied'});
async function api(req,res,x,ip){
 if(!x||!Object.hasOwn(x,'action')||Object.entries(x).some(([k,v])=>typeof v!=='string'||v.length>(['payload','cartons','shares'].includes(k)?24000:400))||Object.keys(x).length>200)return deny(res);
 if(!['en','hi','mr'].includes(x.language))return deny(res);
 const token=cookie(req);
 let session=sessions.get(token);
 const silent=req.url==='/access/sync';
 if(silent){
   if(x.action!=='pack'||!x.client||!x.as)return deny(res);
   const name=syncName(x.as)+'=';
   const key=req.headers.cookie?.split(/; */).find(v=>v.startsWith(name))?.slice(name.length);
   const device=key&&authorizeSync(x.client,x.as,digest(key));
   if(!device)return json(res,{result:'expired'});
   if(x.wrapped){
     try{x=openEnvelope(x)}catch{return json(res,{result:'unlockRequired'})}
     if(Object.values(x).some(v=>typeof v!=='string'||v.length>400)||Object.keys(x).length>200)return deny(res);
   }
   session={id:device,login:x.as,expires:Date.now()+1000};
 }
 const id=session?.expires>Date.now()?session.id:null;
 const {revision,data:body}=read();
 if(x.action==='login'&&!body)return deny(res);
 if(x.action==='setup'&&(body||x.setup!==readFileSync(setupPath,'utf8')))return deny(res);
 if(['login','setup'].includes(x.action)&&(!x.password||!x.login||!x.client))return deny(res);
 if(!['login','setup','init'].includes(x.action)&&!id)return json(res,{result:'expired'});
 if(id&&session.login!==x.as&&x.action!=='login'&&x.action!=='init')return json(res,{result:'expired'});
 if(['downloadVault','pairPC','unpairPC'].includes(x.action)){
   const user=body.users.find(u=>u.login===session.login);
   const device=body.devices.find(d=>d.id===id);
   if(user?.admin===false)return deny(res);
   return json(res,await portable(x.action,x,user,device));
 }
 if(['alertTest','backupNow'].includes(x.action)){
   const d=body,u=d.users.find(u=>u.login===session.login&&u.enabled);
   if(u?.admin===false||u?.role!=='owner'||!d.devices.some(v=>v.id===id&&v.state==='approved'))return deny(res);
   if(x.action==='alertTest'){
     void notify('test','',true).then(ok=>json(res,{result:ok?'alertSent':'alertFailed'}));return;
   }
   return json(res,{result:x.action,lastCopy:backup()});
 }
 let saved=null;
 const {result,device}=await evaluate(id,x,body,data=>{saved=data});
 if(saved)save(saved,revision);
 if(silent&&result.result!=='pack')void notify('queue_rejected',result.result);
 if(saved&&['move','buy','receive','issue','adjust','grade','gradeEdit','ship','countWarp'].includes(x.action))inspectAlerts(saved.factory);
 if(result.result==='login'||result.result==='setup'){
   const sid=randomBytes(32).toString('hex');
   sessions.delete(token);sessions.set(sid,{id:device,login:x.login.trim().toLowerCase(),expires:Date.now()+30*60000});
   res.setHeader('Set-Cookie','yarnos='+sid+'; Path=/; HttpOnly; SameSite=Strict; Max-Age=1800'+(tls?'; Secure':''));
   const login=x.login.trim().toLowerCase();
   if(saved.users.some(u=>u.login===login&&['worker','helper'].includes(u.role))){
     const secret=randomBytes(32).toString('hex');
     registerSync(device,digest(secret),Date.now()+30*86400000);
     res.appendHeader('Set-Cookie',syncName(login)+'='+secret+'; Path=/access/sync; HttpOnly; SameSite=Strict; Max-Age=2592000'+(tls?'; Secure':''));
   }
   if(result.result==='setup')try{backup()}catch{void notify('backup_failed');console.warn('Backup failed. Check disk and permissions.')}
 }
 if(x.action==='logout'){sessions.delete(token);res.setHeader('Set-Cookie','yarnos=; Path=/; Max-Age=0; HttpOnly; SameSite=Strict')}
 if(saved)publish(sessions,saved,x.action);
 if(result.entry)result.publicKey=publicKey;
 if(result.me?.role==='owner'&&result.me.admin!==false){result.webhook=Boolean(process.env.YARNOS_ALERT_WEBHOOK_URL);result.lastCopy=lastCopy();result.paired=pairing()}
 json(res,result);
}
let serial=Promise.resolve();
async function handler(req,res){
 res.setHeader('X-Content-Type-Options','nosniff');
 res.setHeader('Referrer-Policy','no-referrer');
 res.setHeader('X-Frame-Options','DENY');
 if(tls)res.setHeader('Strict-Transport-Security','max-age=2592000');
 res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'; form-action 'self'");
 const target=req.url.split('?')[0];
 if(!tls&&!['localhost:'+port,'127.0.0.1:'+port].includes(req.headers.host))return deny(res);
 if(req.method==='GET'&&target==='/Backup-YarnOS.ps1'){
   res.writeHead(200,{'Content-Type':'application/octet-stream','Cache-Control':'no-store','Content-Disposition':'attachment; filename="Backup-YarnOS.ps1"'});
   return res.end(readText('Backup-YarnOS.ps1'));
 }
 if(req.method==='GET'&&target==='/api/pc-copy')return sendCopy(req,res);
 if(req.method==='GET'&&target==='/api/events'){
   const token=cookie(req),s=sessions.get(token);
   const data=read().data;
   if(!s||s.expires<=Date.now()||!data?.devices.some(d=>d.id===s.id&&d.state==='approved')||
     !data.users.some(u=>u.login===s.login&&u.enabled))return res.writeHead(204).end();
   return subscribe(res,token);
 }
 if(req.method==='GET'){
   if(target!=='/'&&target!=='/YarnOS.html'&&!allowed.has(target.slice(1)))return res.writeHead(404).end();
   const file=target==='/'?'YarnOS.html':target.slice(1);
   const types={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.webmanifest':'application/manifest+json'};
   res.writeHead(200,{'Content-Type':types[extname(file)]+'; charset=utf-8','Cache-Control':'no-cache'});
   return res.end(readText(file));
 }

 if(req.method!=='POST'||!['/access','/access/sync'].includes(req.url)||req.headers['x-yarnos']!=='1'||!req.headers['content-type']?.startsWith('application/json'))return deny(res);
 if(req.headers.origin!==((tls?'https://':'http://')+req.headers.host))return deny(res);
 const chunks=[];let len=0;
 for await(const c of req){len+=c.length;if(len>32768)return deny(res);chunks.push(c)}
 const x=JSON.parse(Buffer.concat(chunks).toString()),ip=req.socket.remoteAddress;
 const key=ip+':'+(['login','setup','downloadVault','pairPC','unpairPC'].includes(x?.action)?'login':'normal');
 let lim=limits.get(key);
 if(!lim||lim.until<Date.now()){lim={count:0,until:Date.now()+60000};limits.set(key,lim)}
 if(++lim.count>(key.endsWith('login')?15:600))return json(res,{result:'limited'},429);
 serial=serial.then(()=>api(req,res,x,ip)).catch(err=>{console.error(err.message);if(!res.headersSent)json(res,{result:'failed'},500)});
}
const handle=(req,res)=>handler(req,res).catch(()=>{if(!res.headersSent)deny(res)});
const server=tls?https.createServer({cert:readFileSync(process.env.YARNOS_CERT),key:readFileSync(process.env.YARNOS_KEY)},handle):http.createServer(handle);
server.listen(port,host,()=>{
 console.log('YarnOS · '+(tls?'HTTPS on '+host+':'+port:'http://127.0.0.1:'+port));
 if(!tls&&process.argv.includes('--open')&&process.platform==='win32'){
   spawn('explorer.exe',['http://127.0.0.1:'+port+'/'],{detached:true,stdio:'ignore'}).on('error',()=>{}).unref();
 }
 console.log('Data folder:',home);if(!read().data&&!tls)console.log('First owner setup key:',readFileSync(setupPath,'utf8'));
});
let sending=false;
const daily=new vm.Script('dailyStats(summaryFactory,summaryDay)');
async function sendDigest(f){
 const pref=f.ledger?.findLast(r=>r.kind==='prefs5');
 const now=new Date(Date.now()+19800000);
 if(!pref?.summary||now.getUTCHours()<pref.hour||sending||!process.env.YARNOS_ALERT_WEBHOOK_URL)return;
 const date=new Date(+now-86400000).toISOString().slice(0,10),marker=join(home,'summary.sent');
 if(existsSync(marker)&&readFileSync(marker,'utf8')===date)return;
 sending=true;
 try{
   Object.assign(runtime,{summaryFactory:f,summaryDay:date});
   const rows=daily.runInContext(runtime,{timeout:4000});
   runtime.summaryFactory=null;
   const msg=rows.map(r=>r.unit+' '+(r.g/1000).toFixed(3)+' kg / '+r.count+' cartons / '+r.flagged+' checks').join(' · ');
   if(await notify('daily',date+' '+msg,true))writeFileSync(marker,date);
 }catch{console.warn('Daily digest unavailable')}finally{sending=false}
}
function nightly(){
 for(const [k,v] of sessions)if(v.expires<=Date.now())sessions.delete(k);
 const today=d=>new Date(d+19800000).toISOString().slice(0,10);
 const last=lastCopy();
 inspectAlerts(read().data?.factory);
 if(!read().data)return;
 void sendDigest(read().data.factory);
 try{
   if(!last||today(Date.parse(last))<today(Date.now()))backup();
   else retryMirror();
 }catch(err){void notify('backup_failed');console.error('Backup failed:',err.message)}
}
nightly();setInterval(nightly,60000).unref();

setInterval(()=>publish(sessions,read().data),15000).unref();
