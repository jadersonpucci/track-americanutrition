import json,sys
def ts(t):
    h=int(t//3600); m=int(t%3600//60); s=t%60
    return f"{h}:{m:02d}:{s:05.2f}"
def ass(words,out,offset=0.0,maxw=3):
    hdr="""[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cap,Inter Display Black,76,&H00FFFFFF,&H00FFFFFF,&H38000000,&H38000000,-1,0,0,0,100,100,0,0,3,16,0,2,90,90,520,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    m=[]
    for w in words:
        if m and m[-1]['text']=='QR' and w['text'].startswith('code'):
            m[-1]=dict(text='QR '+w['text'],start=m[-1]['start'],end=w['end'])
        else: m.append(dict(w))
    words=m
    lines=[];chunk=[]
    for w in words:
        chunk.append(w)
        end_sentence=w['text'][-1] in '.?!:,'
        if len(chunk)>=maxw or end_sentence:
            lines.append(chunk);chunk=[]
    if chunk: lines.append(chunk)
    ev=[]
    for i,c in enumerate(lines):
        st=c[0]['start']+offset
        en=(lines[i+1][0]['start']+offset) if i+1<len(lines) else c[-1]['end']+offset+0.4
        txt=' '.join(x['text'] for x in c).upper().replace('...','…')
        ev.append(f"Dialogue: 0,{ts(st)},{ts(en)},Cap,,0,0,0,,{{\\fad(60,0)}}{txt}")
    open(out,'w').write(hdr+'\n'.join(ev)+'\n')
if __name__=='__main__':
    ass(json.load(open(sys.argv[1])),sys.argv[2],float(sys.argv[3]) if len(sys.argv)>3 else 0)
