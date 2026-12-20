import assert from 'node:assert/strict';
import {chromium} from 'playwright';

const origin = process.env.URL || 'http://127.0.0.1:4567/';
const out = process.env.NPC_SCREENSHOT;
const b = await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
  args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});

try {
  for(const mobile of [false,true]) {
    const page = await b.newPage({viewport:mobile?{width:844,height:390}:{width:1080,height:640},isMobile:mobile,hasTouch:mobile});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(origin+'?village&play&capture&logic&eco',{waitUntil:'domcontentloaded',timeout:120000});
    await page.waitForFunction(()=>window.test?.game?.residents,null,{timeout:120000});
    const frame=(count)=>page.evaluate(count=>{for(let j=0;j<count;j++)test.game.update(1/60,true);},count);
    for(let i=0;i<10;i++){
      await frame(40);
      const n=await page.evaluate(()=>test.game.residents.residents().filter(p=>p.state==='ready').length);
      if(n>=5)break;
      await new Promise(r=>setTimeout(r,200));
    }
    const market=await page.evaluate(()=>test.game.residents.residents());
    assert.equal(market.length,12);
    assert.ok(market.filter(m=>m.state==='ready'&&m.animation.toLowerCase()==='idle').length>=5,JSON.stringify(market));
    assert.ok(new Set(market.filter(m=>m.state==='ready').map(m=>m.profile)).size>=3);
    // Market resident 1 faces the road; the player is in front-right within four metres.
    await page.evaluate(()=>{const g=test.game;g.s.p.set(-23.15,2.15,99.2);g.ph.place();});
    await frame(55);
    const glance=await page.evaluate(()=>test.game.residents.residents()[0]);
    assert.ok(glance.gaze.yaw>.1,JSON.stringify(glance));
    await frame(300);
    const returned=await page.evaluate(()=>test.game.residents.residents()[0].gaze);
    assert.ok(Math.abs(returned.yaw)<.03, JSON.stringify(returned));
    // Station visual loads on proximity; only visualization and look intent are exercised here.
    await page.evaluate(()=>{const g=test.game;g.s.p.set(104,2.15,105);g.ph.place();});
    for(let i=0;i<14;i++){
      await frame(54);
      const ok=await page.evaluate(()=>test.game.residents.officers()[1].state==='ready');
      if(ok)break;
      await new Promise(r=>setTimeout(r,220));
    }
    let guard=await page.evaluate(()=>test.game.residents.officers()[1]);
    assert.equal(guard.state,'ready',JSON.stringify(guard));
    assert.equal(guard.speed,0);
    assert.equal(guard.gaze.yaw,0);
    await page.evaluate(()=>test.game.residents.setOfficerAttention('officer-2',{x:103,y:3.73,z:101.1}));
    await frame(100);
    guard=await page.evaluate(()=>test.game.residents.officers()[1]);
    assert.ok(guard.gaze.yaw>.2,JSON.stringify(guard));
    await page.evaluate(()=>test.game.residents.setOfficerAttention('officer-2',null));
    await frame(120);
    guard=await page.evaluate(()=>test.game.residents.officers()[1]);
    assert.ok(Math.abs(guard.gaze.yaw)<.02,JSON.stringify(guard));
    if(out){
      await page.evaluate(()=>test.draw(performance.now()));
      await page.screenshot({path:`${out}-${mobile?'mobile':'desktop'}.jpg`,quality:90,timeout:120000});
    }
    assert.deepEqual(errors,[]);
    console.log(`PASS ${mobile?'touch/mobile viewport':'desktop'}: resident roster, distinct standing profiles and sight-limited glance, station rig and event look.`);
    await page.close();
  }
} finally {await b.close();}
