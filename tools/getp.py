import json,urllib.request,sys,re
from concurrent.futures import ThreadPoolExecutor as T
a=json.load(open('ref/p1.json'))
def f(k):
    u=re.sub(r'/330px-','/1920px-',a[k]['th']).split('?')[0]
    try:
        b=urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'sydney-model-research/1.0'}),timeout=40).read();open(f'ref/ph{k}.jpg','wb').write(b);return k,len(b),a[k]['by'],a[k]['page']
    except Exception as e: return k,str(e),u
with T(2) as x:
    for r in x.map(f,map(int,sys.argv[1:])): print(r)
