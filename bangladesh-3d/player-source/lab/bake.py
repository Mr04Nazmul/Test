# From marks.json of marks.py: the pictures in characters/faces and player/face/marks.json.
import json,cv2,numpy as np,os
S=os.path.dirname(os.path.abspath(__file__));R=os.path.abspath(S+'/../..')+'/'
M=json.load(open(S+'/marks.json'));out={};os.makedirs(R+'characters/faces',exist_ok=True)
f5=lambda v:[round(float(x),5) for x in v]
tot=0
for id,L in M.items():
    P=np.array(L)/512*.2;P[:,0]-=.1;P[:,1]=.18-P[:,1]   # metres from the head joint
    def eye(ic,oc,up,lo):
        a,b=P[ic],P[oc]
        if a[0]>b[0]:a,b=b,a
        c=(a+b)/2;h=(b[0]-a[0])/2;t=(b[1]-a[1])/(b[0]-a[0]);ln=lambda p:p[1]-(c[1]+(p[0]-c[0])*t)
        # height of the lids at the middle, from all their points: h(1-t^2)
        fit=lambda ids:np.median([ln(P[i])/max(.3,1-((P[i][0]-c[0])/h)**2) for i in ids])
        return [c[0],c[1],h,t],[fit(up),-fit(lo)]
    E=[eye(133,33,(160,159,158),(144,145,153)),eye(362,263,(387,386,385),(373,374,380))] # image left first
    B=[(107,55,70,46),(336,285,300,276)]
    row=[]
    for (e,h),(i1,i2,o1,o2) in zip(E,B):
        i=(P[i1]+P[i2])/2;o=(P[o1]+P[o2])/2;row+=[e,[h[0],h[1],0,0],[*i,*o]]
    l,r=P[78],P[308];c=(l+r)/2;w=(P[291][0]-P[61][0])/2;t=(r[1]-l[1])/(r[0]-l[0])
    mid=(P[13][1]+P[14][1])/2-c[1]
    row+=[[c[0],c[1],w,t],[mid,P[0][1]-c[1],c[1]-P[17][1],(P[48][1]+P[278][1])/2-c[1]]]
    out[id]=[f5(v) for v in row]
    im=cv2.imread(S+'/plates/'+id+'.png');hole=(np.abs(im.astype(int)-[255,0,255]).sum(2)<150)
    hole=cv2.dilate(hole.astype(np.uint8),np.ones((3,3)))
    # frame of .2 at 1024 -> x +-.08, y 0...16
    k=1024/.2;x0,y0=int(.02*k),int(.02*k);n=int(.16*k);im=im[y0:y0+n,x0:x0+n];hole=hole[y0:y0+n,x0:x0+n]
    N=384 if id=='player' else 256
    lab_n,lab=cv2.distanceTransformWithLabels(hole,cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL);ys,xs=np.where(hole==0);lut=np.zeros((lab.max()+1,3),np.uint8);lut[lab[ys,xs]]=im[ys,xs]
    fill=lut[lab];big=cv2.GaussianBlur(fill,(0,0),6);d=np.clip(lab_n/8,0,1)[...,None];im=(fill*(1-d)+big*d).astype(np.uint8)
    im=cv2.resize(im,(N,N),interpolation=cv2.INTER_AREA);p=R+'characters/faces/'+id+'.webp';cv2.imwrite(p,im,[cv2.IMWRITE_WEBP_QUALITY,90]);tot+=os.path.getsize(p)
os.makedirs(R+'player-source/player/face',exist_ok=True)
open(R+'player-source/player/face/marks.json','w').write('{\n'+',\n'.join(json.dumps(k)+':'+json.dumps(v,separators=(',',':')) for k,v in out.items())+'\n}\n')
print(tot//1024,'KB');print(json.dumps(out['player']),json.dumps(out['b2']))
