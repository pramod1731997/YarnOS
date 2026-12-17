process.chdir('web/public/assets/js');
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const store=new Map(),nodes={},get=id=>nodes[id]??={value:'',setAttribute(){},insertAdjacentHTML(where,h){this.innerHTML=h+this.innerHTML},scrollIntoView(){},classList:{add(){},remove(){},toggle(){},contains(){}},addEventListener(){},querySelector(k){return get(k)},querySelectorAll(){return []},elements:{namedItem:get},parentElement:{}};
const ctx=vm.createContext({assert,console,crypto,btoa,TextEncoder,window:{scrollTo(){},addEventListener(){},localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)}},document:{getElementById:get,body:get('body'),documentElement:{}},location:{protocol:'file:',pathname:'/'},navigator:{},setTimeout(){},clearTimeout(){}});
for(const r of fs.readFileSync('../../YarnOS.html','utf8').matchAll(/src="assets\/js\/(.+?)"/g))vm.runInContext(fs.readFileSync(r[1],'utf8').trimEnd().replace(/run\('retry'\);$/,''),ctx,{filename:r[1]});
vm.runInContext(`(async()=>{
const owner={login:'owner',label:'PC',password:'password-1234'};
const view=()=>request('view');
let v=0;
async function check(action,params={},expected=action){
const response=await request(action,{version:String(v),...params});
assert.equal(response.result,expected,JSON.stringify(params)+' '+response.result);
if(expected===action&&staffActions.includes(action))v++;
}
await check('setup',owner);
await check('addMachines',{unit:'U01',start:1,count:3,spindles:400,created:'2026-10-02'});
for(const role of ['worker','helper'])await check('add',{...owner,role,login:role,unit:'U01'});
const a={unit:'U01',fullName:'Test <name>',role:'worker',colour:'Red',pay:'staffFixed',amount:'12000',status:'staffActive',date:'2026-10-01',link:'worker'};
await check('staffSave',a);
await check('staffSave',{...a,link:'',colour:'red'},'staffConflict');
await check('staffSave',{...a,link:'',unit:'U02'});
await check('staffSave',{...a,link:'',colour:'blue'});
await check('staffSave',{...a,role:'helper',link:'helper'});
await check('staffSave',{...a,role:'staffEngineer',serveU01:'on',serveU02:'on',amount:'1500'});
const motor='U01-M01-A',reg={motor,mode:'staffRegular',id:'W0001',date:'2026-10-02'};
await check('staffAssign',{...reg,date:'2026-10-01'},'staffOrder');
for(const [i,m] of staffMotorIds((await view()).factory).entries())await check('staffAssign',{...reg,motor:m,id:i<3?'W0001':'W0003'});
await check('staffAssign',{...reg,mode:'staffCover',id:'W0002'},'invalid');
await check('staffAssign',{...reg,mode:'staffCover',id:'W0003'});
await check('staffAssign',{...reg,mode:'staffResume'});
assert.equal(staffLatest((await view()).factory.workforce,motor).base,'W0001');
const kg={...a,id:'W0001',date:'2026-11-01',pay:'staffKg',onKg:'1.250',offKg:'0.5'};
await check('staffSave',{...kg,date:'2026-10-03'},'staffCut');
await check('staffSave',kg);
assert.equal((await view()).factory.workforce.people[0].cutoff.onGrams,1250);
await check('staffSave',{...kg,unit:'U02',colour:'Yellow'},'staffBusy');
for(const m of staffMotorIds((await view()).factory).slice(0,3))await check('staffAssign',{...reg,date:kg.date,motor:m,mode:'staffRelease'});
await check('staffSave',{...kg,unit:'U02',colour:'Yellow'});
await check('staffSave',{...a,link:'',date:'2026-11-02'});
await check('staffSave',{...kg,version:'0'},'staffReload');
for(const l of ['en','mr','hi']){
el('role').value='worker';el('pay').value='staffFixed';el('unit').value='U01';el('[name=motor]').value=motor;
const data=await view();data.me.language=l;screen='workers';draw(data);
assert(el('page').innerHTML.includes('&lt;name&gt;'));assert(el('staffEditor').innerHTML.includes('staffSave'));assert(el('staffMotors').innerHTML.includes('staffAssign'))}
for(const login of ['helper','worker']){
await check('logout');await check('login',{...owner,login});assert(!(await view()).factory);
await check('staffSave',a,'denied');await check('staffAssign',reg,'denied')}
await check('logout');await check('login',owner);
await check('staffSave',{...kg,unit:'U02',colour:'Yellow',status:'staffLeft'});
await check('staffSave',{...a,unit:'U02',colour:'Yellow',link:'',date:'2026-11-03'});
await check('logout');await check('login',{...owner,login:'worker'},'denied');
console.log('OK',v,'writes');
})()`,ctx)
