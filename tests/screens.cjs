const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const nodes={},get=id=>nodes[id]??={value:'',setAttribute(){},insertAdjacentHTML(where,h){this.innerHTML=h+this.innerHTML},scrollIntoView(){},classList:{add(){},remove(){},toggle(){},contains(){}},addEventListener(){},querySelector(k){return get(k)},querySelectorAll(){return []},closest(){return get('form')},elements:{namedItem:get,start:getStart()},parentElement:{after(){}},form:{elements:{start:{}}}};
function getStart(){return {}}
const storage={getItem(k){return this[k]||null},setItem(k,v){this[k]=v},removeItem(k){delete this[k]}};
const errors=[];
const ctx=vm.createContext({assert,errors,console:{...console,error:(...msg)=>errors.push(msg.join(' '))},crypto,btoa,atob,TextEncoder,TextDecoder,window:{scrollTo(){},addEventListener(){},localStorage:storage},document:{createElement(){return {}},getElementById:get,body:get('body'),documentElement:{}},location:{protocol:'file:',pathname:'/'},navigator:{},setTimeout(){},clearTimeout(){},AbortSignal});
const base='web/public/';
let startup;
for(const r of fs.readFileSync(base+'YarnOS.html','utf8').matchAll(/src="(assets\/js\/.+?)"/g))startup=vm.runInContext(fs.readFileSync(base+r[1],'utf8').trimEnd(),ctx,{filename:r[1]});
ctx.startup=startup;
ctx.fixture=process.argv[2]?JSON.parse(fs.readFileSync(process.argv[2],'utf8')):null;
ctx.write=(k,html)=>{if(process.env.YARNOS_HTML)fs.writeFileSync(process.env.YARNOS_HTML+'/'+k+'.html',html)};
vm.runInContext(String.raw`(async()=>{
 await startup;
 assert(setup&&root.innerHTML.includes('data-action="setup"'));
 setLanguage('mr');setLanguage(undefined);assert.equal(language,'mr');setLanguage('en');
 assert(root.innerHTML.includes('5.0'));assert(!root.innerHTML.includes('name="label"'));
 const login={login:'owner',password:'account-1234'};
 await run('setup',login);
 assert.equal(screen,'centre');assert(currentView.me.login==='owner');assert.match(currentView.devices[0].label,/^YOS-/);
 for(const data of [currentView,fixture].filter(Boolean)){
  for(const l of ['en','hi','mr']){
   data.me.language=l;el('role').value='worker';el('pay').value='staffFixed';el('unit').value='U01';
   for(const tab of ['digest5','plan5','motors5','margin5','waste5','supply5','annual5','log5']){section5=tab;screen='insights';draw(data);assert(!/undefined|NaN|\[object Object\]/.test(el('page').innerHTML),tab)}
   for(const k of [...millScreens,'factory','floor','workers','people','activity','devices']){
    screen=k;draw(data);
    const html=el('page').innerHTML;write(k+"-"+l,html);assert(html&&!/undefined|NaN|\[object Object\]/.test(html),k);
    assert(!html.includes('onclick='));
    if(k==='centre')assert.equal((html.match(/class="stage s/g)||[]).length,4);
    if(k==='centre'){for(const v of ['factory','analytics','overview']){dashView=v;home(el('page'),data.factory);const view=el('page').innerHTML; assert(view.includes('yd-'+v));assert(!/undefined|NaN|\[object Object\]/.test(view));write('dashboard-'+v+'-'+l,view)}} 
    if(k==='packing')assert(html.includes('id="bench"')&&html.includes('data-digit="⌫"'));
   }
  }
 }
 const bench=el('bench'),keys=Array.from('0123456789.⌫',digit=>({dataset:{digit}}));
 bench.querySelectorAll=q=>q==='[data-digit]'?keys:[];
 el('station').value='test';el('cones').value='15';el('tare').type='number';
 draw({me:{login:'unit-helper',role:'helper',language:'en'},entry:{pool:[{key:'test',mid:'U01-1',side:'A',colour:'Red',spec:'Q01/200/S',tube:20}],batches:[],recent:[]}});
 assert(!root.innerHTML.includes('id="rail"'));
 assert(!el('page').innerHTML.includes('resetSeries'));
 const press=digits=>{for(const d of digits)keys.find(k=>k.dataset.digit===d).onclick()};
 press('16');assert(bench.querySelector('button.primary').disabled);
 bench.onfocusin({target:el('tare')});press('.708⌫0');
 assert.equal(el('totalKg').textContent,'15.000 kg');
 assert(!bench.querySelector('button.primary').disabled);
 const state=previewStore.getItem(storageKey),secret='backup-example';
 assert.equal(await unseal(await seal(state,secret),secret),state);
 await assert.rejects(async()=>unseal(await seal(state,secret),'incorrect'));
 assert.deepEqual(cycle('2026-12-31').due,'2027-01-11');
 assert.equal(lastFriday('2026-12'),'2026-12-25');
 assert.equal(lastFriday('2028-02'),'2028-02-25');
 assert.equal(cycle('2028-02-16').end,'2028-02-29');
 assert.equal(fyOf('2027-03-31'),2026);
 assert.equal(fyOf('2027-04-01'),2027);
 await run('logout');
 assert.equal(errors.length,0,errors.join(' '));
 console.log('PASS page templates, 3 languages, local owner setup, password backup and calendar boundaries');
})()`,ctx)
