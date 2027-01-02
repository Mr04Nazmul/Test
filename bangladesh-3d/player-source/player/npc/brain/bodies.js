// The many kinds of bodies people have in this game, and who is in each of them:
// what his trade is, where he lives, and what he is at just now.
const YOUNG={b1:11,b2:13,b3:9,b4:14}
// Some bodies are only worn by somebody who is known already.
export const redirect=b=>b.mind_||(b.mind?.traits&&b.mind.fsm?b.mind:null)||(b.crowd)||(b.stray?.rider?b.stray:null)||b
const clampAge=(a,lo,hi)=>Math.max(lo,Math.min(hi,a))
const TRADE=[[/police|পুলিশ|কনস্টেবল|এসআই/i,'police'],[/চেয়ারম্যানের (স্ত্রী)/,'housewife'],[/চেয়ারম্যান/,'chairman'],[/শিক্ষ/,'teacher'],[/প্রহরী|দারোয়ান/,'guard'],[/ড্রাইভার|অপারেটর/,'driver'],[/রিকশা/,'puller'],[/জেলে|মাছ/,'fisher'],[/মাঝি/,'boatman'],[/দোকান|বিক্রেতা|ব্যবসায়ী|মুদি/,'shopkeeper'],[/কৃষক|চাষি|কৃষাণ/,'farmer'],[/দিনমজুর|মিস্ত্রি|শ্রমিক|দর্জি|কামার|কুমার|তাঁতি|নাপিত/,'labourer'],[/গৃহকর্মী/,'servant'],[/গৃহিণী/,'housewife'],[/কর্মকর্তা|সহকারী|সমন্বয়ক/,'officer'],[/কর্মী/,'worker'],[/অবসর|বৃদ্ধ/,'elder'],[/চা/,'tea'],[/ছাত্র/,'pupil']]
export const trade=t=>TRADE.find(([r])=>r.test(t||''))?.[1]||null
// Courage and the like as the school has given them out long ago.
const SORT={grumpy:{patient:.1,temper:.7,courage:.55},afraid:{courage:.15,temper:.15},tough:{courage:.9,temper:.8},kindly:{kind:.95,temper:.15,calm:.85},strict:{patient:.2,temper:.6,courage:.75},teacher:{patient:.8,kind:.8},respect:{kind:.7,calm:.7},kind:{kind:.95},curious:{curious:.95,social:.85},shy:{social:.3,courage:.25},prank:{honest:.25,play:.95},fighter:{courage:.95,temper:.95,kind:.35}}
export function spec(b){
 const a=b.a
 if(!a){
  if(b.police)return {id:/^(patrol|foot)-/.test(b.id)?b.id.replace(/-\d+$/,''):b.id,job:'police',title:b.role,age:28+(b.id.length*7)%22,traits:{courage:.85,honest:.7,calm:.6}}
  if(b.keeper)return {id:'shop-'+b.keeper.id,job:'shopkeeper',title:b.role,age:30+b.keeper.serial*7%28,house:b.keeper.home||null,traits:SHOP[b.keeper.nature]}
  if(b.b&&b.hull!==undefined)return {id:'shop-'+b.b.id,job:'shopkeeper',title:b.b.title,age:30+b.b.serial*7%28,traits:SHOP[b.b.nature]}
  if(b.name&&b.id){const woman=!b.police&&(b.meek||b.appearance===2||b.appearance===4),j=trade(b.role)||(woman?'housewife':'other'),old=b.appearance===3;return {id:b.id,woman,job:j,title:b.role,sort:b.meek&&b.h<1.45?'child':woman?'woman':'man',old,house:b.day?.home?.id??null,traits:b.brave?{courage:.85}:undefined,name:String(b.id).replace(/^\d+-/,'')+' '}}
  return null
 }
 if(b.rider)return {id:a.id,job:'puller',title:'puller',age:24+a.i*5%28,traits:SORT[b.nature]}
 // ---- of the crowd
 if(a.teacher===true&&b.guest!==undefined||b.stray?.guest||b.par?.guest){const drives=a.role==='driver',woman=a.role==='woman';return {id:b.who_||(drives?'hire-':'ride-')+a.i,passing:!b.who_,woman,job:drives?'driver':woman?'housewife':'other',title:a.role,age:25+a.i*7%33,traits:drives?SORT[b.nature]:undefined}}
 if(a.seller)return {id:'seller-'+a.seller.id,job:'seller',title:'seller',woman:['02','04'].includes(a.look),age:24+a.i*11%34,traits:{calm:.6}}
 if(a.teacher&&a.role!=='woman')return {id:a.id,job:'teacher',title:'teacher',woman:['02','04'].includes(a.look),old:a.look==='03',age:a.look==='03'?54:30+a.i*7%18,house:a.home?.id,traits:SORT[b.nature]}
 if(a.room)return {id:a.id,job:'pupil',title:'pupil',sort:'child',woman:a.kind==='girl',age:clampAge(a.room.grade+5,6,18),house:a.home?.id,traits:SORT[b.nature]}
 const r=a.role,house=a.home&&!['river','none'].includes(a.home.id)?a.home.id:null
 if(r==='talib'||a.student)return {id:a.id,job:'pupil',title:r,sort:'child',age:YOUNG[a.look]||10,house:house??(r==='talib'?'mosque '+String(a.id).replace(/-\d+$/,''):null)}
 if(r==='woman')return {id:a.id,woman:true,job:'housewife',title:'housewife',age:a.look==='04'?40+(a.i%12):24+(a.i%14),house}
 if(r==='imam'||r==='muezzin')return {id:a.id,job:r,title:r,age:r==='imam'?56:36,house:'mosque '+String(a.id).replace(/-\d+$/,''),traits:{calm:.9,honest:.95,kind:.85}}
 const old=a.look==='03';if(b.river)return {id:a.id,job:b.afloat?'boatman':'fisher',title:'river',old,house}
 if(b.farm)return {id:a.id,job:'farmer',title:'farmer',old,house}
 return {id:a.id,job:old?'elder':['farmer','labourer','shopkeeper','farmer','worker'][a.i%5],title:r,old,house}
}
const SHOP={fight:{courage:.85,temper:.75},quarrel:{courage:.55,temper:.6},flee:{courage:.15,temper:.2}}
spec.mind=m=>({id:'npc-'+m.id,age:m.age,woman:m.woman,job:m.spec.police?'police':trade(m.job)||(m.woman?'housewife':'other'),title:m.job,house:m.house??(m.spec.roles?.includes('house')&&['motaleb','saleha','rashed','nadia'].includes(m.id)?'mansion':m.id==='karim'||m.id==='fatema'?'karim':null),name:m.id[0]==='v'?undefined:m.id[0].toUpperCase()+m.id.slice(1).replace(/\d/,'')+' ',money:m.money})

