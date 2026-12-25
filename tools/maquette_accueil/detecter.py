import sys,cv2,numpy as np,torch;torch.set_num_threads(4)
sys.path.insert(0,r"C:\Users\verhi\Desktop\ciprio-lab")
from ultralytics import YOLO
from etape2_couleurs import couleur_torse
from fenetre import VIDEO,I0,images
i,n=int(sys.argv[2]),int(sys.argv[3]); KS=images(sys.argv[4],i,n)   # part i/n
c=cv2.VideoCapture(VIDEO); y=YOLO("yolo11s.pt"); R=[]
for k in KS:
    c.get(1)==I0+2*k or c.set(1,I0+2*int(k)); ok,f=c.read(); c.grab()
    r=y.predict(f,classes=[0],conf=.25,imgsz=1920,verbose=False)[0]
    for b,p in zip(r.boxes.xyxy.cpu().numpy(),r.boxes.conf.cpu().numpy()): R.append([k,*(b/1.5),*couleur_torse(cv2.resize(f,(1280,720)),b/1.5),p])
    if k%25==0: print(k,len(r.boxes),flush=True)
np.savez(sys.argv[1]+f"{i}.npz",det=np.array(R))
