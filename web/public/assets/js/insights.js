// Management workspace. All financial values are paise and all physical weights are grams.
for(const row of `history|History|इतिहास|इतिहास
company|Company|कंपनी|कंपनी
insights|Planning & review|योजना और समीक्षा|नियोजन आणि आढावा
quote|Supplier quote|आपूर्तिकर्ता भाव|पुरवठादार भाव
booking|Book yarn|यार्न बुक करें|धागा आरक्षित करा
cancelOrder|Cancel balance|शेष रद्द करें|बाकी रद्द करा
policy5|Stock targets & yarn denier|स्टॉक लक्ष्य और डेनियर|साठा लक्ष्य व डेनियर
energy5|Allocate electricity|बिजली विभाजन|वीज वाटप
prefs5|Notification settings|सूचना सेटिंग|सूचना पर्याय
amend|Correct amount or due date|राशि या तारीख सुधारें|रक्कम किंवा तारीख दुरुस्त करा
ownerScope|Change owner access|मालिक अधिकार बदलें|मालक प्रवेश बदला
scope5|Company access|कंपनी अधिकार|कंपनी प्रवेश
owners5|Add business owner|मालिक जोड़ें|मालक जोडा
all5|All factory operations|पूरा कारखाना|पूर्ण कारखाना
enabled5|Enabled|सक्रिय|सक्रिय
price5|₹ per kg before GST|जीएसटी पूर्व ₹ प्रति किलो|जीएसटी आधी ₹ प्रति किलो
gst5|GST %|जीएसटी %|जीएसटी टक्के
order5|Booking reference|बुकिंग क्रमांक|बुकिंग क्रमांक
net5|Before GST ₹|कर पूर्व ₹|करपूर्व ₹
days5|Target days|लक्षित दिन|लक्ष्य दिवस
lead5|Lead days|आपूर्ति दिन|पुरवठा दिवस
cash5|Budget ₹ incl. tax|कर सहित बजट ₹|करासह बजेट ₹
denier5|Denier|डेनियर|डेनियर
loom5|Powerloom %|पावरलूम %|यंत्रमाग %
warp5|Warping %|वार्पिंग %|वार्पिंग %
heat5|Heat % of whole bill within TFO|कुल बिल में हीट % (टीएफओ में)|एकूण बिलात हीट % (टीएफओमध्ये)
digest5|Daily summary|दैनिक सारांश|दैनिक सारांश
alerts5|Stock and warping alerts|स्टॉक और वार्पिंग सूचना|साठा आणि वार्पिंग सूचना
hour5|Send hour IST (0–23)|घंटा (0–23)|तास (0–23)
mark5|Cone lines|कोन रेखाएँ|कोन रेषा
waste5|Waste register|अपशिष्ट रजिस्टर|अपव्यय नोंद
margin5|Costs & sales margins|लागत और लाभ|खर्च व नफा
motors5|Motor capacity|मोटर क्षमता|मोटर क्षमता
review5|Worker trends|कर्मचारी रुझान|कामगार कल
plan5|Purchase plan|खरीद योजना|खरेदी नियोजन
annual5|Financial year reconciliation|वित्त वर्ष मिलान|आर्थिक वर्ष ताळमेळ
supply5|Quotes & bookings|भाव और बुकिंग|भाव आणि बुकिंग
log5|Corrections|सुधार|दुरुस्त्या
flags5|Weight review|वजन जाँच|वजन तपासणी`.split('\n')){
 const [k,...v]=row.split('|');words[k]=v;
}
guideTopics.insights=[
 'Set stock days, spending limit and denier for each unit and quality.|Record supplier quotes and bookings separately. Select a booking when receiving yarn.|Review costs, exceptions and year balances before closing.|Capacity assumes two twists per revolution and continuous operation.',
 'यूनिट और गुणवत्ता के अनुसार दिन, बजट और डेनियर भरें।|भाव और बुकिंग अलग दर्ज करें। खरीद पर बुकिंग चुनें।|लागत और साल का मिलान जाँचें।|क्षमता लगातार चलने का अनुमान है।',
 'युनिट आणि गुणवत्तेनुसार दिवस, बजेट व डेनियर भरा.|भाव आणि बुकिंग स्वतंत्र नोंदवा. खरेदीवेळी बुकिंग निवडा.|खर्च व वर्षाचा ताळमेळ तपासा.|क्षमता सतत कामाचे अनुमान आहे.'];
