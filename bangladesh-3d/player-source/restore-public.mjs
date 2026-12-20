import fs from 'node:fs'
import path from 'node:path'
for(let {id} of JSON.parse(fs.readFileSync('files.json'))){
 const dst=path.join('public',id)
 fs.mkdirSync(path.dirname(dst),{recursive:true})
 fs.copyFileSync(path.join('..',id),dst)
}

fs.copyFileSync('../rural-kit.glb','public/rural-kit.glb')
for (const id of ['tin-homestead','tin-homestead-far']) fs.copyFileSync('../'+id+'.glb','public/'+id+'.glb')
for (const id of ['grove2.glb','delta-leaves.png','delta-spray.png','delta-blades.glb','lanes.glb']) fs.copyFileSync('../'+id,'public/'+id)
fs.copyFileSync('../floodplain.glb','public/floodplain.glb')
fs.copyFileSync('../crowns.glb','public/crowns.glb')

// Keep authored NPC assets in the repository's stable npc path, not ignored generated public/.
if (fs.existsSync('../npc')) fs.cpSync('../npc', 'public/npc', {recursive:true});
