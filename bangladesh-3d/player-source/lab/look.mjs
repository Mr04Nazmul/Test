import {chromium} from 'playwright'
import fs from 'fs'
const out=process.argv[2];fs.mkdirSync(out,{recursive:true})
const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:600,height:600}});p.on('console',m=>console.log(m.text().slice(0,200)));p.on('pageerror',e=>console.log(e.message))
await p.goto('http://localhost:5199/lab/faces.html');await p.waitForFunction(()=>window.ready)
for(const n of process.argv.slice(3)){const [f,...o]=n.split('@');const i=await p.evaluate(([f,o])=>shot('/characters/'+f+'.glb',o),[f,JSON.parse(o.join('@')||'{}')]);const name=f.replace(/\//g,'_')+(o.length?'-'+o.join('').replace(/\W/g,''):'');await p.screenshot({path:out+'/'+name+'.png'});console.log(name,JSON.stringify(i))}
await b.close()
