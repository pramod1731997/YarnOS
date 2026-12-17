// Machine floor, unit filters and the two-motor editor.

let floorUnit='all';
let editId='';

function motorEditor(side,motor){
  const options=(key,values)=>values.map(v=>`<option value="${v}" ${motor[key]===v?'selected':''}>${t(v)}</option>`).join('');
  return `<fieldset><legend>${t('motor')} ${side}</legend>
    <label>${t('state')}<select name="${side}state">${options('state',['idle','active','repair'])}</select></label>
    <label>${t('quality')}<input name="${side}quality" list="savedQualities" maxlength="20" placeholder="Q01" value="${escapeText(motor.quality)}"></label>
    <div class="cols"><label>TPM<input type="number" min="0.01" step="any" name="${side}tpm" value="${motor.tpm}"></label>
    <label>${t('direction')}<select name="${side}direction">${options('direction',['S','Z'])}</select></label></div>
    <div class="cols">${num(side+'power','powerRating',motor.power||'','0.01',true)}${choose(side+'rating','powerUnit',['kW','HP'],motor.rating||'kW')}</div>
  </fieldset>`;
}
function machineEditor(machine){
  const id=machineId(machine);
  return `<section class="editor"><div class="row"><h2>${t('editMotor')} · ${id}</h2>${button('cancel')}</div>
    <form data-action="saveMachine">
      <input type="hidden" name="target" value="${id}"><input type="hidden" name="revision" value="${machine.revision}">
      <div class="cols">${numeric('firstNumber','number',machine.number)}${numeric('spindles','spindles',machine.spindles)}</div>
      ${box('label','machineLabel','text',machine.label||'',true,'maxlength="60"')}${when('created','inService',machine.created||staffToday())}
      ${num('fullCone','fullCone',machine.fullCone?kg(machine.fullCone):'','0.001',true)}
      <div class="motorForms">${motorEditor('A',machine.A)}${motorEditor('B',machine.B)}</div>
      ${button('both')}<button class="primary">${t('saveMachine')}</button>
    </form></section>`;
}
function machineCard(machine,context){
 const {f,byMotor,packed}=context,id=machineId(machine),d=staffData(f),pack=packed.get(id)||0
 const item=side=>{
  const a=staffLatest(d,id+'-'+side),p=d.people.find(p=>p.id===(a.cover||a.base)),m=machine[side],s=byMotor.get(id+side)
  const color=(/^(?:[a-z]+|#[0-9a-f]{6})$/i.test(p?.colour||'')?p.colour:'#83968d')
  return '<button class="motor" type="button" '+(s?'data-action="packing" data-station="'+E(s.key)+'"':'disabled')+'><b>'+side+'</b><span><i style="background:'+color+'"></i>'+E(p?p.name+' · '+p.colour:'—')+'<small>'+E(m.quality)+' · '+m.tpm+' '+m.direction+'</small></span><em class="'+m.state+'">'+t(m.state)+'</em></button>'
 }
 return '<article class="machineArt"><div class="row"><div><small>'+machine.spindles+' '+t('spindles')+'</small><h2>'+id+' '+E(machine.label||'')+'</h2></div>'+ill(1)+'</div>'+item('A')+item('B')+'<div class="row foot"><b>'+kg(pack)+' kg</b>'+button('edit',id)+'</div></article>'
}
function floorPage(factory){
  const byMotor=new Map(stations(factory,currentView.me).map(s=>[s.mid+s.side,s]));
  const packed=new Map(),today=staffToday();
  for(const c of livePacks(factory))if(c.date===today)packed.set(c.mid,(packed.get(c.mid)||0)+c.g);
  const active=factory.machines.filter(m=>floorUnit==='all'||m.unit===floorUnit)
    .sort((a,b)=>a.unit.localeCompare(b.unit,undefined,{numeric:true})||a.number-b.number);
  const motors=active.flatMap(m=>[m.A,m.B]);
  const counts=[['machines',active.length],['spindles',active.reduce((sum,m)=>sum+m.spindles,0)],
    ['motorRun',motors.filter(m=>m.state==='active').length+' / '+motors.length],
    ['repair',motors.filter(m=>m.state==='repair').length]];
  return `<div class="row heading"><h1>${t('floor')}</h1>
    <select id="floorUnit" aria-label="${t('unit')}"><option value="all">${t('all')}</option>
    ${unitOptions(factory,floorUnit)}</select></div>
    <div class="metrics">${counts.map(([key,value])=>`<article><p>${t(key)}</p><strong>${value}</strong></article>`).join('')}</div>
    <div class="row heading"><h2>${t('motors')}</h2>${button('factory')}</div>
    <div class="floorGrid">${active.length?active.map(machine=>machineCard(machine,{f:factory,byMotor,packed})).join(''):'<p>'+t('emptyFloor')+'</p>'}</div>`;
}
function mountFactory(page,factory) {
  if(screen==='factory'){
    page.innerHTML=factoryPage(factory);
    const select=el('batchUnit');
    select.onchange=()=>{
      const next=factory.machines.reduce((max,m)=>m.unit===select.value?Math.max(max,m.number):max,0)+1;
      select.form.elements.start.value=next;
    };
    select.onchange();
    return;
  }
  const machine=factory.machines.find(m=>machineId(m)===editId);
  if(machine){
    const codes=rowsOf(factory,'grade');
    page.innerHTML=machineEditor(machine)+'<datalist id="savedQualities">'+codes.map(g=>'<option value="'+escapeText(g.q)+'">'+escapeText(g.name)+'</option>').join('')+'</datalist>'+
      '<p>'+t('pickQuality')+' · '+codes.map(g=>escapeText(g.q)).join(', ')+'</p>';
    return;
  }
  page.innerHTML=floorPage(factory);
  el('floorUnit').onchange=event=>{
    floorUnit=event.target.value;
    mountFactory(page,factory);
  };
}
