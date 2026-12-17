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
def writer(path):
    return subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s','1080x1920','-r',str(fps),'-i','-','-c:v','libx264','-crf','16','-pix_fmt','yuv420p',path],stdin=subprocess.PIPE)
# ---------- B: real batch page, timed to narration (5.2s) ----------
im=cv2.imread('../lote_clean.png')[1400:3480]
H,W=im.shape[:2]
def ry(c): return c*3-1400
im=cv2.imread('../lote_clean.png')[1400:3480]
H,W=im.shape[:2]
def ry(c): return c*3-1400
K=[(0,ry(609)+60,1.15),(0.4,ry(609)+60,1.28),(1.45,ry(609)+60,1.28),(1.7,ry(772)+50,1.5),(2.6,ry(772)+50,1.5),
   (2.85,ry(839)+50,1.5),(3.8,ry(839)+50,1.5),(4.1,ry(906)+50,1.5),(5.1,ry(906)+50,1.6)]
im=cv2.imread('../lote_clean.png')[1400:3480]
H,W=im.shape[:2]
def ry(c): return c*3-1400
im=cv2.imread('../lote_clean.png')[1400:3480]
H,W=im.shape[:2]
def ry(c): return c*3-1400
p=writer('cutB.mp4'); D=5.1
for i in range(int(D*fps)):
    f,z=interp(K,i/fps); w=W/z; h=H/z
    y0=min(max(f-h/2,0),H-h); x0=min((W-w)/2,40)
    M=np.float32([[1080/w,0,-x0*1080/w],[0,1920/h,-y0*1920/h]])
    p.stdin.write(cv2.warpAffine(im,M,(1080,1920),flags=cv2.INTER_CUBIC).tobytes())
p.stdin.close(); p.wait()
