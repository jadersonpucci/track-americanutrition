import cv2,numpy as np,subprocess
from PIL import Image,ImageDraw,ImageFont,ImageFilter
W,H=1080,1920; fps=30; D=4.8
F='/usr/share/fonts/opentype/inter/'
f_brand=ImageFont.truetype(F+'InterDisplay-SemiBold.otf',46)
f_big=ImageFont.truetype(F+'InterDisplay-Bold.otf',74)
f_mid=ImageFont.truetype(F+'InterDisplay-Medium.otf',44)
f_small=ImageFont.truetype(F+'InterDisplay-Medium.otf',36)
# background: soft vertical gradient white -> pale blue
g=np.linspace(0,1,H)[:,None]
top=np.array([250,250,252]); bot=np.array([232,238,248])
bg=(top*(1-g)+bot*g)[:,None,:].repeat(W,1).astype(np.uint8)  # RGB
m=cv2.cvtColor(cv2.imread('/home/user/track-americanutrition/design/mockups-v7/mockup-imunofosfo-90.jpg'),cv2.COLOR_BGR2RGB)
# remove white bg of mockup via soft alpha (near-white -> transparent)
mm=m.astype(np.float32); wht=np.clip((mm.min(2)-235)/20,0,1); alpha=1-wht
def ease(x): x=min(max(x,0),1); return x*x*(3-2*x)
def center(d,y,txt,font,fill):
    w=d.textlength(txt,font=font); d.text(((W-w)/2,y),txt,font=font,fill=fill)
p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(fps),'-i','-','-c:v','libx264','-crf','16','-pix_fmt','yuv420p','endcard.mp4'],stdin=subprocess.PIPE)
for i in range(int(D*fps)):
    t=i/fps; s=0.92+0.05*ease(t/D)
    sz=int(1000*s); im=cv2.resize(m,(sz,sz)); a=cv2.resize(alpha,(sz,sz))[...,None]
    fr=bg.copy().astype(np.float32); x0=(W-sz)//2; y0=330+int((1000-sz)/2)
    reg=fr[y0:y0+sz,x0:x0+sz]; fr[y0:y0+sz,x0:x0+sz]=reg*(1-a)+im*a
    pil=Image.fromarray(fr.astype(np.uint8)); d=ImageDraw.Draw(pil)
    k=ease((t-0.15)/0.4)
    center(d,170,'AMERICA NUTRITION',f_brand,(7,56,142))
    if t>0.35:
        center(d,1370,'Cuide de quem cuida de você.',f_mid,(30,40,60))
    if t>0.6:
        txt='americanutrition.com'; tw=d.textlength(txt,font=f_big)+110; px=(W-tw)/2; py=1470
        d.rounded_rectangle([px,py,px+tw,py+130],radius=65,fill=(7,56,142))
        d.text((px+55,py+20),txt,font=f_big,fill=(255,255,255))
        center(d,1640,'Site oficial  ·  Entrega em todo o Brasil',f_small,(80,90,110))
    p.stdin.write(np.array(pil).tobytes())
p.stdin.close(); p.wait()
