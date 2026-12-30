// Everybody has a figure of his own in characters/gram. It is built on one of six
// bodies, and the body tells the voice and the clothes: 2 and 4 are women.
export const bodies={rahim:1,moriom:2,kader:3,amina:4,nahid:5,kabir:6,hujur:3,babul:5,selim:1,rubel:6,rokeya:4,shefali:4,jobbar:6,harun:3,liton:5,moyna:2,nasima:4,jamal:6,shop1:6,shop2:1,shop3:5,shop4:5,shop5:1,shop6:1,motaleb:3,karim:6}
// The two leaders (people-tools/leaders.mjs) wear the heads of others: these say whose.
export const faceOf={motaleb:'shop5',karim:'kabir'}
// For the many out in the country and in the tea, who are told only by a body.
const pool={1:['selim','shop2','rahim','shop6','shop5'],2:['moyna','moriom'],3:['harun','kader','hujur'],4:['shefali','nasima','amina','rokeya'],5:['liton','babul','nahid','shop4','shop3'],6:['jamal','rubel','jobbar','kabir','shop1']}
export const figureOf=(body,k)=>pool[body][k%pool[body].length]
