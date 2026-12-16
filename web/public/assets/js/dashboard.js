let flowUnit='all',flowQ='all';
function home(page,f){
 const day0=staffToday();
 const state=books(f),all=livePacks(f),isU=r=>flowUnit==='all'||r.unit===flowUnit,isQ=r=>flowQ==='all'||r.q===flowQ
 const stock=[...state.stock.values()].filter(isU).filter(isQ),c=all.filter(isU).filter(isQ),today=c.filter(x=>x.date===day0)
 const nums=['raw','wip','finished'].map(k=>total(stock,s=>s[k]));nums.push(total([...state.warps.values()].filter(isQ),r=>r.grams))
 const links=['inventory','floor','packing','warping'],names=['raw','wip','finished','atWarp']
 page.innerHTML='<div class="row hero"><div><small>'+day0+' &nbsp; / &nbsp; '+t('owner')+'</small><h1>'+words3('Where is the yarn?','धागा कहाँ है?','सूत कुठे आहे?')+'</h1></div><div class="filters"><button type="button" data-action="centre">'+t('refreshData')+'</button>'+choose('focusUnit','unit',[['all',t('all')],...f.units.map(u=>[u.code,u.code])],flowUnit)+choose('focusGrade','quality',[['all',t('all')],...rowsOf(f,'grade').map(g=>g.q)],flowQ)+'</div></div>'+
 '<div class="map"><svg class="thread" viewBox="0 0 800 200" preserveAspectRatio="none">'+Array.from({length:7},(_,i)=>'<path d="M100 '+(116+i*5)+' C210 '+(116+i*5)+' 200 '+(50+i*5)+' 300 '+(50+i*5)+' S400 '+(116+i*5)+' 500 '+(116+i*5)+' S600 '+(50+i*5)+' 700 '+(50+i*5)+'" fill="none" stroke="'+['#9062bb','#826cc0','#519781','#008e74','#d99c51','#de8352','#de714b'][i]+'" stroke-width="2.3"/>').join('')+'</svg>'+
 links.map((k,i)=>'<button class="stage s'+i+'" data-stage="1" data-action="'+k+'">'+ill(i)+'<span>'+t(names[i])+' ↗</span><b>'+Number(kg(nums[i])).toLocaleString('en-IN',{maximumFractionDigits:3})+' kg</b>'+(i===1?'<small>'+t('heatStage')+' · '+kg(total(stock,s=>s.heat))+' kg</small>':'')+(i===3?'<small>'+t('all')+'</small>':'')+'</button>').join('')+'</div>'+
 '<div class="strip">'+[[t('packed'),kg(total(today,r=>r.g))+' kg'],[t('today'),today.length],[t('motorRun'),f.machines.filter(isU).flatMap(m=>[m.A,m.B]).filter(m=>m.state==='active'&&(flowQ==='all'||m.quality===flowQ)).length],[t('alerts'),notices(f,currentView,true)]].map(([k,v],i)=>'<button data-action="'+['packing','inventory','floor','alerts'][i]+'"><small>'+k+'</small><strong>'+v+'</strong></button>').join('')+'</div>'+
 '<div class="workpair">'+panel('latest',receiptTable(c.slice(-4)))+panel('quick','<div class="quick">'+['packing','issue','ship','payrun'].map((k,i)=>'<button data-action="'+['packing','inventory','warping','payroll'][i]+'">'+t(k)+' ↗</button>').join('')+'</div>')+'</div>'
 if(!f.machines.length||!rowsOf(f,'grade').length)page.insertAdjacentHTML('afterbegin','<section class="guide">'+t('startGuide')+'</section>');
 page.querySelector('[name=focusUnit]').onchange=e=>{flowUnit=e.target.value;home(page,f)}
 page.querySelector('[name=focusGrade]').onchange=e=>{flowQ=e.target.value;home(page,f)}
}
