#!/bin/bash
# cut.sh l|t w h out
cd /tmp/claude-0/s/697196115206/scratchpad/film; k=$1; w=$2; h=$3; A=/home/user/becoming/public/audio/niels-indie-grooves.mp4
ffmpeg -v error -y -i seg/${k}A.mp4 -i seg/${k}B.mp4 -i seg/${k}black.mp4 -i seg/${k}B.mp4 -i seg/${k}white.mp4 -loop 1 -t 9 -i lab-$k.png -i $A -filter_complex "
[0:v]settb=1/24,setpts=N[a];[1:v]settb=1/24,setpts=N[b];[a][b]xfade=transition=fade:duration=0.65:offset=12.25,fps=24,format=yuv420p[m];
[2:v]fade=t=out:st=5.3:d=0.7[e1];[3:v]trim=start=17.166:end=20,setpts=PTS-STARTPTS,fade=t=in:st=0:d=0.45[r];[5:v]scale=$w:$h,format=rgba,fade=t=in:st=0.2:d=0.4:alpha=1,fade=t=out:st=1.6:d=0.3:alpha=1[lb];[r][lb]overlay=shortest=1[r2];[4:v]fade=t=out:st=5.4:d=0.6[e2];
[m][e1][r2][e2]concat=n=4:v=1:a=0,fps=24,format=yuv420p[v];
[6:a]asplit[x][y];[x]atrim=0:34.45,afade=t=out:st=33.3:d=1.1,adelay=3000:all=1,apad=whole_dur=37.45[p1];[y]atrim=26.416:34.46,asetpts=PTS-STARTPTS,afade=t=in:d=0.3,afade=t=out:st=6.8:d=1.2[p2];[p1][p2]concat=n=2:v=0:a=1[au]" -map "[v]" -map "[au]" -c:v libx264 -preset medium -crf ${5:-19} -profile:v high -c:a aac -b:a 224k -movflags +faststart "$4"
ffprobe -v error -show_entries format=duration,size:stream=codec_type,width,height,duration -of compact "$4"
