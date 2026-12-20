from playwright.sync_api import sync_playwright
import base64, pathlib,sys
out=pathlib.Path('proof/interiors')
out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p=b.new_page(viewport={'width':940,'height':580},is_mobile=True,has_touch=True)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('console',lambda e:print(e.text[:120]) if e.type=='error' else None)
 p.goto((sys.argv[1] if len(sys.argv)>1 else 'http://localhost:8704/')+'?play&eco&capture&logic')
 p.wait_for_function('window.test?.game',timeout=120000)
 print('ready')
 print(p.evaluate("""()=>{let {s,c}=test.game, ids=new Map(),n=0
 for(let b of c.life.stalls){
 s.p.copy(b.g.position);s.p.y=2.23
 if(c.life.near()!==b)throw Error('near '+b.serial)
 for(let a of b.goods){
 let item=b.items.find(o=>o.userData.id===a.id)
 if(!item||ids.has(a.id)&&ids.get(a.id)!==a.label)throw Error('invalid '+a.label)
 ids.set(a.id,a.label)
 let prev=s.market.owned[a.id]||0, cash=s.money
 c.life.menu('take-'+a.id,()=>{})
 if(s.market.owned[a.id]!==prev+1||s.money!==cash)throw Error(a.label)
 n++
 }
 for(let m of b.items)if(!m.instanceMatrix.array.every(Number.isFinite))throw Error('matrix')
 }
 return [c.life.stalls.length,ids.size,n]}"""))
 for name,index,eye,target in [('room',-1,[.26,1.85,-.42],[1.87,1.83,-2.48]),('vegetables',2,[-.77,2,3.93],[-.89,1.04,2.32]),('pharmacy',8,[-.89,1.62,4.16],[-.89,1.21,2.35])]:
  data=p.evaluate("""([i,eye,target])=>{const {game,renderer:r,cam,homes,draw}=test,{s,c}=game
 let h=homes[0],g=i<0?null:c.life.stalls[i].g
 let world=v=>{const p=cam.position.clone().fromArray(v);return g?g.localToWorld(p):p.applyAxisAngle(p.clone().set(0,1,0),h.rotation*Math.PI/180).add(s.p.clone().set(h.x,2,h.z))}
 s.p.copy(world([0,.22,0])); c.life.update(.016)
 game.update=()=>{};cam.position.copy(world(eye));cam.lookAt(world(target));cam.fov=55;cam.aspect=940/580;cam.updateProjectionMatrix()
 r.setPixelRatio(1);r.setSize(940,580);draw(performance.now());return r.domElement.toDataURL().split(',')[1]}""",[index,eye,target])
  (out/(name+'.png')).write_bytes(base64.b64decode(data));print(name)
 assert not errors,errors
 b.close()
