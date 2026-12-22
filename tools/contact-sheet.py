"""把多張截圖拼成一張總覽：python -X utf8 tools/contact-sheet.py <輸出.png> <每列幾張> <每張寬> <圖檔…>"""
import sys
from PIL import Image
out,cols,width,*files=sys.argv[1:]
cols=int(cols);width=int(width)
ims=[Image.open(f).convert('RGB') for f in files]
ims=[i.resize((width,round(i.height*width/i.width)),Image.LANCZOS) for i in ims]
h=max(i.height for i in ims);rows=-(-len(ims)//cols)
o=Image.new('RGB',(cols*(width+8),rows*(h+8)),(90,90,90))
for k,i in enumerate(ims): o.paste(i,((k%cols)*(width+8),(k//cols)*(h+8)))
o.save(out)
