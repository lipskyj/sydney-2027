import numpy as np,json
from scipy.optimize import least_squares
pl=lambda x,y:((x-700)/8,(780-y)/8)
P=dict(W3=(556,188),W2=(549,381),W1=(543,523),WS=(531,871),W4=(521,1180),E3=(1087,380),E2=(1025,517),E1=(977,620),ES=(860,878),E4=(764,1090),R1=(359,1081),RS=(330,1203),R2=(280,1412),
 fW3=(355,345),fW2=(325,498),fW1=(337,660),fW4=(402,1060),fR1=(254,1150),fR2=(200,1250),gW2=(765,513),gW3=(747,362))
P={k:pl(*v) for k,v in P.items()};N=list(P);H0=dict(W3=38,W2=48,W1=63,WS=32,W4=38,E3=32,E2=42,E1=53,ES=28,E4=32,R1=27,RS=24,R2=27)
obs={14:((330,320),1500/1230,(1920,1280),dict(W3=(57,252),W2=(274,172),W1=(427,53),WS=(790,354),W4=(1075,313),fW3=(297,458),fW2=(480,508),fW1=(665,535),fW4=(1012,532),R1=(1071,410),RS=(1210,444),R2=(1435,415),fR1=(1195,530),fR2=(1325,553))),
15:((500,250),1500/1060,(1920,1080),dict(W1=(652,150),W2=(540,273),W3=(372,352),WS=(918,474),W4=(1080,462),E1=(333,270),E2=(218,381),E3=(54,457),R1=(1175,561),RS=(1273,598),R2=(1423,572),fW2=(855,655),fW1=(940,685),fW4=(1108,685),fR1=(1318,678),fR2=(1415,707))),
16:((530,380),1500/890,(1920,1280),dict(E1=(371,53),E2=(436,182),E3=(543,252),W1=(892,102),W2=(1055,226),W3=(1315,298)))}
E1hyp=[('E1',(377,169))]
def proj(c,q):
    x,y,z,yaw,pit,rol,f=c;f*=1000
    F=np.array([np.sin(yaw)*np.cos(pit),np.cos(yaw)*np.cos(pit),np.sin(pit)]);R=np.array([np.cos(yaw),-np.sin(yaw),0]);U=np.cross(R,F)
    d=np.array(q)-[x,y,z];a,b,w=d@R,d@U,d@F;w=max(w,1)
    cr,sr=np.cos(rol),np.sin(rol);return (a*cr+b*sr)/w*f,-( -a*sr+b*cr)/w*f
ks=[14,15,16];cams0={14:(-350,140,8,2.0,.045,0,2.5),15:(-247,337,8,2.5,.07,0,2.6),16:(150,230,5,3.8,.03,0,1.8)}
names=[n for n in N if any(n in obs[k][3] for k in ks)]
obs[14][3]['E1']=(377,169)
def un(v): return {k:v[i*7:i*7+7] for i,k in enumerate(ks)},dict(zip(names,v[21:21+len(names)]))
def res(v,full=False):
    c,h=un(v);r=[];lab=[]
    for k in ks:
        o,s,(W,Hh),pts=obs[k]
        for n,(X,Y) in pts.items():
            u,w=o[0]+X/s-W/2,o[1]+Y/s-Hh/2;a,b=proj(c[k],(*P[n],h[n]));r+=[a-u,b-w];lab.append((k,n,a-u,b-w))
        r+=[(c[k][5])*300]
    r+=[(h['W1']-67)*20]+[(h['fW1']-h['fW4'])*1,(h['fW1']-h['fR1'])*1]
    return lab if full else np.array(r)
best=None
for sd in map(int,__import__('sys').argv[1:]):
    rg=np.random.default_rng(sd);v0=np.concatenate([np.array(cams0[k])+rg.normal(0,1,7)*[60,60,2,.12,.02,0,.5]*(sd>0) for k in ks]+[[H0.get(n,16) for n in names]])
    s=least_squares(res,v0,loss='soft_l1',f_scale=4,x_scale='jac',max_nfev=80)
    if best is None or s.cost<best.cost: best=s
    print(sd,round(s.cost,1),end=' | ')
c,h=un(best.x);print()
for k in ks: print(k,'cam E %.0f N %.0f up %.1f yaw %.1f pitch %.2f roll %.2f f %.0f'%(*c[k][:3],*np.degrees(c[k][3:6]),c[k][6]*1000))
for k,v in h.items(): print(k,round(float(v),1),end='  ')
print();L=res(best.x,True);print('rms px',round(float(np.sqrt(np.mean([a*a+b*b for _,_,a,b in L]))),1))
for l in L:
    if abs(l[2])+abs(l[3])>7: print(l[0],l[1],round(l[2],1),round(l[3],1))
json.dump(dict(cams={str(k):list(map(float,c[k])) for k in ks},h={k:float(v) for k,v in h.items()},P=P),open(f'out/solve_{sd}.json','w'))