const yes5=[['yes','✓'],['no','✕']];
const unit5=f=>choose('unit','unit',f.units.map(u=>[u.code,u.code+' '+(u.name||'')]));
const grade5=f=>choose('q','quality',rowsOf(f,'grade').map(g=>[g.q,g.q+' · '+g.name]));
const v5=(en,hi,mr)=>words3(en,hi,mr);
function ownerForms(data){
 if(!isAdmin(data.me))return '';
 const scopes=[['','—'],...data.factory.companies,['*',t('all5')]];
 const access=s=>choose('scope','scope5',scopes,s)+box('note','note');
 return panel('owners5','<p>'+v5('One company gives purchasing and reconciliation access. All factory operations includes payroll, stock and edits. Only the administrator can manage access and backups.','कंपनी से खरीद और मिलान का अधिकार मिलता है। पूरे कारखाने में वेतन शामिल है।','कंपनीसाठी खरेदी आणि ताळमेळ. पूर्ण कारखान्यात वेतन समाविष्ट आहे.')+'</p>'+
 detail('owners5','<form class="entry" data-action="add">'+credentials(true)+hid('role','owner')+access('')+'<button class="primary">'+t('owners5')+'</button></form>')+
 data.users.filter(u=>u.scope).map(u=>'<p>'+E(u.login)+' · '+E(u.scope)+' '+(u.enabled?'✓':'✕')+'</p>'+formFor('ownerScope',hid('target',u.login)+access(u.scope)+choose('enabled','enabled5',yes5,u.enabled?'yes':'no'),false,false)).join(''));
}
function priceCharts5(quotes){
 const groups=new Map();
 for(const r of [...quotes].reverse()){
   const k=JSON.stringify([r.company,r.unit,r.q,r.vendor]);
   if(!groups.has(k))groups.set(k,[]);
   groups.get(k).push(r);
 }
 return [...groups.values()].map(a=>{
   const v=a.slice(-20),last=v.at(-1),max=Math.max(...v.map(r=>r.price)),min=Math.min(...v.map(r=>r.price));
   const points=v.map((r,i)=>[5+290*i/Math.max(1,v.length-1),48-40*(r.price-min)/(max-min||1)]);
   return '<article><b>'+E([last.company,last.unit,last.q,last.vendor].join(' · '))+'</b><p>'+E(v[0].date+' → '+last.date+' · '+cash(last.price)+'/kg')+'</p><svg width="100%" height="62" viewBox="0 0 300 56" role="img" aria-label="'+t('price5')+'"><polyline points="'+points.join(' ')+'" fill="none" stroke="currentColor" stroke-width="2"/>'+points.map(([x,y],i)=>'<circle cx="'+x+'" cy="'+y+'" r="3" fill="currentColor"><title>'+v[i].date+' '+cash(v[i].price)+'</title></circle>').join('')+'</svg></article>';
 }).join('');
}
function purchase5(f){
 const vendors=rowsOf(f,'vendor'),common=choose('company','company',f.companies)+unit5(f)+grade5(f)+choose('ref','vendor',vendors.map(r=>[r.id,r.name]));
 const price=moneyBox('price','price5')+num('gst','gst5','0','0.01');
 const orders=rowsOf(f,'booking'),open=orders.filter(o=>pendingOrder(f,o)>0),bills=rowsOf(f,'buy'),quotes=rowsOf(f,'quote').sort((a,b)=>b.date.localeCompare(a.date)||a.price-b.price);
 const pending=bills.filter(r=>dueFor(f,r)>0);
 const due=box('due','due','date',staffToday());
 const offer=quotes.map(r=>[r.date,r.company,r.unit,r.q,r.vendor,cash(r.price),r.gst/100]);
 const delivery=common+choose('order','order5',open.map(r=>[r.id,r.bill+' · '+r.vendor+' · '+r.q+' · '+kg(pendingOrder(f,r))+' kg']),'',true)+box('bill','bill')+num('kg','kg')+moneyBox('value','net5')+num('gst','gst5',0,'0.01')+due;
 return panel('supply5',formFor('quote',common+price)+formFor('booking',common+price+num('kg','kg')+box('bill','order5')+due)+
 '<p>'+v5('For a booked delivery match company, unit, grade and supplier. Enter the agreed pre-tax total. GST follows the booking.','बुकिंग से कंपनी, यूनिट, गुणवत्ता, आपूर्तिकर्ता मिलाएँ। कर पूर्व कुल भरें।','बुकिंगशी कंपनी, युनिट, गुणवत्ता आणि पुरवठादार जुळवा. करपूर्व एकूण भरा.')+'</p>'+
 formFor('buy',delivery)+formFor('payVendor',choose('ref','bill',pending.map(r=>[r.id,r.company+' · '+r.vendor+' · '+r.bill+' · '+cash(dueFor(f,r))]))+moneyBox())+
 formFor('cancelOrder',choose('ref','order5',open.map(o=>[o.id,o.company+' · '+o.bill+' · '+o.q]))+box('note','note'))+
 detail('quote','<div class="metrics">'+priceCharts5(quotes)+'</div>'+grid(['date','company','unit','quality','vendor','price5','gst5'],offer),true)+
 detail('booking',grid(['order5','company','unit','quality','vendor','price5','kg','remaining','due'],orders.map(o=>[o.bill,o.company,o.unit,o.q,o.vendor,cash(o.price),kg(o.g),kg(pendingOrder(f,o)),o.due+(o.due<staffToday()&&pendingOrder(f,o)?' ⚠':'')])),true)+
 detail('buy',grid(['date','bill','company','vendor','net5','GST','due','balance'],bills.map(r=>[r.date,r.bill,r.company,r.vendor,cash(r.value),cash(r.tax||0),r.due,cash(dueFor(f,r))]))));
}
function edits5(f){
 const editable=ledger(f).filter(r=>['buy','expense','electric','repairJob','finishJob','sale','quote','booking','payVendor','payBill','collectSale'].includes(r.kind)).reverse();
 return panel('log5','<p>'+v5('Enter an entry ID from the register. Original values stay in history. For packed yarn use Void carton and reweigh. Reverse posted slips before correcting pay.','रजिस्टर से प्रविष्टि चुनें। कार्टन रद्द कर पुनः तौलें।','नोंद निवडा. कार्टन रद्द करून पुन्हा वजन करा.')+'</p>'+
 '<label>'+t('ref')+'<select id="amendPick"><option value="">—</option>'+editable.map(r=>'<option value="'+E(r.id)+'">'+E([r.id,r.date,t(r.kind),r.bill,r.name,r.unit,r.q,cash(r.price??r.value)].filter(Boolean).join(' · '))+'</option>').join('')+'</select></label><div id="amendForm"></div>'+
 detail('history',grid(['date','ref','previous','name','note','username'],rowsOf(f,'amend').map(r=>[r.date,r.ref,r.before,r.after,r.note,r.actor]))));
}
function bind5(f){
 const select=el('amendPick');
 if(select)select.onchange=()=>{
  const r=ledger(f).find(z=>z.id===select.value);
  el('amendForm').innerHTML=r?formFor('amend',hid('ref',r.id)+hid('basis',r.version||r.id)+moneyBox('value',r.price?'price5':'value',((r.price??r.value)/100).toFixed(2))+(r.due?box('due','due','date',r.due):'')+box('note','note'),true,false):'';
 };
}
function fy5(f,year){
 const weights=f.weights||livePacks(f).flatMap(c=>companyWeights(f,c).map(p=>({...p,q:c.q,date:c.date})));
 const data=[];
 for(const company of f.companies)for(const {q} of rowsOf(f,'grade')){
  const filter=r=>r.q===q&&fyOf(r.date)===year&&(r.company||f.companies[0])===company;
  const sum=k=>total(rowsOf(f,k).filter(filter),r=>r.g);
  const start=sum('opening'),buy=sum('buy'),made=total(weights.filter(filter),r=>r.g),left=start+buy-made;
  const today=staffToday(),cutoff=plusDays(today,-30),days=Math.max(0,(Date.parse((year+1)+'-04-01')-Date.parse(today))/86400000);
  const recent=total(weights.filter(r=>filter(r)&&r.date>=cutoff&&r.date<today),r=>r.g);
  const need=days&&recent?Math.max(0,Math.round(days*recent/30-left)):null;
  if(start||buy||made)data.push([company,q,kg(start),kg(buy),kg(made),kg(left)+(left<0?' ⚠':''),need===null?'—':kg(need)]);
 }
 const unallocated=f.weights?'':'<p>'+t('freeKg')+' · '+kg(total(livePacks(f).filter(c=>fyOf(c.date)===year&&!companyWeights(f,c).length),c=>c.g))+'</p>';
 return panel('annual5','<h3>FY '+year+'–'+(year+1)+'</h3>'+unallocated+grid(['company','quality','opening','buy','allocate','difference','Est. gap kg · 30d'],data));
}
const target5=(f,unit,q)=>rowsOf(f,'policy5').findLast(r=>r.unit===unit&&r.q===q);
function plan5(f,today){
 const b=books(f),plans=new Map();
 for(const x of rowsOf(f,'policy5'))plans.set(x.unit+'|'+x.q,x);
 return [...plans.values()].map(p=>{
  const same=r=>r.q===p.q&&r.unit===p.unit;
  const raw=b.slot(p.unit,p.q).raw;
  const use=total(rowsOf(f,'issue').filter(r=>same(r)&&r.date>=plusDays(today,-14)&&r.date<today),r=>r.g)/14;
  const due=rowsOf(f,'booking').filter(r=>same(r)&&pendingOrder(f,r)>0);
  const booked=total(due,r=>pendingOrder(f,r));
  const quote=[...new Map(rowsOf(f,'quote').filter(same).sort((a,b)=>a.date.localeCompare(b.date)).map(r=>[r.ref,r])).values()].sort((a,b)=>a.price-b.price)[0];
  const gap=Math.max(0,Math.ceil(use*(p.days+p.lead)-raw-booked));
  const cost=quote&&quote.price*(1+quote.gst/10000);
  const order=cost?Math.min(gap,Math.floor(p.cash*1000/cost)):null;
  const onTime=total(due.filter(o=>o.due>=today&&o.due<=plusDays(today,p.lead)),o=>pendingOrder(f,o));
  return {p,raw,use,booked,gap,quote,order,urgent:raw+onTime<use*p.lead||due.some(o=>o.due<today)};
 });
}
function buying5(f,today){
 const rows=plan5(f,today).map(({p,raw,use,booked,gap,quote,order,urgent})=>[p.unit,p.q,kg(raw),kg(use),kg(booked),kg(gap)+(urgent?' ⚠':''),quote?quote.vendor+' · '+cash(quote.price)+' · '+quote.date:'—',order===null?'—':kg(order)]);
 return panel('plan5',formFor('policy5',unit5(f)+grade5(f)+num('days','days5',15,1)+num('lead','lead5',3,1)+moneyBox('cash','cash5')+num('denier','denier5','','0.01'))+
 '<p>'+v5('Last 14 complete days of TFO issues. Remaining bookings reduce the target. Suggested kg uses the lowest latest pre-tax quote per supplier and this unit-quality budget including tax. Check old quotes and overdue orders before buying.','14 दिन की खपत, बुकिंग और कर सहित बजट पर आधारित। कीमत फिर जाँचें।','१४ दिवसांची मागणी, बुकिंग आणि करासह बजेट. दर पुन्हा तपासा.')+'</p>'+
 grid(['unit','quality','raw','kg/day','booking','Gap kg','quote','Order kg'],rows));
}
function capacity5(rpm,tpm,denier,spindles){
 return rpm&&tpm&&denier?2*rpm*1440*spindles*denier/(tpm*9000000):0;
}
function output5(f,today,packs){
 const rpm=rpmIndex(f),staff=staffData(f),rates=[],trend=new Map();
 const last=plusDays(today,-7),prev=plusDays(today,-14);
 const group=id=>{if(!trend.has(id))trend.set(id,{actual:0,old:0,adjusted:0,oldAdj:0,cones:0});return trend.get(id)};
 for(const c of packs){
   if(c.date<prev||c.date>=today)continue;
   const g=group(c.worker),early=c.date<last;
   g[early?'old':'actual']+=c.g;g[early?'oldAdj':'adjusted']+=c.g*Number(c.spec.split('/')[1])/1000;
   if(!early)g.cones+=c.cones;
 }
 for(const m of f.machines)for(const side of ['A','B']){
   const motor=m[side],mid=machineId(m),key=mid+'-'+side;
   if(motor.state!=='active')continue;
   const reading=rpm.get(key),p=target5(f,m.unit,motor.quality);
   const expected=capacity5(reading?.rpm,motor.tpm,p?.denier,m.spindles/2);
   const rows=packs.filter(c=>c.mid===mid&&c.date>=last&&c.date<today&&c.spec===specOf(motor)&&(c.side===side||c.side==='AB'));
   const actual=total(rows,r=>r.g/(r.side==='AB'?2:1));
   const a=staffLatest(staff,key);
   rates.push([key,a.cover||a.base,specOf(motor),(reading?.rpm||'—')+(rpmNeeded(reading,today)?' ⚠':''),expected?expected.toFixed(2):'—',kg(actual),expected&&(!motor.since||motor.since<=last)&&m.created<=last?(actual/(expected*70)).toFixed(1)+'%':'—']);
 }
 const workers=[...trend].map(([id,g])=>[staff.people.find(w=>w.id===id)?.name||id,g.cones,kg(g.old),kg(g.actual),kg(g.adjusted),g.oldAdj?((g.adjusted/g.oldAdj-1)*100).toFixed(1)+'%':'—']);
 return panel('motors5','<p>'+v5('Seven complete days versus current 24-hour capacity. Two twists/revolution. Combined cartons split equally for comparison only. Delayed packing, setup changes and downtime distort this estimate.','सात दिन की पैकिंग बनाम वर्तमान क्षमता। मिश्रित कार्टन आधे बाँटे।','सात दिवसांचे पॅकिंग व सध्याची क्षमता. मिश्र कार्टन समान विभागले.')+'</p>'+
 grid(['Motor','worker','quality','RPM','Max kg/day','7d kg','%'],rates))+
 panel('review5','<p>'+v5('Seven days vs prior week. Equivalent kg = net kg × TPM / 1000. This estimates twist workload, independent of wages.','समतुल्य किलो = शुद्ध किलो × टीपीएम / 1000। वेतन पर असर नहीं।','समतुल्य किलो = निव्वळ किलो × टीपीएम / 1000. वेतन बदलत नाही.')+'</p>'+
 grid(['worker','cones','Previous kg','7d kg','1000 TPM kg','Δ %'],workers));
}
function margin5(f,month,packs){
 const groups=new Map(),costs=new Map(),bySerial=new Map(packs.map(c=>[c.serial,c]));
 const calc=c=>{
  const key=c.unit+c.date.slice(0,7);
  if(!costs.has(key))costs.set(key,processing(f,c.unit,c.date.slice(0,7)+'-01',monthEnd(c.date.slice(0,7))));
  return costs.get(key);
 };
 const add=(type,name,g,cost,sale)=>{
  const k=type+'|'+name;
  if(!groups.has(k))groups.set(k,{type,name,g:0,cost:0,sold:0,cogs:0,revenue:0});
  const r=groups.get(k);
  if(sale!=null){r.sold+=g;r.cogs+=cost;r.revenue+=sale}else{r.g+=g;r.cost+=cost}
 };
 function tally(c,g,sale,company){
   const u=calc(c),cost=Math.round(g*(c.value/c.g+(u.g?u.cost/u.g:0)));
   for(const [k,n] of [['unit',c.unit],['quality',c.spec],['machine',c.mid]])add(t(k),n,g,cost,sale);
   if(company)add(t('company'),company,g,cost,sale);
   else for(const p of companyWeights(f,c))add(t('company'),p.company,p.g,portion(cost,p.g,g));
 }
 for(const c of packs)if(c.date.startsWith(month))tally(c,c.g);
 for(const s of rowsOf(f,'sale'))if(s.date.startsWith(month)&&bySerial.has(s.serial))tally(bySerial.get(s.serial),s.g,s.value,s.company);
 const lines=[...groups.values()].map(r=>[r.type,r.name,kg(r.g),r.g?cash(Math.round(r.cost*1000/r.g)):'—',kg(r.sold),cash(r.revenue),r.sold?cash(r.revenue-r.cogs):'—']);
 return panel('margin5','<p>'+month+' · '+v5('Estimate using carton yarn cost and posted unit costs spread by net kg in the packing month. Missing wages or power understate costs. Each section describes the same production. Only actual sales earn a margin.','पैकिंग महीने की दर्ज लागत पर अनुमान। वेतन और बिजली दर्ज करें।','पॅकिंग महिन्याच्या नोंदवलेल्या खर्चावर अंदाज. वेतन व वीज खर्च नोंदवा.')+'</p>'+grid(['','name','kg','₹/kg','Sold kg','sale','Margin ₹'],lines));
}
function energy5(f){
 const meters=rowsOf(f,'electric');
 const lines=meters.map(r=>{
   const p=rowsOf(f,'energy5').findLast(e=>e.ref===r.id);
   const amount=n=>n==null?'—':cash(portion(r.value,n,10000));
   return [r.unit,r.month,cash(r.value),r.share/100+'%',p?amount(r.share-p.heatPct):'—',amount(p?.heatPct),amount(p?.loomPct),amount(p?.warpPct)];
 });
 return panel('energy5',formFor('energy5',choose('ref','electric',meters.map(r=>[r.id,r.unit+' · '+r.month+' · TFO '+r.share/100+'%']))+num('heatPct','heat5',0,'0.01')+num('loomPct','loom5',0,'0.01')+num('warpPct','warp5',0,'0.01'))+
 grid(['unit','month','electric','TFO %','TFO ₹','Heat ₹','Loom ₹','Warp ₹'],lines));
}
function review5(f,data,today,packs){
 const prefs=rowsOf(f,'prefs5').at(-1);
 const losses=ledger(f).filter(r=>['adjust','steamLoss'].includes(r.kind));
 const exceptions=packs.filter(c=>c.weightChecked||c.mark);
 return panel('flags5',grid(['date','serial','worker','quality','kg','mark5','✓'],exceptions.slice(-100).reverse().map(c=>[c.date,c.serial,c.worker,c.spec,kg(c.g),c.mark,c.weightChecked?'✓':''])))+
 panel('waste5',formFor('adjust',unit5(f)+grade5(f)+choose('bucket','ledger',[['raw',t('raw')],['wip',t('wip')]])+num('kg','kg')+box('note','note'))+
 grid(['date','unit','quality','ledger','kg','value','note'],losses.map(r=>[r.date,r.unit,r.q,r.bucket||t(r.kind),kg(r.g),cash(r.value),r.note])))+
 (isAdmin(data.me)&&!practice?panel('prefs5','<p>'+t('lastCopy')+' · '+E(data.lastCopy||'—')+' · '+t('pcTransfer')+' · '+E(data.paired?.lastFetched||'—')+'</p><p>'+v5('External delivery requires a configured webhook. The daily message covers yesterday.','बाहरी संदेश के लिए वेबहुक आवश्यक है।','बाह्य संदेशासाठी वेबहुक आवश्यक आहे.')+' '+(data.webhook?'✓':'—')+'</p>'+
 formFor('prefs5',choose('alerts','alerts5',yes5,prefs?.alerts===false?'no':'yes')+choose('summary','digest5',yes5,prefs?.summary?'yes':'no')+num('hour','hour5',prefs?.hour??8,1),true,false)):'');
}
function render5(page,data){
 const f=data.business||data.factory,today=staffToday(),year=fyOf(today);
 const body=[purchase5(f),fy5(f,year)+fy5(f,year-1),edits5(f)];
 const keys=['supply5','annual5','log5'];
 if(!data.business){
   const packs=livePacks(f);
   const days=Array.from({length:7},(_,i)=>plusDays(today,-i)).flatMap(d=>dailyStats(f,d).map(r=>[d,r.unit,r.count,r.cones,kg(r.g),kg(r.issued),r.flagged]));
   keys.unshift('digest5','plan5','motors5','margin5','waste5');
   body.unshift(panel('digest5',grid(['date','unit','cartonCount','cones','kg','issue','flags5'],days)),buying5(f,today),output5(f,today,packs),margin5(f,today.slice(0,7),packs)+energy5(f),review5(f,data,today,packs));
 }
 const key=keys.includes(section5)?section5:keys[0];
 page.innerHTML='<div class="v5"><header><small>YarnOS 5.0 · '+E(data.me.scope||t('factory'))+'</small><h1>'+t('insights')+'</h1><div class="quick">'+keys.map(k=>'<button type="button" data-review="'+k+'" class="'+(key===k?'primary':'')+'">'+t(k)+'</button>').join('')+'</div></header>'+body[keys.indexOf(key)]+'</div>';
 for(const b of page.querySelectorAll('[data-review]'))b.onclick=()=>{section5=b.dataset.review;render5(page,data)};
 if(key==='log5')bind5(f);
}
let section5='';
