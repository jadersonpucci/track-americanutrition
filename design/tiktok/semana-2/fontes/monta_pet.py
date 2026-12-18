import sys; sys.path.insert(0,'/tmp/claude-0/s/877610281874/scratchpad/tiktok')
from montador import build,W
D='/tmp/claude-0/s/877610281874/scratchpad/tiktok/semana/'
segs=[(D+'D1.mp4',0,4.1,0),(D+'D2.mp4',0,5.0,0),(D+'D3.mp4',0.3,4.8,0)]
ov=[(0,2.2,'Top2','ELE CUIDA DE VOCÊ\\NO ANO INTEIRO...'),(2.2,4.1,'Top','AGORA É SUA VEZ'),
    (10.2,13.6,'Top','MARCA O DONO\\NDE UM PET ASSIM')]
sfx=[(W('whoosh.wav'),4.05,0.5),(W('ding.wav'),4.16,0.4),(W('tick.wav'),5.2,0.5),(W('tick.wav'),5.7,0.5),(W('whoosh.wav'),9.05,0.5)]
print(build(segs,D+'narr_pet.mp3',D+'words_pet.json',ov,sfx,D+'tiktok_20-12_pet.mp4',13.6,cap_margin=1150))
