p='site/main.js';s=open(p,encoding='utf-8').read()
def r(a,b):
    global s
    assert s.count(a)>=1,a[:70]; s=s.replace(a,b)
r("0xfff0dc, 3.5, 0.33","0xffe9cf, 2.05, 0.33");r("0xfff3e4, 3.6, 0.33","0xffeeda, 2.2, 0.33");r("0xe6edff, 1.9, 0.24","0xdce6ff, 1.25, 0.24")
r("mix(1., .70, joint*.6)","mix(1., .55, joint*.75)")
# floodlight falls off with height, soft shade where a sail tucks under the next
r("diffuseColor.rgb *= .965+","diffuseColor.rgb *= mix(1.12,.66,smoothstep(14.,66.,vW.y));\n    diffuseColor.rgb *= .965+")
r("totalEmissiveRadiance += pj*projOn*1.35;","totalEmissiveRadiance += pj*projOn*.72 + vec3(.030,.036,.055);")
r("diffuseColor.rgb *= mix(1., .16, projOn);","diffuseColor.rgb *= mix(1., .10, projOn);")
r("const c = new V3(8, 34, -8);","const c = new V3(8, 36, -8);")
r("px2.font = `700 ${txt.length > 2 ? 350 : 430}px \"Hanken Grotesk\", Arial, sans-serif`; px2.fillText(txt, 512, 285);","""px2.font = `700 ${txt.length > 2 ? 236 : 300}px "Hanken Grotesk", Arial, sans-serif`; px2.fillText(txt, sailX, 290);""")
r("let lastDrawn = '';","let lastDrawn = '', sailX = 560;")
r("`hsl(${hue},95%,34%)`","`hsl(${hue},95%,24%)`");r("`hsl(${hue + 50},95%,40%)`","`hsl(${hue + 50},95%,27%)`");r("`hsl(${hue + 110},95%,38%)`","`hsl(${hue + 110},95%,26%)`")
# bridge
r("vec3(.42,.34,.24)*.42*exp","vec3(.42,.34,.24)*.22*exp")
r("color: 0x9aa0a6, roughness: .8, emissive: 0x6d7f98, emissiveIntensity: .07","color: 0x70777f, roughness: .8, emissive: 0x6d7f98, emissiveIntensity: .035")
r("for (const s of [-24, 24]) bm(at(-330, 55, s), at(L + 300, 55, s), 3);","for (const s of [-24, 24]) { bm(at(-190, 55, s), at(L + 200, 55, s), 2.4); bm(at(-190, 55, s), at(-560, 14, s), 2.4); bm(at(L + 200, 55, s), at(L + 560, 16, s), 2.4); }\n  for (const e of [-1, 1]) for (let i = 1; i < 11; i++) for (const s of [-18, 18]) { const x = e < 0 ? -30 - i * 38 : L + 30 + i * 38, y = 53 - Math.max(0, i * 38 - 160) * .11; bm(at(x, 0, s), at(x, y, s), 4); }")
r("new THREE.BoxGeometry(L + 640, 2.4, 49)","new THREE.BoxGeometry(L + 390, 2.4, 49)")
r("for (let x = -300; x < L + 290; x += 17)","for (let x = -188; x < L + 198; x += 17)")
# land walls near the opera: sandstone, lit from the walk above
r("const landMesh =","""LAND.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\\nattribute vec2 rib; varying vec2 vRib; varying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\\nvRib = rib; vW = position;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\\nvarying vec2 vRib; varying vec3 vW;').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  float wl = step(-.5,vRib.y), px3 = vRib.x/3.2, jw = (1.-smoothstep(.02,.02+fwidth(px3)*1.4,abs(fract(px3)-.5)))*clamp(.3/max(fwidth(px3),1e-3),0.,1.); float lamp = .55+.45*cos((fract(vRib.x/12.)-.5)*6.283);
  totalEmissiveRadiance += vec3(.42,.26,.15)*(wl*(.16+.22*lamp)*(1.-.4*jw)*smoothstep(-.2,3.6,vW.y)+(1.-wl)*.075)*exp(-length(vW.xz)*.0042);`); };
const landMesh =""")
# boats away from the cameras
r("Math.hypot(x - 470, y + 135) < 170 || Math.hypot(x + 266, y - 362) < 120","Math.hypot(x - 400, y + 96) < 190 || Math.hypot(x - 235, y - 262) < 150 || Math.hypot(x + 266, y - 362) < 130")
# views
r("cove: { p: [400, 7, 96], t: [-92, 78, -112], fov: 38 }","cove: { p: [345, 7, 84], t: [-98, 74, -104], fov: 38 }")
r("harbour: { p: [-232, 7, -330], t: [2, 60, -14], fov: 38 }","harbour: { p: [205, 7, -252], t: [-62, 74, 40], fov: 42 }")
# fireworks: bigger, denser, brighter
r("{ peony: 130, willow: 95, ring: 60, crackle: 150, palm: 26 }","{ peony: 190, willow: 120, ring: 76, crackle: 210, palm: 30 }")
r("{ peony: 7, willow: 13, ring: 5, crackle: 4, palm: 20 }","{ peony: 9, willow: 16, ring: 7, crackle: 4, palm: 24 }")
r("t + j * .055, (life - j * .055)","t + j * .04, (life - j * .04)")
r("(1.5 - .95 * j / trail) * (size / 62)","(1.75 - 1.1 * j / trail) * (size / 80)")
r("opt.size ?? rr(48, 82)","opt.size ?? rr(72, 118)");r("size: rr(70, 96), fly","size: rr(100, 135), fly");r("size: rr(40, 58)","size: rr(54, 76)")
r("*fade*sp*tw*2.6;","*fade*sp*tw*3.4;")
r("clamp(size / 62, .4, 1.6)","clamp(size / 90, .4, 1.5)")
open(p,'w',encoding='utf-8').write(s)
