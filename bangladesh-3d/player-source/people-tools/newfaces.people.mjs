// Who they are made of: the body with its clothes, the two faces, and what is their own.
const S={fair:[190,138,104],wheat:[176,121,86],brown:[156,102,70],dusk:[136,87,60],dark:[116,73,51]},ROSE=[158,74,70],BERRY=[142,60,62],NUDE=[150,86,72]
export const PEOPLE={
 // Women
 mitu:{body:'moyna',face:['moyna','nasima'],skin:S.fair,lips:ROSE,blush:1,cloth:[95,.9,1.1],own:{eyes:1.16,nose:.9,mouth:.95,lips:1.12,jaw:.95,brow:.001},head:[.97,1]},
 sathi:{body:'shefali',face:['shefali','moriom'],skin:S.wheat,lips:BERRY,blush:.8,cloth:[150,.95,1.05],veil:[150,.95,1.05],own:{eyes:1.14,gap:.002,nose:.94,lips:1.15,cheek:1.03}},
 rubina:{body:'nasima',face:['nasima','amina'],skin:S.brown,lips:BERRY,blush:.5,cloth:[-120,1.1,.95],own:{eyes:1.1,gap:.003,nose:1.04,mouth:1.08,lips:1.2,jaw:1.05,chin:.002},head:[1.03,.98]},
 jhuma:{body:'moriom',face:['moriom','moyna'],skin:S.wheat,lips:ROSE,blush:1,cloth:[130,.95,1.1],own:{eyes:1.2,gap:.002,nose:.88,noseY:.001,mouth:1.04,lips:1.2,jaw:.93,cheek:.98},head:[.96,1.01]},
 lipi:{body:'amina',face:['shefali','moyna'],skin:S.fair,lips:BERRY,blush:.9,cloth:[95,.55,.85],veil:[95,.55,.85],own:{eyes:1.16,gap:.001,nose:.9,lips:1.1,mouth:.94,jaw:.95}},
 kohinur:{body:'nasima',face:['rokeya','nasima'],share:.55,skin:S.wheat,lips:NUDE,wear:null,cloth:[60,.55,1.05],own:{eyes:1.06,nose:1.02,cheek:1.04,jaw:1.04},hair:[92,86,84,.35],head:[1.03,.99]},
 asma:{body:'shefali',face:['shefali','nasima'],share:.6,skin:S.dusk,lips:NUDE,blush:.4,cloth:[70,.9,1],veil:[70,.9,1],own:{eyes:1.1,gap:.003,nose:1.06,lips:1.22,mouth:1.06},head:[1.02,.99]},
 poly:{body:'moyna',face:['nasima','moriom'],skin:S.brown,lips:ROSE,blush:.8,cloth:[-100,1,1.05],own:{eyes:1.18,brow:.0015,nose:.94,lips:1.16,jaw:.97,chin:-.001}},
 // Men
 tareq:{body:'rubel',face:['rubel','rahim'],skin:S.wheat,cloth:[210,.8,1.1],hem:.888,own:{eyes:1.1,nose:.95,jaw:1.03}},
 polash:{body:'liton',face:['babul','nahid'],skin:S.dusk,cloth:[180,.8,1],hem:.888,own:{eyes:1.08,nose:1.06,mouth:1.05,jaw:.96},head:[.98,1.02]},
 foyez:{body:'jobbar',face:['shop3','kabir'],skin:S.brown,wear:null,cloth:[-60,1,1.4],hem:.888,own:{jaw:1.04,eyes:1.05}},
 rony:{body:'babul',face:['liton','shop1'],skin:S.wheat,cloth:[-130,.9,1],hem:.888,own:{eyes:1.14,nose:.9,mouth:1.04,jaw:.95},head:[.97,1.02]},
 arif:{body:'shop1',face:['kabir','liton'],wear:'kabir',skin:S.fair,cloth:[-150,.8,1],hem:.888,own:{eyes:1.06,nose:.94,jaw:.98}},
 bashir:{body:'nahid',face:['shop6','rahim'],wear:null,skin:S.brown,cloth:[60,.75,.9],hem:.888,stout:.8,own:{cheek:1.05,jaw:1.06,eyes:.98},head:[1.04,.99]},
 monir:{body:'shop4',face:['nahid','selim'],wear:null,skin:S.dark,cloth:[150,1,1.1],hem:.888,own:{eyes:1.08,nose:1.08,lips:1.12,mouth:1.04}},
 kashem:{body:'harun',face:['harun','kader'],wear:null,beard:true,skin:S.wheat,soft:.8,cloth:[-110,.7,1.15],own:{eyes:1.04,nose:1.04,cheek:1.02},head:[1.01,1]},
 idris:{body:'hujur',face:['hujur','harun'],share:.35,beard:true,skin:S.fair,soft:.9,cloth:[0,1,1],own:{eyes:1.08,nose:.95,jaw:1.02},hair:[96,92,90,.25]},
 sentu:{body:'jamal',face:['jamal','shop3'],skin:S.dusk,cloth:[120,.9,1],hem:.888,own:{eyes:1.06,nose:1.08,jaw:1.05,cheek:1.03}},
 nitai:{body:'shop3',face:['shop2','shop4'],wear:null,skin:S.brown,soft:.85,cloth:[100,.8,1.05],hem:.888,own:{eyes:1.04,nose:1.04,jaw:.97},hair:[150,148,146,.5]},
 rasel:{body:'kabir',face:['rahim','kabir'],wear:null,skin:S.wheat,cloth:[-90,.9,1.3],hem:.888,own:{eyes:1.12,gap:.002,nose:.93,lips:1.08,jaw:1.02}},
}
export const BEARDS=['harun','kader','hujur']
