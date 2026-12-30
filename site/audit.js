import {clock,decide,blank} from './engine.js'
export const verbs={set:'Schedule',keep:'Keep',later:'Move later',earlier:'Move earlier',now:'Leave now',stop:'Cancel'}
export function summary(rows){
  return {total:rows.length,changes:rows.filter(({decision:d})=>['earlier','later'].includes(d.action)).length,
    blocked:rows.filter(r=>!r.decision.check.accepted).length,
    alerts:rows.filter(r=>r.decision.key).length,
    kept:rows.filter(r=>r.decision.action==='keep').length,
    calls:rows.flatMap(x=>x.calls).filter(x=>x?.system==='Meko').length}
}
// Storage may reorder object keys. Preserve every value and array position.
const canon=v=>JSON.stringify(v,(_,x)=>x && typeof x==='object' && !Array.isArray(x)
  ?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x)
export function verifyReplay(records,start=0){
  let s=start===0?blank():records[start-1].state, checked=0
  const keys=new Set()
  for(let i=start;i<records.length;i++){
    const row=records[i], out=decide(s,row.decision.event)
    if(canon(out.state)!==canon(row.state)||canon(out.decision)!==canon(row.decision))throw Error('Replay diverged on decision '+(i+1))
    const k=out.decision.key
    if(k && keys.has(k))throw Error('Repeated dispatch')
    if(k)keys.add(k)
    s=out.state
    checked++
  }
  return checked
}
export function report(d){
  const sum=summary(d.rows)
  return ['# RelayMinute · Airport reminder audit','',
    'Scenario RM 204 · 12 January 2027 · Seoul local time. Synthetic notices and a simulated reminder queue.',
    '',d.origin+' · '+sum.total+' decisions · '+sum.changes+' reschedules · '+sum.kept+' unchanged · '+sum.blocked+' ignored inputs.',
    'All '+verifyReplay(d.rows)+' decisions reproduced in order. Local deterministic policy. No generative model calls. Embedding token counts unavailable.',
    '', '## Setup','',...d.setup.map(printCall),'',
    ...d.rows.flatMap(({decision:x,calls,turns},i)=>[
      '## '+(i+1)+'. '+x.event.headline,
      '',x.event.id+' / '+x.event.source+' / reported '+x.event.reported+' / received '+x.event.received,
      '','Input '+JSON.stringify(x.event.patch)+' on '+x.event.date,
      '',verbs[x.action]+' · '+clock(x.before)+' → '+clock(x.after), '',x.why+' '+x.delivery,
      ...turns.flatMap(t=>['','**'+t.role+'** '+t.note]),
      '',...calls.map(printCall),''
    ])].join('\n')
}
const printCall=c=>'- '+c.system+' / '+c.tool+' · '+c.ms+' ms · '+c.purpose
