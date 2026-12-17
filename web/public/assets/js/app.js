// Owner navigation, action handlers and startup. Load last.

let screen='centre';
let signedIn=false;
let setup=false;
let busy=false;

let timer,currentView=null;

const sections=[['centre','insights','floor','packing','inventory','warping'],['purchases','catalog','workers','payroll','costs','service'],['reports','alerts','factory','people','devices','activity','backup']]
const pages=sections.flat()
const navPaths=['M4 19h16M6 16v-5M12 16V4M18 16V8','M3 12l9-9 9 9v9H3z M9 21v-6h6v6','M3 4h18v15H3z M7 9v5m5-5v5m5-5v5','M3 7l9-5 9 5v10l-9 5-9-5z M3 7l9 5 9-5M12 12v10','M3 5h18v15H3z M3 11h18M8 8h8M8 15h8','M3 7h16l-4-4M21 17H5l4 4','M2 4h3l3 12h11l3-9H6M9 20h1m8 0h1','M3 4h10l9 9-9 9-10-10z M8 8h1','M4 20c0-8 13-8 13 0 M10 4a4 4 0 1 1 0 8a4 4 0 1 1 0-8 M17 6q6 3 1 6m0 3q4 1 4 5','M3 5h18v14H3z M3 10h18m-6 5h3','M14 2L4 14h7l-1 8 10-13h-8z','M21 6l-4 4-4-4 4-4q-9-1-7 9l-8 8 3 3 8-8q9 2 8-8z','M4 21v-8m8 8V3m8 18V9','M4 17h16l-2-4V9a6 6 0 0 0-12 0v4z M10 20h4','M2 21V9l7 4V8l7 4V3h5v18z','M12 2l9 4v6q-1 6-9 10Q4 18 3 12V6z M8 12l3 3 5-6','M2 3h15v13H2z M15 10h7v12h-7z M6 20h5','M3 12h5l3-9 3 17 3-8h5','M3 12a9 9 0 1 1 3 7 M3 6v6h6 M12 8v6l4 2']
function icon(k){return '<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24"><path d="'+navPaths[pages.indexOf(k)]+'" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'}
function draw(data){
  disconnectScale();
  currentView=data;
  signedIn=true;
  connectUpdates();
  setLanguage(data.me.language);
  const own=data.me.role==='owner',f=data.factory;
  if(!own)screen='packing';
  else if(!pages.includes(screen))screen='centre';
  setGuide(screen,own);
  el('toggle').hidden=!own;
  el('account').textContent=[data.me.login,t(data.me.role),data.me.unit].filter(Boolean).join(' · ');
  el('signOut').hidden=false;
  el('signOut').textContent=t('logout');
  el('toggle').setAttribute('aria-label',t('menu'));
  const groupTitles=[words3('Production','उत्पादन','उत्पादन'),words3('Management','प्रबंधन','व्यवस्थापन'),words3('Office','कार्यालय','कार्यालय')];
  if(data.business){screen='insights';el('toggle').hidden=true;setGuide(screen,false);root.innerHTML='<div id="page"></div>';return render5(el('page'),data)}
  if(!isAdmin(data.me)&&['people','devices','backup'].includes(screen))screen='centre';
  const side=own?'<aside id="rail">'+sections.map((a,i)=>'<small>'+groupTitles[i]+'</small>'+a.filter(k=>isAdmin(data.me)||!['people','devices','backup'].includes(k)).map(k=>
    '<button type="button" data-action="'+k+'" aria-current="'+(screen===k?'page':'false')+'" class="'+(screen===k?'chosen':'')+'">'+
    icon(k)+t(k)+(k==='alerts'?'<em>'+notices(f,data,true)+'</em>':'')+'</button>'
  ).join('')).join('')+'</aside>':'';
  const scroll=el('rail')?.scrollTop||0;
  root.innerHTML=side+'<div id="page"></div>';
  if(own)el('rail').scrollTop=scroll;
  const page=el('page');
  if(screen==='insights')return render5(page,data);
  if(screen==='centre')return home(page,f);
  if(screen==='packing')return packingPage(page,own?entryView(f,data.me):data.entry,own,f);
  if(screen==='floor'||screen==='factory')return mountFactory(page,f);
  if(screen==='workers')mountStaff(page,data);
  else if(screen==='people')page.innerHTML=people(data)+ownerForms(data);
  else if(screen==='devices')page.innerHTML=devicePage(data);
  else if(screen==='activity'){
    page.innerHTML=activityPage(data);
    el('auditSearch').oninput=e=>{
      const filter=e.target.value.trim().toLowerCase();
      for(const node of el('auditRows').children)node.hidden=!node.textContent.toLowerCase().includes(filter);
    };
  }
  else mountMill(page,data);
  if(screen!=='workers'){
    const i=['inventory','catalog','purchases'].includes(screen)?0:screen==='warping'?3:['reports','costs','payroll'].includes(screen)?2:1;
    const year=fyOf(staffToday());
    page.insertAdjacentHTML('afterbegin','<div class="intro"><div><small>'+t('owner')+' &nbsp; / &nbsp; FY '+year+'–'+String(year+1).slice(-2)+'</small><h1>'+t(screen)+'</h1></div><div class="row">'+button(screen).replace('>'+t(screen)+'<','>'+t('refreshData')+'<')+ill(i)+'</div></div>');
  }
}

