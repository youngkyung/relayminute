import {booking,policy} from './feed.js'
const ms = 60000
export const clock = ts => ts == null ? '—' : new Intl.DateTimeFormat('en-GB',{
  timeZone:policy.zone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'
}).format(new Date(ts))
const instant = value => typeof value==='string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(Z|[+-]\d\d:\d\d)$/.test(value) &&
  Number.isFinite(Date.parse(value))
export const blank = () => ({facts:{...booking}, seen:{}, clocks:{}, alarm:null, status:'empty', last:null})
function fingerprint(n) {
  return JSON.stringify([n.service,n.date,n.source,n.reported,Object.entries(n.patch).sort()])
}
export function verify(s,n,p=policy) {
  const hold=(code,explanation)=>({accepted:false,code,explanation})
  if(!n||typeof n.source!=='string'||Array.isArray(n.patch)||!/^R\d{2,4}$/.test(n.id)||!n.patch||typeof n.patch!=='object'||!instant(n.received)||!instant(n.reported))
    return hold('invalid','This notice has no usable identifier or reporting time.')
  if(n.service!==s.facts.service||n.date!==s.facts.date)
    return hold('wrong-trip','This notice belongs to another trip. Both the flight number and date must match.')
  if(Object.hasOwn(s.seen,n.id)) return s.seen[n.id]===fingerprint(n)
    ?hold('duplicate','This is the identical notice again. Its first delivery already counted.')
    :hold('conflict','Two different notices carry the same ID. Keep the last verified plan.')
  if(s.facts.cancelled) return hold('closed','This trip is cancelled. A traffic update cannot restart it.')
  const key=Object.keys(n.patch)[0], value=n.patch[key]
  const initial=n.source==='ticket' && s.status==='empty' && Object.keys(n.patch).length===0
  if(!initial && !(s.status!=='empty' && Object.keys(n.patch).length===1 &&
    ({departure:'airline',cancelled:'airline',cutoff:'airport',travel:'roads'})[key]===n.source &&
    ['departure','cancelled','cutoff','travel'].includes(key)))
    return hold('source','The source cannot change this field. Only a verified feed can move this reminder.')
  const age=(Date.parse(n.received)-Date.parse(n.reported))/ms
  if(age<0||age>p.maximumAge) return hold('expired',age<0?'The notice is dated in the future.':'This notice was already '+age+' minutes old. The limit is '+p.maximumAge+' minutes.')
  if(s.clocks[key] && Date.parse(n.reported)<=Date.parse(s.clocks[key]))
    return hold('older','A newer or equally recent report already sets this field.')
  if(!initial && !(key==='travel'?Number.isInteger(value)&&value>=1&&value<=360:
    key==='cancelled'?value===true:instant(value)))
    return hold('missing','The update contains no usable value. Keep the last verified one.')
  return {accepted:true,code:initial?'booked':'verified',explanation:initial?
    'The ticket sets takeoff, check-in and the planned drive.':
    'The '+n.source+' report matches the trip and date. It was '+age+' min old on receipt.'}
}
export function plan(f,p=policy) {
  if(f.cancelled) return null
  const flight=Date.parse(f.departure)-p.reserve*ms,desk=Date.parse(f.cutoff)-p.deskMargin*ms
  const arrive=Math.min(flight,desk)
  return {flight,desk,arrive,leave:arrive-f.travel*ms,limit:desk<flight?'desk':desk===flight?'both':'flight',
    risk:Math.max(0,(flight-desk)/ms)}
}
export function schedule(prior,n,check,p=policy) {
  const state=structuredClone(prior)
  if(check.accepted) {
    state.seen[n.id]=fingerprint(n)
    Object.assign(state.facts,n.patch)
    const keys=n.source==='ticket'?['departure','cutoff','travel']:Object.keys(n.patch)
    for(const key of keys) state.clocks[key]=n.reported
  }
  const facts=state.facts, calc=plan(facts,p)
  return {state,calc,check,n}
}
export function dispatch({state:base,calc,check,n}){
  const state=structuredClone(base), facts=state.facts
  let action='keep', delivery='No second alert.', why=check.explanation
  const before=state.alarm, oldStatus=state.status
  if(check.accepted) {
    state.last=n.id
    if(facts.cancelled) {
      action='stop'; state.alarm=null; state.status='cancelled'
      why='The airline cancelled the flight. Retire the reminder and send one cancellation notice.'
      delivery='Cancellation sent once to the simulator.'
    } else if(calc.leave<=Date.parse(n.received)) {
      if(oldStatus!=='urgent') {
        action='now'; delivery='One immediate alert replaces the scheduled reminder.'
      }
      state.alarm=null; state.status='urgent'
      why='The safe departure time was '+clock(calc.leave)+'. '+(action==='now'?'It has passed. Leave now.':'The immediate alert was already sent.')
    } else if(oldStatus==='urgent') {
      why='An urgent alert has already fired. Do not ask the traveller to turn back.'
    } else {
      state.alarm=calc.leave; state.status='scheduled'
      action=before===null?'set':calc.leave>before?'later':calc.leave<before?'earlier':'keep'
      const delta=Math.abs(calc.leave-before)/ms
      const reason=calc.limit==='desk'?'Check-in still needs you there by '+clock(calc.desk)+'.':
        calc.limit==='both'?'Both arrival deadlines are '+clock(calc.arrive)+'.':'The three-hour buffer puts arrival at '+clock(calc.flight)+'.'
      why=reason+' Allow '+facts.travel+' minutes for the drive.'
      if(action==='set') delivery='One reminder scheduled for '+clock(calc.leave)+'.'
      if(['earlier','later'].includes(action)) delivery='Replace the previous reminder. '+delta+' min '+action+'.'
    }
  }
  const after=state.alarm
  return {state,decision:{action,before,after,check,calc,facts:{...facts},why,delivery,
    change:before!==null&&after!==null?(after-before)/ms:null, status:state.status,
    event:structuredClone(n), key:action==='keep'?null:[facts.date,facts.service,n.id,action,after].join('/')}}
}
export function decide(prior,n,p=policy) {
  return dispatch(schedule(prior,n,verify(prior,n,p),p))
}
export function replay(events,p=policy,initial=blank()){
  let state=structuredClone(initial)
  return events.map(n=>{const res=decide(state,n,p);state=res.state;return res})
}
