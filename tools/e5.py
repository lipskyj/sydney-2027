p='site/main.js';s=open(p,encoding='utf-8').read()
def r(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:70]); s=s.replace(a,b)
r("new THREE.PlaneGeometry(12000, 12000)","new THREE.CircleGeometry(8800, 128)")
r("view === 'harbour' ? 250 : 206 : 300}px","view === 'harbour' ? 215 : 206 : 300}px")
r("px2.fillText(txt, sailX[view] ?? 520, view === 'harbour' ? 300 : 290);","if (view === 'harbour' && txt.length === 4) { px2.fillText(txt.slice(0, 2), 372, 330); px2.fillText(txt.slice(2), 748, 330); } /* one half on each hall */ else px2.fillText(txt, view === 'harbour' ? 740 : sailX[view] ?? 520, view === 'harbour' ? 310 : 290);")
open(p,'w',encoding='utf-8').write(s)
