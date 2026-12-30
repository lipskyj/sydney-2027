import urllib.request,urllib.parse,json,sys
from concurrent.futures import ThreadPoolExecutor as T
def q(s):
    u='https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode(dict(action='query',generator='search',gsrsearch=s+' filetype:bitmap',gsrnamespace=6,gsrlimit=6,prop='imageinfo',iiprop='url|size|extmetadata',iiurlwidth=1280,format='json'))
    j=json.load(urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'research-client/1.0'}),timeout=25))
    r=[]
    if 'query' not in j: print(str(j)[:300])
    for p in j.get('query',{}).get('pages',{}).values():
        i=p['imageinfo'][0];m=i['extmetadata'];r.append((p['title'],i['width'],i['height'],m.get('LicenseShortName',{}).get('value'),i['thumburl'],i['descriptionurl']))
    return s,r
Q=['Sydney Opera House aerial view','Sydney Opera House from Mrs Macquaries Chair','Sydney Opera House side elevation east','Sydney Opera House night Harbour Bridge','Sydney Opera House north from harbour ferry','Sydney Opera House west from Circular Quay']
seen=[];
with T(2) as ex:
    for s,r in ex.map(q,Q):
        print('##',s)
        for x in r: seen.append(x);print(len(seen)-1,x[0][5:80],x[1],x[2],x[3])
json.dump(seen,open('ref/photos.json','w'))
