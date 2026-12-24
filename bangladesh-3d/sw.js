// Keeps the game's files on the phone, so that it opens quickly the next time.
// The page itself always comes from the network. Every publication gives it a new
// date, and a new date starts a new store: old and new files are never mixed.
const META='rupnagar-meta',STORE='rupnagar-files '
let store
const current=async()=>store??=await (await (await caches.open(META)).match('store'))?.text()||''
async function dated(page){
  const name=STORE+(page.headers.get('last-modified')||'')
  if(name===await current())return
  store=name
  await (await caches.open(META)).put('store',new Response(name))
  for(const k of await caches.keys())if(k.startsWith(STORE)&&k!==name)await caches.delete(k)
}
async function page(request){
  const meta=await caches.open(META)
  try{
    const r=await fetch(request,{cache:'no-cache'})
    if(r.ok){await dated(r);await meta.put('page',r.clone())}
    return r
  }catch(e){const old=await meta.match('page');if(old)return old;throw e}
}
async function file(event){
  const name=await current();if(!name)return fetch(event.request)
  const files=await caches.open(name),kept=await files.match(event.request)
  if(kept)return kept
  const r=await fetch(event.request,{cache:'no-cache'})
  if(r.status===200){const copy=r.clone();event.waitUntil(files.put(event.request,copy).catch(()=>{}))}
  return r
}
self.addEventListener('install',()=>self.skipWaiting())
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url)
  if(r.method!=='GET'||u.origin!==location.origin||r.headers.has('range'))return
  const home=new URL('./',location.href).pathname
  if(r.mode==='navigate'){if(u.pathname===home||u.pathname===home+'index.html')e.respondWith(page(r))}
  else if(!u.pathname.endsWith('.html'))e.respondWith(file(e))
})
// After the first game the page names what it used; most of it is still at hand.
self.addEventListener('message',e=>e.waitUntil((async()=>{
  const home=await fetch(e.data.page,{cache:'no-cache'});if(!home.ok)return
  await dated(home);await (await caches.open(META)).put('page',home)
  const files=await caches.open(await current())
  for(const u of e.data.files)try{if(!await files.match(u)){const r=await fetch(u);if(r.status===200)await files.put(u,r)}}catch{}
})()))
