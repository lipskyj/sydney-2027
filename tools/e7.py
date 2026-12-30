p='site/main.js';s=open(p,encoding='utf-8').read()
def r(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:70]); s=s.replace(a,b)
r("const on = sec <= 10.5 || (sec <= 60 && sec > 0); if (on) { if (sec > 0) drawSail(String(Math.ceil(sec)), 200 + (Math.ceil(sec) * 37) % 160); else drawSail('2027', (Math.floor(t * 3) * 6) % 360); }",
"const on = sec <= 60 && sec > 0; if (on) drawSail(String(Math.ceil(sec)), 200 + (Math.ceil(sec) * 37) % 160);\n  if (sec <= 0) { tmp.setHSL((.55 + t * .018) % 1, .85, .5); U.wash.value.set(tmp.r, tmp.g, tmp.b); } /* after midnight: coloured light on the sails, no writing */")
r("if (view === 'harbour' && txt.length === 4) { px2.fillText(txt.slice(0, 2), 424, 300); px2.fillText(txt.slice(2), 752, 285); } /* one half on each hall */ else ","")
r("view === 'harbour' ? 176 : 206 : 300}px","206 : 300}px")
open(p,'w',encoding='utf-8').write(s)
