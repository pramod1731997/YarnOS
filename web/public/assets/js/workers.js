// Workforce records for the standalone preview. Called after the owner check.
Object.assign(words,{
 workers:['Workforce','कर्मचारी','कर्मचारी'],
 staffSave:['Save profile','प्रोफ़ाइल सहेजें','माहिती जतन करा'],
 staffAssign:['Save motor assignment','मोटर आवंटन सहेजें','मोटर नेमणूक जतन करा'],
 staffNew:['New employee','नया कर्मचारी','नवीन कर्मचारी'],
 staffName:['Full name','पूरा नाम','पूर्ण नाव'],
 staffPhone:['Mobile (optional)','मोबाइल (वैकल्पिक)','मोबाईल (ऐच्छिक)'],
 staffDate:['Effective date','लागू तारीख','लागू दिनांक'],
 staffJoin:['Joining date','नियुक्ति की तारीख','रुजू दिनांक'],
 staffColour:['Colour name','रंग का नाम','रंगाचे नाव'],
 staffPay:['Pay basis','वेतन प्रकार','वेतन प्रकार'],
 staffRate:['Monthly ₹','मासिक ₹','मासिक ₹'],
 staffFee:['₹ per machine per month','प्रति मशीन मासिक ₹','प्रति यंत्र मासिक ₹'],
 staffFixed:['Fixed','निश्चित','निश्चित'],
 staffKg:['Packed net kg','पैकिंग शुद्ध किलो','पॅकिंग निव्वळ किलो'],
 staffEngineer:['Engineer','इंजीनियर','अभियंता'],
 staffStatus:['Employment','स्थिति','स्थिती'],
 staffActive:['Active','कार्यरत','कार्यरत'],
 staffLeave:['On leave','छुट्टी पर','रजेवर'],
 staffLeft:['Left permanently','काम छोड़ा','काम सोडले'],
 staffLink:['Optional login','वैकल्पिक लॉगिन','ऐच्छिक लॉगिन'],
 staffDocs:['Checked offline · tick only','ऑफ़लाइन जाँच · केवल टिक करें','ऑफलाइन तपासणी · फक्त खूण करा'],
 staffChange:['Fixed pay cutoff · owner-approved net kg','निश्चित वेतन समाप्ति · स्वीकृत शुद्ध किलो','निश्चित वेतन समाप्ती · मंजूर निव्वळ किलो'],
 staffOn:['On motors','मोटर पर','मोटरवर'],
 staffOff:['Awaiting heat setting','हीट सेटिंग बाकी','हीट सेटिंग प्रलंबित'],
 staffUnits:['Service units','सेवा यूनिट','सेवा युनिट'],
 staffHistory:['History','इतिहास','इतिहास'],
 staffRegular:['Regular','नियमित','नियमित'],
 staffCover:['Temporary cover','अस्थायी बदली','तात्पुरती बदली'],
 staffResume:['End cover','बदली समाप्त','बदली संपवा'],
 staffRelease:['Release motor','मोटर खाली करें','मोटर रिकामी करा'],
 staffFree:['Unassigned','खाली','रिकामी'],
 staffConflict:['Colour or login already assigned in this unit.','रंग या लॉगिन पहले से उपयोग में है।','रंग किंवा लॉगिन आधीच वापरात आहे.'],
 staffBusy:['End cover and release assigned motors before transfer or departure.','बदली खत्म कर मोटर खाली करें।','बदली संपवून मोटर रिकामी करा.'],
 staffCut:['Use the 1st or 16th and enter both weights, including zero.','1 या 16 तारीख चुनें और दोनों वजन भरें।','१ किंवा १६ तारीख निवडा व दोन्ही वजन भरा.'],
 staffOrder:['Use a date from the latest change through today.','पिछले बदलाव से आज तक की तारीख डालें।','मागील बदलापासून आजपर्यंतची तारीख द्या.'],
 staffReload:['Records changed. Reopen Workforce.','कर्मचारी पेज फिर खोलें।','कर्मचारी पान पुन्हा उघडा.'],
 staffConfirm:['Permanently close this profile and disable its linked login?','प्रोफ़ाइल और लॉगिन बंद करें?','प्रोफाइल आणि लॉगिन बंद करायचे?'],
 staffNotice:['Leaving permanently disables the linked login. Keep identity and bank documents offline.','काम छोड़ने पर लॉगिन बंद होगा। दस्तावेज़ ऑफलाइन रखें।','काम सोडल्यावर लॉगिन बंद होईल. कागदपत्रे ऑफलाइन ठेवा.'],
 staffID:['Aadhaar','आधार','आधार'],staffBank:['Bank','बैंक','बँक'],staffPhoto:['Photo','फ़ोटो','फोटो']
});
const staffToday=()=>new Date(Date.now()+19800000).toISOString().slice(0,10);
const staffRoles=['worker','helper','staffEngineer'];
const staffStates=['staffActive','staffLeave','staffLeft'];
const staffModes=['staffRegular','staffCover','staffResume','staffRelease'];
const staffDocs=['staffID','staffBank','staffPhoto'];
const staffActions=['staffSave','staffAssign'];
// 3.0 employee profiles stored rupees. New records and all calculations use paise.
const salaryPaise=p=>p.amountPaise??Math.round((p.amount||0)*100);
const staffData=f=>f.workforce??{people:[],events:[],version:0};
const staffLatest=(data,motor)=>data.events.findLast(e=>e.motor===motor)??{base:'',cover:''};
const staffMotorIds=f=>f.machines.flatMap(m=>['A','B'].map(side=>machineId(m)+'-'+side));
const staffInvolved=(e,id)=>[e.base,e.cover,e.previous,e.previousCover].includes(id);
function changeStaff(db,x,record,operator){
 const f=db.factory,d=staffData(f),fail=result=>({result});
 const units=f.units.map(u=>u.code),motors=staffMotorIds(f);
 const date=x.date,person=d.people.find(p=>p.id===x.id);
 if(String(d.version)!==x.version)return fail('staffReload');
 if(!/^\d{4}-\d\d-\d\d$/.test(date)||!Number.isFinite(Date.parse(date))||
    new Date(date).toISOString().slice(0,10)!==date||date>staffToday()||date<'1900-01-01')return fail('staffOrder');
 const actor=operator||db.users.find(u=>u.role==='owner').login,at=new Date().toISOString();
 let subject;
 if(x.action==='staffSave'){
   if((x.id&&!person)||person?.status==='staffLeft')return fail('invalid');
   const role=person?.role??x.role,worker=role==='worker',engineer=role==='staffEngineer';
   const name=(x.fullName||'').trim(),phone=(x.phone||'').trim();
   const service=engineer?units.filter(u=>x['serve'+u]==='on'):[x.unit];
   const unit=service[0],colour=worker?(x.colour||'').trim().replace(/\s+/g,' '):'';
   const pay=worker?x.pay:engineer?'staffFee':'staffFixed';
   const amount=pay==='staffKg'?0:Number(x.amount),link=engineer?'':x.link||'';
   if(!staffRoles.includes(role)||!staffStates.includes(x.status)||!units.includes(unit)||
      !name||name.length>80||(phone&&!/^\d{10}$/.test(phone))||
      (worker&&(!colour||colour.length>30||!['staffFixed','staffKg'].includes(pay)))||
      (pay!=='staffKg'&&(!/^\d{1,8}(\.\d{1,2})?$/.test(x.amount)||!(amount>0)))||
      (!person&&x.status==='staffLeft'))return fail('invalid');
   if(person&&(date<person.date||d.events.some(e=>staffInvolved(e,x.id)&&e.date>date)))return fail('staffOrder');
   if(person&&(unit!==person.unit||x.status==='staffLeft')&&motors.some(m=>{
     const e=staffLatest(d,m);return e.base===x.id||e.cover===x.id;
   }))return fail('staffBusy');
   if(person&&x.status==='staffLeave'&&motors.some(m=>staffLatest(d,m).cover===x.id))return fail('staffBusy');
   if(d.people.some(p=>p!==person&&p.status!=='staffLeft'&&
       ((link&&p.link===link)||(colour&&p.unit===unit&&p.colour.toLowerCase()===colour.toLowerCase()))))return fail('staffConflict');
   // A backdated profile cannot overlap a colour held before a transfer or exit.
   if(colour&&d.people.some(p=>p!==person&&p.history.some((h,i)=>
     h.unit===unit&&h.status!=='staffLeft'&&h.colour.toLowerCase()===colour.toLowerCase()&&
     (p.history[i+1]?.date??'9999-12-31')>date)))return fail('staffConflict');
   if(x.status==='staffLeft'&&link!==person.link)return fail('invalid');
   const login=db.users.find(u=>u.login===link&&u.role===role);
   if(link&&(!login||(login.unit!==unit&&person?.link!==link)))return fail('invalid');
   const id=person?.id??'W'+String(d.people.length+1).padStart(4,'0');
   const snapshot={id,name,phone,role,unit,service,colour,status:x.status,pay,amountPaise:Math.round(amount*100),link,date,actor,at,
     joined:person?.joined??date,docs:staffDocs.filter(k=>x[k]==='on')};
   if(worker&&person?.pay==='staffFixed'&&pay==='staffKg'){
     if(!['01','16'].includes(date.slice(-2))||![x.onKg,x.offKg].every(v=>/^\d{1,6}(\.\d{1,3})?$/.test(v)))return fail('staffCut');
     snapshot.cutoff={onGrams:Math.round(x.onKg*1000),offGrams:Math.round(x.offKg*1000)};
   }
   if(login){login.unit=unit;if(x.status==='staffLeft')login.enabled=false}
   const next={...snapshot,history:[...(person?.history??[]),snapshot]};
   if(person)d.people[d.people.indexOf(person)]=next;else d.people.push(next);
   subject=id;
 }else{
   if(!motors.includes(x.motor)||!staffModes.includes(x.mode))return fail('invalid');
   const machine=f.machines.find(m=>machineId(m)===x.motor.slice(0,-2));
   if(machine?.created&&date<machine.created)return fail('staffOrder');
   const last=staffLatest(d,x.motor);
   let {base,cover}=last;
   if(date<last.date||d.people.some(p=>(p.id===base||p.id===cover)&&date<p.date))return fail('staffOrder');
   if(['staffRegular','staffCover'].includes(x.mode)){
     if(!person||person.role!=='worker'||person.status!=='staffActive'||!x.motor.startsWith(person.unit+'-')||
       person.id===base||cover||date<person.date)return fail('invalid');
     if(x.mode==='staffCover'){if(!base)return fail('invalid');cover=x.id}
     else base=x.id;
   }else if(x.mode==='staffResume'){if(!cover)return fail('invalid');cover=''}
   else {if(!base||cover)return fail('invalid');base=''}
   d.events.push({motor:x.motor,base,cover,previous:last.base,previousCover:last.cover,date,at,actor,mode:x.mode});
   subject=x.motor+' · '+(cover||base||'—');
 }
 d.version++;
 f.workforce=d;
 return record(x.action,subject);
}

