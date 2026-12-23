#!/bin/bash
# go.sh 名字… ：做木偶並拍三面（同時跑）。FAST=fast 先看大概
B="/c/Program Files/Blender Foundation/Blender 5.2/blender.exe"; O=../raw
for k in "$@"; do ( "$B" -b --factory-startup -P puppet.py -- $k $FAST > $O/$k.log 2>&1; grep -aE "^TUNIC|^COAT|^PART|^DONE|^NO|Error|File .*puppet" $O/$k.log; "$B" -b $O/$k.blend -P view.py -- "$(cygpath -m "$PWD/$O/$k.png")" $VW > $O/$k.v.log 2>&1 ) & done; wait
python -X utf8 ../../../../../../tools/contact-sheet.py $O/sheet.png 3 460 $(for k in "$@"; do echo $O/${k}_0.png $O/${k}_1.png $O/${k}_2.png; done)
