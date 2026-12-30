import re
p='site/main.js';s=open(p,encoding='utf-8').read()
def r(a,b,n=1):
    global s
    assert s.count(a)>=1,a[:60]; s=s.replace(a,b)
r("maxPolarAngle: Math.PI * .497","maxPolarAngle: Math.PI * .62")
# sky
r("float h(vec3 p){ p = fract(p*vec3(443.897,441.423,437.195)); p += dot(p,p.yzx+19.19); return fract((p.x+p.y)*p.z); }","float h(vec3 p){ p = fract(p*.1031); p += dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }")
r("vec2(atan(v.x,v.z)*3.2, y*7.)+vec2(time*.003,0.)","v.xz/(y+.22)*1.25+vec2(time*.004+40.,20.)")
r("vec3(.0035,.0085,.030), mid = vec3(.012,.030,.085), hor = mix(vec3(.030,.055,.115), vec3(.150,.090,.105), west*west)","vec3(.0028,.0062,.020), mid = vec3(.007,.018,.050), hor = mix(vec3(.020,.038,.080), vec3(.115,.062,.058), west*west*west)")
r("mix(hor, mid, smoothstep(0.,.22,y))","mix(hor, mid, smoothstep(0.,.17,y))")
r("c += cl*hor*.55;","c += cl*hor*.42;")
# tiles
r("w+f*1.3, d))*clamp(w*3./max(f,1e-4),0.,1.); }","w+f*1.3, d))*clamp(w*2.2/max(f,1e-4)-.25,0.,1.); }")
r("mix(1., .62, joint*.75)","mix(1., .70, joint*.6)")
r("vec3(.93,.885,.80), edge*.8)","vec3(.95,.915,.85), edge*.7*clamp(1.3-fwidth(vRib.x)*3.,0.25,1.))")
r("0xffe9cc, 2.1, 0.33","0xfff0dc, 3.5, 0.33");r("0xfff0dc, 2.2, 0.33","0xfff3e4, 3.6, 0.33");r("0xdfe8ff, 1.15, 0.24","0xe6edff, 1.9, 0.24")
r("const burstLights","{ const moon = new THREE.DirectionalLight(0xaec4ff, .55); moon.position.set(500, 420, 160); scene.add(moon); }\nconst burstLights")
# podium under stronger light
r("color: 0xb58a6b, roughness: 0.92","color: 0x8f6a52, roughness: 0.92")
# bridge
r("color: 0x8d949c, roughness: .7, emissive: 0x5a6fae, emissiveIntensity: .17","color: 0x9aa0a6, roughness: .8, emissive: 0x6d7f98, emissiveIntensity: .07")
r("color: 0xb7a78f, roughness: .95, emissive: 0xffb070, emissiveIntensity: .10","color: 0xc9b695, roughness: .95")
r("  const pm = mergeGeometries(pg);","""  PY.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\\nvW = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\\nvarying vec3 vW;').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
    float cr = fract(vW.y/2.2), cs = 1.-.25*(1.-smoothstep(.03,.03+fwidth(vW.y/2.2)*1.5,cr)); totalEmissiveRadiance += vec3(.50,.33,.18)*cs*(.55*exp(-max(vW.y-2.,0.)*.03)+.42*exp(-max(vW.y-60.,0.)*.055)*step(58.,vW.y));`); };
  const pm = mergeGeometries(pg);""")
# arch lit from the deck: warm below, fading up
r("scene.add(im); BR.mat = M;","""M.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\\nvW = (instanceMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\\nvarying vec3 vW; uniform vec3 flash;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\\ntotalEmissiveRadiance += vec3(.42,.34,.24)*.42*exp(-abs(vW.y-60.)*.022)+flash*.12;'); s.uniforms.flash = U.flash; };
  scene.add(im); BR.mat = M;""")
# boats
r("K.material.color.multiplyScalar(.55)","K.material.color.multiplyScalar(.30)")
r(": 5 + rnd() * 5; o.position",": 4 + rnd() * 4; o.position")
# far shore
r("/* ---------- Harbour Bridge:","""{ /* the hills of the suburbs, 3 to 4 km away, with their lights */
  const n = 220, pos = [], idx = []; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, rad = 3300 + 500 * Math.sin(a * 3 + 1), H = 34 + 20 * Math.sin(a * 7) + 13 * Math.sin(a * 17 + 2) + 6 * Math.sin(a * 41); pos.push(Math.cos(a) * rad, -2, Math.sin(a) * rad, Math.cos(a) * rad, H, Math.sin(a) * rad); if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    for (let k = 0; k < 13; k++) { const b = a + rnd() * .03, w = rnd(); lampAt(Math.cos(b) * rad * .985, 4 + rnd() * rnd() * (H - 4), Math.sin(b) * rad * .985, 1, w > .7 ? .85 : .62, w > .7 ? .75 : .32, 1.5 + rnd() * 1.3); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); scene.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x0a1020, side: THREE.DoubleSide, fog: false }))); }

/* ---------- Harbour Bridge:""")
r("cove: { p: [455, 10, 118], t: [-118, 74, -128], fov: 37 }","cove: { p: [400, 7, 96], t: [-92, 78, -112], fov: 38 }")
r("harbour: { p: [-232, 9, -330], t: [6, 44, -14], fov: 36 }","harbour: { p: [-232, 7, -330], t: [2, 60, -14], fov: 38 }")
open(p,'w',encoding='utf-8').write(s)
p='site/index.html';s=open(p,encoding='utf-8').read()
r('<h1>Sydney Opera House, counting down to 2027</h1>\n  <div>\n','<div>\n    <h1>Sydney Opera House, counting down to 2027</h1>\n')
r('<p id="year">Happy 2027</p>\n','<p id="year">Happy 2027</p>\n  </div>\n  <div>\n')
r('#clock{display:flex;','#clock{margin-top:14px!important;display:flex;')
r('clamp(44px,8vw,118px);line-height:.92','clamp(42px,6.6vw,104px);line-height:.92');r('clamp(44px,8vw,118px);line-height:.95','clamp(42px,6.6vw,104px);line-height:1.1')
r('.bar{display:flex;flex-wrap:wrap;gap:8px 22px;margin-top:22px;','.bar{display:flex;flex-wrap:wrap;gap:8px 18px;')
r('<title>','<link rel="icon" href="data:,">\n<title>')
open(p,'w',encoding='utf-8').write(s)
