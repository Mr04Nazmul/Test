"""Run against a built preview: BASE=http://127.0.0.1:8790 python test_precinct_regression.py."""
import os
from playwright.sync_api import sync_playwright

URL=os.getenv("BASE","http://127.0.0.1:8790").rstrip("/")+"/?play&motion&drive&transport=roadster&villageSave&capture&logic"
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'])
    page=browser.new_page(viewport={'width':832,'height':468},has_touch=True,is_mobile=True)
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.goto(URL)
    page.wait_for_function('window.test?.game',timeout=120000)
    result=page.evaluate("""()=>{
      const {s,c,ph}=test.game, advance=n=>{while(n--) test.game.update(.05,true)}
      s.p.set(60,2.17,60);ph.place();advance(10)
      const realNow=Date.now, now=realNow()
      c.police.menu('policeCall',()=>{})
      const callDelay=s.police.call.due-now
      if(callDelay<600000||callDelay>601000)throw Error('ordinary call must retain the ten-minute clock')
      c.police.report('assault')
      const start=s.police.searchLeft
      if(start!==120||s.police.level!==2)throw Error('incorrect initial search budget')
      Date.now=()=>now+600000
      try{
       advance(10)
       const after=s.police.searchLeft
       if(s.police.level!==2||after<119||after>=120)throw Error('search budget did not follow simulation time')
       s.police.searchLeft=.02
       advance(4)
       if(s.police.level)throw Error('search did not expire during actual simulation')
       return {callDelay,start,after,expired:true}
      }finally{Date.now=realNow}
    }""")
    print('timers:',result)
    page.add_init_script("""localStorage.setItem('amar.motion.1',JSON.stringify({
        p:[106.27,2.17,82],police:{number:0,level:0,until:Date.now()+120000}
    }))""")
    page.reload()
    page.wait_for_function('window.test?.game',timeout=120000)
    result=page.evaluate("""()=>{
      const {s,c}=test.game, advance=n=>{while(n--) test.game.update(.05,true)}
      if(s.custody!=='cell')throw Error('saved custody did not restore')
      test.draw(performance.now())
      const matrix=test.cam.matrix.clone()
      let count=0, inside=0
      test.scene.traverse(o=>{
       if(!o.isInstancedMesh||!o.name.startsWith('Meadow '))return
       for(let i=0;i<o.count;i++){
        o.getMatrixAt(i,matrix);const x=matrix.elements[12],z=matrix.elements[14]
        count++
        if(x>95&&x<109&&z>79&&z<86)inside++
       }
      })
      if(!count||inside)throw Error('invalid meadow exclusion: '+JSON.stringify({count,inside}))
      c.input.y=-1;advance(60);c.input.y=0
      if(s.custody!=='cell')throw Error('cell confinement failed')
      s.police.until=Date.now()-1
      advance(320)
      if(s.custody||s.police.until)throw Error('release failed: '+JSON.stringify([s.custody,s.p.toArray()]))
      return {meadowInstances:count,inside,releasedAt:s.p.toArray()}
    }""")
    assert not errors, errors
    print('precinct:',result)
