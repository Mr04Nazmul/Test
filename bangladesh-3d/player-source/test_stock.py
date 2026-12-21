"""In-game shop streaming check. Character coordinates set explicitly for the test."""
from playwright.sync_api import sync_playwright
import os,json
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'])
    p=browser.new_page(viewport={"width":960,"height":540},has_touch=bool(os.getenv("TOUCH")),is_mobile=bool(os.getenv("TOUCH")))
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('console',lambda m:print(m.text[:200]) if m.type=='error' else None)
    p.goto(os.getenv('BASE','http://localhost:8792/')+'?play&motion&drive&transport=roadster&villageSave&capture&logic')
    p.wait_for_function('window.test?.game',timeout=180000)
    p.evaluate('''()=>{window.g=test.game;g.update(.05,true)}''')
    p.wait_for_function('()=>{g.c.life.update(.016);return g.c.life.stalls.some(b=>!!b.fitted)}',timeout=60000)
    result=p.evaluate('''()=>{
     const {s,c,ph}=g, result=[]
     for(const b of c.life.stalls){
       s.p.copy(b.g.position);s.p.y=2.25;ph.place()
       c.life.update(.016)
       const f=b.fitted
       if(!f||!f.group.visible||!f.colliders.length)throw Error('missing '+b.serial)
       if(b.i===12){
        const bellParts=b.items.filter(mesh=>mesh.userData.id===121)
        if(bellParts.length!==5||!bellParts.some(mesh=>mesh.material.metalness>=.8)){
         throw Error('Bicycle shop '+b.serial+' lacks the metal bell model')
        }
       }
       const models=[]
       for(const o of f.objects){
        const pos=o.getWorldPosition(s.p.clone())
        if(!Number.isFinite(pos.length()))throw Error(o.name)
        models.push({id:o.name,xyz:pos.toArray().map(v=>+v.toFixed(3)),yaw:o.rotation.y+b.g.rotation.y})
       }
       if(b.i===9&&(!b.mirrorAnchor.children[0]?.isReflector||!b.shears.getObjectByName('Thumb')||!b.shears.getObjectByName('Finger')))throw Error('mirror or hinge')
       result.push({site:b.serial,name:b.name,colliders:f.colliders.length,models})
     }
     return result
    }''')
    assert len(result)==51 and not errors,errors
    print(len(result),sum(len(b['models']) for b in result),'placements',errors)
    open('interiors/placements.json','w').write(json.dumps(result,ensure_ascii=False,indent=1))
    browser.close()
