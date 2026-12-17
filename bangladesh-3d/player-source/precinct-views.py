from playwright.sync_api import sync_playwright
import base64,os
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p=b.new_page(viewport={'width':960,'height':540},is_mobile=True,has_touch=True)
 p.on('pageerror',lambda e:print('ERROR',e.stack[:500]))
 p.on('console',lambda m:print(m.text[:300]) if m.type=='error' else None)
 p.goto('http://127.0.0.1:3000/bangladesh-3d/?play&precinct&transport=roadster&capture&logic')
 p.wait_for_function('window.test?.game',timeout=120000)

 p.evaluate('''()=>{const {game}=test; for(let i=0;i<110;i++)game.update(1/60,true)}''')
 for name,offset in [('front',[-3.9,1.48,5.12]),('profile',[-6.1,1.52,1.03]),('rear',[-3.5,1.61,-4.46])]:
  data=p.evaluate('''off=>{
    const {cam,game,renderer}=test,{g}=game.ph.police.cars[0]
    const tick=game.update;game.update=()=>{}
    cam.position.copy(g.position);cam.position.x+=off[0];cam.position.y+=off[1];cam.position.z+=off[2]
    cam.fov=34;cam.updateProjectionMatrix();cam.lookAt(g.position.x,g.position.y+1,g.position.z)
    test.draw(performance.now());game.update=tick
    return renderer.domElement.toDataURL('image/jpeg',.97)
  }''',offset)
  open('/tmp/'+name+'car.jpg','wb').write(base64.b64decode(data.split(',')[1]))
  print(name)
 b.close()
