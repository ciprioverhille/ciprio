# 2e passage : bande du fond (y 400-640 en 1080p) agrandie 2,5 fois ; part i/n
import sys,cv2,numpy as np,torch,time
sys.path.insert(0,r"C:\Users\verhi\Desktop\ciprio-lab")
torch.set_num_threads(4)
from ultralytics import YOLO
from etape2_couleurs import couleur_torse
i,n,out=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3]
i0=int(4391.5*29.9700305); K=np.array_split(np.arange(30,232),n)[i]
c=cv2.VideoCapture("NOUVELLES_VIDEOS/US Castanet - Colomiers.mp4"); c.set(1,i0+2*int(K[0])); y=YOLO("yolo11s.pt"); R=[]; t=time.time()
for k in K:
    ok,f=c.read(); c.grab(); g=cv2.resize(f,(1280,720)); z=[]
    for x0 in (0,900):                    # deux moitiés, 1020 px de large
        s=cv2.resize(f[400:640,x0:x0+1020],None,fx=2.5,fy=2.5,interpolation=cv2.INTER_CUBIC)
        r=y.predict(s,classes=[0],conf=.2,iou=.6,imgsz=(608,2560),verbose=False)[0]
        for b,p in zip(r.boxes.xyxy.cpu().numpy(),r.boxes.conf.cpu().numpy()):
            b=b/2.5+[x0,400,x0,400]
            if (x0==0 and b[2]>1015) or (x0 and b[0]<905) or b[3]>636: continue
            z.append((b/1.5,p))
    for b,p in z: R.append([k,*b,*couleur_torse(g,b),p])
    if k==K[0]+3: print(i,(time.time()-t)/4,"s/image",flush=True)
    np.savez(out+f"{i}.npz",det=np.array(R)) if k%20==0 or k==K[-1] else 0
print(i,"fini",flush=True)
