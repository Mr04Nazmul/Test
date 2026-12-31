import fs from 'node:fs'
fs.cpSync('../characters','public/characters',{recursive:true})
import path from 'node:path'
for(let {id} of JSON.parse(fs.readFileSync('files.json'))){
 const dst=path.join('public',id)
 fs.mkdirSync(path.dirname(dst),{recursive:true})
 fs.copyFileSync(path.join('..',id),dst)
}

fs.copyFileSync('../rural-kit.glb','public/rural-kit.glb')
for (const id of ['tin-homestead','tin-homestead-far']) fs.copyFileSync('../'+id+'.glb','public/'+id+'.glb')
for (const id of ['market/deyalc.jpg','market/deyalhd.jpg','market/deyaln.jpg','market/deyalarm.jpg','market/deyalh.jpg','ghash.jpg','ghash_nor.jpg','gachpala.webp','dal.webp','khosha.jpg','agacha.webp','mati.jpg','mati_nor.jpg','lota.jpg','hero-face.jpg','akash.webp','dur.webp','chal.jpg','dheutin.jpg','brown_mud_dry.jpg','chhal.jpg','chhal_nor.jpg','khejur.jpg','pich.jpg','pich_nor.jpg','grove2.glb','leaves.webp','delta-blades.glb','lanes.glb']) fs.copyFileSync('../'+id,'public/'+id)
fs.copyFileSync('../floodplain.glb','public/floodplain.glb')
fs.copyFileSync('../crowns.glb','public/crowns.glb')
fs.cpSync('../sound','public/sound',{recursive:true})
fs.cpSync('../village','public/village',{recursive:true})
fs.cpSync('../politics','public/politics',{recursive:true})
fs.cpSync('../phone','public/phone',{recursive:true})
fs.rmSync('public/phone/dur.webp',{force:true});fs.copyFileSync('../bon.webp','public/bon.webp')
fs.copyFileSync('../mural.jpg','public/mural.jpg')
