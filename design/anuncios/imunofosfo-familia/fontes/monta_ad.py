# Anúncio emocional: VO + cenas de família + produto + tela final, com dissolves curtos, trilha e legendas.
import json,subprocess
W=json.load(open('w_emo.json'))
def at(word,occ=1,edge=1):
    k=0
    for w in W:
        if w[0].strip('.,:;!?').lower()==word.lower():
            k+=1
            if k==occ: return w[edge]
    raise KeyError(word)
OFF=0.35  # VO começa um pouco depois da imagem
# (arquivo, início no clipe, fim na timeline)
cuts=[('vF1.mp4',0.0, at('A')+OFF),
      ('vF2.mp4',0.3, at('pai')+OFF),
      ('vF3.mp4',0.2, at('Por')+OFF),
      ('pB.mp4',0.0, at('ImunoFosfo')+OFF-0.1),
      ('pA.mp4',0.0, at('qualidade')+OFF),
      ('pC.mp4',0.0, at('Cuide')+OFF),
      ('vF2.mp4',2.4, at('Peça')+OFF),
      ('endcard.mp4',0.0, at('oficial',1,2)+OFF+2.2)]
X=0.35  # duração do dissolve
segs=[];t=0
for f,ss,end in cuts:
    d=end-t; segs.append((f,ss,d)); t=end
T=t
inp=[];fc=''
for i,(f,ss,d) in enumerate(segs):
    dd=d+(X if i<len(segs)-1 else 0)
    inp+=['-ss',f'{ss:.2f}','-t',f'{dd+0.05:.2f}','-i',f]
    fc+=f"[{i}:v]fps=30,scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,setsar=1,trim=0:{dd:.3f},setpts=PTS-STARTPTS[v{i}];"
cur='v0'; acc=segs[0][2]
for i in range(1,len(segs)):
    fc+=f"[{cur}][v{i}]xfade=transition=fade:duration={X}:offset={acc:.3f}[x{i}];"; cur=f'x{i}'; acc+=segs[i][2]
# legendas
def ts(t):
    return f"0:{int(t//60):02d}:{t%60:05.2f}"
ch=[];c=[]
for w in W:
    c.append(w)
    if len(c)>=4 or w[0][-1] in ',.!?:' or w[0].endswith('...'): ch.append(c);c=[]
if c: ch.append(c)
ev=[]
endcard_start=T-(segs[-1][2])
for i,c in enumerate(ch):
    st=c[0][1]+OFF; en=min((ch[i+1][0][1]+OFF if i+1<len(ch) else c[-1][2]+OFF+0.4), c[-1][2]+OFF+0.6)
    if st>=endcard_start-0.2: continue
    ev.append(f"Dialogue: 1,{ts(st)},{ts(en)},Cap,,0,0,0,,{{\\fad(120,80)}}"+' '.join(w[0] for w in c))
bad=[(at('feito')+OFF, at('internacional',1,2)+OFF+0.3,'Feito nos Estados Unidos'),(at('chega')+OFF, at('Brasil',1,2)+OFF+0.2,'Entrega em todo o Brasil')]
for s,e,txt in bad: ev.append(f"Dialogue: 2,{ts(s)},{ts(e)},Badge,,0,0,0,,{{\\fad(150,150)}}{txt}")
ass="""[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cap,Inter Display SemiBold,70,&H00FFFFFF,&H00FFFFFF,&H00202020,&H90000000,0,0,0,0,100,100,0.5,0,1,3,4,2,90,90,430,1
Style: Badge,Inter Display SemiBold,52,&H008E3807,&H008E3807,&H00FFFFFF,&H00FFFFFF,0,0,0,0,100,100,1,0,3,20,0,8,80,80,260,1
[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""+"\n".join(ev)+"\n"
open('ad.ass','w').write(ass)
n=len(segs)
fc+=f"[{cur}]ass=ad.ass[v];"
inp+=['-i','narr_emo.mp3','-i','music.mp3']
fc+=(f"[{n}:a]adelay={int(OFF*1000)}|{int(OFF*1000)},volume=1.0,asplit=2[vo1][vo2];"
     f"[{n+1}:a]atrim=0:{T:.2f},volume=0.22,afade=t=out:st={T-1.5:.2f}:d=1.5[mu];"
     f"[mu][vo1]sidechaincompress=threshold=0.05:ratio=4:attack=20:release=300[duck];"
     f"[duck][vo2]amix=inputs=2:normalize=0:duration=longest,loudnorm=I=-14:TP=-1.5[au]")
subprocess.run(['ffmpeg','-v','error','-y',*inp,'-filter_complex',fc,'-map','[v]','-map','[au]','-t',f'{T:.2f}','-c:v','libx264','-crf','18','-preset','medium','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-ar','44100','anuncio_imunofosfo_familia.mp4'],check=True)
print('T',T,[ (f,round(d,2)) for f,_,d in segs])
