import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {feed,booking} from '../site/feed.js'
import {clock,decide,plan,replay,verify,blank} from '../site/engine.js'
import {summary,verifyReplay,report} from '../site/audit.js'
const capture=JSON.parse(readFileSync(new URL('../site/trace.json',import.meta.url)))
const rows=replay(feed)
const expected=[
  ['set','booked','08:05'],['keep','verified','08:05'],['later','verified','09:05'],
  ['earlier','verified','08:40'],['keep','duplicate','08:40'],['keep','older','08:40'],
  ['keep','wrong-trip','08:40'],['keep','source','08:40'],['earlier','verified','08:20'],
  ['keep','expired','08:20'],['later','verified','08:50'],['earlier','verified','08:35'],
  ['keep','missing','08:35'],['now','verified','—'],['keep','verified','—'],
  ['stop','verified','—'],['keep','closed','—']]
expected.forEach((out,i)=>test(feed[i].headline,()=>{
  const d=rows[i].decision
  assert.deepEqual([d.action,d.check.code,clock(d.after)],out)
  assert.deepEqual(capture.rows[i].decision,d)
  assert.deepEqual(capture.rows[i].state,rows[i].state)
  if(!d.check.accepted)assert.deepEqual(rows[i].state,rows[i-1].state)
}))
test('a delay cannot erase the check-in margin',()=>{
  assert.equal(rows[1].decision.calc.risk,60)
  assert.equal(rows[11].decision.calc.risk,15)
  assert.equal(rows[1].decision.facts.cutoff,booking.cutoff)
})
test('repeating the original notice with conflicting data is quarantined',()=>{
  const copy={...feed[3],patch:{travel:31}}
  assert.equal(verify(rows[3].state,copy).code,'conflict')
})
test('an old source cannot change a protected field',()=>{
  const copy={...feed[1],source:'roads'}
  assert.equal(verify(rows[0].state,copy).code,'source')
})
test('equivalent UTC values give local results independent of computer clock',()=>{
  const alt={...booking,departure:'2027-01-12T03:05:00Z',cutoff:'2027-01-12T00:15:00Z'}
  assert.deepEqual(plan(booking),plan(alt))
})
test('arrival in early morning requires leaving the previous day',()=>{
  assert.equal(new Date(plan({...booking,departure:'2027-01-12T02:00:00+09:00'}).leave).toISOString(),'2027-01-11T13:00:00.000Z')
})
test('unusable times, route values and partial multi-field reports fail closed',()=>{
  for(const patch of [{travel:0},{travel:361},{travel:22.5},{travel:'5'},{travel:10,cutoff:null}]){
    assert.equal(verify(rows[1].state,{...feed[3],patch}).accepted,false)
  }
  assert.equal(verify(rows[1].state,{...feed[2],patch:{cutoff:'09:15'}}).accepted,false)
  assert.equal(verify(rows[1].state,{...feed[2],reported:'2027-01-12T07:45:00+09:00'}).accepted,false)
  assert.equal(verify(blank(),feed[3]).accepted,false)
})
test('exactly 15 minutes is valid, one second older is expired',()=>{
  const n={...feed[3],received:'2027-01-12T07:20:00+09:00'}
  assert.equal(verify(rows[2].state,n).accepted,true)
  assert.equal(verify(rows[2].state,{...n,received:'2027-01-12T07:20:01+09:00'}).code,'expired')
})
test('alarm at the exact deadline becomes urgent exactly once',()=>{
  const n={...feed[3],patch:{travel:180}}
  assert.equal(decide(rows[2].state,n).decision.action,'now')
  assert.equal(decide(decide(rows[2].state,n).state,n).decision.key,null)
})
test('a duplicated or cancelled event produces no second queue action',()=>{
  const k=rows.filter(r=>r.decision.key).map(r=>r.decision.key)
  assert.equal(new Set(k).size,8)
  assert.equal(k.length,8)
  for(let i=0;i<rows.length;i++)
    assert.equal(decide(rows[i].state,feed[i]).decision.key,null)
})
test('resume at every boundary matches uninterrupted execution',()=>{
  for(let i=1;i<feed.length;i++)assert.deepEqual(replay(feed.slice(i),undefined,rows[i-1].state),rows.slice(i))
  assert.equal(verifyReplay(capture.rows,4),13)
})
test('tampering with an alarm is detected',()=>{
  const altered=structuredClone(capture.rows)
  altered[4].state.alarm+=60000
  assert.throws(()=>verifyReplay(altered),/decision 5/)
})
test('all traces contain a recorded handoff, evidence, latencies and no identifiers',()=>{
  assert.equal(capture.rows.length,17)
  for(const row of capture.rows){
    assert.deepEqual(row.turns.map(t=>t.role),['Intake','Planner','Dispatcher'])
    assert.ok(row.recall.policy.includes('Subtract one drive'))
    assert.ok(row.recall.settings.includes('180 minutes'))
    assert.equal(row.calls.filter(c=>c.tool==='conversation_add_message').length,3)
    assert.ok(row.calls.every(c=>Number.isFinite(c.ms)&&c.ms>=0))
    assert.equal(row.tokens.generated,0)
  }
  assert.doesNotMatch(JSON.stringify(capture),/user_id|datapack_id|conversation_id|MEKO_HOME|Bearer |\/Users\/|@|https?:\/\//)
})
test('downloaded report is generated from the captured trace',()=>{
  assert.deepEqual(summary(capture.rows),{total:17,changes:5,kept:9,blocked:7,alerts:8,calls:204})
  assert.equal(report(capture).trim(),readFileSync(new URL('../evidence/audit.md',import.meta.url),'utf8').trim())
})
