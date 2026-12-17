import json,subprocess,sys
HOST=sys.argv[1]; OUT=sys.argv[2]
W=[[w,a+0.16,b+0.16] for w,a,b in json.load(open('words_pr.json'))]
CUTS=[(5.0,9.3,'cutA.mp4'),(9.3,14.4,'cutB.mp4')]
HI={'QR','code','rótulo','novo','ImunoFosfo.','ladinho:','GMP.','cuidado','verdade:','Salva'}
def ts(t):
    h=int(t//3600);m=int(t%3600//60);s=t%60;return f"{h}:{m:02d}:{s:05.2f}"
# chunks
ch=[];cur=[]
for w in W:
    cur.append(w)
    if len(cur)>=3 or w[0][-1] in ',.!?:' or w[0].endswith('...'):
        ch.append(cur);cur=[]
if cur: ch.append(cur)
ev=[]
for i,c in enumerate(ch):
    st=c[0][1]; en=(ch[i+1][0][1] if i+1<len(ch) else c[-1][2]+0.4)
    en=min(en,c[-1][2]+0.5)
    if 9.3<=st<14.4: continue
    oncut=5.0<=st<9.3
    txt=' '.join(('{\\c&H7AC2E6&}'+w[0]+'{\\c&HFFFFFF&}') if w[0] in HI else w[0] for w in c)
    ev.append(f"Dialogue: 1,{ts(st)},{ts(en)},{'CapLow' if oncut else 'Cap'},,0,0,0,,{{\\fad(40,0)}}{txt}")
hook="Dialogue: 2,0:00:00.15,0:00:03.90,Hook,,0,0,0,,{\\fad(80,120)}repara nesse detalhe do\\Nrótulo novo do ImunoFosfo"
ass=f"""[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cap,Inter Display SemiBold,74,&H00FFFFFF,&H00FFFFFF,&H00202020,&H78000000,0,0,0,0,100,100,0.5,0,1,3,3,2,80,80,600,1
Style: CapLow,Inter Display SemiBold,74,&H00FFFFFF,&H00FFFFFF,&H00202020,&H78000000,0,0,0,0,100,100,0.5,0,1,4,3,2,80,80,330,1
Style: Hook,Inter Display Medium,58,&H00203040,&H00203040,&H00F5F8FA,&H00F5F8FA,0,0,0,0,100,100,0.5,0,3,18,0,8,80,80,280,1
[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""+hook+"\n"+"\n".join(ev)+"\n"
open('host.ass','w').write(ass)
T=W[-1][2]+0.7
# video: host with punch-in zooms, cutaways overlaid
fc=("[0:v]fps=30,scale=1080:1920,setsar=1,"
    "scale=w='iw*if(between(t,14.4,18.85),1.08,1)':h='ih*if(between(t,14.4,18.85),1.08,1)':eval=frame,"
    "crop=1080:1920:(iw-1080)/2:(ih-1920)*0.35[h];"
    "[1:v]setpts=PTS-STARTPTS+5.0/TB[a];[2:v]setpts=PTS-STARTPTS+9.3/TB[b];"
    "[h][a]overlay=enable='between(t,5.0,9.3)':eof_action=pass[h1];"
    "[h1][b]overlay=enable='between(t,9.3,14.4)':eof_action=pass,ass=host.ass[v];"
    "[3:a]adelay=160|160,volume=1.0[n];[4:a]adelay=6100|6100,volume=0.25[s1];[5:a]asplit=3[w1][w2][w3];[w1]adelay=4950|4950,volume=0.18[s2];[w2]adelay=9250|9250,volume=0.15[s3];[w3]adelay=14350|14350,volume=0.12[s4];"
    "[n][s1][s2][s3][s4]amix=inputs=5:normalize=0:duration=first,loudnorm=I=-14:TP=-1.5[au]")
cmd=['ffmpeg','-v','error','-y','-i',HOST,'-i','cutA.mp4','-i','cutB.mp4','-i','narr_pr.mp3','-i','../hoje/beep.wav','-i','../hoje/whoosh.wav',
     '-filter_complex',fc,'-map','[v]','-map','[au]','-t',f'{T:.2f}','-c:v','libx264','-crf','19','-preset','medium','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-ar','44100',OUT]
subprocess.run(cmd,check=True); print(OUT)
