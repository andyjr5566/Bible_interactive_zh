#!/bin/bash
# 從 freesound（CC0）的試聽檔剪出要用的片段
F=/c/Users/ANDYJ_~1/AppData/Local/Temp/claude/s/142175313072/scratchpad/fs; O=../web/public/audio; c(){ ffmpeg -hide_banner -loglevel error -y "$@"; }
c -i $F/RP1312_sounds_350616.mp3 -af "silenceremove=1:0:-45dB,atrim=0:1.8,afade=t=out:st=1.0:d=0.8,loudnorm=I=-20:TP=-3,aresample=44100" -ac 1 -b:a 80k $O/bell.mp3
c -ss 6 -t 1.3 -i $F/RutgerMuller_sounds_103993.mp3 -af "afade=t=in:d=0.06,afade=t=out:st=0.8:d=0.5,loudnorm=I=-24:TP=-3" -ac 1 -b:a 64k $O/cloth.mp3
c -ss 20 -t 14 -i $F/Sadiquecat_sounds_800660.mp3 -af "afade=t=in:d=0.5,afade=t=out:st=13:d=1,loudnorm=I=-26:TP=-4" -ac 1 -b:a 56k $O/fire.mp3
c -i $F/CHallSmith_sounds_870773.mp3 -af "atrim=0:1.2,highpass=f=500,afade=t=out:st=0.35:d=0.8,loudnorm=I=-24:TP=-4" -ac 1 -b:a 64k $O/hammer.mp3
ls -la $O
# 腳步：赤腳，取兩個不同的腳步
c -ss 20.32 -t 0.32 -i $F/ThabzMalik_sounds_767052.mp3 -af "highpass=f=60,afade=t=in:d=0.02,afade=t=out:st=0.18:d=0.14,volume=8dB,alimiter=limit=0.7" -ac 1 -ar 44100 -b:a 64k $O/step.mp3
c -ss 1.3 -t 1.4 -i $F/snapcam_sounds_582994.mp3 -af "afade=t=in:d=0.02,afade=t=out:st=0.9:d=0.5,loudnorm=I=-24:TP=-4" -ac 1 -ar 44100 -b:a 64k $O/loom.mp3
ls -la $O
