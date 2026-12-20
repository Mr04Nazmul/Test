"""Run against the local Vite build with python test_villagers.py."""
from playwright.sync_api import sync_playwright
import os,base64,json,pathlib
out=pathlib.Path(os.getenv("OUTPUT","/dev/shm"))
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'])
    p=browser.new_page(viewport={'width':832,'height':468},has_touch=True,is_mobile=True)
    p.on('pageerror',lambda e:print('ERROR',e))
    p.on('console',lambda m:print(m.text[:280]) if m.type=='error' or 'Villager' in m.text or 'PropertyBinding' in m.text else None)
    p.goto(os.getenv('BASE','http://localhost:3000/')+'?play&motion&drive&transport=roadster&villageSave&capture&logic')
    p.wait_for_function('window.test?.game',timeout=120000)
    p.evaluate('''()=>{window.g=test.game;window.people=g.people.residents;g.update(.05,true)}''')
    p.evaluate('flag=>{window.checkChase=flag}',bool(os.getenv('CHASE')))
    print('ready')
    def photo(name):
        uri=p.evaluate('''()=>{test.draw(performance.now());return test.renderer.domElement.toDataURL("image/jpeg",.93)}''')
        (out/(name+'.jpg')).write_bytes(base64.b64decode(uri.split(',')[1]))
    p.wait_for_function('people[0].model||people[0].retry>0',timeout=30000)
    print('first',p.evaluate('people.filter(a=>a.model).map(a=>a.id)'))
    def run(js):
        print(p.evaluate('()=>{'+js+'}'))
    run("""window.adv=n=>{while(n--)g.update(.05,true)};window.s=g.s;window.a=people[0];window.van=g.c.police.van;adv(20)
    let before=Date.now();g.c.police.menu('policeCall',()=>{});let delay=s.police.call.due-before;
    if(delay<600000)throw Error('dispatch too early')
    return [delay, s.police.call]""")
    p.get_by_text('ঘুষি',exact=True).tap(timeout=5000)
    run("""adv(14);if(s.police.level||s.stamina>=100)throw Error('miss');return ['miss',s.stamina]""")
    run("""s.p.copy(a.model.position);s.p.z-=.79;g.ph.place();adv(5);s.angle=0;s.yaw=Math.PI;return [s.p.toArray(),a.model.position.toArray(),s.ground]""")
    p.keyboard.press('h')
    run("""adv(7);if(!a.fall||s.police.level!==2)throw Error('assault');return [s.striking,s.police,!!a.fall,s.stamina,van.car.body.translation()]""")
    run("""adv(66);return ['recovery',!!a.fall,s.custody]""")
    for i in range(14):
        run("""adv(80);return [s.custody,van.parked,s.p.toArray(),van.car.body.translation(),people.filter(b=>b.police&&b.model).map(b=>b.model.position.toArray())]""")
    run("""if(s.custody==='cell'){s.police.until=Date.now()-1;adv(290)}return [s.custody,s.p.toArray()]""")
