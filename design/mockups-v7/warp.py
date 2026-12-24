import numpy as np, cv2
def geom(p,W,H,sc=1.0):
    cx,R,yts,ybs,st,sb,cov,ph=p
    xs=np.arange(W)/sc; ys=np.arange(H)/sc
    X,Y=np.meshgrid(xs,ys)
    u=(X-cx)/R; inside=np.abs(u)<1
    uc=np.clip(u,-0.9999,0.9999); c=np.sqrt(1-uc**2)
    yt=yts+st*c; yb=ybs+sb*c
    v=(Y-yt)/(yb-yt)
    s=0.5+ph+np.arcsin(uc)/(2*np.pi*cov)
    m=inside&(v>=0)&(v<=1)
    return s,v,m,uc,yt,yb
def warp(tex,p,W,H,sc=1.0):
    th,tw=tex.shape[:2]
    s,v,m,uc,yt,yb=geom(p,W,H,sc)
    mx=(s*(tw-1)).astype(np.float32); my=(v*(th-1)).astype(np.float32)
    out=cv2.remap(tex,mx,my,cv2.INTER_LINEAR if sc<1 else cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
    # mascara suave (1.5 px) nas bordas
    dpx=np.minimum.reduce([(np.arange(H)[:,None]/sc-yt)*sc,(yb-np.arange(H)[:,None]/sc)*sc,(1-np.abs(uc))*p[1]*sc*0.5+(1-np.abs(uc))*0])
    a=np.clip(dpx/1.5+0.5,0,1)*(np.abs((np.arange(W)[None,:]/sc-p[0])/p[1])<1)
    return out,a.astype(np.float32)
