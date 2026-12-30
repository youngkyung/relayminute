// No credentials cross the process boundary into the exported site.
import {execFileSync} from 'node:child_process'
export async function connect() {
  const {url,token,running,cloud}=JSON.parse(execFileSync('meko',['token','--json'],{encoding:'utf8'}))
  if (!running || !/^http:\/\/127\.0\.0\.1:\d+\/mcp$/.test(url) || !token)
    throw Error('Start a local Meko instance first.')
  if (cloud?.linked===true || cloud===true) throw Error('Use an unlinked local Meko instance.')
  let id=0,session
  async function rpc(method,params,notify=false) {
    const req={jsonrpc:'2.0',method,params}
    if(!notify)req.id=++id
    const headers={'Content-Type':'application/json',Accept:'application/json, text/event-stream',
      Authorization:'Bearer '+token,'MCP-Protocol-Version':'2025-06-18'}
    if(session)headers['Mcp-Session-Id']=session
    const res=await fetch(url,{method:'POST',headers,body:JSON.stringify(req),redirect:'error',signal:AbortSignal.timeout(45000)})
    if(!res.ok) throw Error(method+' HTTP '+res.status)
    session=res.headers.get('mcp-session-id')||session
    const text=await res.text()
    if(notify)return
    const data=text.includes('data: ')&&text.trimStart()[0]!=='{' ? text.split('\n').filter(s=>s.startsWith('data: ')).at(-1).slice(6):text
    const parsed=JSON.parse(data)
    if(parsed.error)throw Error(method+' '+parsed.error.message)
    if(parsed.id!==req.id)throw Error('Wrong message ID')
    return parsed.result
  }
  const init=await rpc('initialize',{protocolVersion:'2025-06-18',capabilities:{},clientInfo:{name:'relayminute',version:'1.0.0'}})
  await rpc('notifications/initialized',{},true)
  const {tools}=await rpc('tools/list',{})
  async function call(name,args) {
    if(!tools.some(t=>t.name===name))throw Error('Unavailable tool '+name)
    const r=await rpc('tools/call',{name,arguments:args})
    const t=r.content?.filter(x=>x.type==='text').map(x=>x.text).join('\n')??''
    if (r.isError) throw Error(name+' '+t.slice(0,280))
    let x=r.structuredContent??t
    if(typeof x==='object' && Object.keys(x).length===1 && x.result!==undefined) x=x.result
    if(typeof x==='string')try{x=JSON.parse(x)}catch{}
    if(x?.error)throw Error(name+' '+x.error+' '+x.detail)
    return x
  }
  return {info:init.serverInfo,tools,call}
}
