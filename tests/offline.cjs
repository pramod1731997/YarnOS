// Exercise the actual client queue with a simulated outage and lost acknowledgement.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const storage={getItem(k){return this[k]||null},setItem(k,v){this[k]=v},removeItem(k){delete this[k]}};
const state={online:true,committed:new Set()};
const fetch=async(url,opts)=>{
 const input=JSON.parse(opts.body);
 if(!state.online)throw new TypeError('network offline');
 let data={result:input.action};
 if(input.action==='view')data={me:{login:'helper',role:'helper',unit:'U01'},entry:{pool:[{key:'station',tube:20}],recent:[],batches:[]}};
 if(input.action==='pack'){
   state.committed.add(input.op);
   if(state.lost){state.lost=false;throw new TypeError('connection lost')}
 }
 return {status:200,ok:true,json:async()=>data};
};
const ctx=vm.createContext({crypto,btoa,atob,TextEncoder,TextDecoder,AbortSignal,window:{localStorage:storage},navigator:{},fetch,assert,console,state,location:{protocol:'https:',hostname:'test.local',pathname:'/'},document:{createElement(){return{}},head:{appendChild(){}}},el:()=>null,say(){},signedIn:true});
for(const name of ['database','language','mill','queue','sync'])vm.runInContext(fs.readFileSync('web/public/assets/js/'+name+'.js','utf8'),ctx);
vm.runInContext(String.raw`(async()=>{
 const disk=new Map();queued=async(method,arg)=>{if(method==='getAll')return [...disk.values()];if(method==='put')disk.set(arg.id,arg);else disk.delete(arg)};
 const login={login:'helper',password:'password-1234',label:'factory'};
 await request('login',login);await request('view');
 state.online=false;await request('logout');
 assert.equal((await request('login',login)).result,'login');
 assert.equal((await request('view')).me.role,'helper');
 const input={op:previewId(),date:'2026-10-01',station:'station',gross:'20',tare:'1',cones:'15'};
 assert.equal((await request('pack',input)).queued,true);
 assert.equal((await request('pack',input)).queued,true);
 assert.equal(pendingEntries().length,1);
 assert(!JSON.stringify([...disk.values()]).includes("station"));lockQueue();await unlockQueue("helper",login.password);assert.equal(pendingEntries()[0].input.gross,"20");
 state.online=true;state.lost=true;
 await syncPending();assert.equal(pendingEntries().length,1);
 await syncPending();assert.equal(pendingEntries().length,0);
 assert.equal(state.committed.size,1);
 console.log('PASS disconnected login, local capture, lost acknowledgement and retry');
})()`,ctx)
