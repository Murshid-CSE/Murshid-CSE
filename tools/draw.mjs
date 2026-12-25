// Run with Node 20+ from the repository root: node tools/draw.mjs
// All graphics are standalone SVGs. No scripts, remote fonts, or tracking.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { mask, rings } from './land.mjs'

const out = new URL('../assets/network/', import.meta.url)
mkdirSync(out,{recursive:true})
const {PI,cos,sin,sqrt,round,hypot} = Math
const rad = PI/180
let seed=20628
const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const n=x=>round(x*10)/10
const dot=(x,y,r,c,a=1)=>`<circle cx="${n(x)}" cy="${n(y)}" r="${r}" fill="${c}" opacity="${a}"/>`
const ring=(x,y,r,c,w=1,a=1,extra='')=>`<circle cx="${n(x)}" cy="${n(y)}" r="${r}" stroke="${c}" stroke-width="${w}" opacity="${a}" fill="none" ${extra}/>`
const line=(d,c,w=1,a=1,extra='')=>`<path d="${d}" stroke="${c}" stroke-width="${w}" opacity="${a}" fill="none" ${extra}/>`
const solid=(d,c,a=1)=>`<path d="${d}" fill="${c}" opacity="${a}"/>`
const rect=(x,y,w,h,c,r=0,extra='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" ${extra}/>`
const text=(x,y,msg,size,color='#f6fbff',weight=600,spacing=0,align='start',mono=false)=>
  `<text x="${x}" y="${y}" font-family="${mono?'Consolas, DejaVu Sans Mono, monospace':'Segoe UI, Arial, sans-serif'}" font-size="${size}" letter-spacing="${spacing}" font-weight="${weight}" fill="${color}" text-anchor="${align}">${msg.replaceAll('&','&amp;')}</text>`
const label=(x,y,msg,size=21,c='#aacaff',align='start',ls=1.2)=>text(x,y,msg,size,c,600,ls,align,true)
const stops=colors=>colors.map((c,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${c.slice(0,7)}" stop-opacity="${c.length>7?(parseInt(c.slice(7),16)/255).toFixed(3):1}"/>`).join('')
const grad=(id,colors,props='')=>`<linearGradient id="${id}" ${props}>${stops(colors)}</linearGradient>`
const radial=(id,colors,props='')=>`<radialGradient id="${id}" ${props}>${stops(colors)}</radialGradient>`
const cyan='#65eeff', mint='#55ffca', blue='#509dff', violet='#bc9eff', white='#ffffff', amber='#ffba66', red='#ff7392'
const halo=(x,y,r,a=1,id='light')=>dot(x,y,r,'url(#'+id+')',a)
const defs=radial('light',['#95ffffee','#13c9ff87','#0583ff37','#155cff11','#0358ff00'])+
  radial('aura',['#d9c3ffdd','#8a64ff88','#663aff44','#643dff17','#452fff00'])+
  grad('accent',['#779eff','#6dcfff','#6fffea'])+
  grad('panel',['#08162d','#071229','#0b1c38'],'x2="1" y2="0.5"')+
  '<pattern id="dots" width="32" height="32" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.15" fill="#5da9ff" opacity=".23"/></pattern>'
const reduce='@media (prefers-reduced-motion:reduce){*{animation:none!important}.packet{opacity:0}}'
const animations=`
  @keyframes send {from {stroke-dashoffset:1010} to {stroke-dashoffset:-100}}
  @keyframes echo {0% {transform:scale(.6);opacity:.95} 95%,100% {transform:scale(2.3);opacity:0}}
  .echo{transform-origin:center;transform-box:fill-box;animation:echo 2.8s ease-out infinite}
`
const write=(name,title,w,h,markup,extra='',styles='')=>{
  const root=`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" fill="none" stroke-linecap="round" stroke-linejoin="round" role="img">
<title>${title}</title>
<defs>${defs}${extra}</defs>
<style>${animations}${styles}${reduce}</style>
${markup}
</svg>\n`
  writeFileSync(new URL(name+'.svg',out),root)
}
// Travelling light trail, normalized to the length of the link.
function pulse(path,c,period,lead,weight=1){
  return [[69,8,c,.18],[36,3.7,c,.92],[10,2.4,white,1]].map(([length,width,color,a])=>
    line(path,color,n(weight*width),a,`class="packet" pathLength="1000" stroke-dasharray="${length} ${1200-length}" style="animation:send ${period}s ${-lead}s linear infinite;stroke-dashoffset:${length-10}"`)).join('')
}
function hub(x,y,r=3,c=cyan,glow='light'){
  return halo(x,y,r*8,.91,glow)+ring(x,y,r*2.5,c,1,.54)+dot(x,y,r*1.45,c)+dot(x,y,r*.83,white)
}
function sky(w,h,count){
  let parts=''
  for(let i=0;i<count;i++)parts+=dot(random()*w,random()*h,n(.45+random()*1.35),random()<.55?blue:cyan,n(random()*.52))
  return parts
}
// Orthographic projection of the portfolio's Natural Earth land mask.
// The sub-observer point keeps the routes from Chennai in the foreground.
function horizon(){
  const cx=1002,cy=244,R=243
  const project=(lon,lat,r=R)=>{
    const l=rad*(lon-66),p=rad*lat,b=rad*17
    const z=sin(b)*sin(p)+cos(b)*cos(p)*cos(l)
    return [n(cx+r*cos(p)*sin(l)),n(cy-r*(cos(b)*sin(p)-sin(b)*cos(p)*cos(l))),z]
  }
  let marks=Array(8).fill(''),bit=0
  for(let j=0;j<rings;j++){
    const count=round(2*rings*sin((j+.5)*PI/rings))
    for(let i=0;i<count;i++,bit++){
      if(!(mask.charCodeAt(bit>>3)&(1<<(bit%8))))continue
      const [x,y,z]=project((i+.5+.25*(j%2))*360/count-180,90-180*(j+.5)/rings)
      if(z>.035)marks[Math.floor(z*7.999)]+='M'+x+' '+y+'h.01'
    }
  }
  const more=radial('sea',['#0d4082','#0b2964','#081e49','#081d47','#124b9d','#3688dd'],'cx=".53" cy=".49" r=".54"')+
    radial('blueSky',['#14459e','#0c306f','#0a1e47','#07162f','#060f24'],'cx=".78" cy=".5" r=".72"')+
    radial('bloom',['#055dfc00','#156dfe00','#1554ff26','#299aff47','#1399fe00'])+
    grad('land',['#6bb8ff','#4b9dff','#6bcbff','#83f6ff'],'gradientUnits="userSpaceOnUse" x1="760" y1="20" x2="1170" y2="369"')+
    grad('edge',['#317cff','#52dfff','#317aff','#9beaff'],'x2="1" y2="1"')+
    grad('thread',['#11469100','#3a85ff','#61d1ff'])+
    '<clipPath id="frame"><rect width="1280" height="464" rx="30"/></clipPath>'
  let body=rect(0,0,1280,464,'url(#blueSky)')+rect(0,0,1280,464,'url(#dots)')+sky(1280,464,272)
  body+=halo(cx,cy,344,.86,'bloom')
  for(let j=0;j<44;j++){
    const x=642+random()*650,y=random()*464
    if(hypot(x-cx,y-cy)<R)continue
    const a=Math.atan2(y-cy,x-cx), d=`M${n(x)} ${n(y)} Q${n(x+36)} ${n(y-49)} ${n(cx+R*cos(a+.2))} ${n(cy+R*sin(a+.2))}`
    body+=line(d,'#4daaff',.8,.43)+hub(x,y,n(1+random()*1.6))
  }
  for(let i=0;i<3;i++){
    body+=ring(cx,cy,R+13+i*22,blue,1,.55/(1+i),`stroke-dasharray="${i?2:11} 7"`)
  }
  body+=dot(cx,cy,R,'url(#sea)')+ring(cx,cy,R,'#4b92ff',18,.17)+ring(cx,cy,R,'#47c2ff',7,.28)
  const grid=(fn)=>{
    let d='',visible=false
    for(let step=0;step<=210;step++){
      const [x,y,z]=fn(step/210)
      if(z>0)d+=(visible?'L':'M')+x+' '+y
      visible=z>0
    }
    return line(d,'#6bb7ff',.9,.24)
  }
  for(let lat=-75;lat<=75;lat+=15)body+=grid(u=>project(-114+u*360,lat))
  for(let lon=-180;lon<180;lon+=20)body+=grid(u=>project(lon,-90+u*180))
  marks.forEach((d,i)=>{body+=line(d,'url(#land)',n(.72+i*.2),.86)})
  body+=ring(cx,cy,R,'url(#edge)',2.4)
  const cities=[[80.27,13.08],[103.82,1.35],[139.7,35.7],[-.1,51.5],[18.4,-33.9],[38.3,-1.29],[55.3,25.2],[106.8,-6.2],[127,37.57],[116.4,39.9],[72.88,19.08],[8.68,50.11],[29,41],[2.35,48.86],[3.38,6.52],[115.86,-31.9],[76.9,43.2],[37.62,55.7],[114.17,22.3],[90.4,23.8],[100.5,13.8],[44.4,33.3],[31.2,30.1]].map(p=>project(...p))
  const [x,y]=cities[0]
  const links=[[3,11],[3,6],[6,5],[3,14],[4,5],[5,14],[6,12],[11,17],[17,16],[6,16],[5,10],[9,18],[16,9],[9,8],[8,2],[2,1],[1,15],[15,7],[1,7],[10,6],[20,18],[20,1],[18,2],[14,22],[4,14],[13,12],[21,10],[22,6],[21,12],[19,9],[19,16]]
  links.forEach(([i,j],k)=>{
    const [a,b]=cities[i],[f,g]=cities[j]
    const path=`M${a} ${b} Q${n((a+f)*.5-10)} ${n((b+g)*.5-34)} ${f} ${g}`
    body+=line(path,'#88baff',1.25,.56)
    if(k%4===1)body+=pulse(path,3.8,k*.72,.69)
  })
  for(const i of [1,2,3,4,5,6,9,10,15,17,18,19]){
    const [a,b]=cities[i],dist=hypot(a-x,b-y)
    const path=`M${x} ${y} Q${n((x+a)*.5+(b-y)*.2)} ${n((y+b)*.5-dist*.27)} ${a} ${b}`
    body+=line(path,'#348aff',6,.19)+line(path,'#8efbff',1.55,.86)+pulse(path,2.9+i*.036,i*.61,.85)
  }
  cities.forEach(([a,b],i)=>{if(i)body+=hub(a,b,i%3===0?4.3:2.8)})
  // Backbone fibres sweep in from below the identity and wrap the globe.
  for(let i=0;i<11;i++){
    const d=`M-12 ${412+i*5} C188 ${477-i*2} 480 ${465-i*6} 645 ${392-i*4} S854 ${258+i*5} ${x} ${y}`
    body+=line(d,'url(#thread)',i===5?2.1:1.1,i===5?.94:.46)
    if(i%3===0)body+=pulse(d,'#67e3ff',4.7+i*.093,i*.52,.68)
  }
  for(const [a,b] of [[632,386],[735,325],[542,410]])body+=hub(a,b,2.7)
  body+=halo(x,y,65,.9)+hub(x,y,7.8)+ring(x,y,15,cyan,2,.8,'class="echo"')
  body+=line(`M${x+10} ${y+9}l38 43h51`,white,1.4)
  body+=rect(1082,309,159,49,'#061630',11,'stroke="#71e2f6" stroke-width="1.5"')+label(1162,341,'CHENNAI',22,'#ccfbff','middle',1.65)
  body+=`<g transform="translate(58 58) scale(1.1)">${solid('M1 34 10 6h6.5l6.7 13.2L30.6 6h6.3L27 34h-6L14 20l-4.6 14zM31 34l8-22 6 22z','url(#accent)')}</g>`
  body+=line('M132 65v28','#40608c',2)+label(158,87,'CHENNAI, INDIA',22,'#afc9eb','start',2.7)
  body+=text(51,223,'Murshid S',115,white,700,-6.2)
  body+=text(58,288,'Computer Networks & Security',40,'url(#accent)',600,-1.22)
  body+=dot(72,353,14,mint,.14)+dot(72,353,7,mint)+ring(72,353,9,mint,1.6,.75,'class="echo"')+label(99,361,'OPEN TO INTERNSHIPS',22,'#abf9e2','start',2)
  write('horizon','Murshid S · Computer networks and security · Chennai, India',1280,464,'<g clip-path="url(#frame)">'+body+'</g>',more)
}
horizon()


// Round LEDs and shaded metal enclosures are drawn directly in projection.
const box=(x,y,w,h,c,back)=>{
 const dx=w/2,dy=round(.19*w)
 const face=`M${x-dx} ${y}l${dx} ${dy} ${dx} -${dy}v${h}l-${dx} ${dy} -${dx} -${dy}Z`
 return solid(face,'#0a1831')+line(face,c,1.35,.8)+
   solid(`M${x} ${y+dy}l${dx} -${dy}v${h}l-${dx} ${dy}Z`,c,.11)+
   line(`M${x} ${y+dy}v${h}`,c,1.1,.75)+
   line(`M${x-dx} ${y}l${dx} -${dy} ${dx} ${dy} -${dx} ${dy}Z`,c,1.8,.98,`style="fill:${back}"`)
}
function device(x,y,kind,c){
 const router=kind==='router',source=kind==='source'
 const w=router?128:150,h=router?22:18,count=router?2:3
 let content=halo(x,y,129,.38,c===violet?'aura':'light')
 for(let i=1;i<=3;i++){
   const a=w/2+i*9,b=round(a*.38)
   content+=line(`M${x-a} ${y}l${a} -${b} ${a} ${b} -${a} ${b}Z`,c,1.2,.74/(i+.2))
 }
 for(let k=0;k<count;k++){
   const v=y-h-k*(h+6)
   content+=box(x,v,w,h,c,k===count-1?'url(#metal)':'#11284b')
   for(let j=0;j<7;j++){
     const u=w*(.062+j*.046)
     content+=line(`M${n(x-w/2+u)} ${n(v+u*.38+6)}v${h-11}`,c,2.4,.68)
   }
   for(let j=0;j<4;j++){
     const u=w*(.08+j*.06)
     content+=dot(x+w/2-u,v+u*.38+h/2,2.5,j===0?mint:c,j===k+1?.44:1)
   }
 }
 const top=y-count*(h+6)+6
 const emblem=router?'M-31 0H31m-9-6 9 6-9 6M-22-6l-9 6 9 6M0-12v24m-6-5 6 5 6-5M-6-7l6-5 6 5':
 source?'M-31 0l31-12 31 12L0 12ZM-11 0h22':'M-27-4l27-10L27-4 0 6ZM-27 4l27 10L27 4'
 return content+halo(x,top,53,.38,c===violet?'aura':'light')+
   `<g transform="translate(${x},${top})">${line(emblem,white,2.6)}</g>`
}
const panelDefs=grad('metal',['#16437d','#1c4164','#152854'],'x2="1" y2="1"')+
   grad('cable',['#5775ff','#7ffbff','#4d91ff'])+
   grad('violetwire',['#7674ff','#cec4ff','#8d76ff'])+
   '<clipPath id="frame"><rect width="1280" height="414" rx="28"/></clipPath>'
const combined=(part,duration)=>`<g class="phase${part}" opacity="${part===0?1:0}" style="animation:state${part} ${duration}s linear infinite">`
const states=`
 @keyframes state0{0%,29%,100%{opacity:1}31%,98%{opacity:0}}
 @keyframes state1{0%,29%,68%,100%{opacity:0}31%,66%{opacity:1}}
 @keyframes state2{0%,66%,100%{opacity:0}68%,98%{opacity:1}}`
const diagram=(file,title,name,id,mode,c,content,more='')=>{
 let b=rect(0,0,1280,414,'url(#panel)')+rect(0,0,1280,414,'url(#dots)')+
   halo(830,190,625,.13,id===1?'light':'aura')
 for(let j=-22;j<=22;j++){
   let x=640+j*87
   for(const d of [-1,1])b+=line(`M${x} 92l${d*643} 249`,c,1,.044)
 }
 b+=line('M42 88H1238','#6486bd',1,.3)
 b+=rect(41,26,48,41,c,9,'fill-opacity=".14"')+label(65,54,'0'+id,21,c,'middle')
 b+=text(106,60,name,40,white,700,-1.2)+label(1174,55,mode,22,c,'end',1.2)+line('M1204 58l23-23m-20 0h20v20',c,3.4)
 b+=content
 write(file,title,1280,414,'<g clip-path="url(#frame)">'+b+'</g>',panelDefs,states+more)
}
function conduit(path,c,p=2.1,delay=.25){
 return line(path,c,14,.08)+line(path,c,5,.25)+line(path,c,1.8,.93)+pulse(path,c,p,delay,1.28)
}
function routing(){
 // Simplified Meridian Campus. Both paths join R1 and R2. The missing
 // route at R2 affects the return trip, even though requests can arrive.
 let b=''
 const upper='M417 223 C520 223 510 133 609 133 H671 C770 133 760 223 863 223'
 const lower='M417 223 C520 223 510 290 609 290 H671 C770 290 760 223 863 223'
 const toEdge='M133 216H417', toServers='M863 216H1147'
 for(let j=0;j<3;j++){
   const healthy=j===0,broken=j===1
   const c=[cyan,red,mint][j]
   b+=combined(j,13)
   for(const [i,d] of [upper,lower].entries()){
     const active=healthy?i===0:i===1
     const color=active?healthy?cyan:broken?amber:mint:i===0?red:blue
     if(active){
       b+=`<g transform="translate(0,-4)">${conduit(d,color,2.3,.4)}</g>`
       if(!broken)b+=`<g transform="translate(1280,5) scale(-1,1)">${conduit(d,color,2.3,1.46)}</g>`
     }else b+=line(d,color,2.2,.58,'stroke-dasharray="6 10"')
   }
   if(!healthy)b+=dot(640,133,16,'#4a1b3c')+ring(640,133,16,red,1.6)+line('M634 127l12 12m0-12-12 12',red,3)
   b+=label(640,healthy?170:177,healthy?'PRIMARY':'LINK DOWN',22,healthy?cyan:red,'middle')
   b+=label(640,262,'BACKUP',21,healthy?'#8cacdb':broken?amber:mint,'middle')
   for(const d of [toEdge,toServers]){
     b+=conduit(d,blue,1.58,1.16)
     if(d===toServers||!broken)b+=`<g transform="translate(1280,12) scale(-1,1)">${conduit(d===toServers?toEdge:toServers,broken?red:cyan,1.58,.49)}</g>`
   }
   if(broken)b+=ring(953,228,15,red,2.1,.9,'class="echo"')+line('M948 214v28',red,5)
   b+=rect(40,341,1200,50,c,11,'fill-opacity=".074"')+dot(68,366,6,c)
   b+=text(90,375,['Primary link online','Reply stops at Core R2','Return route restored via backup'][j],26,'#e6efff',550)
   b+=label(1216,375,['7 / 7 PASS','3 / 7 PASS','7 / 7 PASS'][j],25,c,'end',.35)+'</g>'
 }
 for(const [x,type,name] of [[133,'source','Labs'],[417,'router','Edge R1'],[863,'router','Core R2'],[1147,'server','Servers']]){
   b+=device(x,223,type,type==='router'?cyan:blue)+text(x,308,name,26,'#c4dcff',600,0,'middle')
 }
 diagram('routeproof','RouteProof · How a missing return route breaks campus failover','RouteProof',1,'CAMPUS ROUTING',cyan,b)
}
function transfer(){
 let b=''
 const lanes=[-1,1].map(k=>'M190 222 C338 222 340 '+(222+k*52)+' 459 '+(222+k*52)+' H821 C940 '+(222+k*52)+' 942 222 1090 222')
 for(let i=0;i<21;i++){
   const x=394+24.6*i,h=53+sin(i*PI/20)*18
   b+=`<ellipse cx="${n(x)}" cy="222" rx="${n(h*.3)}" ry="${n(h)}" fill="none" stroke="${i%4?violet:'#acbbff'}" stroke-width="${i%4?1.2:2}" opacity="${i%4?.23:.64}"/>`
 }
 b+=line('M190 222H1090','url(#violetwire)',57,.07)
 for(const lane of lanes)b+=line(lane,violet,1.4,.51)
 b+=label(640,130,'TCP  /  MUTUAL TLS 1.3',21,'#ccbdff','middle')
 for(let j=0;j<3;j++){
   const c=[violet,amber,mint][j],off=j===1
   b+=combined(j,12)
   if(!off){
     b+=conduit('M190 222H1090',c,2.4,.35)
     for(const [i,l] of lanes.entries())b+=pulse(l,c,2.75,i*1.3,.98)
     for(let i=0;i<5;i++)b+=`<g class="packet" style="animation:chunks 3.3s ${-.66*i}s linear infinite">`+box(0,214,36,18,i%2?cyan:c,'#44599c')+'</g>'
   }else{
     b+=line('M190 222H902',c,2,.75,'stroke-dasharray="5 11"')+line('M932 205v34m14-34v34',amber,6)
     b+=halo(641,222,76,.53,'aura')+rect(537,196,206,52,'#211e34',13,'stroke="#ffba66" stroke-width="2"')+label(640,231,'64 KiB saved',23,amber,'middle',0)
   }
   b+=device(1119,223,'server',c)
   b+=rect(40,341,1200,50,c,11,'fill-opacity=".078"')+dot(68,366,6,c)
   b+=text(90,375,['Sending a 4 MiB file','Receiver stops before ACK','Resumed from checkpoint'][j],26,'#e6efff',550)
   b+=label(1216,375,['64 KiB CHUNKS','RESTART','SHA-256 MATCH'][j],24,c,'end',.38)+'</g>'
 }
 b+=device(161,223,'source',violet)
 for(const [x,t] of [[161,'Client'],[1119,'Receiver']])b+=text(x,308,t,26,'#d9d6ff',600,0,'middle')
 for(let j=0;j<64;j++){
   const extra=j===0?'':`opacity=".23" style="animation:b${Math.floor(j/8)} 12s linear infinite"`
   b+=rect(n(391+j*7.84),307,5.4,13,j?mint:amber,1.8,extra)
 }
 const timing=Array.from({length:8},(_,j)=>`@keyframes b${j}{0%,${68+j*2.8}%,100%{opacity:.2}${70+j*2.8}%,98%{opacity:1}}`).join('\n')
 diagram('relayflow','RelayFlow · Recovering a transfer after the receiver restarts','RelayFlow',2,'SECURE TRANSFER',violet,b,
   '@keyframes chunks{0%{transform:translateX(195px)}100%{transform:translateX(1085px)}}'+timing)
}
routing()
transfer()

// Short destination buttons keep working if a Markdown client hides images
// (the README also includes the same links in normal text).
function buttons(){
 const icons=[
   line('M4 16H28 M16 4C8 11 8 21 16 28M16 4C24 11 24 21 16 28',white,1.9)+ring(16,16,12,white,2),
   solid('M4 12h5v16H4zM12 12h5v2.2c1.2-1.9 3-2.7 5.1-2.7 5 0 6 3.2 6 7.6V28H23v-8.4c0-2.3-.47-4-2.86-4-2.3 0-3.04 1.9-3.04 4V28H12z','#71c7ff')+dot(6.5,6.5,2.85,'#71c7ff'),
   line('M20 3 6 17Q3 20 6 23L10 27Q13 30 17 27L21 23','#ffbc67',3)+line('M12 11Q16 7 20 11L24 15M6 17Q3 20 6 23',white,3)+line('M14 20H28','#c1d8ff',3),
   rect(3,7,26,19,'none',4,'stroke="#63efcb" stroke-width="2.2"')+line('M4 9l12 10L28 9',mint,2.1)
 ]
 ;['Portfolio','LinkedIn','LeetCode','Contact'].forEach((title,i)=>{
   const main=i===0,c=main?'#2359e7':'#0c1a32'
   const shape=rect(1,1,203,58,c,14,'stroke="'+(main?'#488aff':'#34507b')+'" stroke-width="2"')
   const symbol='<g transform="translate(14,14)">'+icons[i]+'</g>'
   const arrow=line('M173 37l12-12m-11 0h11v11',main?'#e2ffff':'#90b0dc',2.1)
   const titleText=text(56,37,title,21,white,600,-.42)
   write(title.toLowerCase(),title,205,68,'<g transform="translate(0,4)">'+shape+symbol+titleText+arrow+'</g>')
 })
}
function toolkit(){
  let s=rect(0,0,1280,379,'url(#panel)')+rect(0,0,1280,379,'url(#dots)')+halo(178,166,260,.24)
  const layers=[
    ['Applications','FastAPI   ·   Node.js   ·   PostgreSQL',violet],
    ['Security','TLS 1.3   ·   OpenSSL   ·   ACLs',mint],
    ['Networking','TCP/IP   ·   DNS   ·   VLANs   ·   Routing',cyan],
    ['Systems','Linux   ·   C++   ·   Python   ·   Docker','#7da4ff']
  ]
  for(let j=3;j>=0;j--){
    const y=70+79*j,[name,stack,c]=layers[j]
    s+=box(169,y,194,18,c,'url(#metal)')
    s+=line(`M120 ${y}l49 -19 49 19-49 19Z`,c,1.8,.84,`style="fill:${c};fill-opacity:.12"`)+halo(169,y,39,.62,j?'light':'aura')+dot(169,y,5,white)
    for(let k=0;k<5;k++)s+=dot(94+k*10,y+17+k*3.82,2.6,c,.94)
    const cable=`M266 ${y+9}c34 0 31 -14 64-14h34`
    s+=line(cable,c,2,.76)+pulse(cable,c,2.4,j*.52,.54)+hub(364,y-5,3,c)
    s+=text(398,y+4,name,30,c,650,-.68)+text(660,y+4,stack,28,'#e6efff',500,-.24)
    if(j<3)s+=line(`M398 ${y+35}H1220`,'#7fa8de',1,.24)
  }
  write('toolkit','My technical toolkit',1280,379,'<g clip-path="url(#stack)">'+s+'</g>',panelDefs+'<clipPath id="stack"><rect width="1280" height="379" rx="28"/></clipPath>')
}
function marks(){
 const paths={
   labs:'M8 8h12M26 12v12M19 26H8M6 19v-7M11 11l10 10',
   systems:'M3 10l13-7 13 7-13 7ZM3 16l13 7 13-7M3 22l13 7 13-7',
   award:'M9 5H23V12Q23 21 16 21Q9 21 9 12ZM9 8H4Q4 15 10 15M23 8H28Q28 15 22 15M16 21V27M10 28H22'
 }
 for(const [i,[id,d]] of Object.entries(paths).entries()){
   const ink=[cyan,violet,amber][i]
   const nodes=i===0?[[6,8],[26,8],[6,26],[26,26]].map(([x,y])=>dot(x,y,4,ink)).join(''):''
   write(id,id,44,44,rect(0,0,44,44,'#0b1934',12)+`<g transform="translate(6,5)">${line(d,ink,2.25)}${nodes}</g>`)
 }
}
buttons()
toolkit()
marks()

// A larger type scale for narrow GitHub layouts. The diagrams retain the
// same timing and topology. Labels move away from the packet paths.
function mobileLab(file,title,num,ink,status,values){
 const svg=readFileSync(new URL(file+'.svg',out),'utf8')
 const graphic=svg.slice(svg.indexOf('<g clip-path="url(#frame)">'),svg.lastIndexOf('</svg>'))
 const devices=graphic.replace(/<text .*?<\/text>/g,'')
    .replace(/<rect x="40" y="341".*?\/>/g,'')
    .replace(/<circle cx="68" cy="366".*?\/>/g,'')
    .replace(/<rect x="537" y="196".*?\/>/g,'')
    .replace(/<path d="M1204 .*?\/>/g,'')
    .replace(/<rect x="41" y="26".*?\/>/g,'')
 const duration=num===1?13:12
 let b=rect(0,0,720,348,'url(#panel)',22)+
   '<g transform="translate(0,8) scale(.5625)">'+devices+'</g>'
 b+=text(24,45,title,38,white,700,-1.4)+line('M670 43l20-20m-17 0h17v17',ink,3.6)
 for(let j=0;j<3;j++){
   const c=[ink,num===1?red:amber,mint][j]
   b+=combined(j,duration)
   if(num===1){
     b+=label(360,111,'PRIMARY',18,j?red:cyan,'middle',.4)
     b+=label(360,150,'BACKUP',18,j===0?'#8dacd2':j===1?amber:mint,'middle',.4)
   }else if(j===1){
     b+=rect(267,111,186,43,'#221e33',9,'stroke="#ffc972" stroke-width="1.2"')+label(360,140,'64 KiB saved',21,amber,'middle',0)
   }
   b+=label(642,42,values[j],25,c,'end',.3)+rect(22,257,676,68,c,14,'fill-opacity=".088"')+dot(51,291,6,c)+text(76,301,status[j],28,white,600,-.5)+'</g>'
 }
 const names=num===1?[[75,'Labs'],[235,'Edge R1'],[485,'Core R2'],[645,'Servers']]:[[90,'Client'],[629,'Receiver']]
 for(const [x,t] of names)b+=text(x,210,t,24,'#cfe1ff',600,-.3,'middle')
 if(num===2)b+=label(360,212,'MUTUAL TLS 1.3',21,violet,'middle',1)
 const style=svg.split('<style>')[1].split('</style>')[0].replace(animations,'').replace(reduce,'')
 write(file+'-compact',title,720,348,b,panelDefs,style)
}
function smallToolkit(){
 let b=rect(0,0,720,390,'url(#panel)',21)+rect(0,0,720,390,'url(#dots)',21)
 for(const [i,[heading,tools,c]] of [
   ['Applications','FastAPI   ·   Node.js   ·   PostgreSQL',violet],
   ['Security','TLS 1.3   ·   OpenSSL   ·   ACLs',mint],
   ['Networking','TCP/IP   ·   DNS   ·   VLANs   ·   Routing',cyan],
   ['Systems','Linux   ·   C++   ·   Python   ·   Docker','#7da4ff']
 ].entries()){
   const y=60+i*90
   if(i<3)b+=conduit(`M68 ${y}v90`,c,1.87,i*.22)
   b+=box(68,y-8,73,14,c,'url(#metal)')+dot(68,y-8,3,c)+text(138,y-4,heading,27,c,650,-.42)+text(138,y+29,tools,26,white,500,-.32)
 }
 write('toolkit-compact','My technical toolkit',720,390,b,panelDefs)
}
mobileLab('routeproof','RouteProof',1,cyan,['Primary link online','Reply stops at Core R2','Backup return route restored'],['7/7 PASS','3/7 PASS','7/7 PASS'])
mobileLab('relayflow','RelayFlow',2,violet,['Sending a 4 MiB file','Receiver stops before ACK','Resumed from checkpoint'],['64 KiB CHUNKS','RESTART','SHA-256 MATCH'])
smallToolkit()