const WORK=/sow|weed|hoe|plough|net|angle|row|cook|dishes|sweep|cut|stack|scrub|load|basket|linen|pour|crank|mix|serve|steer|fetch/,REST=/^(ground|bench|bench-talk|attend|lean|seat|mat|mat-knee)$/
// What he is at, in one of the words person.js knows.
export function doing(b,w,hour){
 const a=b.a;if(b.down||b.fall)return 'down'
 if(b.chore)return b.chore
 const wish=b.fray?.mind?.will||b.act?.need;if(wish)return wish==='rest'?'rest':wish==='play'?'play':wish==='greet'||wish==='comfort'||wish==='mend'||wish==='part'?'talk':wish==='eat'||wish==='snack'?'stand':'walk'
 if(!a){
  if(b.traits){const s=b.fsm.state;return s==='sleeping'&&(hour>21||hour<7)?'sleep':b.dining||b.sipping?'stand':b.inside?'home':b.clip==='eat'?'eat':s==='seated'||b.seat?'sit':s==='going'||s==='fleeing'?'walk':s==='talking'?'talk':s==='working'&&b.clip&&b.clip!=='idle'?'work':'stand'}
  if(b.inside)return hour>21.5||hour<5.6?'sleep':'home'
  if(b.police||b.keeper||b.hull!==undefined&&b.b)return b.acting?.id==='eat'?'eat':b.devout?.w>.5?'rest':'work'
  if(b.acting?.id==='eat')return 'eat';if(b.goal)return 'walk';if(b.pause>1)return 'rest'
  return b.day?.at==='evening'?'talk':'work'
 }
 const g=b.leg||{}
 if(a.seller)return b.here?a.seller.clip==='ground'?'stand':'work':hour>21||hour<5.5?'sleep':'home'
 if(b.rider)return b.gone?hour>21.5||hour<5.6?'sleep':'home':b.stray?'stand':b.clip==='seat'?'rest':b.leg?.k==='move'||b.o?.v>.3?'ride':'stand'
 if(b.stray||a.role==='driver')return 'work'
 if(g.bed)return 'sleep';if(b.hid)return b.afloat||b.river&&hour>19?'home':hour>22||hour<5.4?'sleep':'home'
 if(g.clip==='meal')return 'eat';if(g.pray||g.recite||g.sermon||g.listens)return 'pray'
 if(a.room){
  if(a.teacher&&b.inClass)return 'work';if(g.k==='game')return 'play';if(b.inClass&&g.seat)return 'study';if(g.k==='aboard'||g.cycle||g.clip==='ride')return 'ride'
  if(g.clip==='eat')return w.paid||w.meal!==null?'eat':'stand';if(hour<5.6||hour>22)return 'sleep';if(g.home||g.k==='stay'&&(hour<8||hour>17))return 'home';return g.k==='move'?'walk':g.clip==='ground'?'sit':/talk|chat/.test(g.clip||'')?'talk':'stand'
 }
 if(b.par?.guest)return b.sat>.5?'ride':'stand'
 if(g.k==='move')return g.load||g.tool?'work':'walk';if(WORK.test(g.clip||''))return 'work';if(REST.test(g.clip||''))return 'sit';if(/talk/.test(g.clip||''))return 'talk';return g.room?'home':'stand'
}
