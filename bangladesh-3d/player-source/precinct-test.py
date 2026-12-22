from playwright.sync_api import sync_playwright
import base64,os
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p=b.new_page(viewport={'width':760,'height':420},is_mobile=True,has_touch=True)
 p.on('pageerror',lambda e:print('ERROR',e.stack[:500]))
 p.on('console',lambda m:print(m.text[:300]) if m.type=='error' else None)
 p.goto('http://127.0.0.1:3000/bangladesh-3d/?play&precinct&transport=roadster&capture&logic')
 p.wait_for_function('window.test?.game',timeout=120000)
 print(p.evaluate("""()=>{
 const {game}=test,{s,ph,c}=game,h=ph.police
 window.go=(x,z)=>{s.p.set(x,2.2,z);ph.place();run(30)}
 window.run=(n,y=0,x=0)=>{Object.assign(c.input,{x,y});while(n--)game.update(1/60,true)}
 window.until=state=>{Object.assign(c.input,{x:0,y:0});for(let i=0;i<1500&&h.seat.state!==state;i++)game.update(1/60,true)}
 window.tap=t=>{let b=[...document.querySelectorAll('button')].find(b=>b.textContent===t&&!b.hidden);if(!b)throw Error('missing '+t);b.click()}
 if(h.cars.length!==2||h.cop||h.driver||h.desk)throw Error("unexpected police actors")
 run(90);return [s.p,h.cars.map(a=>a.g.position)]
 }"""))
 print(p.evaluate("""()=>{
 const {s,ph}=test.game,h=ph.police
 const visible=sel=>Array.from(document.querySelectorAll(sel)).filter(b=>b.getClientRects().length)
 if(document.querySelector('.cart-panel input[type=range]'))throw Error('gear slider')
 go(102,97.45)
 if(visible('.station-actions button').length!==1)throw Error('wrong button count at gate')
 document.querySelector('#game [data-k=map]').click()
 if(document.querySelector('#game .panel').hidden||visible('.station-actions button,.cart-panel').length)throw Error('map obstruction')
 document.querySelector('#game [data-k=close]').click()
 go(102,97.45);tap('ফটক খুলুন');run(50)
 const rows=[]
 for(const i of [0,1]){
 const a=h.cars[i]
 go(a.g.position.x-1.6,a.g.position.z)
 tap('দরজা');run(42);tap('চালান');until('in-seat')
 tap('আলো');tap('সংকেত');tap('সাইরেন')
 const start=s.p.clone();run(40,1);const speed=a.car.speed;run(130)
 if(!(speed>0&&a.siren&&a.head&&a.blink&&Math.abs(a.car.speed)<.1))throw Error("drive check failed")
 rows.push([i,speed,s.p.distanceTo(start),a.siren,a.head,a.blink,a.car.speed])
 tap('নামুন');until('out');if(h.driving)throw Error('exit blocked')
 }
 return [rows,s.market.reports,h.cars.length]
 }"""))
 print(p.evaluate("""()=>{
 const {s,ph}=test.game,h=ph.police
 go(102,97.5);tap('ফটক বন্ধ');run(70)
 return [...document.querySelectorAll('button')].some(b=>b.textContent==='ফটক খুলুন'&&!b.hidden)
 }"""))
 if os.getenv('SHOT'):
  for name,view in [('station',[[103,5.55,102],[102,3.5,86]]),('truck',[[98.1,3.62,95.72],[102,3,92]])]:
   data=p.evaluate("""v=>{const {cam,game,renderer}=test;const tick=game.update;game.update=()=>{};cam.position.set(...v[0]);cam.lookAt(...v[1]);test.draw(performance.now());game.update=tick;return renderer.domElement.toDataURL('image/jpeg',.95)}""",view)
   open('/tmp/'+name+'.jpg','wb').write(base64.b64decode(data.split(',')[1]))
 b.close()
