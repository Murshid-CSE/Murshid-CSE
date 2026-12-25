// Render the signed-out GitHub calendar as a packet route. Node.js 22+, no packages.
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs'
import {resolve, join} from 'node:path'
import {pathToFileURL} from 'node:url'

const account = 'Murshid-CSE'
const endpoint = 'https://github.com/users/' + account + '/contributions'
const dayMs = 86400000
const months = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')
const pad = n => String(n).padStart(2,'0')
const nice = n => Number(n.toFixed(3))
const clamp = (n, min, max) => Math.min(Math.max(n,min),max)
const numeral = n => n.toLocaleString('en-US')
const describe = n => numeral(n) + (n===1?' contribution':' contributions')
const dateLabel = date => {
  const [year,month,day] = date.split('-')
  return day+' '+months[Number(month)-1]+' '+year
}
const attr = (tag,name) => tag.match(new RegExp('\\s'+name+'=["\\x27]([^"\\x27]+)["\\x27]','i'))?.[1]

// GitHub emits one table row per weekday. Sorting by ISO date is essential.
// No HTML, tooltips or unvalidated text from the network go into the SVG.
export function parseCalendar(html) {
  const tooltips = new Map()
  for(const [tip] of html.matchAll(/<tool-tip\b[^>]*>[\s\S]*?<\/tool-tip>/gi)){
    const value = tip.replace(/<[^>]*>/g,'').trim().match(/^(No|[0-9,]+) contributions? on /i)
    if(value)tooltips.set(attr(tip,'for'),/^no$/i.test(value[1])?0:Number(value[1].replaceAll(',','')))
  }
  const days=[]
  for (const [tag] of html.matchAll(/<td\b[^>]*\bdata-date=[^>]*>/gi)){
    const date=attr(tag,'data-date')
    const level=Number(attr(tag,'data-level'))
    const count=tooltips.get(attr(tag,'id'))
    if(!/^\d{4}-\d\d-\d\d$/.test(date)||!Number.isFinite(Date.parse(date))||
        new Date(date).toISOString().slice(0,10)!==date||
        !Number.isInteger(level)||level<0||level>4||!Number.isSafeInteger(count)||count<0||
        (level>0)!==(count>0))throw Error('Invalid GitHub calendar cell or tooltip')
    days.push({date,count,level})
  }
  days.sort((a,b)=>a.date.localeCompare(b.date))
  if(days.length<365 || days.length>373 ||
      days.some((d,i)=>Date.parse(d.date)!==Date.parse(days[0].date)+i*dayMs)){
    throw Error('Missing, duplicated or incomplete dates. Keep the previous calendar.')
  }
  const title=html.match(/<h2\b[^>]*>([\s\S]*?)<\/h2>/i)?.[1].replace(/<[^>]*>/g,'').trim()
  const summary=title?.match(/^([0-9,]+)\s+contributions?\s+in/i)
  if(summary&&Number(summary[1].replaceAll(',',''))!==days.reduce((n,d)=>n+d.count,0)){
    throw Error('Calendar total disagrees with the GitHub heading')
  }
  return days
}

export function layout(days,small){
  const offset=new Date(days[0].date).getUTCDay()
  const weeks=Math.ceil((days.length+offset)/7)
  const width=small?740:1280
  const columns=small?Math.ceil(weeks/2):weeks
  const pitch=small?23.5:21.9
  const step=small?26:23
  const left=small?78:94
  const top=small?164:135
  const band=small?266:0
  const footer=top+band+6*step+(small?43:40)
  const height=footer+(small?111:94)
  const cells=days.map((day,i)=>{
    const week=Math.floor((offset+i)/7)
    const col=week%columns,row=(offset+i)%7,part=Math.floor(week/columns)
    return {...day,row,part,col,x:nice(left+col*pitch),y:top+row*step+part*band}
  })
  return {cells,active:cells.filter(d=>d.count>0),width,height,pitch,step,left,top,band,footer,small}
}

