// Everybody has a figure of his own in characters/gram. It is built on one of six
// bodies, and the body tells the voice and the clothes: 2 and 4 are women.
export const bodies={rahim:1,moriom:2,kader:3,amina:4,nahid:5,kabir:6,hujur:3,babul:5,selim:1,rubel:6,rokeya:4,shefali:4,jobbar:6,harun:3,liton:5,moyna:2,nasima:4,jamal:6,shop1:6,shop2:1,shop3:5,shop4:5,shop5:1,shop6:1,mitu:2,jhuma:2,poly:2,kashem:3,idris:3,sathi:4,rubina:4,lipi:4,kohinur:4,asma:4,polash:5,rony:5,bashir:5,monir:5,nitai:5,tareq:6,foyez:6,arif:6,sentu:6,rasel:6,motaleb:3,karim:6}
// The two leaders (people-tools/leaders.mjs) wear the heads of others: these say whose.
export const faceOf={motaleb:'shop5',karim:'kabir'}
// For the many out in the country and in the tea, who are told only by a body.
const pool={1:['selim','shop2','rahim','shop6','shop5'],2:['moyna','moriom','mitu','jhuma','poly'],3:['harun','kader','hujur','kashem','idris'],4:['shefali','nasima','amina','rokeya','sathi','rubina','lipi','kohinur','asma'],5:['liton','babul','nahid','shop4','shop3','polash','rony','bashir','monir','nitai'],6:['jamal','rubel','jobbar','kabir','shop1','tareq','foyez','arif','sentu','rasel']}
export const figureOf=(body,k)=>pool[body][k%pool[body].length]
