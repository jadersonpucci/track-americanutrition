import sys; sys.path.insert(0,'/tmp/claude-0/s/877610281874/scratchpad/tiktok')
from montador import build,W
D='/tmp/claude-0/s/877610281874/scratchpad/tiktok/virada/'
segs=[(D+'V1.mp4',0.3,5.04,0),(D+'V2.mp4',0,3.46,0),(D+'V1.mp4',2.8,5.04,0),(D+'V2.mp4',0.5,3.5,0),(D+'V1.mp4',4.0,5.04,2.1)]
ov=[(0,1.1,'Big','3'),(1.16,2.1,'Big','2'),(2.16,2.85,'Big','1'),
    (2.9,4.74,'Top','FELIZ 2027!'),
    (4.9,8.2,'Top','ANO NOVO,'),(5.1,8.2,'Top2','RÓTULO NOVO'),
    (13.45,16.6,'Top','QUAL SUA META'),(13.65,16.6,'Top2','PRA 2027? COMENTA!')]
sfx=[(W('tick.wav'),0.0,0.8),(W('tick.wav'),1.16,0.8),(W('tick.wav'),2.16,0.8),
     (D+'boom.wav',2.2,0.7),(D+'boom.wav',2.9,0.5),(D+'boom.wav',4.7,0.4),(W('whoosh.wav'),4.7,0.4),(W('whoosh.wav'),8.15,0.4),(W('whoosh.wav'),10.4,0.4),(W('ding.wav'),13.4,0.4)]
print(build(segs,D+'narr_virada.mp3',D+'words_virada.json',ov,sfx,D+'tiktok_virada_2027.mp4',16.6))
