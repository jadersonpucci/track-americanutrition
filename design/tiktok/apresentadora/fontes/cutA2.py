import cv2,numpy as np,subprocess
from PIL import Image,ImageDraw,ImageFont
fps=30
def ease(x): x=min(max(x,0),1); return x*x*(3-2*x)
def interp(K,t):
    for a,b in zip(K,K[1:]):
        if a[0]<=t<=b[0]:
            s=ease((t-a[0])/(b[0]-a[0])) if b[0]>a[0] else 1
            return [a[i]+(b[i]-a[i])*s for i in range(1,len(a))]
    return list(K[-1][1:])
lab=cv2.imread('/home/user/track-americanutrition/design/rotulos-v7/oficiais/imunofosfo_90caps_oficial.png')
H,W=lab.shape[:2]   # 1120x2400
# fake cylinder: the side panel seen on a round bottle -> horizontal shading + slight horizontal compression toward edges
x=np.linspace(-1,1,W)
QX,QY=2213,773
# keyframes: (t, cx, cy, zoom) zoom relative to full label height
K=[(0,2080,600,1.0),(0.15,2080,600,1.0),(1.0,QX,QY+30,2.6),(DUR:=float(__import__('sys').argv[1]),QX,QY+30,2.8)]
fontb=ImageFont.truetype('/usr/share/fonts/opentype/inter/Inter-Bold.otf',40)
p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s','1080x1920','-r',str(fps),'-i','-','-c:v','libx264','-crf','16','-pix_fmt','yuv420p','cutA.mp4'],stdin=subprocess.PIPE)
for i in range(int(DUR*fps)):
    t=i/fps; cx,cy,z=interp(K,t)
    h=H/z; w=h*9/16
    x0=min(max(cx-w/2,0),W-w); y0=min(max(cy-h/2,0),H-h)
    M=np.float32([[1080/w,0,-x0*1080/w],[0,1920/h,-y0*1920/h]])
    fr=cv2.warpAffine(lab,M,(1080,1920),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE).astype(np.float32)
    # cylinder shading across the visible width (bottle curvature)
    u=np.linspace(-1,1,1080); shade=0.80+0.20*np.cos(u*np.pi/2*0.9)
    fr*=shade[None,:,None]; fr=np.clip(fr,0,255).astype(np.uint8)
    dx=int(6*np.sin(t*2.1)); dy=int(5*np.cos(t*1.7)); fr=np.roll(fr,(dy,dx),axis=(0,1))
    if t>=1.1:
        sx=(QX-x0)*1080/w+dx; sy=(QY-y0)*1920/h+dy; half=60*1080/w*1.25
        im=Image.fromarray(cv2.cvtColor(fr,cv2.COLOR_BGR2RGB)); d=ImageDraw.Draw(im)
        L=half*0.45; c=(255,214,10)
        for sxn,syn in [(-1,-1),(1,-1),(-1,1),(1,1)]:
            px,py=sx+sxn*half,sy+syn*half
            d.line([(px,py),(px-sxn*L,py)],fill=c,width=10); d.line([(px,py),(px,py-syn*L)],fill=c,width=10)
        if t>=3.8:
            txt='americanutrition.com'; tw=d.textlength(txt,font=fontb)+120; px=min(sx-tw/2,1080-tw-30); py=sy+half+150
            d.rounded_rectangle([px,py,px+tw,py+96],radius=48,fill=(255,214,10)); d.text((px+60,py+24),txt,font=fontb,fill=(0,0,0))
        fr=cv2.cvtColor(np.array(im),cv2.COLOR_RGB2BGR)
    p.stdin.write(fr.tobytes())
p.stdin.close(); p.wait()
