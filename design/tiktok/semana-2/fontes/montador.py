# Montador de TikTok: cenas + narração + legendas por palavra + textos de destaque + SFX, saída 1080x1920 -14 LUFS
import json,subprocess,sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import legendas
HOJE=os.path.join(os.path.dirname(os.path.abspath(__file__)),'hoje')
def build(segs,narr,words,overlays,sfx,out,total,narr_delay=0.0,cap_margin=520):
    tmp=out+'.ass'
    legendas.ass(json.load(open(words)),tmp,narr_delay)
    s=open(tmp).read().replace(',90,90,520,1',f',90,90,{cap_margin},1')
    s=s.replace("[Events]","Style: Top,Inter Display Black,92,&H0000D7FF,&H0000D7FF,&H00000000,&H00000000,-1,0,0,0,100,100,0,0,1,7,3,8,70,70,230,1\nStyle: Big,Inter Display Black,330,&H00FFFFFF,&H00FFFFFF,&H0000A5FF,&H00000000,-1,0,0,0,100,100,0,0,1,12,6,5,40,40,0,1\nStyle: Top2,Inter Display Black,74,&H00FFFFFF,&H00FFFFFF,&H00000000,&H00000000,-1,0,0,0,100,100,0,0,1,6,3,8,70,70,350,1\n\n[Events]")
    def ts(t): return f"0:{int(t//60):02d}:{t%60:05.2f}"
    ev=[]
    for a,b,st,txt in overlays:
        fx="{\\fscx60\\fscy60\\t(0,180,\\fscx105\\fscy105)\\t(180,280,\\fscx100\\fscy100)}" if st in ('Top','Big') else "{\\fad(120,0)}"
        ev.append(f"Dialogue: 1,{ts(a)},{ts(b)},{st},,0,0,0,,{fx}{txt}")
    open(tmp,'w').write(s.rstrip('\n')+'\n'+'\n'.join(ev)+'\n')
    inp=[];fc=[];labels=[]
    for i,(f,a,b,freeze) in enumerate(segs):
        inp+=['-i',f]
        pad=f",tpad=stop_mode=clone:stop_duration={freeze}" if freeze else ""
        fc.append(f"[{i}:v]trim={a}:{b},setpts=PTS-STARTPTS,fps=30,scale=1080:1920:flags=lanczos,setsar=1{pad}[s{i}]")
        labels.append(f"[s{i}]")
    n=len(segs)
    fc.append(f"{''.join(labels)}concat=n={n}:v=1:a=0,subtitles={tmp}[v]")
    inp+=['-i',narr]; ni=n
    fc.append(f"[{ni}]adelay={int(narr_delay*1000)}|{int(narr_delay*1000)},volume=1.15[nar]")
    mix=['[nar]']
    for j,(f,t,vol) in enumerate(sfx):
        inp+=['-i',f]; k=n+1+j
        fc.append(f"[{k}]adelay={int(t*1000)}|{int(t*1000)},volume={vol}[x{j}]"); mix.append(f"[x{j}]")
    fc.append(f"{''.join(mix)}amix=inputs={len(mix)}:normalize=0:duration=longest,apad,atrim=0:{total},aformat=channel_layouts=stereo[a0]")
    raw=out+'.raw.mp4'
    subprocess.run(['ffmpeg','-v','error','-y',*inp,'-filter_complex',';'.join(fc),'-map','[v]','-map','[a0]','-t',str(total),
        '-c:v','libx264','-profile:v','high','-pix_fmt','yuv420p','-crf','19','-preset','medium','-c:a','aac','-b:a','192k',raw],check=True)
    subprocess.run(['ffmpeg','-v','error','-y','-i',raw,'-c:v','copy','-af','loudnorm=I=-14:TP=-1.5:LRA=11','-c:a','aac','-b:a','192k','-ar','48000','-movflags','+faststart',out],check=True)
    os.remove(raw)
    return out
W=lambda n: os.path.join(HOJE,n)
