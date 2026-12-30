import json,numpy as np
from shapely.geometry import Polygon,box
from shapely import affinity
sh=json.load(open('out/shells.json'));ev=json.load(open('out/env.json'));pod=Polygon(ev['pod']).buffer(0)
pl=lambda x,y:((x-700)/8,(780-y)/8)
def strip(b,u0,u1,v0=-200,v1=200):
    o,d=np.array(sh['axes'][b]['o']),np.array(sh['axes'][b]['d']);n=np.array([d[1],-d[0]])
    return Polygon([tuple(o+d*u-n*v) for u,v in((u0,v0),(u1,v0),(u1,v1),(u0,v1))])
def loc(b,p):
    o,d=np.array(sh['axes'][b]['o']),np.array(sh['axes'][b]['d']);n=np.array([d[1],-d[0]]);q=np.array(p)-o;return [round(float(q@d),2),round(float(-(q@n)),2)]
out=[]
def add(g,y0,y1,k=0):
    for p in getattr(g,'geoms',[g]):
        if p.geom_type=='Polygon' and p.area>1: out.append(dict(p=[[round(x,2),round(y,2)] for x,y in p.exterior.coords[:-1]],a=y0,b=round(y1,2),k=k))
# split between the two halls: a line from the gap at the north to the south
Wside=Polygon([(-200,-200),(-4,-200),(-4,-20),(8,40),(12.5,37),(14,120),(-200,120)]);Eside=Polygon([(200,-200),(-4,-200),(-4,-20),(8,40),(12.5,37),(14,120),(200,120)])
top=dict(W=([0,62,85,103,110,111,200],[11.8,11.8,14.4,19.5,19.5,17.2,17.2]),E=([0,49,67,81,87,88,200],[11.8,11.8,14.1,18.3,18.3,16,16]))
# south stairs: 24 m deep, following the south edge
sd=np.array([12.3+71.4,-103.2+83.4]);sd/=np.linalg.norm(sd);sn=np.array([-sd[1],sd[0]]);s0=np.array([-71.4,-83.4])
def south(a,b): return Polygon([tuple(s0+sd*x+sn*y) for x,y in((-200,a),(200,a),(200,b),(-200,b))])
body=pod.difference(south(-50,24))
for i in range(12): add(pod.intersection(south(i*2 if i else -40,i*2+2)),0,3.6+(i+1)*8.2/12)
for b,side in(('W',Wside),('E',Eside)):
    g=body.intersection(side);s0u={'W':62,'E':49}[b]
    add(g.intersection(strip(b,-200,s0u)),0,11.8)
    u=s0u;n1={'W':111,'E':88}[b]
    while u<n1: add(g.intersection(strip(b,u,min(u+2,n1))),0,float(np.interp(u+1,*top[b])));u+=2
    add(g.intersection(strip(b,n1,200)),0,top[b][1][-1],1)
M=dict(W=[pl(363,867),pl(700,877)],E=[pl(745,832),pl(972,935)]);side={}
for b in 'WE':
    a,c=loc(b,M[b][0]),loc(b,M[b][1]);side[b]=[(a[0]+c[0])/2,(a[1]-c[1])/2,14.2]
low=dict(W2=('W',pl(347,632),pl(731,641),13.2),W3=('W',pl(340,447),pl(753,461),15.4),E2=('E',pl(808,633),pl(1081,757),13),E3=('E',pl(857,500),pl(1149,632),15))
lo={}
for k,(b,a,c,z) in low.items(): a,c=loc(b,a),loc(b,c);lo[k]=[(a[0]+c[0])/2,(a[1]-c[1])/2,z]
sv=json.load(open('out/solve_0.json'))
D=dict(sh=sh,pod=out,side=side,low=lo,land=ev['land'],bld=ev['bld'],canW=ev['canW'],canE=ev['canE'],cams=sv['cams'])
open('site/data.js','w').write('window.DATA='+json.dumps(D,separators=(',',':')))
print(len(out),side,lo)
