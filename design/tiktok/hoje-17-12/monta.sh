#!/bin/bash
set -e
cd /tmp/claude-0/s/877610281874/scratchpad/tiktok
seg(){ echo "[$1:v]trim=$2:$3,setpts=PTS-STARTPTS,fps=30,scale=1080:1920:flags=lanczos,setsar=1$4[$5]"; }
PUNCH=",zoompan=z='if(lte(on,1),1.12,max(1.0,zoom-0.012))':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=1080x1920:fps=30"
ffmpeg -v error -y -i hoje/gancho.mp4 -i v403.mp4 -i v404.mp4 -i hoje/lote_zoom.mp4 -i v401.mp4 \
 -i hoje/narr.mp3 -i hoje/whoosh.wav -i hoje/beep.wav -i hoje/ding.wav -i hoje/tick.wav -filter_complex "\
$(seg 0 0 2.3 '' s0);$(seg 1 1.0 2.7 "$PUNCH" s1);$(seg 2 0.6 4.9 '' s2);$(seg 3 0 4.9 '' s3);$(seg 4 1.5 6.3 '' s4);\
[s0][s1][s2][s3][s4]concat=n=5:v=1:a=0,subtitles=hoje/leg.ass[v];\
[6]asplit=5[w1][w2][w3][w4][w5];[9]asplit=4[t1][t2][t3][t4];\
[w1]adelay=0|0[aw1];[w2]adelay=2250|2250[aw2];[w3]adelay=3950|3950[aw3];[w4]adelay=8200|8200[aw4];[w5]adelay=13150|13150[aw5];\
[7]adelay=7400|7400[ab];[8]adelay=8420|8420[ad];\
[t1]adelay=9200|9200[at1];[t2]adelay=10000|10000[at2];[t3]adelay=10720|10720[at3];[t4]adelay=11360|11360[at4];\
[aw1][aw2][aw3][aw4][aw5][ab][ad][at1][at2][at3][at4]amix=inputs=11:normalize=0,volume=0.55[sfx];\
[5]volume=1.15[nar];[nar][sfx]amix=inputs=2:normalize=0:duration=longest,apad,atrim=0:18,aformat=channel_layouts=stereo,alimiter=limit=0.95[a]" \
 -map "[v]" -map "[a]" -t 18 -c:v libx264 -profile:v high -pix_fmt yuv420p -crf 19 -preset medium -c:a aac -b:a 192k -movflags +faststart hoje/tiktok_hoje_qr_viral.mp4
echo done
