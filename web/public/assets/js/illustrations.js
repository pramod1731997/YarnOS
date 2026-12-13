// Self-contained vector illustrations for the four stages.
const art=(()=>{
const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const ink='#192321',white='#ffffff',muted='#586963'
const rect=(x,y,w,h,c,r=0,stroke='none',sw=1)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" rx="${r}" stroke="${stroke}" stroke-width="${sw}"/>`
const dot=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
const line=(path,c,w=1,fill='none')=>`<path d="${path}" stroke="${c}" stroke-width="${w}" fill="${fill}" stroke-linejoin="round" stroke-linecap="round"/>`
const G=(x,y,body,k=1)=>`<g transform="translate(${x} ${y}) scale(${k})">${body}</g>`
const cone=(color)=>line('M-22 -26L-36 35 Q0 50 36 35 L22 -26Z',ink,2,color)+seq(11,i=>line('M'+(-22-i*1.1)+' '+(-23+i*5.6)+' q26 13 '+(44+i*2.2)+' 0','#ffffff',1.2))+line('M-22 -26a22 7 0 1 0 44 0a22 7 0 1 0 -44 0',ink,2,color)+line('M-8 -26v-13q8 -6 16 0v13q-8 5 -16 0',ink,2,'#ffedc9')+line('M-8 -39q8 6 16 0',ink,1.5)
function carton(){
 return line('M-46 -22L0 -46L46 -22V26L0 51L-46 26Z',ink,2,'#d39e69')+line('M0 2L46 -22V26L0 51Z',ink,2,'#b97948')+line('M-46 -22L0 -46L46 -22L0 2Z',ink,2,'#f7cf9c')+line('M-30 -30L-17 -37L29 -13V3L16 10V-6Z','none',0,'#fae5c3')+line('M-37 -5l28 14v22l-28 -14z','none',0,white)+seq(9,i=>line('M'+(-33+i*2.6)+' '+(2+i*1.3)+'v10',ink,i%3===0?2:1))
}
function machineArt(){
 return rect(-55,-31,110,68,'#2d4d46',6,ink,2)+rect(-48,-24,96,42,'#c1ede2',2)+seq(4,i=>G(-35+i*23,-2,cone(i%2?'#229e86':'#fab64c'),.24))+rect(-49,25,66,5,'#779c91',2)+dot(39,27,4,'#80ff95')+dot(27,27,4,'#ffbc48')+line('M-46 39v6M46 39v6',ink,6)+line('M-45 -32v-14H45v14',ink,3)+seq(4,i=>line('M'+(-35+i*23)+' -44v9',ink,2))
}
const warpArt=()=>line('M-44 -28v68M36 -28v68',ink,6)+seq(12,i=>line('M'+(-35+i*6)+' 22l23 -68','#e56e48',2))+rect(-46,-6,88,39,'#f5794d',18,ink,2)+seq(15,i=>line('M'+(-29+i*4)+' -5v36','#ffb898',1.4))+line('M-32 -5a13 19 0 1 0 0 37a13 19 0 1 0 0 -37',ink,2,'#ffcfac')+dot(-32,13,5,ink)+line('M-48 42h14M30 42h14',ink,4)

return [G(-21,3,cone('#a693e6'),.88)+G(22,8,cone('#8666c7'),.87),machineArt(),carton(),warpArt()]
})()
const ill=(i)=>'<svg aria-hidden="true" viewBox="-72 -72 144 144"><circle cx="0" cy="0" r="69" fill="currentColor"/>'+art[i]+'</svg>'
const words3=(a,b,c)=>[a,b,c][['en','hi','mr'].indexOf(language)]
