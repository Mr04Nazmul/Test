// The figures of characters/crowd for the many. Those who used to share five bodies
// among them are given thirty-nine, each with a face, clothes and hair of its own, and
// everybody who has a figure near by is the same man far off. A figure is fetched
// when the first one who wears it is in sight, and leaves the graphics card when it
// has not been needed for a while.
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {KTX2Loader} from 'three/addons/loaders/KTX2Loader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {crowd} from './school/crowd.js'
import {frame} from './school/poses.js'
import {skinnedLips} from './lips.js'
import {bodies} from './figures.js'
// By the body whose movements they use; 1 has none among the many.
export const WARDROBE={'02':['moyna','moriom','mitu','jhuma','poly'],'03':['harun','kader','hujur','kashem','idris'],'04':['shefali','nasima','amina','rokeya','sathi','rubina','lipi','kohinur','asma'],'05':['liton','babul','nahid','shop4','shop3','polash','rony','bashir','monir','nitai'],'06':['jamal','rubel','jobbar','kabir','shop1','tareq','foyez','arif','sentu','rasel']}
const OF=new Map(Object.entries(WARDROBE).flatMap(([b,l])=>l.map(n=>[n,b])))
const part=(i,k)=>{const x=Math.sin(i*12.9898+k*78.233)*43758.5453;return x-Math.floor(x)}
// The look of one of the many: always the same for the same person.
export function guiseFor(kind,i){const l=WARDROBE[kind];return l?l[Math.floor(part(i,1)*l.length)]:null}
// Which body a figure is made on, if the many have it.
export const bodyOf=figure=>OF.get(figure)||null
// Clothes in shades of their own. The picture is multiplied by it, so it stays light.
export function shadeFor(i){return new T.Color().setHSL(part(i,2),.10+.34*part(i,3),.74+.18*part(i,4))}
const Y=new T.Vector3(0,1,0),{min,hypot}=Math
export function guises({scene,renderer,lib,adult,tier=1,residents,cam,level}){
 const draw=crowd(scene,tier>0),looks=new Map(),errors=[];draw.group.name='Guises'
 const most=[14,22,30,40,60][tier]??22,fine=[6,12,20,30,45][tier]??12,CLOSE=tier?24:14,FINE=[24,42,55,70,90][tier]??42
 const loader=new GLTFLoader(new T.LoadingManager()).setMeshoptDecoder(MeshoptDecoder)
 let ktx=null,busy=0,clock=0,near=0;const queue=[]
 const picture=async n=>{ktx??=new KTX2Loader(new T.LoadingManager()).setTranscoderPath('./basis/').setWorkerLimit(1).detectSupport(renderer);const t=await ktx.loadAsync('./characters/crowd/'+n+'.ktx2');t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
 async function fetch_(n,look){
  busy++
  try{
   const [file,map]=await Promise.all([loader.loadAsync('./characters/crowd/'+n+'.glb'),picture(n)]),kind=OF.get(n);let own;adult[kind].traverse(o=>{if(o.isSkinnedMesh)own??=o})
   const mesh=k=>{let m;file.scene.traverse(o=>{if(o.isMesh&&o.name===k)m=o});return m.geometry},pair=['n2','n3'].map((k,i)=>{const geometry=mesh(k),drop=i?undefined:skinnedLips({geometry,skeleton:own.skeleton,bindMatrix:own.bindMatrix});return draw.batch(geometry,map,lib[kind],most,'guise',{shadow:!i,...(drop?{drop,face:n}:{})})})
   Object.assign(look,{map,pair,ready:true})
  }catch(e){look.retry=clock+30;look.asked=false;if(errors.length<9)errors.push(n+' '+e);console.warn('No figure for the many',n,e)}
  finally{busy--}
 }
 const out={draw,looks,errors,drawn:0,
  begin(dt=0){clock+=dt;near=0;out.drawn=0;draw.begin()
   for(const l of looks.values())if(l.ready&&!l.idle&&clock-l.used>45){l.idle=true;l.map.dispose();for(const b of l.pair)b.o.geometry.dispose()}
   while(busy<2&&queue.length){const [n,l]=queue.shift();fetch_(n,l)}
   standins()
  },
  end(){draw.end()},
  // The nearest are drawn in full, out to twice as far as before, but only so many.
  fine(d){if(d<CLOSE){near++;return 0}return d<FINE&&near<fine?(near++,0):1},
  // True if this one was drawn here; if not, he is drawn as he was before.
  put(name,m,f,l,cloth){
   const k=looks.get(name)||looks.set(name,{used:clock}).get(name);k.used=clock
   if(!k.ready){if(!k.asked&&!(k.retry>clock)){k.asked=true;queue.push([name,k])}return false}
   k.idle=false;const b=k.pair[l];if(b.n>=b.limit)return false
   b.put(m,f,cloth,white);out.drawn++;return true
  }}
 const white=new T.Color(1,1,1),m=new T.Matrix4(),q=new T.Quaternion(),pos=new T.Vector3(),size=new T.Vector3(),f={a:0,b:0,w:0},ball=new T.Sphere(pos,1.4),lens=new T.Frustum(),both=new T.Matrix4()
 // Those with a name have a figure of their own, but only within some twenty metres.
 // Further off they were not there at all: now they stand where they will be met.
 const reach=[60,100,130,160,200][tier]??100
 function standins(){
  if(!residents?.length)return
  lens.setFromProjectionMatrix(both.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));out.stand=0
  for(const a of residents){
   if(a.model||a.inside||a.keeper||a.police||a.far||a.aboard||a.removed||!a.figure)continue
   const d=hypot(a.x-cam.position.x,a.z-cam.position.z);if(d>reach)continue
   const kind=OF.get(a.figure)||null;if(!kind)continue
   pos.set(a.x,a.y??level(a.x,a.z),a.z);if(!lens.intersectsSphere(ball))continue
   const L=lib[kind];frame(L.clips.idle,(clock*.22+a.i*.37)%1,f);f.lip=0;f.face=null
   m.compose(pos,q.setFromAxisAngle(Y,a.facing??a.i*2.4),size.setScalar(a.h/1.9));if(out.put(a.figure,m,f,out.fine(d),white))out.stand++
  }
 }
 return out
}
