import numpy as np,cv2,sys
sys.path.insert(0,'/tmp/claude-0/s/877610281874/scratchpad/tiff')
from warp import warp
XL,XR=1149,2851
P=np.load('/tmp/claude-0/s/877610281874/scratchpad/tiff/calib_caps.npy')
def fit_luz(comp,tex,p=P):
    H,W=comp.shape[:2]; o,a=warp(tex,p,W,H,1.0)
    xs=np.arange(W); AA=[];BB=[]
    for ch in range(3):
        og=o[:,:,ch].astype(np.float32); cg=comp[:,:,ch].astype(np.float32)
        A=np.full(W,np.nan,np.float32); B=np.full(W,np.nan,np.float32)
        for x in range(XL,XR):
            m=a[:,x]>0.99
            if m.sum()<200: continue
            X=og[m,x]; Y=cg[m,x]
            if X.std()<15: continue
            k,bb=np.polyfit(X,Y,1); A[x]=k; B[x]=bb
        ok=~np.isnan(A); A=np.interp(xs,xs[ok],A[ok]); B=np.interp(xs,xs[ok],B[ok])
        AA.append(cv2.GaussianBlur(A.astype(np.float32)[None,:],(0,0),sigmaX=35).ravel()); BB.append(cv2.GaussianBlur(B.astype(np.float32)[None,:],(0,0),sigmaX=35).ravel())
    return np.stack(AA,1),np.stack(BB,1)
def aplica(comp,tex,A,B,p=P,dil=2.0):
    H,W=comp.shape[:2]; o,a=warp(tex,p,W,H,1.0)
    lit=np.clip(o.astype(np.float32)*A[None,:,:]+B[None,:,:],0,255)
    xs=np.arange(W)[None,:]; edge=np.clip(np.minimum(xs-XL,XR-xs)/3.0,0,1)
    a=np.clip(a*edge,0,1)[:,:,None]
    return (comp.astype(np.float32)*(1-a)+lit*a).astype(np.uint8)
