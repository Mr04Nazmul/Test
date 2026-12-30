// node lab/act.mjs out.png columns kind:file:feeling[:json] …
import {chromium} from 'playwright'
import fs from 'fs'
const [out,cols,...l]=process.argv.slice(2)
const b=await chromium.launch({executablePath:process.env.CHROME,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}),p=await b.newPage({viewport:{width:700,height:700}}),log=new Set()
p.on('console',m=>{if(/error|warn/i.test(m.type()))log.add(m.text().slice(0,1500))});p.on('pageerror',e=>log.add(e.message))
await p.goto('http://localhost:5199/lab/faces.html');await p.waitForFunction(()=>window.ready&&window.names)
const pics=[];for(const x of l){const [k,f,n,...o]=x.split(':');await p.evaluate(([f,k,n,o])=>act('/characters/'+f+'.glb',k,n,o),[f,k,n,JSON.parse(o.join(':')||'{}')]);pics.push([k+' '+n,(await p.screenshot({type:'jpeg',quality:92})).toString('base64')])}
await p.setViewportSize({width:cols*(+process.env.SIZE||320),height:Math.ceil(pics.length/cols)*(+process.env.SIZE||320)})
await p.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(${cols},1fr);background:#222">${pics.map(([n,d])=>`<div style="position:relative"><img style="width:100%;display:block" src="data:image/jpeg;base64,${d}"><b style="position:absolute;left:6px;top:4px;color:#ff0;font:13px sans-serif">${n}</b></div>`).join('')}`);await p.waitForTimeout(300)
await p.screenshot({path:out});console.log([...log].filter(x=>!/404/.test(x)).join('\n'));await b.close()
