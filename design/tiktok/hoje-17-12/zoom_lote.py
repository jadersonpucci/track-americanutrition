import cv2,numpy as np,subprocess,math
im=cv2.imread('lote_clean.png')[1400:3480]   # 1170x2080 (9:16), css 467..1160
H,W=im.shape[:2]
def ry(css): return css*3-1400
# keyframes: (t, focus_y, zoom)
K=[(0.0,ry(609)+60,1.15),(0.35,ry(609)+60,1.45),(0.9,ry(609)+60,1.45),
   (1.15,ry(705)+50,1.6),(1.7,ry(705)+50,1.6),
   (1.9,ry(772)+50,1.6),(2.4,ry(772)+50,1.6),
   (2.6,ry(839)+50,1.6),(3.1,ry(839)+50,1.6),
   (3.3,ry(906)+50,1.6),(3.95,ry(906)+50,1.6),
   (4.4,ry(760),1.2),(4.9,ry(760),1.2)]
def ease(x): return x*x*(3-2*x)
def at(t):
    for (t0,f0,z0),(t1,f1,z1) in zip(K,K[1:]):
        if t0<=t<=t1:
            s=ease((t-t0)/(t1-t0)) if t1>t0 else 1
            return f0+(f1-f0)*s, z0+(z1-z0)*s
    return K[-1][1],K[-1][2]
fps=30; N=int(4.9*fps)
p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s','1080x1920','-r',str(fps),'-i','-','-c:v','libx264','-crf','16','-pix_fmt','yuv420p','hoje/lote_zoom.mp4'],stdin=subprocess.PIPE)
for i in range(N):
    f,z=at(i/fps)
    w=W/z; h=H/z
    y0=min(max(f-h/2,0),H-h); x0=min((W-w)/2,40)
    M=np.float32([[1080/w,0,-x0*1080/w],[0,1920/h,-y0*1920/h]])
    fr=cv2.warpAffine(im,M,(1080,1920),flags=cv2.INTER_CUBIC)
    p.stdin.write(fr.tobytes())
p.stdin.close(); p.wait()
