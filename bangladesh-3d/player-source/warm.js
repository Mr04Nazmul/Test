// What the game needs a little later is fetched while the land is still being
// built, so that the line never stands idle. Each file waits here once, for the
// loader that asks for it by the same name, and is then let go.
import * as T from 'three'
import locomotion from './player/body/locomotion.bin?url'
import captures from './player/body/captures.bin?url'
import joints from './player/body/joints.bin?url'
import motion from './player/motion.glb?url'
const cars=import.meta.glob(['./transport/*.glb','./transport/motor/*.glb'],{query:'?url',import:'default',eager:true})
const kept=new Map(),C=T.Cache
C.enabled=true;C.add=()=>{};C.get=k=>{const f=kept.get(k);if(f)kept.delete(k);return f}
const fetchOne=u=>new Promise(r=>new T.FileLoader(new T.LoadingManager()).setResponseType('arraybuffer').load(u,b=>{kept.set('file:'+u,b);r()},undefined,()=>r()))
let asked=false
export function warm(){
 if(asked)return;asked=true
 for(const f of [()=>import('./player/police.js'),()=>import('./transport/cart.js'),()=>import('./transport/boats.js'),()=>import('./player/law.js'),()=>import('./player/village/index.js'),()=>import('./player/village/visit.js'),()=>import('./player/village/fares.js'),()=>import('./player/politics/index.js')])f().catch(()=>{})
 for(const u of [locomotion,captures,joints])fetch(u).then(r=>r.arrayBuffer()).catch(()=>{}) // into the browser's own store
 fetchOne(motion)
 for(const n of ['rickshaw','roadster','van','push','ride','water','motor/sport','motor/cng','motor/easybike','motor/naked','motor/porag','motor/commuter','motor/pickup','motor/family','motor/tractor','motor/tiller']){const u=cars['./transport/'+n+'.glb'];if(u)fetchOne(u)}
 for(const n of ['boy','girl','adult-02','adult-03','adult-04','adult-05','adult-06','b1','b2','b3','b4','b5','b6','g1','g2','g3','g4','g5','g6','cycles'])fetchOne('./characters/school/'+n+'.glb')
 // Whoever has not come for his file after a minute does not need it.
 setTimeout(()=>kept.clear(),60000)
}