// A flattened cubic gives both the actual drawing and its length. Packet
// animation and hop readouts use that same distance clock, including pauses.
function pointsBetween(p,q,view){
  const points=[]
  let x=p.x,y=p.y
  const add=(a,b)=>{x=nice(a);y=nice(b);points.push([x,y])}
  const curve=(x1,y1,x2,y2,x3,y3,steps=14)=>{
    const x0=x,y0=y
    for(let i=1;i<=steps;i++){
      const t=i/steps,s=1-t
      const v=(a,b,c,d)=>s*s*s*a+3*s*s*t*b+3*s*t*t*c+t*t*t*d
      add(v(x0,x1,x2,x3),v(y0,y1,y2,y3))
    }
  }
  if(p.part!==q.part){
    // Carry the packet across the gutter between the two mobile half-years.
    const right=view.width-13,left=view.left-23,mid=view.top+view.step*6+35
    curve(p.x+(right-p.x)*.58,p.y,right,p.y,right,p.y+17)
    add(right,mid-13)
    curve(right,mid,right,mid,right-15,mid,6)
    add(left+15,mid)
    curve(left,mid,left,mid,left,mid+15,6)
    add(left,q.y-12)
    curve(left,q.y,left,q.y,q.x,q.y)
  }else if(p.x===q.x||Math.hypot(q.x-p.x,q.y-p.y)<34){
    add(q.x,q.y)
  }else if(p.y===q.y){
    const bend=clamp((q.x-p.x)*.28,7,28)*(p.row>3?-1:1)
    curve(p.x+(q.x-p.x)*.33,p.y+bend,q.x-(q.x-p.x)*.33,q.y+bend,q.x,q.y)
  }else{
    const k=(q.x-p.x)*.51
    curve(p.x+k,p.y,q.x-k,q.y,q.x,q.y)
  }
  return points
}

export function route(view){
  const {active}=view
  const stops=[]
  let path='',length=0,elapsed=0
  const pause=clamp(11/Math.max(1,active.length),.105,.36)
  for(const [i,d] of active.entries()){
    const last=active[i-1]
    if(!last)path='M'+d.x+' '+d.y
    else{
      let {x,y}=last,segment=0
      for(const [a,b] of pointsBetween(last,d,view)){
        segment+=Math.hypot(a-x,b-y)
        path+='L'+a+' '+b
        x=a;y=b
      }
      length+=segment
      elapsed+=clamp(segment/235,.18,1.56)
    }
    const arrival=elapsed
    elapsed+=i===0?.95:i===active.length-1?4.61:pause
    stops.push({...d,arrival,depart:elapsed,length})
  }
  return {path,length,stops,duration:nice(elapsed+.32)}
}

const cyan='#68eaff',white='#f4f9ff',mint='#82fbbf',muted='#a0b5d4'
const colors=['#192e49','#16794c','#23a75b','#49d676','#8bfa94']
const roundRect=(x,y,w,h,fill,r=5,extra='')=>
  `<rect x="${nice(x)}" y="${nice(y)}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${extra}/>`
