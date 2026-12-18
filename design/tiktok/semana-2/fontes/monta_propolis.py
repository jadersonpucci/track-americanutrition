import sys; sys.path.insert(0,'/tmp/claude-0/s/877610281874/scratchpad/tiktok')
from montador import build,W
D='/tmp/claude-0/s/877610281874/scratchpad/tiktok/semana/'
segs=[(D+'P1.mp4',0,5.0,0),(D+'P2.mp4',0,5.0,0),(D+'P3.mp4',0,5.0,2.2)]
ov=[(0,2.9,'Top','VOCÊ SABIA?'),(0.2,2.9,'Top2','A PRÓPOLIS VERDE\\NÉ BRASILEIRA'),
    (4.5,7.3,'Top2','ALECRIM-DO-CAMPO'),
    (15.3,17.2,'Top','SALVA'),(15.5,17.2,'Top2','E MANDA PRA ALGUÉM')]
sfx=[(W('whoosh.wav'),4.95,0.5),(W('whoosh.wav'),9.95,0.5),(W('ding.wav'),11.45,0.4),
     (W('tick.wav'),13.36,0.6),(W('tick.wav'),13.92,0.6),(W('tick.wav'),14.4,0.6)]
print(build(segs,D+'narr_propolis.mp3',D+'words_propolis.json',ov,sfx,D+'tiktok_19-12_propolis.mp4',17.2))
