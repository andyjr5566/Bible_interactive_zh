export FAST=; O=../raw
for k in "$@"; do bash go.sh $k; cp $O/sheet.png $O/s_$k.png; done
