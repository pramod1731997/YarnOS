// Code 128 set B. Widths in modules, start B, weighted modulo 103 check, stop.
const codeWidths='212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232 2331112'.split(' ');
function barcode(serial){
 const seq=[104,...Array.from(serial,c=>c.charCodeAt(0)-32)];
 seq.push(seq.reduce((n,c,i)=>n+(i||1)*c,0)%103,106);
 let x=12,bars='';
 for(const code of seq)Array.from(codeWidths[code],Number).forEach((w,i)=>{
   if(i%2===0)bars+='<rect x="'+x+'" width="'+w+'" height="58"/>';
   x+=w;
 });
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+(x+12)+' 58" preserveAspectRatio="none" aria-label="'+escapeText(serial)+'">'+bars+'</svg>';
}
function sticker(c,count=0){
 const [,twist,dir]=c.spec.split('/');
 return '<div class="sticker"><b>'+escapeText(c.serial)+'</b><div>'+escapeText(c.date)+(count?' <strong class="badge">'+t('reprint')+' #'+count+' (R'+count+')</strong>':'')+' &nbsp; '+escapeText(twist)+' '+escapeText(dir)+' · '+escapeText(c.cones)+' '+t('cones')+'</div><div>'+t('gross')+' '+kg(c.gross)+' &nbsp; '+t('weight')+' '+kg(c.g)+'</div>'+barcode(c.serial)+'</div>';
}
function printBlock(html,label=false){
 if(practice)return say('trialOnly');
 const host=el('paper');
 host.innerHTML=(label?'<style>@page { size:100mm 75mm; margin:0 }</style>':'')+html;
 const dialog=el('viewer');
 el('printBody').innerHTML=html;
 el('dismiss').textContent=t('cancel');
 el('printNow').textContent=t('print');
 el('dismiss').onclick=()=>dialog.close();
 el('printNow').onclick=()=>{dialog.close();window.print()};
 dialog.showModal();
}
function pendingSlip({input,station,ts}){
 const net=Math.round(input.gross*1000)-Math.round(input.tare*1000)-Number(input.cones)*station.tube;
 const timestamp=new Date(ts).toLocaleString('en-IN',{timeZone:'Asia/Kolkata',hour12:false});
 return '<div class="sticker pending"><strong>'+t('pendingWarning')+'</strong><div>'+E(input.op)+'</div><div>'+E(timestamp)+' IST</div><div>'+
   E([station.unit,station.mid,station.side,station.workerName||station.worker,station.colour,station.spec].join(' · '))+
   '</div><div>'+t('cones')+' '+E(input.cones)+' · '+t('gross')+' '+E(input.gross)+' · '+t('weight')+' '+kg(net)+'</div></div>';
}
