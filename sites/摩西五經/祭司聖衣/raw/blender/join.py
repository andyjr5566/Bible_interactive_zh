import sys
from PIL import Image
out,*n=sys.argv[1:]; a=[Image.open(x) for x in n]; w=sum(i.width for i in a); o=Image.new('RGB',(w,max(i.height for i in a)),(236,230,218)); x=0
for i in a: o.paste(i,(x,0),i if i.mode=='RGBA' else None); x+=i.width
o.save(out)
