import json,math
from PIL import Image,ImageDraw
LAT,LON=-33.8570,151.2152
kx=111320*math.cos(math.radians(LAT)); ky=110922
P=lambda g:((g['lon']-LON)*kx,(g['lat']-LAT)*ky)
d=json.load(open('ref/opera.json',encoding='utf-8'))['elements']
S=8;W=1400;H=1560
im=Image.new('RGB',(W,H),'white');dr=ImageDraw.Draw(im)
T=lambda p:(W/2+p[0]*S,H/2-p[1]*S)
out={}
cols=['red','blue','green','purple','orange','brown','teal','magenta','navy','olive','black']
n=0
for e in d:
    rings=[e['geometry']] if e['type']=='way' else [m['geometry'] for m in e['members'] if 'geometry' in m]
    c=cols[n%len(cols)];n+=1
    pts=[]
    for r in rings:
        q=[P(g) for g in r]; pts.append([(round(a,2),round(b,2)) for a,b in q]); dr.line([T(p) for p in q],fill=c,width=2)
    a=[p for r in pts for p in r]; cx=sum(p[0] for p in a)/len(a);cy=sum(p[1] for p in a)/len(a)
    xs=[p[0] for p in a];ys=[p[1] for p in a]
    out[e['id']]=pts
    dr.text(T((cx,cy)),str(e['id'])[-5:],fill=c)
    0 and print(e['id'],e['tags'].get('building:part') or e['tags'].get('building'),'c',round(cx),round(cy),'size',round(max(xs)-min(xs)),round(max(ys)-min(ys)),'rings',[len(r) for r in pts])
json.dump(out,open('out/opera_m.json','w'));im.save('out/plan.png')
