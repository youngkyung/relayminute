import http from 'node:http'
import {readFile} from 'node:fs/promises'
const files=['index.html','style.css','app.js','trace.json','engine.js','audit.js','feed.js']
const mime={js:'text/javascript',html:'text/html',css:'text/css',json:'application/json'}
const server=http.createServer(async(req,res)=>{
  const name=req.url==='/'?'index.html':req.url.slice(1)
  if(!['GET','HEAD'].includes(req.method)||!files.includes(name))return res.writeHead(404).end()
  try{
    const bytes=await readFile(new URL('site/'+name,import.meta.url))
    res.writeHead(200,{'Content-Type':mime[name.split('.')[1]]+'; charset=utf-8','X-Content-Type-Options':'nosniff','Cache-Control':'no-store'})
    res.end(bytes)
  }catch{res.writeHead(404).end()}
})
server.listen(4173,'127.0.0.1',()=>console.log('Open http://127.0.0.1:4173'))