async function refresh() {
  const data=await request('view');
  if(data.me) draw(data);
  else loginForm(data.result);
}
async function start(){
  setLanguage(previewStore.getItem('yarnos.lang')||'en');
  if(practice){
    const demo=initialFactory(),id=previewId();
    demo.companies=['Demo A','Demo B'];
    demo.ledger=[{kind:'grade',date:staffToday(),id:'E000001',q:'CR82',name:'PTY 82/34 SD Crimp',tube:80,low:25000}];
    sessionId=id;
    previewStore.setItem(storageKey,JSON.stringify({factory:demo,users:[{login:'demo',role:'owner',enabled:true,language}],devices:[{id,login:'demo',state:'approved',label:'Practice'}],logs:[]}));
    el('trialFlag').hidden=false;el('trialFlag').textContent=t('trialOnly');
    return refresh();
  }
  const state=await request('init');
  if(typeof state.ownerExists !== 'boolean') throw new Error('Setup unavailable');
  setup=!state.ownerExists;
  loginForm();
}
async function run(action,fields={}) {
  if(busy){if(pages.includes(action))say('loadingView');return}
  if(pages.includes(action)||action==='edit'||action==='cancel'){closeDrawer();window.scrollTo(0,0)}
  busy=true;
  say('');
  try {
    if(action==='retry') return await start();
    if(['insights',...millScreens,'floor','factory','workers','people','devices','activity','edit','cancel'].includes(action)) {
      editId=action==='edit' ? fields.target : '';
      screen=['edit','cancel'].includes(action) ? 'floor' : action;
    }
    else {
      if(action==='logout')section5='';
      if(action==='pack')lastStation=fields.station;
      const response=await request(action,fields);
      if(response.result==='expired') return loginForm('expired');
      if(response.result!==action) return say(response.result);
      if(action==='ship'||action==='dispatchList'){previewStore.setItem('yarnos.warp',fields.warp);previewStore.setItem('yarnos.consuming',fields.company)}
      if(response.receipt)lastReceipt=response.receipt;
      if(response.queued)queuedMsg=true;
      if(action==='addMachines'||action==='saveMachine'){
        if(action==='addMachines') floorUnit=fields.unit;
        editId='';
        screen='floor';
      }
      if(action==='logout') return loginForm();
      if(action==='setup'||action==='login') {
        setup=false;
        screen='home';
        const lock=()=>{if(busy)timer=setTimeout(lock,250);else run('logout')};
        timer=setTimeout(lock,29*60*1000);
      }
    }
    await refresh();
    if(factoryActions.includes(action)||staffActions.includes(action)||millActions.includes(action))say(queuedMsg?'queued':'saved');
    queuedMsg=false;
    if(action==='login'&&!standalone&&currentView?.entry)syncPending();
    if(action==='ship'){
      const entry=el('page').querySelector('form[data-action="ship"]');entry?.elements.namedItem('serial')?.focus();
    }
    if(['edit','cancel','saveMachine','addMachines'].includes(action)) el('page').scrollIntoView({block:'start'});
  } catch(err) {
    if(signedIn){if(action==='logout')return loginForm();say('failed');return}
    sessionId=null;
    signedIn=false;
    root.innerHTML=button('retry');
    say('failed');
  } finally {busy=false}
}
const fieldsOwner=form=>form.dataset.action==='add'&&form.elements.namedItem('role')?.value==='owner';
root.addEventListener('submit',event=>{
  event.preventDefault();
  const form=event.target;
  if(!form.dataset.action||busy)return;
  if(form.dataset.action==='pack'&&!standalone&&currentView?.entry&&pendingEntries().length&&navigator.onLine!==false)syncPending();
  if(form.dataset.action==='pack'&&form.elements.namedItem('batch')&&!form.elements.namedItem('batch').value&&!window.confirm(t('untagged')))return;
  if((fieldsOwner(form)||['ownerScope','amend','booking','cancelOrder','adjust','prefs5','energy5','gradeEdit','vendorEdit','companyEdit','dispatchList','allocate','collectSale','voidSlip','steamLoss','payrun','settleBatch','closeBatch','resetSeries','finishYear','reopenYear','voidPack','payBalance','payVendor','payBill','ship','sale'].includes(form.dataset.action))&&!window.confirm(t('confirmPost')))return;
  const fields=Object.fromEntries(new FormData(form));
  if(fields.station&&form.dataset.action==='pack'){
    const view=currentView.entry||entryView(currentView.factory,currentView.me);
    const src=view.pool.find(s=>s.key===fields.station);
    const cones=Number(fields.cones),gross=Math.round(Number(fields.gross)*1000);
    const average=(gross-Math.round(Number(fields.tare)*1000))/cones;
    const recent=currentView.entry?.recent||livePacks(currentView.factory);
    const match=recent.slice(-5).some(c=>c.date===fields.date&&c.spec===src?.spec&&c.gross===gross&&c.cones===cones);
    if(cones>(src?.spindles||400)||Number(fields.tare)<=0)return say('packLimit');
    const band=src?.band;
    if(band&&(average<band[0]||average>band[1])||match||cones>30||src?.fullCone&&average>src.fullCone*1.1||average<(src?.tube||0)+50){
      if(!window.confirm(t('confirmWeight')))return;
      fields.override='checked';
    }
  }
  run(form.dataset.action,fields);
});
root.addEventListener('click',event=>{
  const tool=event.target.closest('button[data-tool]');
  if(tool)return performTool(tool.dataset.tool,tool.dataset.id);
  const control=event.target.closest('button[data-action]');
  if(!control) return;
  if(control.dataset.action==='both'){
    const fields=control.form.elements;
    for(const key of ['state','quality','tpm','direction']) fields['B'+key].value=fields['A'+key].value;
    return;
  }
  if(control.dataset.stage&&control.dataset.action==='floor')floorUnit=flowUnit;
  if(control.dataset.station)lastStation=control.dataset.station;
  run(control.dataset.action,{target:control.dataset.target});
});
el('language').onchange=()=>{
  setLanguage(el('language').value);
  previewStore.setItem('yarnos.lang',language);
  if(!signedIn) return run('retry');
  // Preserve unsaved motor values when switching the language in the editor.
  const editor=root.querySelector('form[data-action="saveMachine"]');
  const draft=editor ? new FormData(editor) : null;
  run('language').then(()=>{
    const updated=root.querySelector('form[data-action="saveMachine"]');
    if(!draft || !updated) return;
    for(const [name,value] of draft) updated.elements.namedItem(name).value=value;
  });
};
window.addEventListener('storage',event=>{
  if(standalone && signedIn && event.key===storageKey && !busy && !editId) run(screen);
});

function closeDrawer(){
 document.body.classList.remove('drawer');
 el('toggle').setAttribute('aria-expanded','false');
}
el('toggle').onclick=()=>{
 const visible=document.body.classList.toggle('drawer');
 el('toggle').setAttribute('aria-expanded',String(visible));
};
el('signOut').onclick=()=>practice?window.close():run('logout');
window.addEventListener('click',e=>{if(!e.target.closest('aside,#toggle'))closeDrawer()});
window.addEventListener('keydown',e=>{if(e.key==='Escape')closeDrawer()});
run('retry');
