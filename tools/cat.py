import urllib.request,urllib.parse,json,time,io,re,sys
from PIL import Image,ImageDraw
H={'User-Agent':'sydney-model-research/1.0'}
def get(u):
    return urllib.request.urlopen(urllib.request.Request(u,headers=H),timeout=20).read()
cats=sys.argv[2:];all=[];t0=time.time()
for c in cats:
    u='https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode(dict(action='query',generator='categorymembers',gcmtitle='Category:'+c,gcmtype='file',gcmlimit=14,prop='imageinfo',iiprop='url|size|extmetadata',iiurlwidth=330,format='json'))
    try: j=json.loads(get(u))
    except Exception as e: print(c,e);continue
    for p in j.get('query',{}).get('pages',{}).values():
        i=p['imageinfo'][0]
        if i['width']<1500: continue
        all.append(dict(t=p['title'],w=i['width'],h=i['height'],lic=i['extmetadata'].get('LicenseShortName',{}).get('value'),by=re.sub('<[^>]*>','',i['extmetadata'].get('Artist',{}).get('value',''))[:60],th=i.get('thumburl'),url=i['url'],page=i['descriptionurl'],c=c))
    time.sleep(.6)
tiles=[]
for k,a in enumerate(all[:36]):
    if time.time()-t0>50: break
    try: im=Image.open(io.BytesIO(get(a['th']))).convert('RGB');im.thumbnail((270,200));tiles.append((k,im))
    except Exception as e: print(k,e)
    time.sleep(.15)
S=Image.new('RGB',(6*274,((len(tiles)+5)//6)*204));d=ImageDraw.Draw(S)
for n,(k,im) in enumerate(tiles): x,y=n%6*274,n//6*204;S.paste(im,(x,y));d.rectangle([x,y,x+24,y+14],fill='black');d.text((x+3,y+1),str(k),fill='yellow')
S.save(f'out/{sys.argv[1]}.jpg');json.dump(all,open(f'ref/{sys.argv[1]}.json','w'),indent=0)
for k,a in enumerate(all): print(k,a['t'][5:70],a['w'],a['h'],a['lic'])
