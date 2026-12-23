function c(){let a=0;return(n,t,h,M=3,w=4)=>{const e=Math.atan2(Math.sin(t-n.yaw),Math.cos(t-n.yaw)),i=Math.max(-w,Math.min(w,e*M));a+=(i-a)*(1-Math.exp(-4*M*h)),n.yaw+=a*h}}export{c as s};
