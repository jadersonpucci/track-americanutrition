import sys; sys.path.insert(0,'/tmp/claude-0/s/877610281874/scratchpad/tiktok')
from montador import build,W
D='/tmp/claude-0/s/877610281874/scratchpad/tiktok/semana/'
segs=[(D+'R1.mp4',0.2,3.7,0),(D+'R2.mp4',0.3,3.4,0),(D+'R3.mp4',0,3.5,0),(D+'R4.mp4',0.5,4.4,0),(D+'R3.mp4',3.5,5.0,2.1)]
ov=[(0,3.4,'Top','POV:'),(0.2,3.4,'Top2','VOCÊ PAROU DE ESQUECER\\NOS SUPLEMENTOS'),
    (14.0,17.6,'Top','E VOCÊ?'),(14.2,17.6,'Top2','COMENTA SEU\\N1º HÁBITO DO DIA')]
sfx=[(W('whoosh.wav'),3.45,0.5),(W('whoosh.wav'),6.55,0.5),(W('tick.wav'),6.8,0.6),(W('tick.wav'),7.44,0.6),(W('tick.wav'),8.84,0.6),(W('whoosh.wav'),10.05,0.5),(W('ding.wav'),13.95,0.4)]
print(build(segs,D+'narr_rotina.mp3',D+'words_rotina.json',ov,sfx,D+'tiktok_18-12_rotina.mp4',17.6))
