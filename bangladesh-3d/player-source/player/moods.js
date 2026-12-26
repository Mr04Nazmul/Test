// One and the same person is not always the same. Through the day, and by what
// happens to him, he jokes, is grave, moved, cross, scolds, curses or is full of
// affection; his voice, his hands and his step go with it.
const {sin,floor}=Math
export const MOODS=['funny','grave','moved','cross','scold','curse','fond']
export const LINES={
 man:{
  funny:['হা হা! আমার গরুটাও আপনারে দেইখা হাসে!','কালকে বউ কইছে চুল কাটতে, আমি কই চুল কই? হা হা!','মাছ ধরতে গেছিলাম, মাছই আমারে ধইরা ফেলছে!','হা হা, আপনার হাঁটা দেখলে তো হাঁসও লজ্জা পাইব!'],
  grave:['শোনেন ভাই, সৎ পথে থাকবেন, এইটাই আসল কথা।','সময় একবার গেলে আর ফিরে আসে না ভাই।','বাজারের অবস্থা ভালো না, হিসাব কইরা চলতে হইব।'],
  moved:['মায়ের কথা আজকে খুব মনে পড়তেছে…','ছেলেটা শহরে থাকে, কতদিন দেখি না ওরে…','এই গ্রামের মাটিতেই জন্ম, এইখানেই মরতে চাই ভাই।'],
  cross:['মেজাজটা আজকে একদম ভালো নাই, কথা কইয়েন না!','সারাদিন খাটি, তাও পকেটে টাকা থাকে না! ধুর!','আমার খেতে আবার কার গরু ঢুকছে? আজকে ছাড়ুম না!'],
  scold:['সারাদিন টো টো কইরা ঘুরলে হইব? কাম-কাজ করেন!','আপনারে কতবার কইছি, সাবধানে চলতে!','এই বয়সে এত আলসেমি ভালো না, বুঝলেন?'],
  curse:['ওই গাধা! ধাক্কা দেস ক্যান?','বলদ কোথাকার! চোখ কি পকেটে রাখছস?','ফাজিল বদমাইশ! আরেকবার ধাক্কা দিলে খবর আছে!'],
  fond:['আরে আমার সোনা ভাই! আসেন, বুকে আসেন!','আপনে আমার আপন ভাইয়ের মতো।','কতদিন পরে দেখলাম! মনটা ভইরা গেল ভাই।'],
 },
 woman:{
  funny:['হি হি! তোমার চাচায় আজকে লুঙ্গি উল্টা পইরা বাজারে গেছে!','মুরগিটা আমার চশমা নিয়া পালাইছে, হি হি!','রানতে গিয়া লবণের জায়গায় চিনি দিছি, হা হা!'],
  grave:['বাবা, মানুষের মনে কষ্ট দিও না, এইটা মনে রাইখো।','সংসার চালানো সহজ কথা না বাবা।'],
  moved:['আমার পোলাটা বিদেশে, কতদিন মুখটা দেখি না…','মায়ের মন বাবা, সারাক্ষণ শুধু চিন্তা হয়…'],
  cross:['আর পারি না! সারাদিন কাম আর কাম!','কে আমার আচারের বয়াম ভাঙছে? আজকে ওর খবর আছে!'],
  scold:['এই পোলা, খাওয়া-দাওয়া নাই, সারাদিন টো টো করো!','কতবার কইছি সাবধানে চলতে! কথা কানে যায় না?'],
  curse:['এই দুষ্টু পোলা, ধাক্কা দেও ক্যান?','বান্দর একটা! সোজা হইয়া হাঁটতে পারো না?'],
  fond:['আসো বাবা, একটু বসো, মুখটা শুকাইয়া গেছে।','সোনা বাবা আমার, আল্লাহ তোমারে ভালো রাখুক।','তুমি আমার নিজের পোলার মতো বাবা।'],
 }}
// What he answers, in the same spirit.
export const BACK={
 funny:['হা হা হা! আপনি পারেনও!'],grave:['ঠিক কথা কইছেন, মনে রাখুম।'],moved:['মন খারাপ কইরেন না, সব ঠিক হইয়া যাইব।'],
 cross:['কী হইছে? এত রাগ ক্যান?'],scold:['আচ্ছা আচ্ছা, আর হইব না।'],curse:['আরে, ভুল হইয়া গেছে! গালি দেন ক্যান?'],fond:['দোয়া কইরেন আমার জন্য।'],
}
const known=new Map();for(const set of Object.values(LINES))for(const [m,l] of Object.entries(set))for(const x of l)known.set(x,m)
export const moodIn=line=>known.get(line)||null
export const answerTo=line=>{const m=moodIn(line);return m?BACK[m][0]:null}
// How likely each is, by the time of day: fresh and kind in the morning, cross
// when it is hot and he hungry, merry in the afternoon, pensive after dark.
const HOURS=[
 //        funny grave moved cross scold fond
 [450,    [2,2,.5,.6,1.2,3]],
 [900,    [1,1.5,.5,3,2.4,.8]],
 [1620,   [3.4,1,.6,1,1.4,1.6]],
 [2150,   [2,1.6,2.6,.6,.8,2]],
 [9999,   [.6,2,3.6,.8,.6,1.4]]]
const KIND=['funny','grave','moved','cross','scold','fond'],rnd=(a,b)=>{const x=sin(a*127.1+b*311.7+7.7)*43758.5453;return x-floor(x)}
// Every three minutes or so it may turn, at another moment for each of them.
// Who has been hurt or pushed is cross whatever the hour; who was treated well is fond.
export function mood(who,t,day=0,{joy=.4,sore=false}={}){
 if(sore)return 'cross';if(joy>.85)return 'fond'
 const i=floor((t+rnd(who,3)*180)/180),w=HOURS.find(h=>t<h[0])[1],sum=w.reduce((a,b)=>a+b,0);let x=rnd(who+i*13.7,day+1)*sum
 for(let k=0;k<w.length;k++)if((x-=w[k])<0)return KIND[k]
 return 'grave'
}
// How fast he goes about: heavy at heart he is slow, cross he strides.
export const STEP={funny:1.06,grave:.92,moved:.76,cross:1.24,scold:1.1,curse:1.2,fond:1}
// The movement among those of the school's and the village's figures.
export const POSE={funny:'laugh',grave:'talk',moved:'idle',cross:'scold',scold:'scold',curse:'scold',fond:'talk'}
const last=new Map()
// A line of that mood he has not just said.
export function line(who,woman,m,young=false){const all=LINES[woman?'woman':'man'][m],l=young?all.filter(x=>!/ছেলেটা|বয়সে|বউ/.test(x)):all,k=who+m,n=last.has(k)?(last.get(k)+1)%l.length:floor(rnd(String(who).length*3.1+l.length,l[0].length)*l.length);last.set(k,n);return l[n]}
