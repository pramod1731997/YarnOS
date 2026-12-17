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
  if(['addUnit','renameUnit','addCompany'].includes(input.action) && (!name || name==='*' || name.length>80))
    return {result:'invalid'};
  switch(input.action){
    case 'addCompany':
      if(companies.some(sameName)||rowsOf(factory,'companyEdit').some(e=>e.aliases.some(sameName))) return {result:'conflict'};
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
      if(input.basis!==undefined&&input.basis!==unit.name)return {result:'stale'};
      const before=unit.name;
      unit.name=name;
      if(input.heatEnabled!==undefined)unit.heatEnabled=input.heatEnabled==='yes';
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
      if(spindles%2)return {result:'evenOnly'};
      const created=input.created||staffToday();
      if(locked(factory,created))return {result:'yearLock'};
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
      if(!validInt(next.spindles)||next.spindles%2)return {result:'evenOnly'};
      const created=input.created||machine.created;
      if(created!==machine.created){
        try{day(created)}catch{return {result:'invalid'}}
        if(created>staffToday())return {result:'staffOrder'};
        if(locked(factory,created)||machine.created&&locked(factory,machine.created))return {result:'yearLock'};
        if(ledger(factory).some(e=>e.mid===input.target&&e.date<created)||staffData(factory).events.some(e=>e.motor.startsWith(input.target+'-')&&e.date<created))return {result:'staffOrder'};
        if(rowsOf(factory,'payrun').some(e=>e.end>=(machine.created&&machine.created<created?machine.created:created)&&staffData(factory).people.some(p=>p.id===e.worker&&p.role==='staffEngineer')))return {result:'paidLock'};
        next.created=created;
      }
      if(input.number!==undefined&&Number(input.number)!==machine.number){
        const n=Number(input.number);
        if(!validInt(n)||machines.some(m=>m.unit===machine.unit&&m.number===n))return {result:'conflict'};
        if(ledger(factory).some(e=>e.mid===input.target)||staffData(factory).events.some(e=>e.motor.startsWith(input.target+'-')))return {result:'usedNumber'};
        next.number=n;
      }
      if(input.fullCone!==undefined){
        try{next.fullCone=input.fullCone?scaled(input.fullCone,3,1,99999):0}catch{return {result:'invalid'}}
      }
      if(input.label!==undefined){
        next.label=input.label.trim();if(next.label.length>60)return {result:'invalid'};
      }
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
        if(quality&&!gradeOf(factory,quality))return {result:'needGrade'};
        if(tpm&&Math.abs(tpm*100-Math.round(tpm*100))>0.00001)return {result:'invalid'};
        const prior=machine[side],changed=prior.quality!==quality||prior.tpm!==tpm||prior.direction!==direction;
        const power=input[side+'power']??prior.power??'';
        if(power&&(!(Number(power)>0)||!Number.isFinite(Number(power))))return {result:'invalid'};
        const rating=input[side+'rating']||prior.rating||'kW';
        if(!['kW','HP'].includes(rating))return {result:'invalid'};
        next[side]={state,quality,tpm,direction,power,rating};
        if(changed&&prior.quality)next[side].since=staffToday();
        else if(prior.since)next[side].since=prior.since;
      }
      const describe=m=>[machineId(m),m.label,m.created,m.spindles,m.fullCone,...['A','B'].map(side=>{
        const motor=m[side];
        return [side,motor.state,motor.quality,motor.tpm,motor.direction,motor.power,motor.rating].join(' ');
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
    <input type="hidden" name="unit" value="${u.code}">${hid("basis",u.name)}
    <label>${u.code}<input name="name" maxlength="80" required value="${escapeText(u.name)}" placeholder="${t('unitName')}"></label>
    ${choose('heatEnabled','hasHeat',[['yes',t('heatYes')],['no',t('heatNo')]],u.heatEnabled===false?'no':'yes')}
    <button>${t('renameUnit')}</button></form>`).join('');
  const addName=(action,key)=>`<form class="inline" data-action="${action}">
    ${field(key,'name','text','maxlength="80"')}<button class="primary">${t(action)}</button></form>`;
  return `<div class="row heading"><div><h1>${t('factory')}</h1><p>${t('factoryIntro')}</p></div>${button('floor')}</div>
    ${setupHub(factory)}<div class="setupGrid"><section><h2>${t('totalUnits')}</h2><p>${t('unitHint')}</p>${names}
      ${addName('addUnit','unitName')}</section>
    <section><h2>${t('addMachines')}</h2>
      <form data-action="addMachines">
        <label>${t('unit')}<select id="batchUnit" name="unit">${unitOptions(factory,floorUnit)}</select></label>
        <div class="cols">${numeric('start','firstNumber',1)}${numeric('count','quantity',1,500)}</div>
        ${numeric('spindles','each',400)}${when('created','inService')}
        <button class="primary">${t('addMachines')}</button>
      </form></section>
    <section><h2>${t('companies')}</h2>
      ${factory.companies.map(name=>setupRename('companyEdit',name,name,String(ledger(factory).length))).join('')}
      ${addName('addCompany','companyName')}</section></div>`;
}
