import sys; sys.path.insert(0,'/tmp/claude-0/s/877610281874/scratchpad/tiktok')
from montador import build,W
D='/tmp/claude-0/s/877610281874/scratchpad/tiktok/omega/'
segs=[(D+'K1.mp4',0,3.4,0),(D+'K2.mp4',0,5.2,0),(D+'K3.mp4',0,5.9,0)]
ov=[(0,3.3,'Top','VOCÊ SABIA?'),(0.2,3.3,'Top2','DE ONDE VEM\\NO ÔMEGA 3?'),
    (5.7,8.6,'Top2','ANCHOVA · SARDINHA\\NCAVALA · ARENQUE'),
    (12.3,14.5,'Top','SALVA'),(12.5,14.5,'Top2','E MANDA PRA ALGUÉM')]
sfx=[(W('whoosh.wav'),3.35,0.5),(W('whoosh.wav'),8.55,0.5),(W('ding.wav'),5.7,0.35),
     (W('tick.wav'),6.28,0.5),(W('tick.wav'),7.15,0.5),(W('tick.wav'),7.92,0.5)]
print(build(segs,D+'narr_omega.mp3',D+'words_omega.json',ov,sfx,D+'tiktok_22-12_omega.mp4',14.5))
