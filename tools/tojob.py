import re,json,numpy as np
s=open('tools/solve.py').read(); i=s.index('pl=lambda'); j=s.index('E1hyp'); ns={'np':np}; exec(s[i:j],ns); obs=ns['obs']; obs[14][3]['E1']=(377,169)
fr={14:([-350,140,8],2.0,2500),15:([-247,337,8],2.5,2600),16:([150,230,5],3.8,1800)}
ph=[]
for k,(o,sc,wh,pts) in obs.items():
    a,yaw,f=fr[k]; ph.append(dict(name=str(k),size=list(wh),**{'from':a},look=[a[0]+300*np.sin(yaw),a[1]+300*np.cos(yaw),25],f=f,pts={n:[round(o[0]+x/sc,1),round(o[1]+y/sc,1)] for n,(x,y) in pts.items()}))
json.dump(dict(plan={k:[round(q,2) for q in v] for k,v in ns['P'].items()},heights={k:v for k,v in ns['H0'].items()},anchor={'W1':67.0},same=[['fW1','fW4'],['fW1','fR1']],photos=ph),open('out/job.json','w'),indent=1)
