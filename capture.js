import {readFileSync,writeFileSync,existsSync,mkdirSync,renameSync} from 'node:fs'
import {resolve} from 'node:path'
import {isDeepStrictEqual,parseArgs} from 'node:util'
import {setTimeout as sleep} from 'node:timers/promises'
import {connect} from './meko.js'
import {feed,policy,rules} from './site/feed.js'
import {blank,verify,schedule,dispatch,clock} from './site/engine.js'
import {report,verifyReplay} from './site/audit.js'
const {values}=parseArgs({options:{resume:{type:'boolean'},pause:{type:'string'},dir:{type:'string'}}})
const dir=resolve(values.dir??'.checkpoint')
if (dir.startsWith(resolve('site'))) throw Error('Keep checkpoints private')
mkdirSync(dir,{recursive:true,mode:0o700})
const file=dir+'/job.json'
if(!values.resume&&existsSync(file))throw Error('Use --resume or choose a new --dir.')
const save=x=>{
  writeFileSync(file+'.tmp',JSON.stringify(x),{mode:0o600})
  renameSync(file+'.tmp',file)
}
const equal=(x,y)=>{if(!isDeepStrictEqual(x,y))throw Error('Evidence mismatch. Reminder blocked.')}
const m=await connect()
let calls=[]
async function tool(tool,args,purpose){
  const t=performance.now()
  const result=await m.call(tool,args)
  calls.push({system:'Meko',tool,ms:+(performance.now()-t).toFixed(2),purpose})
  return result
}
function work(name,fn,purpose){
  const t=performance.now(), result=fn()
  calls.push({system:'Local',tool:name,ms:+(performance.now()-t).toFixed(3),purpose})
  return result
}
const roles=['Intake','Planner','Dispatcher']
const profile='RM204 traveller settings. Allow 180 minutes before takeoff. Allow 10 minutes before the check-in desk closes. Accept reports for 15 minutes.'
const setup=async()=>{
  const root=await tool('conversation_create',{title:'RelayMinute setup'},'Open an isolated run')
  const {datapack_id}=await tool('datapack_create',{conversation_id:root.id,name:'RelayMinute '+Date.now()},'Separate this trip from all other runs')
  const agents={}
  for(const role of roles){
    const agent_id='rm-'+role.toLowerCase()
    const chat=await tool('conversation_create',{datapack_id,agent_id,title:'RM 204 / '+role},'Open '+role+' history')
    agents[role]={agent_id,datapack_id,conversation_id:chat.id}
  }
  const planner=agents.Planner
  const index=await tool('knowledgebase_upload_file',{...planner,path:resolve('policy.md')},'Index the airport policy')
  let state=index.state
  for(let i=0;i<45&&state!=='completed'&&state!=='failed';i++){
    await sleep(600)
    state=(await tool('knowledgebase_document_status',{...planner,document_key:index.document_key},'Wait for searchable policy')).state
  }
  if(state!=='completed')throw Error('Policy indexing failed')
  const mem=await tool('memory_add',{...agents.Intake,text:profile,metadata:JSON.stringify({kind:'preference'})},'Share traveller settings with the planner')
  if(!mem.results?.[0]?.id)throw Error('Preferences missing')
  return {agents,pref:mem.results[0].id,rows:[],setup:calls,receipts:[],version:m.info.version}
}
const job=values.resume?JSON.parse(readFileSync(file)):await setup()
if(!values.resume)save(job)
const agents=job.agents
const turns=async(role,purpose)=>{
  const r=await tool('conversation_get',{...agents[role],include_messages:true,limit:80},purpose)
  return (r.messages??[]).map(x=>({input:x.input,note:x.output,data:x.metadata}))
}
async function handoff(role,n,input,note,packet,plan){
  const args=agents[role]
  const before=await turns(role,role+' checks for an existing turn')
  if(before.length===n){
    const result=await tool('conversation_add_message',{...args,input,output:note,
      metadata:JSON.stringify({seq:n+1,packet}),plan,reasoning:note},role+' records decision '+(n+1))
    if(result.status!=='accepted')throw Error('Meko did not accept '+role)
  }
  const read=(await turns(role,'Read '+role+' evidence for the next step'))[n]
  if(read?.data.seq!==n+1)throw Error('Missing handoff')
  equal(read.data.packet,packet)
  equal(read.note,note)
  equal(read.input,input)
  return read.data.packet
}
function cleanState(value){
  // Retain only JSON data from the previous conversation.
  return JSON.parse(JSON.stringify(value))
}
for(let i=job.rows.length;i<feed.length;i++){
  calls=[]
  const e=feed[i], log=[]
  const previous=(await turns('Dispatcher','Read last completed reminder from Meko'))[i-1]
  if(i>0)equal(previous?.data?.packet?.state,job.rows[i-1].state)
  const prev=previous?cleanState(previous.data.packet.state):blank()
  const validity=work('verify',()=>verify(prev,e),'Validate source, date, time and duplicate ID')
  const intake=await handoff('Intake',i,JSON.stringify(e),validity.explanation,{check:validity,event:e},[rules.identity])
  log.push({role:'Intake',note:validity.explanation})
  const memory=await tool('memory_search',{...agents.Planner,query:'RM204 traveller settings before takeoff and check-in',limit:6},'Recall the buffer shared by Intake')
  const match=memory.results?.find(x=>x.id===job.pref)
  if(!match || match.memory!==profile)throw Error('Missing or mismatched traveller settings')
  const [,reserve,deskMargin,maximumAge]=match.memory.match(/Allow (\d+) minutes.*Allow (\d+) minutes.*for (\d+) minutes/)??[]
  const p={...policy,reserve:+reserve,deskMargin:+deskMargin,maximumAge:+maximumAge}
  equal(p,policy)
  const kb=await tool('knowledgebase_search',{...agents.Planner,query:'Which arrival target and drive time determine a check-in reminder?',limit:3},'Verify the earlier arrival rule against the policy')
  const hit=kb.results?.find(x=>x.chunk_text?.includes('Subtract one drive from the earlier target.'))
  if(!hit)throw Error('Unknown arrival rule. Reminder blocked.')
  const result=work('schedule',()=>schedule(prev,intake.event,intake.check,p),'Calculate both arrival deadlines')
  const c=result.calc
  const note=c?'Flight target '+clock(c.flight)+'. Desk target '+clock(c.desk)+'. Arrive by '+clock(c.arrive)+' after a '+result.state.facts.travel+' min drive.':'The service is cancelled. No arrival target remains.'
  const packet=await handoff('Planner',i,validity.explanation,note,result,[rules.buffer])
  log.push({role:'Planner',note})
  const out=work('dispatch',()=>dispatch(packet),'Choose the next reminder or suppress a duplicate')
  const chosen=await handoff('Dispatcher',i,note,out.decision.why+' '+out.decision.delivery,out,[rules.dispatch])
  log.push({role:'Dispatcher',note:chosen.decision.why+' '+chosen.decision.delivery})
  const key=chosen.decision.key
  if(key && !job.receipts.includes(key))job.receipts.push(key)
  job.rows.push({...chosen,calls,turns:log,recall:{policy:hit.chunk_text,settings:match.memory,
      score:match.score??null},tokens:{generated:0,embedding:null}})
  save(job)
  console.log(i+1,chosen.decision.action,clock(chosen.decision.after))
  if(Number(values.pause)===i+1){console.log('Paused after durable commit. Run with --resume.');process.exit(0)}
}
const rows=job.rows
verifyReplay(rows)
equal(job.receipts,rows.flatMap(r=>r.decision.key?[r.decision.key]:[]))
const view={origin:'Meko '+job.version+' · local capture',setup:job.setup,rows}
writeFileSync('site/trace.json',JSON.stringify(view,null,2)+'\n')
writeFileSync('evidence/audit.md',report(view)+'\n')
console.log(rows.length,'verified decisions,',job.receipts.length,'simulated queue writes.')
