import test from 'node:test'
import assert from 'node:assert/strict'
import {parseCalendar, layout, route, draw, summarizeRepos} from './contributions.mjs'

const week=Array.from({length:370},(_,i)=>{
  const date=new Date(Date.UTC(2025,11,21+i)).toISOString().slice(0,10)
  const level=[2,3,15,148,193,197,211,359,369].includes(i)?1+(i%4):0
  return {date,level,count:level}
})
function example(days){
  const rows=days.map(({date,level,count},i)=>
    `<td id="day-${i}" data-level="${level}" data-date="${date}"></td>`+
    `<tool-tip for="day-${i}">${count||'No'} contribution${count===1?'':'s'} on a day.</tool-tip>`)
  return rows.reverse().join('\n')
}

test('Stats use public data and one primary language per original repo',()=>{
  const repos=['Python','C++','Python',null,'HTML','TypeScript'].map((language,id)=>({
    id,language,private:false,owner:{login:'Murshid-CSE'},fork:id===4
  }))
  const stats=summarizeRepos(repos)
  assert.deepEqual(stats,{count:6,top:['Python','C++','TypeScript']})
  for(const invalid of [{private:true},{owner:{login:'someone-else'}},{id:1}]){
    assert.throws(()=>summarizeRepos([...repos,{...repos[0],id:9,...invalid}]))
  }
  for(const small of [false,true]){
    const svg=draw(week,small,stats)
    for(const label of ['Public contributions','Active days','Public repos','Python  ·  C++  ·  TypeScript']){
      assert.equal(svg.split(label).length,2)
    }
    assert.equal(svg.match(/data-arrival=/g).length,week.filter(d=>d.count).length)
    assert.doesNotMatch(draw(week,small,{count:7,top:['<script>&']}),/<script>/)
    assert.doesNotMatch(draw(week,small),/Public repos/)
  }
})

test('Sort weekday rows chronologically and preserve exact contribution levels',()=>{
  const raw=example(week)
  assert.deepEqual(parseCalendar(raw),week)
  assert.throws(()=>parseCalendar(raw.replace('day-1"','missing"')))
  assert.throws(()=>parseCalendar(example(week.filter((_,i)=>i!==34))))
  assert.throws(()=>parseCalendar(example(week.concat(week[369]))))
  assert.throws(()=>parseCalendar('<h2>10,000 contributions in the last year</h2>'+raw))
  assert.throws(()=>parseCalendar('<html>unavailable</html>'))
})

for(const small of [false,true]){
  test((small?'Mobile':'Desktop')+' calendar lands once on each active day and never on an empty square',()=>{
    const chart=layout(week,small)
    const trace=route(chart)
    assert.deepEqual(trace.stops.map(p=>p.date),week.filter(d=>d.count).map(d=>d.date))
    assert.equal(new Set(chart.cells.map(p=>p.x+','+p.y)).size,week.length)
    for(const [i,p] of trace.stops.entries()){
      assert.ok(p.x>0&&p.x<chart.width&&p.y>0&&p.y<chart.height)
      assert.equal(p.row,new Date(p.date).getUTCDay())
      assert.ok(trace.path.includes(p.x+' '+p.y))
      assert.ok(p.arrival<p.depart)
      if(i){
        assert.ok(p.length>trace.stops[i-1].length)
        assert.ok(p.arrival>trace.stops[i-1].depart)
      }
    }
    const svg=draw(week,small)
    assert.deepEqual([...svg.matchAll(/data-arrival="([^"]+)"/g)].map(m=>m[1]),trace.stops.map(p=>p.date))
    assert.match(svg,/Delivery confirmed/)
    assert.match(svg,/prefers-reduced-motion/)
  })
}
test('Empty, single-day and full calendars remain valid even across leap day',()=>{
  for(const size of [0,1,2,371]){
    const days=Array.from({length:371},(_,i)=>({
      date:new Date(Date.UTC(2024,0,1+i)).toISOString().slice(0,10),
      count:i<size?1:0,level:i<size?1:0
    }))
    const svg=draw(days,true)
    assert.doesNotMatch(svg,/NaN|Infinity|<script/)
    assert.equal(svg.includes('<animateMotion'),size>=2)
    for(const [,keys] of svg.matchAll(/keyTimes="([^"]+)"/g)){
      const times=keys.split(';').map(Number)
      assert.ok(times[0]===0&&times.at(-1)===1)
      assert.ok(times.every((t,i)=>!i||t>times[i-1]))
    }
  }
})
