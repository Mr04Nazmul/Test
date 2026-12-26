// The village clock. A day lasts 45 minutes, so that after every prayer there are
// some minutes before the next call. Second 0 is just before dawn, sky hour .70
// (sky hour 0 is noon). The sun keeps its old course of 29 minutes, stretched.
const LIGHT=1500,DARK=240,SUN=[[0,0],[520,520],[1620,1130],[2110,1369],[2727,1740]]
export const DAY=2727,FIRST=112
const course=(t,i,j)=>{let k=1;while(k<SUN.length-1&&SUN[k][i]<t)k++;const p=SUN[k-1],q=SUN[k];return p[j]+(q[j]-p[j])*(t-p[i])/(q[i]-p[i])}
const DAWN=.70,DUSK=1.43,mod=(a,b)=>(a%b+b)%b
export function hourOf(t){t=course(mod(t,DAY),0,1);return (t<LIGHT?DAWN+t/LIGHT*(DUSK-DAWN):DUSK+(t-LIGHT)/DARK*(1+DAWN-DUSK))%1}
export function secondOf(hour){const h=DAWN+mod(hour-DAWN,1);return course(h<DUSK?(h-DAWN)/(DUSK-DAWN)*LIGHT:LIGHT+(h-DUSK)/(1+DAWN-DUSK)*DARK,1,0)}
// The school's day, in seconds.
export const T={out:78,bell:420,tiffin:540,back:760,close:850,night:1640,dusk:1730,late:2230,sleep:2500}
const face=[[0,5.5],[T.out,6.5],[T.bell,9],[T.tiffin,12.5],[T.back,13.5],[T.close,16],[1620,18],[2110,20],[DAY,29.5]]
// What a clock on the wall would say, in hours.
export function clock(second){
 let i=1;while(i<face.length-1&&face[i][0]<second)i++
 const [a,x]=face[i-1],[b,y]=face[i];return (x+(y-x)*(second-a)/(b-a))%24
}
