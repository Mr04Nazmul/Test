"""Set AFTER=after for the fitted build. Set SHOPS=9 for the salon alone."""
from playwright.sync_api import sync_playwright
import os,base64,json,pathlib
out=pathlib.Path(os.getenv("OUTPUT","/dev/shm"))
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'])
    p=browser.new_page(viewport={'width':832,'height':468},has_touch=True,is_mobile=True)
    p.on('pageerror',lambda e:print('ERROR',e))
    p.on('console',lambda m:print(m.text[:280]) if m.type=='error' or 'Villager' in m.text or 'PropertyBinding' in m.text else None)
    p.add_init_script("localStorage.setItem('amar.nature.quality','0')")
    p.goto(os.getenv('BASE','http://localhost:8792/')+'?play&motion&drive&transport=roadster&villageSave&capture&logic')
    p.wait_for_function('window.test?.game',timeout=180000)
    p.evaluate('''()=>{window.g=test.game; test.renderer.shadowMap.enabled=false;test.renderer.setPixelRatio(1);test.renderer.setSize(720,405,false)}''')
    for i in map(int,os.getenv('SHOPS','9,0,1').split(',')):
        print(i,p.evaluate('''i=>{
          const b=g.c.life.stalls[i],s=g.s
          s.p.set(b.g.position.x+(i===9?-.8:.55),2.24,b.g.position.z+(i===9?-1:1)*.62)
          s.angle=i===9?0:Math.PI;s.yaw=i===9?Math.PI:0;s.pitch=.23;s.zoom=2.65
          g.ph.place();for(let k=0;k<8;k++)g.update(.05,true)
          return [s.p.toArray(),b.name]
        }''',i))
        if os.getenv('AFTER'):p.wait_for_function('i=>{g.c.life.update(.016);return !!g.c.life.stalls[i].fitted}',arg=i,timeout=60000)
        uri=p.evaluate('''()=>{test.draw(performance.now());return test.renderer.domElement.toDataURL("image/jpeg",.93)}''')
        (out/(os.getenv('AFTER','before')+str(i)+'.jpg')).write_bytes(base64.b64decode(uri.split(',')[1]))
