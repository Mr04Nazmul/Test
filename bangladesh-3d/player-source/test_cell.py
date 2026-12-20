"""Run against the local Vite build with python test_villagers.py."""
from playwright.sync_api import sync_playwright
import os,base64,json,pathlib
out=pathlib.Path(os.getenv("OUTPUT","/dev/shm"))
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'])
    p=browser.new_page(viewport={'width':832,'height':468},has_touch=True,is_mobile=True)
    p.on('pageerror',lambda e:print('ERROR',e))
    p.on('console',lambda m:print(m.text[:280]) if m.type=='error' or 'Villager' in m.text or 'PropertyBinding' in m.text else None)
    p.add_init_script('''if(!localStorage.getItem('amar.motion.1'))localStorage.setItem('amar.motion.1',JSON.stringify({police:{number:0,level:0,until:Date.now()+120000}}))''')
    p.goto(os.getenv('BASE','http://localhost:3000/')+'?play&motion&drive&transport=roadster&villageSave&capture&logic')
    p.wait_for_function('window.test?.game',timeout=120000)
    p.evaluate('''()=>{window.g=test.game;window.people=g.people.residents;g.update(.05,true)}''')
    p.evaluate('flag=>{window.checkChase=flag}',bool(os.getenv('CHASE')))
    print('ready')
    def photo(name):
        uri=p.evaluate('''()=>{test.draw(performance.now());return test.renderer.domElement.toDataURL("image/jpeg",.93)}''')
        (out/(name+'.jpg')).write_bytes(base64.b64decode(uri.split(',')[1]))
    print(p.evaluate("""()=>{const {s,c}=g;window.adv=n=>{while(n--)g.update(.05,true)}
    s.yaw=0;c.input.y=-1;adv(60);return [s.custody,s.p.toArray(),c.police.status()]}"""))
    photo('cell')
    print(p.evaluate("""()=>{g.s.police.until=Date.now()-1;adv(270);return [g.s.custody,g.s.p.toArray(),g.c.police.status()]}"""))
