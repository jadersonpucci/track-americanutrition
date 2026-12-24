import cv2,numpy as np,subprocess,sys
fps=30
def ease(x): x=min(max(x,0),1); return x*x*(3-2*x)
def write(path,frames_fn,D):
    p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s','1080x1920','-r',str(fps),'-i','-','-c:v','libx264','-crf','16','-pix_fmt','yuv420p',path],stdin=subprocess.PIPE)
    for i in range(int(D*fps)): p.stdin.write(frames_fn(i/fps).tobytes())
    p.stdin.close(); p.wait()
lab=cv2.imread('/home/user/track-americanutrition/design/rotulos-v7/oficiais/imunofosfo_90caps_oficial.png')
def label_card(path,box,D):
    x0,y0,x1,y1=box; crop=lab[y0:y1,x0:x1]
    bg=cv2.resize(lab[:, :720],(1080,1920)); bg=cv2.GaussianBlur(bg,(0,0),25); bg=(bg*0.55+np.array([60,40,20])*0.45).astype(np.uint8)
    def fr(t):
        s=1.0+0.06*ease(t/D); w=int(980*s); h=int(crop.shape[0]*w/crop.shape[1])
        c=cv2.resize(crop,(w,h),interpolation=cv2.INTER_CUBIC)
        f=bg.copy(); x=(1080-w)//2; y=(1920-h)//2-120
        sh=f[y+14:y+h+14, x+8:x+w+8]; f[y+14:y+h+14, x+8:x+w+8]=(sh*0.6).astype(np.uint8)
        f[y:y+h,x:x+w]=c
        a=min(t/0.18,1); return (f*a+bg*(1-a)).astype(np.uint8) if a<1 else f
    write(path,fr,D)
def bottle_card(path,img,D):
    m=cv2.imread(img); m=cv2.resize(m,(1080,1080))
    def fr(t):
        s=1.12+0.10*ease(t/D); w=int(1080*s)
        c=cv2.resize(m,(w,w)); o=(w-1080)//2
        f=np.full((1920,1080,3),255,np.uint8); y=(1920-1080)//2
        f[y:y+1080,:]=c[o:o+1080,o:o+1080]
        return f
    write(path,fr,D)
F=1400/2400  # preview->full factor inverse
s=2400/1400
label_card('cT1.mp4',(int(20*s),int(326*s),int(405*s),int(380*s)),8.0)   # SUGGESTED USE
label_card('cT2.mp4',(int(25*s),int(456*s),int(400*s),int(505*s)),8.0)   # storage box
label_card('cT3.mp4',(int(20*s),int(386*s),int(405*s),int(455*s)),8.0)   # WARNING
M='/home/user/track-americanutrition/design/mockups-v7/'
for n,f in []+0*[('b1','mockup-imunofosfo-90.jpg'),('b2','mockup-omega3.jpg'),('b3','mockup-green-propolis.jpg'),('b4','mockup-vitamins-minerals.jpg'),('b5','mockup-life-hair.jpg'),('b6','mockup-imunofosfo-kids.jpg')]:
    bottle_card(n+'.mp4',M+f,1.6)
