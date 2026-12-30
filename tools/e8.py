import re
p='site/main.js';s=open(p,encoding='utf-8').read()
def r(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:70]); s=s.replace(a,b)
r("const on = sec <= 60 && sec > 0; if (on) drawSail(String(Math.ceil(sec)), 200 + (Math.ceil(sec) * 37) % 160);\n  if (sec <= 0)",
"if (sec > 0 && sec <= 10.5) { const n = Math.ceil(sec); tmp.setHSL(((n * 47) % 360) / 360, .9, .5); U.wash.value.set(tmp.r, tmp.g, tmp.b).multiplyScalar(.25 + 1.0 * Math.pow(sec - n + 1, 1.6)); } /* a pulse of light for each of the last ten seconds */\n  if (sec <= 0)")
i=s.index("  const pulse = sec > 0 ?"); j=s.index("\n",i); s=s[:i]+s[j+1:]
r(" if (U.projOn.value < .02 || fly) aimProjector();","")
i=s.index("/* ---------- picture shown on the sails"); j=s.index("\n",s.index("function drawSail(")); s=s[:i]+s[j+1:]
open(p,'w',encoding='utf-8').write(s)
p='site/index.html';h=open(p,encoding='utf-8').read(); a="The seconds appear on the sails at the end."; assert a in h
open(p,'w',encoding='utf-8').write(h.replace(a,"The sails pulse with light in the last ten seconds."))
