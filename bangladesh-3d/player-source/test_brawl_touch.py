"""Test actual built game touch combat, including a Rapier obstacle and the low-FPS contact window."""
import os
from playwright.sync_api import sync_playwright

url=os.getenv("BASE","http://127.0.0.1:8790").rstrip("/")+"/?play&motion&drive&transport=roadster&villageSave&capture&logic"
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'])
    page=browser.new_page(viewport={'width':832,'height':468},has_touch=True,is_mobile=True)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    def ready():
        page.goto(url)
        page.wait_for_function('window.test?.game',timeout=120000)
        page.evaluate("""()=>{
          window.g=test.game;window.s=g.s;window.a=g.people.residents[0];
          window.advance=(n,dt=.05)=>{while(n--)g.update(dt,true)};
          window.align=()=>{s.p.copy(a.model.position);s.p.z-=.79;g.ph.place();advance(4);s.angle=0;s.yaw=Math.PI};
          advance(15);
        }""")
        page.wait_for_function('a.model',timeout=30000)
    ready()
    print('jump and weather:',page.evaluate("""()=>{
      test.climate('Rain');advance(1);
      if(!s.wetRoad)throw Error('rain was not forwarded to physics');
      test.climate('Daylight');advance(1);
      if(s.wetRoad)throw Error('dry weather still marked wet');
      const y=s.p.y;let max=y;
      g.c.act('jump');
      for(let i=0;i<90;i++){advance(1,1/60);max=Math.max(max,s.p.y)}
      if(max-y<.87||max-y>1.16||!s.ground)throw Error('jump-height or landing regression: '+(max-y));
      advance(16);if(s.jumpStage)throw Error('jump did not recover');
      return {jumpHeight:max-y,landed:s.ground}
    }"""))
    punch=page.get_by_role('button',name='ঘুষি',exact=True)
    shove=page.get_by_role('button',name='ধাক্কা',exact=True)
    punch.tap()
    page.evaluate("""()=>{advance(16);if(s.police.level||s.stamina>=100)throw Error('out-of-range punch was not a miss')}""")
    page.evaluate("""()=>{
      align();
      window.barrier=g.ph.crate([s.p.x,s.p.y+1.43,s.p.z+.40]);
      barrier.setBodyType(1,true);g.ph.world.step();
    }""")
    punch.tap()
    page.evaluate("""()=>{
      advance(16);
      if(s.police.level||a.fall)throw Error('hit passed through a real collider');
      g.ph.world.removeRigidBody(barrier);align();
    }""")
    shove.tap()
    print('touch shove:',page.evaluate("""()=>{
      advance(3,.15);
      if(s.police.level!==2||a.fall||!(a.recoilUntil>s.t))throw Error('shove did not produce a light recoil');
      return {wanted:s.police.level,recoil:a.action,knockdown:!!a.fall}
    }"""))
    page.add_init_script("""localStorage.clear()""")
    ready();page.evaluate('align()')
    punch.tap()
    print('slow-frame punch:',page.evaluate("""()=>{
      advance(3,.15)
      if(!a.fall||s.police.level!==2)throw Error('touch punch failed or hit more than once '+JSON.stringify({level:s.police.level,custody:s.custody,stamina:s.stamina,fall:!!a.fall}))
      return {wanted:s.police.level,knockdown:!!a.fall}
    }"""))
    assert not errors,errors
