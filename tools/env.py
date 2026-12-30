import json,math
from shapely.geometry import LineString,Polygon,box,Point
from shapely.ops import polygonize,unary_union,linemerge
LAT,LON=-33.8570,151.2152;kx=111320*math.cos(math.radians(LAT));ky=110922
P=lambda g:((g['lon']-LON)*kx,(g['lat']-LAT)*ky)
co=[LineString([P(g) for g in e['geometry']]) for e in json.load(open('ref/coast.json',encoding='utf-8'))['elements']]
B=box(-1650,-1900,1500,1700)
polys=list(polygonize(unary_union(co+[B.boundary]).intersection(B)))
L=unary_union(co)
land=[]
BAYS=[(500,100),(-200,300),(-200,-60),(780,-700),(583,1560)] # points known to be water: harbour, Sydney Cove, Woolloomooloo Bay, Neutral Bay
for p in polys:
    if p.area<300: continue
    # land lies on the left of each coastline way
    q=p.representative_point();best=None;score=0
    for w in co:
        c=list(w.coords)
        for a,b in zip(c,c[1:]):
            m=((a[0]+b[0])/2,(a[1]+b[1])/2);l=math.hypot(b[0]-a[0],b[1]-a[1])
            if l<1: continue
            n=(-(b[1]-a[1])/l*.4,(b[0]-a[0])/l*.4)
            if p.contains(Point(m[0]+n[0],m[1]+n[1])): score+=l
            elif p.contains(Point(m[0]-n[0],m[1]-n[1])): score-=l
    wat=any(p.contains(Point(q)) for q in BAYS);score=-1 if wat else 1;print(round(p.area),[round(x) for x in p.bounds],'water' if wat else 'land')
    if score>0: land.append([[round(x,1),round(y,1)] for x,y in p.simplify(1.0).exterior.coords[:-1]])
bl=[]
for e in json.load(open('ref/city2.json',encoding='utf-8'))['elements']:
    t=e['tags']
    try: H=float(t['height'].split()[0]) if 'height' in t else float(t['building:levels'].split(';')[0])*3.6
    except: continue
    q=Polygon([P(g) for g in e['geometry']]) if len(e['geometry'])>3 else None
    if q is None or not q.is_valid or q.area<120 or H<9: continue
    x,y=q.centroid.x,q.centroid.y
    if abs(x)<140 and y>-150: continue
    s=q.simplify(2.5);
    if s.geom_type!='Polygon': continue
    bl.append([round(H)]+[round(v) for c in s.exterior.coords[:-1] for v in c])
bl.sort(key=lambda b:-b[0]);print('opera on land:',any(Polygon(l).contains(Point(0,0)) for l in land));print(len(bl),'buildings; tallest',[b[:3] for b in bl[:6]])
op=json.load(open('out/opera_m.json'))
bridge=[(e['id'],e['tags'].get('name'),[tuple(round(v) for v in P(g)) for g in e['geometry']]) for e in json.load(open('ref/shore.json',encoding='utf-8'))['elements'] if e['id'] in(1218228841,1218228842,171978153)]
for b in bridge: print(b)
# podium outline from relation 9596872
from shapely.geometry import MultiLineString
m=linemerge([LineString(r) for r in op['9596872']]);pod=[p for p in polygonize(m)] ;print('podium',[round(p.area) for p in pod],[round(v) for v in pod[0].bounds])
json.dump(dict(land=land,bld=bl,pod=[[round(x,1),round(y,1)] for x,y in pod[0].exterior.coords[:-1]],canW=op['690624100'][0],canE=op['690624152'][0]),open('out/env.json','w'),separators=(',',':'))