let openEngineerForm=false;
function mountStaff(page,data){
 const f=data.factory,d=staffData(f),esc=escapeText;
 const opt=(v,title,chosen)=>`<option value="${esc(v)}" ${v===chosen?'selected':''}>${esc(title)}</option>`;
 const select=(key,name,html)=>`<label>${t(key)}<select name="${name}">${html}</select></label>`;
 const list=(arr,val)=>arr.map(k=>opt(k,t(k),val)).join('');
 const check=(name,title,on)=>`<label><input style="width:auto;min-height:auto" type="checkbox" name="${name}" ${on?'checked':''}> ${esc(title)}</label>`;
 const hidden=(name,val)=>`<input type="hidden" name="${name}" value="${esc(val)}">`;
 const dateInput=(key,min='1900-01-01')=>field(key,'date','date',`min="${min}" max="${staffToday()}" value="${staffToday()}"`);
 const version=hidden('version',d.version),who=id=>d.people.find(p=>p.id===id);
 const title=p=>[p.id,p.name,p.colour].filter(Boolean).join(' · ');
 const payText=p=>t(p.pay)+(salaryPaise(p)?' '+cash(salaryPaise(p)):'');
 const describe=p=>[p.service.join(', '),t(p.role),t(p.status),payText(p)].join(' · ');
 const submit=key=>`<button class="primary">${t(key)}</button>`;
 const rows=d.people.map(p=>line(title(p),describe(p),`<button type="button" data-person="${p.id}">${t('staffHistory')} ›</button>`)).join('');
 const motors=staffMotorIds(f);
 const motorText=m=>{
   const e=staffLatest(d,m),p=who(e.cover||e.base);
   return m+' · '+(p?title(p)+' · '+t(p.status):t('staffFree'))+(e.cover?' ('+t('staffCover')+')':'');
 };
 page.innerHTML=`<section><div class="row heading"><h1>${t('workers')} · ${d.people.length}</h1>
   <button type="button" id="newEngineer">+ ${t('addEngineer')}</button>
   <button type="button" data-person="">+ ${t('staffNew')}</button></div><p>${t('staffNotice')}</p>${rows}</section>
   <div class="pair"><section id="staffEditor"></section><section id="staffMotors"></section></div>`;
 const editor=el('staffEditor'),board=el('staffMotors');
 function edit(p,role='worker'){
   const history=p?[...p.history.map(h=>({at:h.at,html:line(h.date+' · '+title(h),describe(h)+(h.cutoff?' · '+t('staffChange')+' '+h.cutoff.onGrams/1000+' + '+h.cutoff.offGrams/1000:'')+' · '+h.actor)})),
     ...d.events.filter(e=>staffInvolved(e,p.id)).map(e=>({at:e.at,html:line(e.date+' · '+e.motor,t(e.mode)+' · '+(e.cover||e.base||'—')+' · '+e.actor)}))]
     .sort((a,b)=>b.at.localeCompare(a.at)).map(h=>h.html).join(''):'';
   editor.innerHTML=`<h2>${p?esc(title(p)):t(role==='staffEngineer'?'addEngineer':'staffNew')}</h2>`+
     (p?`<p>${t('staffJoin')} · ${p.joined}</p>`:'')+
     (p?.status==='staffLeft'?'':`<form data-action="staffSave">${version}${hidden('id',p?.id??'')}
     ${field('staffName','fullName','text','maxlength="80" value="'+esc(p?.name??'')+'"')}
     <label>${t('staffPhone')}<input name="phone" type="tel" pattern="[0-9]{10}" value="${esc(p?.phone??'')}"></label>
     ${p?hidden('role',p.role)+t(p.role):select('role','role',list(staffRoles,role))}
     ${select('staffStatus','status',list(p?staffStates:staffStates.slice(0,2),p?.status))}
     ${dateInput(p?'staffDate':'staffJoin',p?.date)}
     <div id="staffFields"></div><p>${t('staffDocs')}</p>
     ${staffDocs.map(k=>check(k,t(k),p?.docs.includes(k))).join('')}
     ${submit('staffSave')}</form>`)+(p?'<h2>'+t('staffHistory')+'</h2>'+history:'');
   if(p?.status==='staffLeft')return;
   const form=editor.querySelector('form'),get=k=>form.elements.namedItem(k);
   form.onsubmit=event=>{
     if(get('status').value==='staffLeft'&&!window.confirm(t('staffConfirm'))){
       event.preventDefault();event.stopPropagation();
     }
   };
   function roleFields(){
     const role=get('role').value,engineer=role==='staffEngineer',worker=role==='worker';
     el('staffFields').innerHTML=(engineer?'<p>'+t('staffUnits')+'</p>'+f.units.map(u=>check('serve'+u.code,u.code+' '+u.name,p?.service.includes(u.code))).join(''):
       select('unit','unit',unitOptions(f,p?.unit))+select('staffLink','link',''))+
       (worker?field('staffColour','colour','text','maxlength="30" value="'+esc(p?.colour??'')+'"')+
       select('staffPay','pay',list(['staffFixed','staffKg'],p?.pay)):'')+'<div id="staffMoney"></div>';
     if(!engineer){
       const links=()=>get('link').innerHTML=opt('','—','')+data.users.filter(u=>u.role===role&&(u.unit===get('unit').value||u.login===p?.link)).map(u=>opt(u.login,u.login,p?.link)).join('');
       get('unit').onchange=links;links();
     }
     function money(){
       el('staffMoney').innerHTML=worker&&get('pay').value==='staffKg'?
         (p?.pay==='staffFixed'?'<p>'+t('staffChange')+'</p>'+field('staffOn','onKg','number','min="0" step="0.001"')+field('staffOff','offKg','number','min="0" step="0.001"'):''):
         field(engineer?'staffFee':'staffRate','amount','number','min="0.01" step="0.01" value="'+((p&&salaryPaise(p)/100)||(engineer?1500:''))+'"');
     }
     if(worker)get('pay').onchange=money;
     money();
   }
   get('role').onchange=roleFields;roleFields();
 }
 page.querySelectorAll('[data-person]').forEach(b=>b.onclick=()=>{edit(who(b.dataset.person));editor.scrollIntoView({block:'start'})});
 el('newEngineer').onclick=()=>{edit(null,'staffEngineer');editor.scrollIntoView({block:'start'})};
 edit(null,openEngineerForm?'staffEngineer':'worker');openEngineerForm=false;
 board.innerHTML='<h2>'+t('motors')+'</h2>';
 if(!motors.length){board.innerHTML+=button('factory');return}
 board.innerHTML+=`<form data-action="staffAssign">${version}${select('motor','motor',motors.map(m=>opt(m,motorText(m))).join(''))}
   <div id="staffChoice"></div>${dateInput('staffDate')}${submit('staffAssign')}</form>`+
   motors.map(m=>line(motorText(m),staffLatest(d,m).date||'')).join('');
 const motor=board.querySelector('[name=motor]');
 function choice(){
   const m=motor.value,e=staffLatest(d,m);
   const modes=e.cover?['staffResume']:e.base?['staffCover','staffRegular','staffRelease']:['staffRegular'];
   el('staffChoice').innerHTML=select('staffAssign','mode',list(modes))+select('worker','id',opt('','—','')+
     d.people.filter(p=>p.role==='worker'&&p.status==='staffActive'&&p.id!==e.base&&m.startsWith(p.unit+'-')).map(p=>opt(p.id,title(p))).join(''));
   const mode=board.querySelector('[name=mode]'),id=board.querySelector('[name=id]');
   mode.onchange=()=>{id.disabled=['staffResume','staffRelease'].includes(mode.value);id.parentElement.hidden=id.disabled;id.required=!id.disabled};
   mode.onchange();
 }
 motor.onchange=choice;choice();
}
