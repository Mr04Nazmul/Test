# Finds eyes, brows and mouth on the pictures in plates/ (made by plates.mjs). Needs mediapipe and its face_landmarker.task beside this file.
import sys,json,glob,os,numpy as np,cv2,mediapipe as mp
from mediapipe.tasks import python as P;from mediapipe.tasks.python import vision as V
S=os.path.dirname(os.path.abspath(__file__))
det=V.FaceLandmarker.create_from_options(V.FaceLandmarkerOptions(base_options=P.BaseOptions(model_asset_path=S+'/face_landmarker.task'),output_face_blendshapes=True,num_faces=1,min_face_detection_confidence=.1,min_face_presence_confidence=.1))
out={}
for f in sorted(glob.glob(S+'/plates/*.png')):
    id=os.path.basename(f)[:-4];im=cv2.resize(cv2.imread(f),(512,512),interpolation=cv2.INTER_AREA);hole=(np.abs(im.astype(int)-[255,0,255]).sum(2)<60).astype(np.uint8)
    im2=im.copy();im2[hole>0]=150
    big=cv2.copyMakeBorder(im2,128,128,128,128,cv2.BORDER_CONSTANT,value=(150,150,150))
    r=det.detect(mp.Image(image_format=mp.ImageFormat.SRGB,data=cv2.cvtColor(big,cv2.COLOR_BGR2RGB)))
    if not r.face_landmarks:print('NO',id);continue
    L=np.array([[p.x*768-128,p.y*768-128] for p in r.face_landmarks[0]]);out[id]=L.tolist()
    v=im2.copy()
    for a in ([33,246,161,160,159,158,157,173,133,155,154,153,145,144,163,7],[263,466,388,387,386,385,384,398,362,382,381,380,374,373,390,249],[61,185,40,39,37,0,267,269,270,409,291,375,321,405,314,17,84,181,91,146],[78,191,80,81,82,13,312,311,310,415,308,324,318,402,317,14,87,178,88,95],[70,63,105,66,107,55,65,52,53,46],[300,293,334,296,336,285,295,282,283,276]):
        cv2.polylines(v,[np.round(L[a]*8).astype(np.int32)],True,(0,255,0),1,cv2.LINE_AA,3)
    for i in (468,473,1,152):
        if i<len(L):cv2.circle(v,tuple(np.round(L[i]).astype(int)),3,(0,0,255),-1)
    cv2.imwrite(S+'/marks/'+id+'.png',v)
json.dump(out,open(S+'/marks.json','w'));print(len(out),len(L))
