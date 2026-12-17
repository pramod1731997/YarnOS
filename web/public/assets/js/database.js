// Browser storage, session database and the shared API request adapter.

// The downloadable single-device demonstration has a private browser-local account list.
const practice=location.search==="?practice=1";
const standalone = practice || ['file:', 'content:'].includes(location.protocol) || location.hostname === 'appassets.androidplatform.net';
// Android file providers may expose an opaque origin with no persistent storage.
function openStorage() {
  try {
    if (standalone && !globalThis.crypto?.subtle) return null;
    const store = window.localStorage;
    const probe = 'yarnos.probe';
    store.setItem(probe,'1');
    store.removeItem(probe);
    return store;
  } catch {
    return null;
  }
}
const persistentStore = practice?null:openStorage();
const volatileData = new Map();
const previewStore = persistentStore ?? {
  getItem: key => volatileData.get(key) ?? null,
  setItem: (key,value) => volatileData.set(key,value)
};
function previewId() {
  if (crypto.randomUUID) return crypto.randomUUID();
  return Array.from(crypto.getRandomValues(new Uint8Array(16)),
    byte => byte.toString(16).padStart(2,'0')).join('');
}
const storageKey = 'yarnos.preview.access.v1';

async function localRequest(input, serverDb, persist) {
  const db = serverDb || JSON.parse(previewStore.getItem(storageKey)) || {users:[],devices:[],logs:[]};
  db.factory ??= initialFactory();
  const {action,target,label} = input;
  const login = input.login?.trim().toLowerCase();
  const device = db.devices.find(d=>d.id===sessionId && d.state==='approved');
  const user = db.users.find(u=>u.login===device?.login && u.enabled);
  function record(result, subject='', actor=user?.login || login, name=device?.label || db.devices.find(d=>d.id===subject)?.label || label, audit={}) {
    db.logs.unshift({...audit,actor,action:result,target:subject,device:name,deviceId:device?.id,at:new Date().toISOString()});
    if(device) device.lastSeen=new Date().toISOString();
    if(persist)persist(db);else previewStore.setItem(storageKey,JSON.stringify(db));
    return {result};
  }
  if(action==='init') return {ownerExists:db.users.length>0};
  if (['setup','add','login'].includes(action)) {
    return accountRequest(db, input, user, record);
  }
  if(!user) return {result:'expired'};
  const {salt,proof,...me}=user;
  me.device=device.id;
  if(action==='view') {
    if(user.scope&&user.scope!=='*')return {me,business:companyView(db.factory,user.scope)};
    if(user.role!=='owner') return {me,entry:entryView(db.factory,user)};
    if(!isAdmin(user))return {me,factory:db.factory,units:db.factory.units.map(u=>u.code),users:db.users.filter(u=>u.role!=='owner').map(({login,unit,role,enabled,scope})=>({login,unit,role,enabled,scope})),devices:[],logs:db.logs.filter(e=>millActions.includes(e.action)).slice(0,500)};
    return {me,factory:db.factory,units:db.factory.units.map(u=>u.code),users:db.users.map(({login,unit,role,enabled,scope})=>({login,unit,role,enabled,scope})),
      devices:db.devices,logs:db.logs.slice(0,500)};
  }
  if(action==='logout') {
    sessionId=null;
    return record('logout');
  }
  if(action==='language') {
    user.language=input.language;
    return record('language',input.language);
  }
  if(user.scope&&user.scope!=='*'&&!companyAllowed(db.factory,user.scope,input))return {result:'denied'};
  if(action==='ownerScope'){
    const other=db.users.find(u=>u.role==='owner'&&u.admin===false&&u.login===target);
    if(!isAdmin(user)||!other||!input.note?.trim()||!validScope(db.factory,input.scope))return {result:'denied'};
    const before=other.scope;other.scope=input.scope;other.enabled=input.enabled==='yes';
    for(const d of db.devices)if(d.login===target&&d.state==='approved')d.state='revoked';
    return record(action,target,user.login,undefined,{before,scope:other.scope,reason:input.note});
  }
  if(millActions.includes(action))return postMill(db,input,user,record);
  if(user.role!=='owner') return {result:'denied'};
  if(staffActions.includes(action)&&input.date&&locked(db.factory,input.date))return {result:'yearLock'};
  if(action==='staffSave'&&input.id){
    const old=staffData(db.factory).people.find(p=>p.id===input.id);
    if(old&&old.status!=='staffLeft'&&rowsOf(db.factory,'payrun').some(r=>r.worker===old.id&&r.end>=input.date))return {result:'paidLock'};
  }
  if(staffActions.includes(action)) return changeStaff(db,input,record,user.login);
  if(factoryActions.includes(action)) return changeFactory(db.factory,input,record);
  if(!isAdmin(user))return {result:'denied'};
  if(action==='disable'||action==='enable') {
    const staff=db.users.find(u=>u.login===target && u.role!=='owner');
    if(!staff) return {result:'invalid'};
    staff.enabled=action==='enable';
  } else if(action==='approve'||action==='revoke') {
    const requested=db.devices.find(d=>d.id===target && d.id!==sessionId);
    if(!requested) return {result:'invalid'};
    requested.state=action==='approve'?'approved':'revoked';
  } else return {result:'invalid'};
  return record(action,target);
}

async function request(action, fields={}) {
  const input={...fields,action,language};
  if(standalone) {
    if(action==='login'||action==='setup')input.client=clientId();
    if(persistentStore && navigator.locks) return navigator.locks.request(storageKey,()=>localRequest(input));
    return localRequest(input);
  }
  if(action==='view'||action==='init'){
    try{return await sharedRequest(input)}catch{ return sharedRequest(input) }
  }
  return sharedRequest(input);
}
async function sendRequest(input,url='/access'){
  const response=await fetch(url,{signal:AbortSignal.timeout(12000),
    method:'POST', headers:{'Content-Type':'application/json','X-YarnOS':'1'}, body:JSON.stringify(input)
  });
  if(response.status===429) return {result:'limited'};
  if(!response.ok)throw Object.assign(new Error('server'),{server:true});
  return response.json();
}
