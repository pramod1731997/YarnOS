// Local credential checks, session state and sign-in forms.

let sessionId = null;

// Without Web Crypto, keep test verification entirely inside this open tab.
const tabChecks = new Map();
async function passwordProof(password, salt) {
  if (!crypto.subtle) {
    if (!tabChecks.has(salt)) tabChecks.set(salt, candidate => candidate === password);
    return tabChecks.get(salt)(password) ? 'match' : 'invalid';
  }
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({
    name:'PBKDF2', salt:encoder.encode(salt), iterations:600000, hash:'SHA-256'
  },key,256);
  return btoa(String.fromCharCode(...new Uint8Array(bits)));
}

function credentials(isNew) {
  return field('username','login','text','autocomplete="username" pattern="[a-zA-Z0-9._\\-]{3,40}" maxlength="40"')+
    '<small>'+t('hint')+'</small>'+
    field('password','password','password','minlength="10" maxlength="128" autocomplete="'+(isNew?'new-password':'current-password')+'"')+
    '<small>'+t('length')+'</small>';
}
function loginForm(message='') {
  lockQueue();disconnectScale();closeUpdates();
  clearTimeout(timer);offlineView=null;sessionPassword="";identity="";lastReceipt=null;currentView=null;lastStation='';el('paper').innerHTML='';if(el('viewer').open)el('viewer').close();el('printBody').innerHTML='';
  signedIn=false;
  sessionId=null;
  flowUnit='all';flowQ='all';closeDrawer();el('toggle').hidden=true;el('signOut').hidden=true;el('account').textContent='';
  floorUnit='all';
  editId='';
  screen='centre';
  const action=setup?'setup':'login';
  root.innerHTML=`<div class="welcome"><div><div class="authart">${ill(0)}${ill(1)}${ill(2)}</div><h1>YarnOS</h1><p>${t('edition')} · 3.2</p></div><section class="auth"><h1>${t(action)}</h1><form data-action="${action}">
    ${credentials(setup)}
    ${field('device','label','text','maxlength="48"')}
    ${setup&&!standalone ? field('key','setup','password','autocomplete="off"'):''}
    <button class="primary">${t(action)}</button></form></section></div>`;
  root.querySelector('[name=label]').value=previewStore.getItem('yarnos.label') || (location.protocol==='content:'?'Android':'');
  say(message);
}

async function accountRequest(db, input, user, record) {
  const {action, role, unit, password, label} = input;
  const login = input.login?.trim().toLowerCase();
  const account = db.users.find(u => u.login === login);
  if (!/^[a-z0-9._-]{3,40}$/.test(login) || password.length<10 || password.length>128) return {result:'invalid'};
  if(action==='add' || action==='setup') {
    const owner = action==='setup';
    if(owner ? db.users.length : user?.role!=='owner') return {result:'denied'};
    if(!owner && (!['worker','helper'].includes(role) || !db.factory.units.some(u=>u.code===unit))) return {result:'invalid'};
    if(account) return {result:'duplicate'};
    const salt = previewId();
    const proof = await passwordProof(password,salt);
    db.users.push({login,role:owner?'owner':role,unit:owner?null:unit,language:input.language,enabled:true,salt,proof});
    if(!owner) return record('add',login);
    const id = previewId();
    db.devices.push({id,login,label,state:'approved',client:input.client});
    const response = record('setup',id);
    sessionId=id;
    return response;
  }
  if(action==='login') {
    if(!account?.enabled || await passwordProof(password,account.salt)!==account.proof) return record('denied');
    let own = db.devices.find(d=>d.login===login&&d.client===input.client);
    if(!own) {
      own={id:previewId(),login,label,state:'approved',client:input.client};
      db.devices.push(own);
    }
    // An owner-created staff account also authorizes previously pending sign-ins.
    if(own.state==='pending' && ['helper','worker'].includes(account.role)) {
      own.state='approved';
    }
    if(own.state!=='approved') return record(own.state,own.id,login,own.label);
    own.label=label;own.lastSeen=new Date().toISOString();
    const response=record('login',own.id,login,own.label);
    sessionId=own.id;
    return response;
  }

}
