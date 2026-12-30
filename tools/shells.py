# every sail = two mirrored pieces of a sphere R=75 m. Inputs: plan (OSM) + heights solved from photos. One free angle per sail (turn of the sphere about the line foot-tip), fitted to ridge pixels or fixed by the saddle.
import json,numpy as np
from scipy.optimize import minimize_scalar,brentq
from PIL import Image,ImageDraw
import sys; sys.argv=['x']; exec(open('tools/solve.py').read().split('best=None')[0])
sv=json.load(open('out/solve_0.json'));cam={int(k):v for k,v in sv['cams'].items()};h=sv['h'];R=75.0
h['ES']=12+.865*(h['WS']-12);h['E4']=12+.865*(h['W4']-12)
AX=dict(W=(pl(521,1180),pl(556,188)),E=(pl(764,1090),pl(1087,380)),R=(pl(280,1412),pl(359,1081)))
def axis(b): a,c=map(np.array,AX[b]);d=(c-a)/np.linalg.norm(c-a);return a,d,np.array([d[1],-d[0]])  # n -> east/right
# local coords: u along axis (north +), v to the side (west +), z up
def loc(b,p): a,d,n=axis(b);q=np.array(p)-a;return float(q@d),float(-(q@n))
def wor(b,u,v): a,d,n=axis(b);return a+d*u-n*v
F=dict(W3=(pl(355,335),pl(745,350)),W2=(pl(326,494),pl(763,507)),W1=(pl(337,660),pl(738,680)),W4=(pl(402,1060),pl(644,1068)),E3=(pl(897,430),pl(1177,555)),E2=(pl(832,535),pl(1145,668)),E1=(pl(794,656),pl(1076,782)),E4=(pl(720,972),pl(882,1046)),R1=(pl(254,1146),pl(423,1178)),R2=(pl(201,1250),pl(420,1295)))
FH=dict(W3=h['fW3'],W2=h['fW2'],W1=h['fW1'],W4=h['fW4'],E3=18.6,E2=14.4,E1=12.1,E4=12.8,R1=h['fR1'],R2=h['fR2'])
BACK=dict(W3=pl(545,412),W2=pl(543,577),W1=pl(531,871),W4=pl(531,871),E3=pl(1012,538),E2=pl(968,640),E1=pl(860,878),E4=pl(860,878),R1=pl(330,1203),R2=pl(330,1203))
SAD=dict(W1='WS',W4='WS',E1='ES',E4='ES',R1='RS',R2='RS')
s14,o14=1500/1230,(330,320);s15,o15=1500/1060,(500,250)
RP=dict(W1=(14,[(520,90),(620,150),(700,230),(760,310)]),W2=(14,[(350,183),(420,210),(480,238)]),W3=(14,[(120,250),(220,263),(310,285)]),W4=(14,[(850,318),(920,298),(1000,299)]),R1=(14,[(1130,425),(1180,437)]),R2=(14,[(1260,422),(1340,411)]),E1=(15,[(380,300),(430,330),(480,360)]),E2=(15,[(250,398),(310,425)]),E3=(15,[(130,457),(200,470),(240,485)]))
def pix(k,q): a,b=proj(cam[k],q);W,H=obs[k][2];return a+W/2,b+H/2
def disp(k,q): x,y=pix(k,q);o,s=obs[k][0],obs[k][1];return (x-o[0])*s,(y-o[1])*s
class Sh:
    def __init__(s,n,phi=None):
        s.n=n;b=s.b=n[0];s.T=np.array([loc(b,P[n])[0],0,h[n]]);(uw,vw),(ue,ve)=loc(b,F[n][0]),loc(b,F[n][1])
        s.P=np.array([(uw+ue)/2,(vw-ve)/2,FH[n]]);s.ub=loc(b,BACK[n])[0];s.set(phi or 0)
    def set(s,phi):  # centre of the sphere for the west half (v>0): on the circle around PT
        m=(s.P+s.T)/2;d=s.T-s.P;L=np.linalg.norm(d);d/=L;r=np.sqrt(R*R-L*L/4)
        e=np.cross(d,[0,0,1.]);e/=np.linalg.norm(e);f=np.cross(d,e);s.phi=phi;s.C=m+r*(e*np.cos(phi)+f*np.sin(phi))
    def ridge(s,u): # height of the sphere in the symmetry plane v=0
        q=R*R-s.C[1]**2-(u-s.C[0])**2;return s.C[2]+np.sqrt(q) if q>0 else np.nan
    def fit(s):
        g=np.linspace(-np.pi,np.pi,1441);best=(1e9,0)
        for p in g:
            s.set(p)
            if s.C[2]>s.P[2]+15 : continue
            if np.isnan(s.ridge(s.ub)) or np.isnan(s.ridge(s.T[0])) or abs(s.ridge(s.T[0])-s.T[2])>.5 or s.C[1]>0: continue
            c=0
            if s.n in SAD: c+=((s.ridge(s.ub)-h[SAD[s.n]])/1.0)**2
            if s.n in RP:
                k,pts=RP[s.n];cu=np.array([disp(k,(*wor(s.b,u,0),s.ridge(u))) for u in np.linspace(s.ub,s.T[0],40)])
                c+=np.mean([np.min(np.hypot(*(cu-np.array(q)).T))**2 for q in pts])/16
            if c<best[0]: best=(c,p)
        s.set(best[1]);s.err=best[0];return s
    def rib(s,t,m=16): # great circle from the foot to the ridge at t (0 back, 1 tip)
        u=s.ub+(s.T[0]-s.ub)*t;Q=np.array([u,0,s.ridge(u)]);a=(s.P-s.C)/R;b=(Q-s.C)/R;w=np.arccos(np.clip(a@b,-1,1));return [s.C+R*(np.sin((1-x)*w)*a+np.sin(x*w)*b)/np.sin(w) for x in np.linspace(0,1,m)]
S={n:Sh(n).fit() for n in F}
out={}
for n,s in S.items():
    a,d,_=axis(s.b);out[n]=dict(b=s.b,P=s.P.tolist(),T=s.T.tolist(),C=s.C.tolist(),ub=s.ub,zb=float(s.ridge(s.ub)))
    print(n,'cost %.2f'%s.err,'tip',round(s.T[2],1),'back',round(float(s.ridge(s.ub)),1),'foot',np.round(s.P,1),'C',np.round(s.C,1))
json.dump(dict(R=R,axes={b:dict(o=[float(x) for x in AX[b][0]],d=axis(b)[1].tolist()) for b in AX},shells=out,h=h),open('out/shells.json','w'))
for k in (14,15,16):
    im=Image.open(f'ref/ph{k}.jpg').convert('RGB');d=ImageDraw.Draw(im)
    for n,s in S.items():
        for sg in (1,-1):
            for t in (0,.5,1):
                L=[pix(k,(*wor(s.b,q[0],q[1]*sg),q[2])) for q in s.rib(t)];d.line(L,fill=(255,0,60) if sg==1 else (0,120,255),width=2)
        d.line([pix(k,(*wor(s.b,u,0),s.ridge(u))) for u in np.linspace(s.ub,s.T[0],30)],fill=(0,170,0),width=3)
    o=obs[k][0];im.crop((o[0]-20,o[1]-20,o[0]+1240,o[1]+560)).save(f'out/ov{k}.png')