const circle=(x,y,r,c,extra='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" ${extra}/>`
const path=(d,c,w=1,attrs='')=>`<path d="${d}" stroke="${c}" stroke-width="${w}" ${attrs}/>`
const text=(x,y,s,size=21,c=white,weight=500,anchor='start',mono=false)=>
  `<text x="${x}" y="${y}" fill="${c}" font-size="${size}" font-family="${mono?'Consolas,DejaVu Sans Mono,monospace':'Segoe UI,Arial,sans-serif'}" font-weight="${weight}" text-anchor="${anchor}">${s}</text>`
const definitions=`<defs>
  <linearGradient id="night" x2="1" y2=".4"><stop stop-color="#08162d"/><stop offset=".5" stop-color="#071328"/><stop offset="1" stop-color="#0a203a"/></linearGradient>
  <linearGradient id="route"><stop stop-color="#669cff"/><stop offset=".5" stop-color="#44edff"/><stop offset="1" stop-color="#70f9ce"/></linearGradient>
  <radialGradient id="bloom"><stop stop-color="#dcffff"/><stop offset=".22" stop-color="#29ecff" stop-opacity=".92"/><stop offset=".56" stop-color="#1696ff" stop-opacity=".42"/><stop offset="1" stop-color="#1161ff" stop-opacity="0"/></radialGradient>
</defs>
<style>
  .rest{display:none}
  @media(prefers-reduced-motion:reduce){.moving{display:none}.rest{display:inline}}
</style>`
// The public repository list is fetched without a token, just like the calendar.
// Count one primary language per original repository, including archived work.
export function summarizeRepos(repos){
  const languages=new Map(), ids=new Set()
  for(const repo of repos){
    if(repo.private!==false||repo.owner?.login!==account||!Number.isSafeInteger(repo.id)||
      ids.has(repo.id)||typeof repo.fork!=='boolean')throw Error('Unexpected public repository data')
    ids.add(repo.id)
    if(repo.fork||repo.language===null)continue
    if(typeof repo.language!=='string'||!repo.language.trim())throw Error('Invalid primary language')
    languages.set(repo.language,(languages.get(repo.language)||0)+1)
  }
  const top=[...languages].sort(([a,n],[b,m])=>m-n||a.localeCompare(b,'en'))
  return {count:ids.size,top:top.slice(0,3).map(([language])=>language)}
}

async function publicRepos(){
  const rows=[]
  for(let page=1;page<=100;page++){
    const res=await fetch('https://api.github.com/users/'+account+'/repos?type=owner&sort=full_name&per_page=100&page='+page,{
      headers:{Accept:'application/vnd.github+json','User-Agent':'Murshid-CSE-profile-calendar'},
      signal:AbortSignal.timeout(15000)
    })
    if(!res.ok)throw Error('Public repositories returned HTTP '+res.status)
    const data=await res.json()
    if(!Array.isArray(data))throw Error('Unexpected repository list')
    rows.push(...data)
    if(data.length<100&&rows.length)return summarizeRepos(rows)
    if(!data.length)break
  }
  throw Error('Incomplete public repository list')
}

function statStrip(view,stats,total){
  const {small,width:w,footer,active}=view
  const y=footer+(small?107:92)
  const out=[path('M32 '+y+'H'+(w-32),'#294664',1.5)]
  const cols=small?[140,376,602]:[155,415,644]
  const labels=['Public contributions','Active days','Public repos']
  const values=[total,active.length,stats.count]
  for(const [i,x] of cols.entries()){
    out.push(text(x,y+41,numeral(values[i]),34,i===1?mint:white,700,'middle'),
      text(x,y+71,labels[i],small?21:22,muted,550,'middle'))
  }
  for(const x of (small?[268,487]:[299,531,757]))out.push(path('M'+x+' '+(y+17)+'v53','#2b4665',1.5))
  const top=stats.top.join('  ·  ')||'—'
  const languages=(top.length>34?top.slice(0,32)+'…':top).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
  if(small){
    out.push(text(370,y+117,'Top languages  ·  '+languages,22,cyan,550,'middle'))
  }else{
    out.push(text(1004,y+39,languages,top.length>28?21:25,cyan,650,'middle'),
      text(1004,y+71,'Top languages by repository',22,muted,550,'middle'))
  }
  return out.join('')
}

function board(view,stats){
  const {width:w,small,top,step,band,cells,active,footer,height}=view
  const total=cells.reduce((n,d)=>n+d.count,0)
  const parts=[roundRect(.75,.75,w-1.5,height-1.5,'url(#night)',25,'stroke="#24436a" stroke-width="1.5"')]
  const titleY=small?54:55
  parts.push(path('M38 49L56 31 72 47 91 28',cyan,3))
  for(const [x,y] of [[38,49],[56,31],[72,47],[91,28]])parts.push(circle(x,y,5,cyan),circle(x,y,2.4,white))
  parts.push(text(113,titleY,'Contribution route',small?35:38,white,700))
  const lineY=small?106:80
  parts.push(path('M32 '+lineY+'H'+(w-32),'#2a4265',1.3))
  if(stats){
    const range=dateLabel(cells[0].date)+' – '+dateLabel(cells.at(-1).date)
    parts.push(small?text(36,87,range,23,muted,550):text(w-38,51,range,24,muted,550,'end'),
      statStrip(view,stats,total))
  }else if(small){
    parts.push(text(36,87,describe(total)+'   ·   '+active.length+' active days',23,muted,550))
  }else{
    parts.push(text(w-269,51,describe(total),25,white,600,'end'),
      path('M'+(w-243)+' 30v24','#405f7e',1.6),
      text(w-38,51,active.length+' active days',25,mint,600,'end'))
  }
  for(let k=0;k<=(small?1:0);k++){
    const start=top+band*k
    for(const row of [1,3,5]){
      parts.push(text(small?52:67,start+row*step+6,['Mon','Wed','Fri'][(row-1)/2],small?19:18,muted,500,'end'))
    }
    let previous=-10
    const group=cells.filter(d=>d.part===k)
    for(const [i,d] of group.entries()){
      if(i&&d.date.slice(-2)!=='01')continue
      if(d.col-previous<3||d.x>w-62)continue
      const month=Number(d.date.slice(5,7))
      const firstTooShort=i===0&&group.some(t=>t.col<3&&t.date.slice(5,7)!==d.date.slice(5,7))
      if(firstTooShort)continue
      const word=months[month-1]+(month===1?' ’'+d.date.slice(2,4):'')
      parts.push(text(d.x-9,start-22,word,small?20:19,'#b2c9e8',550))
      previous=d.col
    }
  }
  const size=small?19.5:17.5
  for(const d of cells){
    parts.push(`<g data-date="${d.date}" data-level="${d.level}" data-count="${d.count}"><title>${dateLabel(d.date)} · ${describe(d.count)}</title>`,
      roundRect(d.x-size/2,d.y-size/2,size,size,colors[d.level],4,d.level?'stroke="#85ffc4" stroke-opacity=".46"':''),'</g>')
  }
  parts.push(path('M32 '+footer+'H'+(w-32),'#2a4265',1.4))
  if(!small){
    const x=w-247
    parts.push(text(x-16,footer+54,'Less',19,muted,500,'end'))
    colors.forEach((c,j)=>parts.push(roundRect(x+j*25,footer+38,19,19,c,4)))
    parts.push(text(x+140,footer+54,'More',19,muted))
  }
  return parts.join('')
}

// Opacity windows are keyed to the same timestamps as the packet.
// Duplicate offsets at a handoff are collapsed to make the SVG valid.
function timing(name,frames,duration,calc='linear'){
  const times=new Map(frames.map(([t,v])=>[Number((clamp(t/duration,0,1)).toFixed(7)),v]))
  return `<animate attributeName="${name}" values="${[...times.values()].join(';')}" keyTimes="${[...times.keys()].join(';')}" dur="${duration}s" repeatCount="indefinite" calcMode="${calc}"/>`
}

function readout(view,stop,index,total,rest=false){
  const {small,footer:y}=view
  const status=rest?'ROUTE':total===1?'NODE':index===0?'SOURCE':index===total-1?'DELIVERED':'HOP '+pad(index)+' / '+pad(total-1)
  const tone=index===total-1?mint:cyan
  const label=rest?dateLabel(view.active[0].date)+' → '+dateLabel(view.active.at(-1).date):dateLabel(stop.date)+'  ·  '+describe(stop.count)
  const top=y+(small?55:48)
  return roundRect(32,top-23,small?202:183,46,tone,12,'fill-opacity=".08" stroke="'+tone+'" stroke-opacity=".34"')+
    text(small?133:123,top+8,status,small?24:22,tone,650,'middle',true)+
    text(small?258:247,top+9,label,small?25:24,white,550)
}

export function draw(days,small=false,stats=null){
  const view=layout(days,small)
  if(stats)view.height+=small?138:90
  const {width:w,height:h,active,footer}=view
  const {stops,path:d,length,duration}=route(view)
  const first=stops[0],last=stops.at(-1)
  const summary=describe(days.reduce((s,d)=>s+d.count,0))+' across '+active.length+' active days'
  const parts=[`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" fill="none" stroke-linejoin="round" stroke-linecap="round">
<title>Murshid S · ${summary}</title>
<desc>Public GitHub calendar from ${days[0].date} to ${days.at(-1).date}. Each active day is one node. A simulated packet follows the green squares in chronological order.</desc>
`,definitions,board(view,stats)]
  if(!active.length)return parts.join('')+text(40,footer+52,'No active dates in this window',25)+'</svg>\n'
  if(length>0)parts.push(path(d,'#041327',5,'opacity=".74"'),path(d,'#73dcff',1.65,'opacity=".69"'))
  for(const p of stops){
    parts.push(circle(p.x,p.y,4.6,'#023242'),circle(p.x,p.y,2.7,'#c4ffe5'))
  }
  for(const p of new Set([first,last])){
    parts.push(roundRect(p.x-10.5,p.y-10.5,21,21,'none',5,'stroke="'+(p===first?cyan:mint)+'" stroke-width="1.7"'))
  }
  if(active.length===1)return parts.join('')+readout(view,first,0,1)+'</svg>\n'
  parts.push('<g class="rest">',readout(view,first,0,active.length,true),'</g>')
  parts.push('<g class="moving">')
  const timeline=stops.flatMap(p=>[[p.arrival,nice(p.length)],[p.depart,nice(p.length)]])
  timeline.push([duration,nice(length)])
  // The dash advances by the actual link length, with a short pause on each green day.
  const reveal=timing('stroke-dashoffset',timeline.map(([t,l])=>[t,nice(length-l)]),duration)
  const attrs=`stroke-dasharray="${nice(length)} ${nice(length+10)}" stroke-dashoffset="${nice(length)}"`
  parts.push(`<path d="${d}" stroke="url(#route)" stroke-width="2.4" ${attrs}>${reveal}</path>`)
  for(const [i,p] of stops.entries()){
    const end=stops[i+1]?.arrival??(last.arrival+.92)
    const show=timing('opacity',[[0,0],[p.arrival,1],[end,0],[duration,0]],duration,'discrete')
    parts.push(`<g data-hop="${i}" data-arrival="${p.date}" opacity="0">`,show,readout(view,p,i,active.length),'</g>')
    const t=p.arrival,dt=Math.min(i===stops.length-1?1.45:.79,duration-t)
    parts.push(`<circle cx="${p.x}" cy="${p.y}" r="4" opacity="0" stroke="${i===stops.length-1?mint:cyan}" stroke-width="1.9">`,
      timing('r',[[0,4],[t,4],[t+dt,small?25:22],[duration,22]],duration),
      timing('opacity',[[0,0],[t,0],[t+dt*.06,1],[t+dt,0],[duration,0]],duration),'</circle>')
  }
  // One white packet, a fading blue wake, then a mint delivery acknowledgement.
  const dt=duration-.32
  parts.push('<g>',timing('opacity',[[0,0],[.22,1],[dt,1],[duration,0]],duration))
  for(const [dash,weight,c,alpha] of [[46,10,'#0d8eff',.42],[28,5,'#59e5ff',.79],[14,3,'#deffff',1]]){
    const offsets=timeline.map(([t,l])=>[t,nice(dash-l)])
    parts.push(`<path d="${d}" stroke="${c}" stroke-width="${weight}" opacity="${alpha}" stroke-dasharray="${dash} ${Math.ceil(length)+150}" stroke-dashoffset="${dash}">`,
      timing('stroke-dashoffset',offsets,duration),'</path>')
  }
  const frames=timeline.map(([t,l])=>[Number((t/duration).toFixed(7)),Number((l/nice(length)).toFixed(7))])
  parts.push(`<g><animateMotion dur="${duration}s" path="${d}" repeatCount="indefinite" calcMode="linear" keyTimes="${frames.map(f=>f[0]).join(';')}" keyPoints="${frames.map(f=>f[1]).join(';')}"/>`,
    circle(0,0,27,'url(#bloom)'),roundRect(-6,-6,12,12,'#ebffff',3,'stroke="#60efff" stroke-width="2"'),
    path('M-2 -2h4M-2 2h4','#087795',1.55),'</g>')
  parts.push(`<g opacity="0" transform="translate(${last.x} ${last.y})">`,
    timing('opacity',[[0,0],[last.arrival,0],[last.arrival+.3,1],[duration,1]],duration),
    circle(0,0,10,'#087053','stroke="#abffe0" stroke-width="1.7"'),path('M-4 0l3 3 5-6',white,2.3),'</g></g>')
  // The destination returns a smaller green acknowledgement along the same path.
  const ack=last.arrival+.92,received=duration-1.42
  const ackTimes=[0,ack,received,duration].map(t=>Number((t/duration).toFixed(7))).join(';')
  parts.push('<g opacity="0">',timing('opacity',[[0,0],[ack,1],[dt,1],[duration,0]],duration),
    `<g><animateMotion dur="${duration}s" path="${d}" repeatCount="indefinite" calcMode="linear" keyTimes="${ackTimes}" keyPoints="1;1;0;0"/>`,
    circle(0,0,14,mint,'opacity=".17"'),circle(0,0,8,mint),circle(0,0,4,'#ffffff'),'</g>',
    `<circle cx="${first.x}" cy="${first.y}" stroke="${mint}" stroke-width="2" opacity="0" r="8">`,
      timing('r',[[0,8],[received,8],[dt,29],[duration,29]],duration),
      timing('opacity',[[0,0],[received,0],[received+.06,1],[dt,0],[duration,0]],duration),'</circle>')
  for(const [i,state] of ['ACK','ACK OK'].entries()){
    const y=footer+(small?55:48)
    parts.push('<g opacity="0">',timing('opacity',[[0,0],[ack,i?0:1],[received,i?1:0],[duration,0]],duration,'discrete'),
      roundRect(32,y-23,small?202:183,46,mint,12,'fill-opacity=".11" stroke="#56efa0" stroke-opacity=".55"'),
      text(small?133:123,y+8,state,23,mint,650,'middle',true),
      text(small?258:247,y+9,i?'Delivery confirmed':'Acknowledgement returning',small?25:24,white,550),
      '</g>')
  }
  parts.push('</g></g></svg>\n')

  return parts.join('')
}

async function getCalendar(){
  for(let attempt=0;attempt<3;attempt++){
    try{
      const response=await fetch(endpoint,{
        headers:{'Accept-Language':'en-US','User-Agent':'Murshid-CSE-profile-calendar'},
        signal:AbortSignal.timeout(20000)
      })
      if(!response.ok)throw Error('GitHub calendar returned HTTP '+response.status)
      return parseCalendar(await response.text())
    }catch(error){
      if(attempt===2)throw error
      await new Promise(r=>setTimeout(r,4500*(attempt+1)))
    }
  }
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const out=resolve(process.argv[2]||'generated')
  const days=process.argv[3]?parseCalendar(readFileSync(process.argv[3],'utf8')):await getCalendar()
  let stats=null
  if(!process.argv[3]){
    // A rate-limited secondary endpoint must not stop the daily packet route.
    try{stats=await publicRepos()}catch(error){console.warn('Using calendar-only layout.',error.message)}
  }
  const active=days.filter(d=>d.count>0)
  const total=days.reduce((s,d)=>s+d.count,0)
  mkdirSync(out,{recursive:true})
  for(const compact of [false,true]){
    const svg=draw(days,compact,stats)
    if(/NaN|Infinity|<script|onload=/.test(svg))throw Error('Refusing invalid calendar')
    writeFileSync(join(out,compact?'route-compact.svg':'route.svg'),svg)
  }
  console.log(days[0].date,days.at(-1).date,describe(total),active.length+' active dates')
}
