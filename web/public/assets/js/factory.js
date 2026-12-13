// Company and unit registration, machine validation and configuration changes.

// Existing preview accounts use U01 and U02. Keep their unit codes stable.
function initialFactory() {
  return {
    units:[{code:'U01', name:''},{code:'U02', name:''}],
    companies:[],
    machines:[]
  };
}
const machineId = m => m.unit+'-M'+String(m.number).padStart(2,'0');
const validInt = n => Number.isSafeInteger(n) && n>0;
const newMotor = () => ({state:'idle',quality:'',tpm:'',direction:'S'});
const factoryActions=['addUnit','renameUnit','addCompany','addMachines','saveMachine'];

function changeFactory(factory,input,record) {
  const {units,companies,machines}=factory;
  const unit=units.find(u=>u.code===input.unit);
  const name=String(input.name??'').trim().replace(/\s+/g,' ');
  const sameName=value=>value.toLowerCase()===name.toLowerCase();
  if(['addUnit','renameUnit','addCompany'].includes(input.action) && (!name || name.length>80))
    return {result:'invalid'};
  switch(input.action){
    case 'addCompany':
      if(companies.some(sameName)) return {result:'conflict'};
      companies.push(name);
      return record(input.action,name);
    case 'addUnit':
    case 'renameUnit': {
      if(input.action==='renameUnit' && !unit) return {result:'invalid'};
      if(units.some(u=>sameName(u.name) && (input.action==='addUnit'||u!==unit)))
        return {result:'conflict'};
      if(input.action==='addUnit'){
        const code='U'+String(units.length+1).padStart(2,'0');
        units.push({code,name});
        return record(input.action,code+' · '+name);
      }
      const before=unit.name;
      unit.name=name;
      return record(input.action,unit.code+' · '+before+' → '+name);
    }
    case 'addMachines': {
      const start=Number(input.start);
      const count=Number(input.count);
      const spindles=Number(input.spindles);
      if(!unit || ![start,count,spindles].every(validInt) ||
        !Number.isSafeInteger(start+count) || count>500) return {result:'invalid'};
      if(machines.some(m=>m.unit===unit.code && m.number>=start && m.number<start+count))
        return {result:'conflict'};
      const created=input.created||staffToday();
      if(!/^20\d\d-\d\d-\d\d$/.test(created)||!Number.isFinite(Date.parse(created))||isoDay(new Date(created))!==created||created>staffToday())return {result:'invalid'};
      const batch=Array.from({length:count},(_,offset)=>({
        unit:unit.code,number:start+offset,spindles,created,revision:1,A:newMotor(),B:newMotor()
      }));
      machines.push(...batch);
      return record(input.action,machineId(batch[0])+' → '+machineId(batch[count-1])+' · '+spindles);
    }
    case 'saveMachine': {
      const machine=machines.find(m=>machineId(m)===input.target);
      if(!machine || machine.revision!==Number(input.revision)) return {result:'stale'};
      const next={...machine,spindles:Number(input.spindles),revision:machine.revision+1};
      if(!validInt(next.spindles)) return {result:'invalid'};
      for(const side of ['A','B']){
        const state=input[side+'state'];
        const quality=String(input[side+'quality']??'').trim().toUpperCase();
        const tpm=input[side+'tpm'] ? Number(input[side+'tpm']) : '';
        const direction=input[side+'direction'];
        if(!['idle','active','repair'].includes(state)|| !['S','Z'].includes(direction))
          return {result:'invalid'};
        if((quality || tpm!=='' || state==='active') &&
          (!/^[A-Z0-9_-]{1,20}$/.test(quality) || !Number.isFinite(tpm) || tpm<=0))
          return {result:'configError'};
        next[side]={state,quality,tpm,direction};
      }
      const describe=m=>[m.spindles,...['A','B'].map(side=>{
        const motor=m[side];
        return [side,motor.state,motor.quality,motor.tpm,motor.direction].join(' ');
      })].join(' · ');
      const before=describe(machine);
      Object.assign(machine,next);
      return record(input.action,input.target+' · '+before+' → '+describe(next));
    }
  }
}

const unitTitle=u=>u.code+(u.name?' · '+escapeText(u.name):'');
function unitOptions(factory,selected) {
  return factory.units.map(u=>`<option value="${u.code}" ${selected===u.code?'selected':''}>${unitTitle(u)}</option>`).join('');
}
function numeric(name,key,value,max=''){
  return field(key,name,'number',`min="1" step="1" value="${value}" ${max?'max="'+max+'"':''}`);
}
function factoryPage(factory){
  const names=factory.units.map(u=>`<form class="inline" data-action="renameUnit">
    <input type="hidden" name="unit" value="${u.code}">
    <label>${u.code}<input name="name" maxlength="80" required value="${escapeText(u.name)}" placeholder="${t('unitName')}"></label>
    <button>${t('renameUnit')}</button></form>`).join('');
  const addName=(action,key)=>`<form class="inline" data-action="${action}">
    ${field(key,'name','text','maxlength="80"')}<button class="primary">${t(action)}</button></form>`;
  return `<div class="row heading"><div><h1>${t('factory')}</h1><p>${t('factoryIntro')}</p></div>${button('floor')}</div>
    <div class="setupGrid"><section><h2>${t('totalUnits')}</h2><p>${t('unitHint')}</p>${names}
      ${addName('addUnit','unitName')}</section>
    <section><h2>${t('addMachines')}</h2>
      <form data-action="addMachines">
        <label>${t('unit')}<select id="batchUnit" name="unit">${unitOptions(factory,floorUnit)}</select></label>
        <div class="cols">${numeric('start','firstNumber',1)}${numeric('count','quantity',1,500)}</div>
        ${numeric('spindles','each',400)}${when('created','inService')}
        <button class="primary">${t('addMachines')}</button>
      </form></section>
    <section><h2>${t('companies')}</h2>
      ${factory.companies.map(name=>line(name,'')).join('')}
      ${addName('addCompany','companyName')}</section></div>`;
}
