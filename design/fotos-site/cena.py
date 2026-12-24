import cv2,numpy as np,sys
def bottle_mask(studio):
    g=studio.min(2); m=(g<238).astype(np.uint8)
    n,lab,st,_=cv2.connectedComponentsWithStats(m); k=1+np.argmax(st[1:,cv2.CC_STAT_AREA]); m=(lab==k)
    out=np.zeros_like(m,np.uint8)
    rows=[(y,np.where(m[y])[0]) for y in range(m.shape[0])]
    rows=[(y,xs) for y,xs in rows if len(xs)]
    c=np.median([(xs.min()+xs.max())/2 for y,xs in rows[:max(5,len(rows)//6)]])  # eixo pela tampa
    for y,xs in rows:
        hw=max(c-xs.min(),xs.max()-c); out[y,int(round(c-hw)):int(round(c+hw))+1]=1
    # corta a sombra no chao: abaixo da linha mais larga inferior, limita a largura ao corpo
    w=out.sum(1); body=np.median(w[w>0]); 
    for y in range(out.shape[0]):
        if w[y]>body*1.08:
            xs=np.where(out[y])[0]; c=(xs.min()+xs.max())//2; out[y]=0; out[y,int(c-body/2):int(c+body/2)]=1
    return out
def troca(scene,old_studio,new_studio,out,dbg=None,sig=12,ratio_thr=0.75):
    S=cv2.imread(scene); Os=cv2.imread(old_studio); Ns=cv2.imread(new_studio)
    sc=1024/Os.shape[1]*1.6
    Osm=cv2.resize(Os,None,fx=sc,fy=sc,interpolation=cv2.INTER_AREA); Nsm=cv2.resize(Ns,None,fx=sc,fy=sc,interpolation=cv2.INTER_AREA)
    sift=cv2.SIFT_create(8000)
    m0=bottle_mask(Osm)
    k1,d1=sift.detectAndCompute(cv2.cvtColor(Osm,cv2.COLOR_BGR2GRAY),m0)
    k2,d2=sift.detectAndCompute(cv2.cvtColor(S,cv2.COLOR_BGR2GRAY),None)
    mt=cv2.BFMatcher().knnMatch(d1,d2,k=2); good=[a for a,b in mt if a.distance<ratio_thr*b.distance]
    p1=np.float32([k1[a.queryIdx].pt for a in good]); p2=np.float32([k2[a.trainIdx].pt for a in good])
    Hm,inl=cv2.findHomography(p1,p2,cv2.RANSAC,3.0); print(scene,'matches',len(good),'inliers',int(inl.sum()))
    h,w=S.shape[:2]
    Ow=cv2.warpPerspective(Osm,Hm,(w,h),flags=cv2.INTER_LINEAR,borderValue=(255,255,255))
    Nw=cv2.warpPerspective(Nsm,Hm,(w,h),flags=cv2.INTER_LANCZOS4,borderValue=(255,255,255))
    M=cv2.warpPerspective(m0*255,Hm,(w,h)).astype(np.float32)/255
    M=cv2.erode(M,np.ones((3,3),np.uint8)); Mf=cv2.GaussianBlur(M,(0,0),1.2)[:,:,None]
    # luz: razao cena/estudio antigo, suavizada
    eps=8
    num=cv2.GaussianBlur(S.astype(np.float32)*M[:,:,None],(0,0),sig); den=cv2.GaussianBlur(Ow.astype(np.float32)*M[:,:,None],(0,0),sig)
    R=np.clip((num+eps)/(den+eps),0.05,3.0)
    # brilho: razao em luminancia; cor: tom medio da cena (global), preserva saturacao do rotulo
    Ry=(R*np.array([0.114,0.587,0.299])).sum(2,keepdims=True)
    mk=M>0.5; tint=np.array([np.median(R[:,:,c][mk]) for c in range(3)]); tint=tint/max(tint.mean(),1e-3)
    tint=1+(tint-1)*0.6
    lit=np.clip(Nw.astype(np.float32)*Ry*tint[None,None,:],0,255)
    # leve realce de contraste local para nao parecer lavado
    bl=cv2.GaussianBlur(lit,(0,0),2.0); lit=np.clip(lit+0.35*(lit-bl),0,255)
    Ly=lit.mean(2)[M>0.5]; Sy=S.astype(np.float32).mean(2)[M>0.5]
    k=np.clip(np.percentile(Sy,92)/max(np.percentile(Ly,92),1),0.85,1.25); lit=np.clip(lit*k,0,255)
    res=(S*(1-Mf)+lit*Mf).astype(np.uint8); cv2.imwrite(out,res)
    if dbg: cv2.imwrite(dbg,np.hstack([S,res]))
if __name__=='__main__': troca(*sys.argv[1:])
