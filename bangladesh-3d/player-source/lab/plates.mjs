import {chromium} from 'playwright'
import fs from 'fs'
const out=process.argv[2];fs.mkdirSync(out,{recursive:true})
const b=await chromium.launch({executablePath:process.env.CHROME,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:1024,height:1024}});p.on('pageerror',e=>console.log(e.message))
await p.goto('http://localhost:5199/lab/faces.html');await p.waitForFunction(()=>window.ready)
const l=[['player','rge-mobile'],...[1,2,3,4,5,6].map(i=>[String(i),'village-0'+i]),...fs.readdirSync('public/characters/gram').map(f=>f.slice(0,-4)).map(f=>[f,'gram/'+f]),...['b','g'].flatMap(k=>[1,2,3,4,5,6].map(i=>[k+i,'school/'+k+i]))]
for(const [id,f] of l){const i=await p.evaluate(f=>plate("/characters/"+f+".glb","",1024),f);await p.screenshot({path:out+'/'+id+'.png'});if(process.env.V)console.log(id,JSON.stringify(i))}
await b.close()
