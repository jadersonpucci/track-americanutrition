# Montagem genérica: vídeo do Intone (áudio próprio) + legendas alinhadas por DTW + cortes + textos + zooms.
import json,subprocess,sys,numpy as np,librosa,warnings
warnings.filterwarnings('ignore')
def align(raw, narr, words):
    sr=16000;hop=160
    a,_=librosa.load(raw,sr=sr); b,_=librosa.load(narr,sr=sr)
    fa=librosa.feature.mfcc(y=a,sr=sr,n_mfcc=20,hop_length=hop); fb=librosa.feature.mfcc(y=b,sr=sr,n_mfcc=20,hop_length=hop)
    D,wp=librosa.sequence.dtw(X=fb,Y=fa,metric='cosine'); wp=wp[::-1]
    bt=wp[:,0]*hop/sr; at=wp[:,1]*hop/sr
    m=lambda t: float(at[min(np.searchsorted(bt,t),len(at)-1)])
    return [[w,round(m(s),3),round(m(e),3)] for w,s,e in words], len(a)/sr
def ts(t):
    h=int(t//3600);mi=int(t%3600//60);s=t%60;return f"{h}:{mi:02d}:{s:05.2f}"
def build(cfg):
    if cfg.get('words_raw'):
        W=cfg['words_raw']; dur=float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',cfg['raw']],capture_output=True,text=True).stdout)
    else:
        W,dur=align(cfg['raw'],cfg['narr'],cfg['words'])
    json.dump(W,open(cfg['out']+'.words.json','w'),ensure_ascii=False)
    T=min(dur,cfg.get('T',dur))
    def at(word,occ=1,edge=1):
        k=0
        for w in W:
            if w[0].strip('.,:;!?').lower()==word.lower():
                k+=1
                if k==occ: return w[edge]
        raise KeyError(word)
    ENV={'at':at,'T':T}
    cuts=[(eval(str(s),ENV),eval(str(e),ENV),f) for s,e,f in cfg.get('cuts',[])]
    HI=set(cfg.get('hi',[]))
    ch=[];cur=[]
    for w in W:
        cur.append(w)
        if len(cur)>=3 or w[0][-1] in ',.!?:' or w[0].endswith('...'): ch.append(cur);cur=[]
    if cur: ch.append(cur)
    ev=[]
    for i,c in enumerate(ch):
        st=c[0][1]; en=min((ch[i+1][0][1] if i+1<len(ch) else c[-1][2]+0.4), c[-1][2]+0.5)
        incut=any(a<=st<b for a,b,_ in cuts)
        if incut and not cfg.get('caps_on_cuts',True): continue
        txt=' '.join(('{\\c&H7AC2E6&}'+w[0]+'{\\c&HFFFFFF&}') if w[0].strip('.,:;!?') in HI else w[0] for w in c)
        ev.append(f"Dialogue: 1,{ts(st)},{ts(en)},{'CapLow' if incut else 'Cap'},,0,0,0,,{{\\fad(40,0)}}{txt}")
    for s,e,style,text in cfg.get('overlays',[]):
        s=eval(str(s),ENV); e=eval(str(e),ENV)
        anim='{\\fad(80,120)}' if style!='Num' else '{\\fad(60,120)\\fscx70\\fscy70\\t(0,160,\\fscx100\\fscy100)}'
        ev.append(f"Dialogue: 2,{ts(s)},{ts(e)},{style},,0,0,0,,{anim}{text}")
    ass="""[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cap,Inter Display SemiBold,74,&H00FFFFFF,&H00FFFFFF,&H00202020,&H78000000,0,0,0,0,100,100,0.5,0,1,3,3,2,80,80,600,1
Style: CapLow,Inter Display SemiBold,74,&H00FFFFFF,&H00FFFFFF,&H00202020,&H78000000,0,0,0,0,100,100,0.5,0,1,4,3,2,80,80,330,1
Style: Hook,Inter Display Medium,58,&H00203040,&H00203040,&H00F5F8FA,&H00F5F8FA,0,0,0,0,100,100,0.5,0,3,18,0,8,80,80,280,1
Style: Num,Inter Display SemiBold,62,&H00203040,&H00203040,&H00F5F8FA,&H00F5F8FA,0,0,0,0,100,100,0.5,0,3,20,0,8,80,80,300,1
[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""+"\n".join(ev)+"\n"
    open(cfg['out']+'.ass','w').write(ass)
    zooms=[(eval(str(s),ENV),eval(str(e),ENV)) for s,e in cfg.get('zooms',[])]
    zexpr='+'.join([f"between(t,{s:.2f},{e:.2f})" for s,e in zooms]) or '0'
    fc=(f"[0:v]fps=30,scale=1080:1920,setsar=1,scale=w='iw*if({zexpr},1.08,1)':h='ih*if({zexpr},1.08,1)':eval=frame,"
        "crop=1080:1920:(iw-1080)/2:(ih-1920)*0.35[h0];")
    prev='h0'; inputs=['-i',cfg['raw']]
    for k,(s,e,f) in enumerate(cuts):
        inputs+=['-i',f]; idx=k+1
        fc+=f"[{idx}:v]fps=30,scale=1080:1920,setsar=1,setpts=PTS-STARTPTS+{s:.3f}/TB[c{k}];[{prev}][c{k}]overlay=enable='between(t,{s:.3f},{e:.3f})':eof_action=pass[h{k+1}];"
        prev=f'h{k+1}'
    fc+=f"[{prev}]ass={cfg['out']}.ass[v];"
    nI=len(cuts)+1; sfx=cfg.get('sfx',[])
    al='[0:a]volume=1.0[n]'; mix='[n]'
    for j,(wav,t,vol) in enumerate(sfx):
        inputs+=['-i',wav]; t=eval(str(t),ENV)
        al+=f";[{nI+j}:a]adelay={int(t*1000)}|{int(t*1000)},volume={vol}[s{j}]"; mix+=f'[s{j}]'
    fc+=al+f";{mix}amix=inputs={1+len(sfx)}:normalize=0:duration=first,loudnorm=I=-14:TP=-1.5[au]"
    subprocess.run(['ffmpeg','-v','error','-y',*inputs,'-filter_complex',fc,'-map','[v]','-map','[au]','-t',f'{T:.2f}',
        '-c:v','libx264','-crf','19','-preset','medium','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-ar','44100',cfg['out']],check=True)
    return cfg['out']
if __name__=='__main__':
    print(build(json.load(open(sys.argv[1]))))
