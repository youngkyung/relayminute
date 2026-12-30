import {clock} from './engine.js'
import {summary,report,verifyReplay,verbs} from './audit.js'
const $=id=>document.getElementById(id)
const safeString=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
let db,atIndex=1
const friendly=d=>d.status==='cancelled'?'Closed':d.status==='urgent'?'Leave now':clock(d.after)
const when=d=>d.action==='keep'&&d.status!=='scheduled'?'No repeat':verbs[d.action]
function show(i){
  if(i<0||i>=db.rows.length)return
  atIndex=i
  const r=db.rows[i],d=r.decision,x=d.event,f=d.facts,c=d.calc
  $('stamp').textContent='Decision '+String(i+1).padStart(2,'0')+'   /   '+clock(x.received)+'   /   '+x.source
  const title=d.status==='cancelled'?(d.action==='stop'?'Cancel the reminder':'Keep this trip closed'):
    d.status==='urgent'?(d.action==='now'?'Leave now':'One alert is enough'):
    ({set:'Leave at',keep:'Keep',later:'Move later to',earlier:'Move earlier to'})[d.action]+' <em>'+clock(d.after)+'</em>'
  $('title').innerHTML=title
  let body=d.why
  if(i===1)body='Takeoff moved from '+clock(db.rows[0].decision.facts.departure)+' to '+clock(f.departure)+'. The check-in desk still closes at '+clock(f.cutoff)+'. Arrive ten minutes before it closes.'
  else if(i===2)body='The airport has now moved check-in to '+clock(f.cutoff)+'. The extra hour is safe to use. Replace the '+clock(d.before)+' reminder.'
  else if(i===3)body='The drive grew from '+db.rows[2].decision.facts.travel+' to '+f.travel+' minutes. The arrival deadline stays at '+clock(c.arrive)+'.'
  else if(d.check.accepted&&d.change&&d.status==='scheduled')body='Previously '+clock(d.before)+'. '+body
  $('why').textContent=body
  const cell=(key,val)=>'<div class="mathcell"><span>'+safeString(key)+'</span><b>'+safeString(val)+'</b></div>'
  const op=a=>'<span class="operator">'+a+'</span>'
  $('math').innerHTML=c?cell('Arrive by',clock(c.arrive))+op('−')+cell('Drive',f.travel+' min')+op('=')+cell('Leave by',clock(c.leave)):cell('Flight',f.service)+op('·')+cell('Reminders','0')
  let txt=d.delivery
  if(c?.risk>0&&d.status==='scheduled'&&d.check.accepted)txt='Following takeoff alone would mean leaving at '+clock(c.flight-f.travel*60000)+', '+c.risk+' minutes too late for the planned check-in buffer.'
  if(!d.check.accepted)txt='The last verified plan stays in effect. No repeat alert.'
  $('counter').textContent=txt
  $('pos').textContent=(i+1)+' / '+db.rows.length
  $('prev').disabled=!i;$('next').disabled=i===db.rows.length-1
  const list=$('feed')
  for(const b of list.children)b.removeAttribute('aria-current')
  const active=list.children[i]
  active.setAttribute('aria-current','step')
  const a=active.getBoundingClientRect(),b=list.getBoundingClientRect()
  if(a.top<b.top||a.bottom>b.bottom)list.scrollTop+=a.top-b.top-52
}
function panel(heading,html){
  $('panelheading').textContent=heading
  $('inside').innerHTML=html
  $('panel').showModal();$('panel').scrollTop=0
}
function evidence(){
  const r=db.rows[atIndex],d=r.decision
  const calls=r.calls.map(x=>'<div class="call"><span>'+safeString(x.tool)+' · '+safeString(x.purpose)+'</span><small>'+x.ms+' ms</small></div>').join('')
  panel('Decision '+(atIndex+1)+' · Evidence',
    '<span class="eyelabel">'+safeString(d.event.id)+' / '+safeString(d.event.source)+'</span><h3>'+safeString(d.event.headline)+'</h3>'+
    '<p>Reported at '+clock(d.event.reported)+' · Received at '+clock(d.event.received)+'</p>'+
    r.turns.map((x,i)=>'<div class="step"><b>0'+(i+1)+' &nbsp; '+x.role+'</b><p>'+safeString(x.note)+'</p></div>').join('')+
    '<details><summary>What did Meko retrieve?</summary><p>'+safeString(r.recall.settings)+'</p><pre>'+safeString(r.recall.policy)+'</pre></details>'+
    '<details><summary>'+r.calls.length+' recorded operations</summary>'+calls+'<p class="fine">No generative model calls. Meko does not expose embedding token counts here.</p></details>'+
    '<details><summary>Original notice</summary><pre>'+safeString(JSON.stringify(d.event,null,2))+'</pre></details>')
}
function audit(){
  const s=summary(db.rows)
  panel('Audit report','<span class="eyelabel">RM 204 · '+s.total+' decisions</span><h3>'+s.changes+' schedule changes, '+s.kept+' unchanged</h3>'+
    '<p>'+s.blocked+' notices were ignored. The simulator recorded '+s.alerts+' distinct actions, including the initial reminder, one immediate alert and one cancellation.</p>'+
    '<div class="step"><b>'+db.rows.length*3+' agent turns</b><p>'+s.calls+' Meko calls across the decisions, plus '+db.setup.length+' setup calls. '+verifyReplay(db.rows)+' decisions reproduced.</p></div>'+
    '<div class="step"><b>How to read this record</b><p>Each entry pairs the original notice with the saved explanation, policy evidence, tool timings and the simulated outcome. All times use Seoul local time.</p></div>'+
    '<button id="save">Download full report ↓</button>')
  $('save').onclick=()=>{
    const url=URL.createObjectURL(new Blob([report(db)],{type:'text/markdown'}))
    const a=document.createElement('a');a.href=url;a.download='RelayMinute-audit.md';a.click()
    setTimeout(()=>URL.revokeObjectURL(url),1500)
  }
}
async function start(){
  db=await (await fetch('./trace.json')).json()
  verifyReplay(db.rows)
  db.rows.forEach(({decision:d},i)=>{
    const b=document.createElement('button')
    b.innerHTML='<time>'+clock(d.event.received)+'</time><span><strong>'+safeString(d.event.headline)+'</strong><small>'+when(d)+' · '+friendly(d)+'</small></span>'
    b.onclick=()=>show(i);$('feed').append(b)
  })
  $('status').textContent=db.origin+' · '+db.rows.length+' decisions'
  $('next').onclick=()=>show(atIndex+1);$('prev').onclick=()=>show(atIndex-1)
  $('audit').onclick=audit;$('explain').onclick=evidence
  $('close').onclick=()=>$('panel').close()
  $('replay').onclick=()=>{
    const n=verifyReplay(db.rows,atIndex)
    panel('Replay complete','<h3>'+n+' of '+n+' decisions matched</h3><p>Starting just before decision '+(atIndex+1)+', the local rules reproduced every remaining decision from its original notice. No alerts were delivered.</p><div class="step"><b>Saved state</b><p>Replay uses the last committed plan. No new network requests or model calls are needed.</p></div>')
  }
  show(1)
}
start().catch(()=>{$('stamp').textContent='Trace unavailable';$('title').textContent='Replay paused';$('why').textContent='The record could not be loaded or verified. No reminder was changed.'})
