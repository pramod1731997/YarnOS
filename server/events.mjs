// Invalidation only. Authoritative records still require a fresh authenticated view.
const streams=new Map();
export function subscribe(res,token){
 res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-store','X-Accel-Buffering':'no'});
 res.write('retry: 4000\n: connected\n\n');
 streams.set(res,token);
 res.once('close',()=>streams.delete(res));
}
export function publish(sessions,data,action){
 const kinds=new Set();
 if(['dispatchList','pack','voidPack','allocate','ship','sale','returnKg','consume','countWarp'].includes(action))kinds.add('carton_saved');
 if(['move','receive'].includes(action))kinds.add('transfer_updated');
 if(['grade','buy','opening','issue','pack','adjust','heatMove','steamLoss','voidPack'].includes(action))kinds.add('wip_updated');
 if(['staffSave','staffAssign','addMachines','saveMachine','renameUnit','addUnit'].includes(action))kinds.add('machine_updated');
 if(action&&!['view','init','login','logout','denied','language','labelPrint'].includes(action))kinds.add('alert_triggered');
 for(const [res,token] of streams){
   const s=sessions.get(token);
   const d=s&&data?.devices.find(r=>r.id===s.id&&r.state==='approved');
   if(!d||s.expires<=Date.now()||!data.users.some(u=>u.login===d.login&&u.enabled)){
     res.end('data: ["expired"]\n\n');streams.delete(res);continue;
   }
   if(res.writableNeedDrain){res.destroy();streams.delete(res);continue}
   if(!action)res.write(': heartbeat\n\n');
   else if(kinds.size)res.write('data: '+JSON.stringify([...kinds])+'\n\n');
 }
}
