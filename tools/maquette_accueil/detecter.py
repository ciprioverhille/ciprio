import sys,json,cv2,numpy as np
sys.path.insert(0,r"C:\Users\verhi\Desktop\ciprio-lab")
from ultralytics import YOLO
from etape2_couleurs import couleur_torse
V="NOUVELLES_VIDEOS/US Castanet - Colomiers.mp4"; F=29.9700305
i0=int(4391.5*F); N=500
c=cv2.VideoCapture(V); c.set(1,i0); y=YOLO("yolo11s.pt"); R=[]
for n in range(N):
    ok,f=c.read()
    if n%2: continue
    r=y.predict(f,classes=[0],conf=.25,imgsz=1920,verbose=False)[0]
    for b,p in zip(r.boxes.xyxy.cpu().numpy(),r.boxes.conf.cpu().numpy()): R.append([n,*(b/1.5),*couleur_torse(cv2.resize(f,(1280,720)),b/1.5),p])
    if n%50==0: print(n,len(r.boxes),flush=True)
np.savez(sys.argv[1],det=np.array(R),i0=i0,N=N)
