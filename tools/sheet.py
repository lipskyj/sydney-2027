import sys
from PIL import Image
f=sys.argv[1:];I=[Image.open(f'out/{n}.jpg') for n in f];S=Image.new('RGB',(max(i.width for i in I),sum(i.height for i in I)));y=0
for i in I: S.paste(i,(0,y));y+=i.height
S.save('out/s.jpg',quality=85)
