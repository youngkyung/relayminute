// Build a portable, offline, single-file reader from an allowlist of public inputs.
import fs from 'node:fs'
const asset=f=>fs.readFileSync(new URL('site/'+f,import.meta.url),'utf8')
const js=['feed.js','engine.js','audit.js','app.js'].map(asset).join('\n').replace(/^import [^\n]+$/gm,'').replace(/^export /gm,'')
  .replace("await (await fetch('./trace.json')).json()",()=>asset('trace.json').replaceAll('<','\\u003c'))
const html=asset('index.html').replace('<link rel="stylesheet" href="./style.css">',()=>'<style>'+asset('style.css')+'</style>')
  .replace('<script type="module" src="./app.js"></script>',()=>'<script type="module">'+js+'</script>')
  .replace('href="./"','href="#"')
fs.writeFileSync(process.argv[2]||'RelayMinute.html',html)
