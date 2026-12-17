// No user-controlled destination. Send only operational codes, never payroll, tokens or credentials.
const sent=new Map();
export const configured=()=>Boolean(process.env.YARNOS_ALERT_WEBHOOK_URL);
export async function notify(code,detail='',test=false){
 if(!configured())return false;
 const key=code+'|'+detail;
 if(!test&&Date.now()-(sent.get(key)||0)<3600000)return true;
 if(!test)sent.set(key,Date.now());
 try{
   const url=new URL(process.env.YARNOS_ALERT_WEBHOOK_URL);
   if(url.protocol!=='https:'&&!(url.protocol==='http:'&&url.hostname==='127.0.0.1'))throw Error();
   const text='YarnOS · '+code+(detail?' · '+detail:'');
   const chat=process.env.YARNOS_TELEGRAM_CHAT_ID;
   const payload=chat?{chat_id:chat,text}:{code,text,at:new Date().toISOString()};
   const res=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},
     body:JSON.stringify(payload),redirect:'error',signal:AbortSignal.timeout(5000)});
   await res.body?.cancel();
   if(!res.ok)throw Error();
   return true;
 }catch{
   sent.delete(key);
   console.warn('Alert delivery failed:',code);
   return false;
 }
}
export function inspectAlerts(f){
 if(!configured()||!f||f.ledger?.findLast(r=>r.kind==='prefs5')?.alerts===false)return;
 const balances=new Map(),levels=new Map(),counts=new Map();
 const day=d=>d.toISOString().slice(0,10);
 const today=day(new Date(Date.now()+19800000));
 const month=today.slice(0,7);
 const friday=new Date(Date.UTC(+month.slice(0,4),+month.slice(5),0));
 while(friday.getUTCDay()!==5)friday.setUTCDate(friday.getUTCDate()-1);
 const codes=new Map();
 for(const e of f.ledger||[])if(e.kind==='gradeEdit')for(const code of e.aliases)codes.set(code,e.code);
 for(const e of f.ledger||[]){
   const q=codes.get(e.q)||e.q;
   const key=e.unit+' '+q,warp=e.warp+' '+q;
   if(e.kind==='grade')levels.set(q,e.low);
   if(e.kind==='gradeEdit')levels.set(codes.get(e.code),e.low);
   if(e.kind==='countWarp')counts.set(warp,e.month);
   if(e.kind==='ship'&&!counts.has(warp))counts.set(warp,'');
   const sign=['buy','opening','receive'].includes(e.kind)?1:
    ['issue','move'].includes(e.kind)||e.kind==='adjust'&&e.bucket==='raw'?-1:0;
   if(sign)balances.set(key,(balances.get(key)||0)+sign*e.g);
 }
 for(const [q,low] of levels)for(const {code} of f.units){
   const k=code+' '+q;
   if((balances.get(k)||0)<=low)void notify('low_raw',k);
 }
 if(today>day(friday))for(const [k,v] of counts)if(v<month)void notify('count_overdue',k);
}
