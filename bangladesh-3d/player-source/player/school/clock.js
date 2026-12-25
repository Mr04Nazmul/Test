// The village clock. A day lasts 29 minutes: 25 of daylight and four of night.
// Second 0 is just before dawn, sky hour .70 (sky hour 0 is noon).
export const LIGHT=1500,DARK=240,DAY=LIGHT+DARK,FIRST=112
const DAWN=.70,DUSK=1.43,mod=(a,b)=>(a%b+b)%b
export function hourOf(t){t=mod(t,DAY);return (t<LIGHT?DAWN+t/LIGHT*(DUSK-DAWN):DUSK+(t-LIGHT)/DARK*(1+DAWN-DUSK))%1}
export function secondOf(hour){const h=DAWN+mod(hour-DAWN,1);return h<DUSK?(h-DAWN)/(DUSK-DAWN)*LIGHT:LIGHT+(h-DUSK)/(1+DAWN-DUSK)*DARK}
// The school's day, in seconds.
export const T={out:78,bell:420,tiffin:540,back:760,close:850,night:1350,dusk:1428,late:1590,sleep:1625}
const face=[[0,5.5],[T.out,6.5],[T.bell,9],[T.tiffin,12.5],[T.back,13.5],[T.close,16],[1280,18.5],[DAY,29.5]]
// What a clock on the wall would say, in hours.
export function clock(second){
 let i=1;while(i<face.length-1&&face[i][0]<second)i++
 const [a,x]=face[i-1],[b,y]=face[i];return (x+(y-x)*(second-a)/(b-a))%24
}
