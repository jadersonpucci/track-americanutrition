import sys,numpy as np,cv2; sys.path.insert(0,'/tmp/claude-0/s/877610281874/scratchpad/tiff')
import os; os.chdir('/tmp/claude-0/s/877610281874/scratchpad/tiff')
import aplica
from warp import warp
T='../mock/tex/'
A,B=np.load('luz_caps.npy'); Ag=np.repeat(A.mean(1,keepdims=True),3,1); Bg=np.repeat(B.mean(1,keepdims=True),3,1)
caps=[('imunofosfo-90','Mockup_-_ImunoFosfo_Capsulas_V7','imunofosfo.png',2.143,'azul'),
('imunofosfo-60','Mockup_-_ImunoFosfo_Capsulas_V7','imunofosfo_60caps.png',2.143,'azul'),
('imunofosfo-phase-one-42','Mockup_-_ImunoFosfo_Capsulas_V7','imunofosfo_phase1.png',2.143,'azul'),
('imunofosfo-vegan','Mockup_-_ImunoFosfo_Capsulas_V7','vegan.png',2.143,'azul'),
('imunofosfo-plus-180','Mockup_-_ImunoFosfo_Capsulas_V7','imunofosfo_plus.png',2.8,'azul'),
('life-hair','Mockup_-_Life_Hair','lifehair.png',2.143,'g'),
('vitamins-minerals','Mockup_-_Multivitamin','multivitamin.png',2.143,'g'),
('omega3','Mockup_-_Omega3_2025','omega3.png',2.143,'g'),
('propolis-extract','Mockup_-_Propolis','propolis_extract.png',2.143,'g'),
('green-propolis','Mockup_-_Propolis_Verde_copy','green_propolis.png',2.143,'g'),
('d3-k2-a','Mockup_-_Vitamin_D3_2.0','d3k2a.png',2.143,'g')]
P=aplica.P.copy(); Hl=P[3]-P[2]
for nome,frame,tex,ratio,luz in caps:
    comp=cv2.imread(frame+'.png'); t=cv2.imread(T+tex)
    p=P.copy(); p[6]=ratio*Hl/(2*np.pi*p[1])
    cv2.imwrite(f'final/mockup-{nome}.png',aplica.aplica(comp,t,*((A,B) if luz=='azul' else (Ag,Bg)),p=p)); print('ok',nome,flush=True)
p=np.load('calib_drop.npy'); XL,XR=1711,3288
src=np.linspace(1149,2851,1000); dst=np.linspace(XL,XR,1000); Am=A.mean(1); Bm=B.mean(1)
for nome,frame,tex in [('imunofosfo-kids','Mockup_Kids_2026','kids.png'),('imunofosfo-liquid','Mockup_Liquid','liquid.png'),('imunopet','Mockup_Pets','imunopet.png')]:
    comp=cv2.imread(frame+'.png'); t=cv2.imread(T+tex); H,W=comp.shape[:2]; xs=np.arange(W)
    Ad=np.interp(xs,dst,np.interp(src,np.arange(len(Am)),Am),left=1,right=1); Bd=np.interp(xs,dst,np.interp(src,np.arange(len(Bm)),Bm),left=0,right=0)
    o,a=warp(t,p,W,H,1.0); edge=np.clip(np.minimum(xs[None,:]-XL,XR-xs[None,:])/3.0,0,1); a=(a*edge)[:,:,None]
    lit=np.clip(o.astype(np.float32)*Ad[None,:,None]+Bd[None,:,None],0,255)
    cv2.imwrite(f'final/mockup-{nome}.png',(comp*(1-a)+lit*a).astype(np.uint8)); print('ok',nome,flush=True)
