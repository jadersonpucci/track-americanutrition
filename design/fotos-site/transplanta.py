# Cola o rotulo oficial (mockup 4000px) sobre o frasco gerado por IA, mantendo a luz da cena.
import sys,numpy as np,cv2
sys.path.insert(0,'/tmp/claude-0/s/877610281874/scratchpad/tiff')
from warp import warp
import aplica
TX='/tmp/claude-0/s/877610281874/scratchpad/mock/tex/'
FIN='/tmp/claude-0/s/877610281874/scratchpad/tiff/final/'
def alpha_caps(tex,ratio):
    p=aplica.P.copy(); Hl=p[3]-p[2]; p[6]=ratio*Hl/(2*np.pi*p[1])
    t=cv2.imread(TX+tex); o,a=warp(t,p,4000,4000,1.0)
    xs=np.arange(4000)[None,:]; edge=np.clip(np.minimum(xs-aplica.XL,aplica.XR-xs)/3.0,0,1)
    return np.clip(a*edge,0,1).astype(np.float32)
def alpha_drop(tex):
    p=np.load('/tmp/claude-0/s/877610281874/scratchpad/tiff/calib_drop.npy'); XL,XR=1711,3288
    t=cv2.imread(TX+tex); o,a=warp(t,p,4000,4000,1.0)
    xs=np.arange(4000)[None,:]; edge=np.clip(np.minimum(xs-XL,XR-xs)/3.0,0,1)
    return np.clip(a*edge,0,1).astype(np.float32)
def transplanta(gen_path,mock_name,alpha,out,sig=18,erode=6,debug=None):
    g=cv2.imread(gen_path); m=cv2.imread(FIN+f'mockup-{mock_name}.png')
    s=0.5; ms=cv2.resize(m,None,fx=s,fy=s,interpolation=cv2.INTER_AREA); al=cv2.resize(alpha,None,fx=s,fy=s,interpolation=cv2.INTER_AREA)
    sift=cv2.SIFT_create(8000)
    gm=cv2.cvtColor(g,cv2.COLOR_BGR2GRAY); mm=cv2.cvtColor(ms,cv2.COLOR_BGR2GRAY)
    mk=(al>0.5).astype(np.uint8)*255
    k1,d1=sift.detectAndCompute(mm,mk); k2,d2=sift.detectAndCompute(gm,None)
    mt=cv2.BFMatcher().knnMatch(d1,d2,k=2); good=[a for a,b in mt if a.distance<0.75*b.distance]
    P1=np.float32([k1[x.queryIdx].pt for x in good]); P2=np.float32([k2[x.trainIdx].pt for x in good])
    H,inl=cv2.findHomography(P1,P2,cv2.RANSAC,3.0); n=int(inl.sum())
    h,w=g.shape[:2]
    wm=cv2.warpPerspective(ms,H,(w,h),flags=cv2.INTER_CUBIC).astype(np.float32)
    wa=cv2.warpPerspective(al,H,(w,h),flags=cv2.INTER_LINEAR)
    wa=cv2.erode(wa,np.ones((erode,erode),np.uint8)); wa=cv2.GaussianBlur(wa,(0,0),2)
    gf=g.astype(np.float32)
    # luz: razao de luminancia borrada (cancela o texto, guarda sombreamento e brilho)
    def lum(x): return cv2.cvtColor(np.clip(x,0,255).astype(np.uint8),cv2.COLOR_BGR2GRAY).astype(np.float32)+1
    inside=(wa>0.98).astype(np.float32)
    def nblur(x): 
        num=cv2.GaussianBlur(x*inside,(0,0),sig); den=cv2.GaussianBlur(inside,(0,0),sig)+1e-4; return num/den
    K=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(45,45))
    def paper(x): return cv2.dilate(lum(x),K)  # tira o texto escuro, fica o papel iluminado
    R=nblur(paper(gf))/(nblur(paper(wm))+1e-3); R=np.clip(np.nan_to_num(R,nan=1.0,posinf=1.0),0.3,1.6)
    lit=wm*R[:,:,None]
    # tinta global da cena (cor da luz)
    msk=inside>0
    tint=np.array([np.median(gf[:,:,c][msk])/max(np.median(lit[:,:,c][msk]),1) for c in range(3)])
    tint=tint/tint.mean()
    lit=np.clip(lit*tint[None,None,:],0,255)
    o=gf*(1-wa[:,:,None])+lit*wa[:,:,None]
    cv2.imwrite(out,o.astype(np.uint8),[cv2.IMWRITE_JPEG_QUALITY,93] if out.endswith('.jpg') else [])
    return n,len(good)
if __name__=='__main__':
    print(transplanta('omega.png','omega3',alpha_caps('omega3.png',2.143),'omega_fix.png'))
    print(transplanta('imuno90.png','imunofosfo-90',alpha_caps('imunofosfo.png',2.143),'imuno90_fix.png'))
