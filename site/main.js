// Sydney Opera House, counting down to 2027.
// World: metres. x = east, y = up, z = south (minus north). y = 0 is the water.
// Shapes come from data.js: map outlines (OpenStreetMap) and heights solved from three photographs.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const D = window.DATA, V3 = THREE.Vector3, R = D.sh.R;
const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const small = Math.min(innerWidth, innerHeight) < 600;
let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => Math.min(b, Math.max(a, x));

/* ---------- renderer ---------- */
const renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: false, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
const scene = new THREE.Scene();
const FOG = new THREE.Color(0x0a1530);
scene.fog = new THREE.FogExp2(FOG, 0.00022);
const camera = new THREE.PerspectiveCamera(35, 1, 1, 9000);

/* ---------- shared uniforms ---------- */
const U = {
  time: { value: 0 }, flash: { value: new THREE.Color(0, 0, 0) },
  proj: { value: null }, projM: { value: new THREE.Matrix4() }, projOn: { value: 0 },
  wash: { value: new THREE.Vector3(0, 0, 0) }
};

/* ---------- sky ---------- */
const sky = new THREE.Mesh(new THREE.SphereGeometry(7000, 40, 24), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { time: U.time, flash: U.flash },
  vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
  fragmentShader: `varying vec3 d; uniform float time; uniform vec3 flash;
  float h(vec3 p){ p = fract(p*.1031); p += dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
  float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(vec3(i,1.)),h(vec3(i+vec2(1,0),1.)),f.x),mix(h(vec3(i+vec2(0,1),1.)),h(vec3(i+vec2(1,1),1.)),f.x),f.y); }
  float fb(vec2 p){ return n(p)*.5+n(p*2.1)*.27+n(p*4.3)*.15+n(p*8.7)*.08; }
  void main(){
    vec3 v = normalize(d); float y = max(v.y,0.);
    float west = .5+.5*dot(normalize(v.xz+1e-5), normalize(vec2(-1.,-.15)));
    vec3 zen = vec3(.0028,.0062,.020), mid = vec3(.007,.018,.050), hor = mix(vec3(.020,.038,.080), vec3(.115,.062,.058), west*west*west);
    vec3 c = mix(hor, mid, smoothstep(0.,.17,y)); c = mix(c, zen, smoothstep(.15,.75,y));
    float cl = smoothstep(.45,.85, fb(v.xz/(y+.22)*1.25+vec2(time*.004+40.,20.)))*(1.-smoothstep(.1,.5,y));
    c += cl*hor*.42; c += flash*(.10+.35*cl)*(1.-smoothstep(0.,.7,y));
    vec3 q = floor(v*210.); float s = h(q); vec3 f = fract(v*210.)-.5;
    c += step(.9965,s)*smoothstep(.35,.0,length(f))*(.35+.65*h(q+3.))*smoothstep(.12,.45,y)*vec3(.8,.9,1.1)*(.75+.25*sin(time*2.+s*900.));
    gl_FragColor = vec4(c,1.);
  }`
}));
scene.add(sky);

/* ---------- lights ---------- */
scene.add(new THREE.HemisphereLight(0x4060a8, 0x1a1712, 0.5));
function flood(x, n, y, tx, tn, color, power, angle, shadow) {
  const l = new THREE.SpotLight(color, power, 0, angle, 0.7, 0);
  l.position.set(x, y, -n); l.target.position.set(tx, 32, -tn);
  if (shadow) {
    l.castShadow = true; l.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
    l.shadow.camera.near = 60; l.shadow.camera.far = 900; l.shadow.bias = -0.0006; l.shadow.normalBias = 0.35;
    l.shadow.autoUpdate = false; l.shadow.needsUpdate = true;                       /* nothing moves: drawn once */
  }
  scene.add(l, l.target); return l;
}
flood(330, 40, 14, 0, 8, 0xffe9cf, 2.05, 0.33, true);
flood(-330, 210, 16, -10, 10, 0xffeeda, 2.2, 0.33, true);
scene.add((() => { const l = new THREE.DirectionalLight(0xffd9b0, .30); l.position.set(260, 60, -160); return l; })());
flood(60, 420, 10, 0, 20, 0xdce6ff, 1.25, 0.24, false);
{ const moon = new THREE.DirectionalLight(0xaec4ff, .36); moon.position.set(500, 420, 160); scene.add(moon); }
const burstLights = [0, 1].map(() => { const l = new THREE.PointLight(0xffffff, 0, 0, 0); scene.add(l); return l; });

/* ---------- materials ---------- */
const TILE = new THREE.MeshStandardMaterial({ color: 0xf3efe6, roughness: 0.38, metalness: 0, side: THREE.FrontSide });
TILE.onBeforeCompile = s => {
  Object.assign(s.uniforms, U);
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 rib; varying vec2 vRib; varying vec3 vW; uniform mat4 projM; varying vec4 vPr;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRib = rib; vW = (modelMatrix*vec4(position,1.)).xyz; vPr = projM*vec4(vW,1.);');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
  varying vec2 vRib; varying vec3 vW; varying vec4 vPr; uniform sampler2D proj; uniform float projOn, time; uniform vec3 wash;
  float ln(float x, float w){ float f = fwidth(x); float d = abs(fract(x-.5)-.5); return (1.-smoothstep(w, w+f*1.3, d))*clamp(w*2.2/max(f,1e-4)-.25,0.,1.); }`)
    .replace('#include <color_fragment>', `#include <color_fragment>
    float rx = fract(vRib.x)-.5, lid = vRib.y/2.6 - (.5-abs(rx))*1.15;
    float joint = max(ln(vRib.x,.022), ln(lid,.018));
    float edge = smoothstep(.30,.44,abs(rx));
    diffuseColor.rgb *= mix(1., .55, joint*.75);
    diffuseColor.rgb *= mix(vec3(1.), vec3(.95,.915,.85), edge*.7*clamp(1.3-fwidth(vRib.x)*3.,0.25,1.));                /* matt cream tiles along each lid edge */
    diffuseColor.rgb *= mix(1.12,.66,smoothstep(14.,66.,vW.y));
    diffuseColor.rgb *= .965+.05*fract(sin(dot(vec2(floor(lid),floor(vRib.x)),vec2(12.99,78.23)))*43758.5);`)
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(.26,.62,edge);')
    .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
    vec2 pu = vPr.xy/vPr.w*.5+.5; vec3 pj = texture2D(proj,pu).rgb*step(0.,vPr.w);
    if(pu.x<0.||pu.x>1.||pu.y<0.||pu.y>1.) pj = vec3(0.);
    float wv = .5+.5*sin(vW.x*.045+vW.y*.06-time*.55+sin(vW.z*.04+time*.3)*1.4);
    vec3 wc = mix(wash, wash.zxy, wv);
    diffuseColor.rgb *= mix(vec3(1.), .10+wc*1.25, clamp(dot(wash,vec3(1.)),0.,1.));
    diffuseColor.rgb *= mix(1., .10, projOn);
    totalEmissiveRadiance += pj*projOn*.86 + vec3(.030,.036,.055);`);
};
const CONC = new THREE.MeshStandardMaterial({ color: 0xb9a68c, roughness: 0.9, side: THREE.DoubleSide });
CONC.onBeforeCompile = s => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 rib; varying vec2 vRib;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRib = rib;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vRib;')
    .replace('#include <color_fragment>', '#include <color_fragment>\nfloat fr = abs(fract(vRib.x)-.5)*2.; diffuseColor.rgb *= mix(.38,1.,smoothstep(.25,.7,fr));');
};
const GLASS = new THREE.ShaderMaterial({
  side: THREE.DoubleSide, uniforms: { time: U.time, proj: U.proj, projM: U.projM, projOn: U.projOn },
  vertexShader: 'attribute vec2 rib; uniform mat4 projM; varying vec4 pr; varying vec2 u; varying vec3 w; void main(){ u = rib; w = position; pr = projM*vec4(position,1.); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `varying vec2 u; varying vec3 w; varying vec4 pr; uniform sampler2D proj; uniform float projOn;
  void main(){ float m = u.x/1.9, f = fwidth(m); float bar = 1.-smoothstep(.06,.06+f*1.5,abs(fract(m)-.5)); bar *= clamp(.35/f,0.,1.);
    float hz = 1.-smoothstep(.05,.05+fwidth(w.y/4.)*1.5,abs(fract(w.y/4.)-.5));
    float low = exp(-max(w.y-14.,0.)*.085); float n = fract(sin(floor(m)*91.7+floor(w.y/4.)*37.1)*4758.5);
    vec3 c = vec3(1.0,.56,.22)*(low*1.15*(.55+.6*n)) + vec3(.010,.022,.030);
    c *= 1.-.82*max(bar,hz*.6); float hi = smoothstep(19.,23.,w.y); vec3 pj = texture2D(proj,pr.xy/pr.w*.5+.5).rgb; c = mix(c, pj*.62*(1.-.45*bar), projOn*hi); gl_FragColor = vec4(c,1.); }`
});
const BRONZE = new THREE.MeshStandardMaterial({ color: 0x6b4632, roughness: 0.55, metalness: 0.35, side: THREE.DoubleSide });

/* ---------- the sails: every one is two mirrored pieces of the same sphere ---------- */
const opera = new THREE.Group(); scene.add(opera);
const AX = D.sh.axes;
const world = (b, u, v, z) => { const a = AX[b], [dx, dn] = a.d; return new V3(a.o[0] + dx * u - dn * v, z, -(a.o[1] + dn * u + dx * v)); };
const sail = {};
for (const [name, s] of Object.entries(D.sh.shells)) {
  const C = new V3(...s.C), P = new V3(...s.P);                                     /* local: x = u along the axis, y = v sideways, z = up */
  const ridgeZ = u => C.z + Math.sqrt(R * R - C.y * C.y - (u - C.x) ** 2);
  const rib = (t, k, inset = 0) => {
    const u = lerp(s.ub, s.T[0], t), a = P.clone().sub(C).divideScalar(R), b = new V3(u, 0, ridgeZ(u)).sub(C).divideScalar(R), w = Math.acos(clamp(a.dot(b), -1, 1));
    const n = a.multiplyScalar(Math.sin((1 - k) * w)).add(b.multiplyScalar(Math.sin(k * w))).divideScalar(Math.sin(w));
    return { p: C.clone().addScaledVector(n, R - inset), n, len: w * R * k };
  };
  sail[name] = { b: s.b, C, P, rib, s, u0: s.ub, u1: s.T[0] };
}
function gridGeo(nu, nv, fn, flip) {
  const pos = [], nor = [], ribs = [], idx = [];
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const q = fn(i / nu, j / nv); pos.push(q.p.x, q.p.y, q.p.z); if (q.n) nor.push(q.n.x, q.n.y, q.n.z); ribs.push(q.r[0], q.r[1]); }
  const w = nv + 1;
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * w + j, b = a + 1, c = a + w, d = c + 1; flip ? idx.push(a, b, c, b, d, c) : idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('rib', new THREE.Float32BufferAttribute(ribs, 2)); g.setIndex(idx);
  if (nor.length) g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); else g.computeVertexNormals();
  return g;
}
/* turn a grid the right way round: its first big triangle must look along its normal */
function facing(make) {
  const test = g => { const p = g.attributes.position, n = g.attributes.normal, ix = g.index.array; let s = 0; for (let k = 0; k < ix.length; k += 3) { const a = new V3().fromBufferAttribute(p, ix[k]), b = new V3().fromBufferAttribute(p, ix[k + 1]), c = new V3().fromBufferAttribute(p, ix[k + 2]); s += b.sub(a).cross(c.sub(a)).dot(new V3().fromBufferAttribute(n, ix[k])); } return s; };
  const g = make(false); return test(g) > 0 ? g : make(true);
}
const tiles = [], conc = [], glass = [], TH = 1.5;
const dirW = (b, v) => { const [dx, dn] = AX[b].d; return new V3(dx * v.x - dn * v.y, v.z, -(dn * v.x + dx * v.y)); };
for (const [name, q] of Object.entries(sail)) {
  /* number of ribs: the angle the sail opens at its foot, 3.65 degrees each */
  const e = t => { const a = q.P.clone().sub(q.C), b = q.rib(t, 1).p.clone().sub(q.C); return a.cross(b).normalize(); };
  const ribs = Math.max(6, Math.round(Math.acos(clamp(e(0).dot(e(1)), -1, 1)) * 180 / Math.PI / 3.65));
  for (const m of [1, -1]) {
    const at = (t, k, inset) => { const r = q.rib(t, k, inset); r.p.y *= m; r.n = r.n.clone(); r.n.y *= m; return { p: world(q.b, r.p.x, r.p.y, r.p.z), n: dirW(q.b, r.n), r: [t * ribs, r.len] }; };
    const k0 = 0.035, K = k => lerp(k0, 1, k);
    tiles.push(facing(f => gridGeo(30, 26, (t, k) => at(t, K(k), 0), f)));
    conc.push(gridGeo(30, 18, (t, k) => { const a = at(t, K(k), TH * lerp(.55, 1, k)); a.n.negate(); return a; }, false));
    for (const t of [0, 1]) conc.push(gridGeo(1, 26, (i, k) => { const a = at(t, K(k), i * TH * lerp(.55, 1, k)); return { p: a.p, r: [0, 0] }; }, false));
  }
  /* the flat strip that covers the ridge */
  tiles.push(facing(f => gridGeo(30, 1, (t, j) => { const r = q.rib(t, 1).p, w = (j - .5) * 1.5; return { p: world(q.b, r.x, w, r.z + .10), n: new V3(0, 1, 0), r: [.5, r.x * .3] }; }, f)));
  /* glass wall inside the mouth */
  const tg = { W1: .74, E1: .74, W2: .8, E2: .8 }[name] ?? .84;
  glass.push(gridGeo(24, 24, (i, k) => { const r = q.rib(tg, lerp(.02, .985, k), TH + .1).p; const v = lerp(-1, 1, i) * r.y; return { p: world(q.b, r.x, v, r.z), r: [v, 0] }; }, false));
}
/* the side shells that close the gaps between the sails */
function infill(b, top, c1, foot, cut1, cut2, bulge) {
  for (const m of [1, -1]) {
    const F = new V3(...foot), c2 = k => { const p = F.clone().lerp(top, k), L = F.distanceTo(top); p.y += bulge * (L * L / (8 * R)) * 4 * k * (1 - k); p.z += .6 * bulge * (L * L / (8 * R)) * 4 * k * (1 - k); return p; };
    const S = (i, j) => { const k1 = lerp(cut1, 1, j), k2 = lerp(cut2, 1, j), p = c1(k1).clone().lerp(c2(k2), i); return world(b, p.x, p.y * m, p.z); };
    const mk = f => gridGeo(8, 18, (i, j) => ({ p: S(i, j), r: [i * 5, j * 26] }), f);
    let g = mk(false); const n = g.attributes.normal, mid = Math.floor(n.count / 2), out = dirW(b, new V3(0, m, .9));
    if (new V3().fromBufferAttribute(n, mid).dot(out) < 0) g = mk(true);
    tiles.push(g);
    glass.push(gridGeo(10, 1, (i, j) => { const p = S(i, 0); if (!j) p.y = Math.min(p.y, 11.6); return { p, r: [i * 14, 0] }; }, false));
  }
}
for (const b of ['W', 'E']) {
  const a = sail[b + '1'], z = sail[b + '4'], top = a.rib(0, 1).p.clone().lerp(z.rib(0, 1).p, .5);
  infill(b, top, k => a.rib(0, k).p, D.side[b], .30, .02, 1.6);
  infill(b, top, k => z.rib(0, k).p, D.side[b], .30, .02, 1.6);
  for (const i of ['2', '3']) { const q = sail[b + i]; infill(b, q.rib(0, 1).p, k => q.rib(0, k).p, D.low[b + i], .16, .06, 1.2); }
}
{ const a = sail.R1, z = sail.R2, top = a.rib(0, 1).p; for (const m of [1, -1]) {
  const mk = f => gridGeo(10, 16, (i, j) => { const k = lerp(.3, 1, j), p = a.rib(0, k).p.clone().lerp(z.rib(0, k).p, i); return { p: world('R', p.x, p.y * m, p.z), r: [i * 5, j * 18] }; }, f);
  let g = mk(false); if (new V3().fromBufferAttribute(g.attributes.normal, 90).dot(dirW('R', new V3(0, m, .9))) < 0) g = mk(true); tiles.push(g);
  glass.push(gridGeo(10, 1, (i, j) => { const p = a.rib(0, .3).p.clone().lerp(z.rib(0, .3).p, i); return { p: world('R', p.x, p.y * m, j ? p.z : 10), r: [i * 12, 0] }; }, false));
} void top; }
const add = (g, m, cast, recv) => { const o = new THREE.Mesh(g, m); o.castShadow = !!cast; o.receiveShadow = !!recv; opera.add(o); return o; };
add(mergeGeometries(tiles.map(g => g)), TILE, true, true);
add(mergeGeometries(conc.map(g => g)), CONC, true, true);
add(mergeGeometries(glass.map(g => g)), GLASS, false, false);

/* ---------- podium, foyer canopies, sea wall ---------- */
function prism(pts, y0, y1, tag = 0) {
  const c = pts.map(p => new THREE.Vector2(p[0], p[1])); if (THREE.ShapeUtils.isClockWise(c)) c.reverse();
  const pos = [], nor = [], ribs = [], idx = []; let run = 0;
  c.forEach((p, i) => { const q = c[(i + 1) % c.length], L = p.distanceTo(q); if (L < .01) return; const n = [(q.y - p.y) / L, 0, (q.x - p.x) / L], o = pos.length / 3;
    for (const [e, y, r] of [[p, y0, run], [q, y0, run + L], [q, y1, run + L], [p, y1, run]]) { pos.push(e.x, y, -e.y); nor.push(...n); ribs.push(r, tag); } idx.push(o, o + 1, o + 2, o, o + 2, o + 3); run += L; });
  const o = pos.length / 3; for (const p of c) { pos.push(p.x, y1, -p.y); nor.push(0, 1, 0); ribs.push(0, -1); }
  for (const t of THREE.ShapeUtils.triangulateShape(c, [])) idx.push(o + t[0], o + t[1], o + t[2]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('rib', new THREE.Float32BufferAttribute(ribs, 2)); g.setIndex(idx); return g;
}
const STONE = new THREE.MeshStandardMaterial({ color: 0x8f6a52, roughness: 0.92 });
STONE.onBeforeCompile = s => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 rib; varying vec2 vRib; varying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRib = rib; vW = position;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vRib; varying vec3 vW;')
    .replace('#include <color_fragment>', `#include <color_fragment>
    float pn = vRib.x/1.25, wall = step(-.5,vRib.y), pf = fwidth(pn);
    float jn = (1.-smoothstep(.04,.04+pf*1.4,abs(fract(pn)-.5)))*clamp(.4/max(pf,1e-3),0.,1.);
    diffuseColor.rgb *= 1.-.35*jn*wall; diffuseColor.rgb *= .93+.12*fract(sin(floor(pn)*12.9898)*43758.5);
    float slot = 0.; if(vRib.y>.5){ slot = max(step(4.4,vW.y)*step(vW.y,7.4), step(12.4,vW.y)*step(vW.y,14.3)); slot *= step(.1,fract(vRib.x/3.4)); }
    else if(wall>.5){ slot = step(4.3,vW.y)*step(vW.y,6.9)*step(.62,fract(vRib.x/31.+.2))*step(.12,fract(vRib.x/2.6)); }
    diffuseColor.rgb *= 1.-.9*slot;`)
    .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
    totalEmissiveRadiance += vec3(1.,.58,.25)*slot*(.42+.4*fract(sin(floor(vRib.x/3.4)*78.2)*437.5));
    totalEmissiveRadiance += vec3(1.,.60,.30)*wall*.075*exp(-abs(vW.y-3.8)*.42)+(1.-wall)*vec3(.052,.036,.027);`);
};
add(mergeGeometries(D.pod.map(p => prism(p.p, p.a, p.b, p.k))), STONE, true, true);
for (const [poly, y] of [[D.canW, 21.2], [D.canE, 19.6]]) {
  const c = poly.slice(0, -1), cx = c.reduce((a, p) => a + p[0], 0) / c.length, cy = c.reduce((a, p) => a + p[1], 0) / c.length;
  add(prism(c, y, y + .7), BRONZE, true, true);
  const inn = c.map(p => [lerp(p[0], cx, .10), lerp(p[1], cy, .10)]), g = prism(inn, y - 3.9, y); add(g, GLASS);
}

/* ---------- land, trees, lamps ---------- */
const inside = (p, x, y) => { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) r = !r; return r; };
const LAND = new THREE.MeshStandardMaterial({ color: 0x5b5146, roughness: 1 });
LAND.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 rib; varying vec2 vRib; varying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRib = rib; vW = position;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vRib; varying vec3 vW;').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  float wl = step(-.5,vRib.y), px3 = vRib.x/3.2, jw = (1.-smoothstep(.02,.02+fwidth(px3)*1.4,abs(fract(px3)-.5)))*clamp(.3/max(fwidth(px3),1e-3),0.,1.); float lamp = .55+.45*cos((fract(vRib.x/12.)-.5)*6.283);
  totalEmissiveRadiance += vec3(.42,.26,.15)*(wl*(.16+.22*lamp)*(1.-.4*jw)*smoothstep(-.2,3.6,vW.y)+(1.-wl)*.16)*exp(-length(vW.xz)*.0042)+(1.-wl)*vec3(.020,.017,.015);`); };
const landMesh = new THREE.Mesh(mergeGeometries(D.land.map(p => prism(p, -1, 3.6))), LAND); landMesh.receiveShadow = true; scene.add(landMesh);
const lamps = [], lampC = [];
const lampAt = (x, y, z, r, g, b, s = 1) => { lamps.push(x, y, z, s); lampC.push(r, g, b); };
D.land.forEach(p => { for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (Math.abs(a[0]) > 1480 || a[1] < -1700) continue;
  const near = Math.hypot(a[0], a[1]) < 260, st = near ? 12 : 26; for (let d = rnd() * st; d < L; d += st) { const x = lerp(a[0], b[0], d / L), y = lerp(a[1], b[1], d / L), w = rnd(); lampAt(x, near ? 7.2 : 6 + rnd() * 9, -y, 1, w > .8 ? .82 : .62, w > .8 ? .66 : .30, near ? 1.15 : .8); } } });
{ let k = 0, g = 0; while (k < 1500 && g++ < 30000) { const x = lerp(-1200, 300, rnd()), y = lerp(-1300, 1500, rnd()); if (y > -160 && x > -90 && y < 500 || !D.land.some(p => inside(p, x, y))) continue; lampAt(x, 11 + 14 * clamp((-y - 260) / 700, 0, 1), -y, 1, .62 + rnd() * .2, .3 + rnd() * .3, .8); k++; } }
/* people on the shore: phone lights */
{ const p = D.land.find(q => inside(q, -20, -20)), q = D.land.find(q => inside(q, 700, -900));
  for (const l of [p, q]) l && l.forEach((a, i) => { const b = l[(i + 1) % l.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (a[1] < -900) return; for (let d = 0; d < L; d += 3.2) if (rnd() > .45) lampAt(lerp(a[0], b[0], d / L) + (rnd() - .5) * 4, 4.6 + rnd() * .8, -lerp(a[1], b[1], d / L) + (rnd() - .5) * 4, .75, .85, 1, -.28); }); }
const crown = (() => { const g = new THREE.IcosahedronGeometry(1, 3), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = new V3().fromBufferAttribute(p, i), k = .78 + .30 * Math.sin(v.x * 5 + 1) * Math.sin(v.y * 6) * Math.sin(v.z * 5 + 2) + .16 * Math.sin(v.x * 13 + v.z * 11) * Math.sin(v.y * 12); p.setXYZ(i, v.x * k, v.y * k * .8, v.z * k); } g.computeVertexNormals(); return g; })();
{ const spots = [], nearB = (x, y) => D.bld.some(b => Math.hypot(b[1] - x, b[2] - y) < 45); let guard = 0;
  while (spots.length < (small ? 900 : 1900) && guard++ < 40000) { const far = rnd() < .28, x = far ? lerp(-300, 1450, rnd()) : lerp(-120, 940, rnd()), y = far ? lerp(700, 1650, rnd()) : lerp(-1250, -120, rnd()); if (Math.hypot(x, y) < 165) continue; const l = D.land.find(p => inside(p, x, y)); if (!l || nearB(x, y)) continue; spots.push([x, y]); }
  const m = new THREE.InstancedMesh(crown, new THREE.MeshStandardMaterial({ color: 0x32442c, roughness: 1 }), spots.length), o = new THREE.Object3D();
  spots.forEach(([x, y], i) => { const s = 5 + rnd() * 6, base = 3 + 14 * clamp((-y - 260) / 700, 0, 1); o.position.set(x, base + s * .75, -y); o.scale.set(s, s * (.9 + rnd() * .5), s); o.rotation.y = rnd() * 6.3; o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, new THREE.Color().setHSL(.24 + rnd() * .08, .3, .35 + rnd() * .3)); });
  scene.add(m); }

/* ---------- city ---------- */
const CITY = new THREE.ShaderMaterial({ fog: false, uniforms: { flash: U.flash, fogC: { value: FOG } },
  vertexShader: 'attribute vec2 rib; varying vec2 u; varying vec3 w, n; void main(){ u = rib; w = position; n = normal; gl_Position = projectionMatrix*viewMatrix*vec4(position,1.); }',
  fragmentShader: `varying vec2 u; varying vec3 w, n; uniform vec3 flash, fogC; float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
  void main(){ float seed = u.y; vec3 base = mix(vec3(.010,.015,.030), vec3(.030,.026,.028), h(vec2(seed,2.)));
    vec3 c = base*(1.+.5*n.x) + flash*.05*max(0.,.4+n.x*.6);
    if(n.y<.5){ float cw = 2.6+2.2*h(vec2(seed,5.)), ch = 3.7; vec2 q = vec2(u.x/cw, w.y/ch), id = floor(q), f = fract(q); vec2 fw = fwidth(q);
      float occ = .16+.44*h(vec2(seed,9.)); float fl = step(.90,h(vec2(id.y,seed)));
      float on = step(1.-occ, h(id+seed*17.)) ; on = max(on, fl*step(.25,h(id+3.)));
      float win = smoothstep(.10,.10+fw.x,f.x)*smoothstep(.90,.90-fw.x,f.x)*smoothstep(.22,.22+fw.y,f.y)*smoothstep(.86,.86-fw.y,f.y);
      float far = smoothstep(.45,1.1,max(fw.x,fw.y)); float lit = mix(on*win, occ*.55, far);
      vec3 tint = mix(vec3(1.,.70,.38), vec3(.72,.86,1.), step(.62,h(vec2(seed,4.)))); tint = mix(tint, vec3(1.,.8,.55), .35*h(id));
      c += tint*lit*(.32+.75*h(id+7.)*(1.-far)+.2*far); }
    float d = length(w-cameraPosition); c = mix(c, fogC*1.1, 1.-exp(-d*d*.00000009)); gl_FragColor = vec4(c,1.); }` });
{ const g = []; D.bld.forEach((b, i) => { const p = []; for (let k = 1; k < b.length; k += 2) p.push([b[k], b[k + 1]]); if (p.length > 2) g.push(prism(p, 2, b[0] + 4 + 12 * clamp((-p[0][1] - 300) / 900, 0, 1), i + 1)); if (b[0] > 120) lampAt(b[1], b[0] + 22, -b[2], 1, .12, .08, 1.3); });
  scene.add(new THREE.Mesh(mergeGeometries(g), CITY)); }
{ /* Sydney Tower */
  const pts = [[3, 0], [3, 246], [9, 250], [13.5, 255], [15, 262], [15, 271], [12.5, 275], [8, 276], [7, 282], [3, 284], [1.4, 287], [.6, 309]].map(p => new THREE.Vector2(...p));
  const t = new THREE.Mesh(new THREE.LatheGeometry(pts, 20), new THREE.MeshStandardMaterial({ color: 0xd9a648, emissive: 0xffa63a, emissiveIntensity: .16, roughness: .5 })); t.position.set(-583, 14, 1497); scene.add(t); }

{ /* the hills of the suburbs, 3 to 4 km away, with their lights */
  const n = 220, pos = [], idx = []; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, rad = 3300 + 500 * Math.sin(a * 3 + 1), H = 34 + 20 * Math.sin(a * 7) + 13 * Math.sin(a * 17 + 2) + 6 * Math.sin(a * 41); pos.push(Math.cos(a) * rad, -2, Math.sin(a) * rad, Math.cos(a) * rad, H, Math.sin(a) * rad); if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    for (let k = 0; k < 13; k++) { const b = a + rnd() * .03, w = rnd(); lampAt(Math.cos(b) * rad * .985, 4 + rnd() * rnd() * (H - 4), Math.sin(b) * rad * .985, 1, w > .7 ? .85 : .62, w > .7 ? .75 : .32, 1.5 + rnd() * 1.3); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); scene.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x0a1020, side: THREE.DoubleSide, fog: false }))); }

/* ---------- Harbour Bridge: span 503 m, top of the arch 134 m, deck about 55 m ---------- */
const BR = { a: new V3(-536, 0, -307), b: new V3(-303, 0, -755) };
{ const dir = BR.b.clone().sub(BR.a), L = dir.length(); dir.normalize(); const side = new V3(-dir.z, 0, dir.x), at = (x, y, s) => BR.a.clone().addScaledVector(dir, x).addScaledVector(side, s).setY(y);
  BR.at = (t, s = 0) => at(t * L, 134 - 68 * (2 * t - 1) ** 2, s); BR.deck = (t, s = 0) => at(t * L, 58, s);
  const lo = t => 9 + 107 * (1 - (2 * t - 1) ** 2), hi = t => 66 + 68 * (1 - (2 * t - 1) ** 2) + 5 * (2 * t - 1) ** 8, beams = [], bm = (p, q, w) => beams.push([p, q, w]);
  const N = 28; for (const s of [-15, 15]) for (let i = 0; i < N; i++) { const t = i / N, u = (i + 1) / N, x = t * L, y = u * L;
    bm(at(x, lo(t), s), at(y, lo(u), s), 2.6); bm(at(x, hi(t), s), at(y, hi(u), s), 2.3); bm(at(x, lo(t), s), at(x, hi(t), s), 1.2);
    i < N / 2 ? bm(at(x, hi(t), s), at(y, lo(u), s), 1.1) : bm(at(x, lo(t), s), at(y, hi(u), s), 1.1); if (Math.abs(lo(t) - 55) > 3) bm(at(x, lo(t), s), at(x, 55, s), .8); if (i === N - 1) bm(at(y, lo(u), s), at(y, hi(u), s), 1.6); }
  for (let i = 0; i <= N; i++) { const t = i / N, x = t * L; bm(at(x, hi(t), -15), at(x, hi(t), 15), 1.1); if (i < N) { bm(at(x, hi(t), -15), at(x + L / N, hi((i + 1) / N), 15), .7); bm(at(x, hi(t), 15), at(x + L / N, hi((i + 1) / N), -15), .7); } }
  for (const s of [-24, 24]) { bm(at(-190, 55, s), at(L + 200, 55, s), 2.4); bm(at(-190, 55, s), at(-560, 14, s), 2.4); bm(at(L + 200, 55, s), at(L + 560, 16, s), 2.4); }
  for (const e of [-1, 1]) for (let i = 1; i < 11; i++) for (const s of [-18, 18]) { const x = e < 0 ? -30 - i * 38 : L + 30 + i * 38, y = 53 - Math.max(0, i * 38 - 160) * .11; bm(at(x, 0, s), at(x, y, s), 4); }
  const geo = new THREE.BoxGeometry(1, 1, 1), M = new THREE.MeshStandardMaterial({ color: 0x70777f, roughness: .8, emissive: 0x6d7f98, emissiveIntensity: .035 }), im = new THREE.InstancedMesh(geo, M, beams.length), o = new THREE.Object3D();
  beams.forEach(([p, q, w], i) => { o.position.copy(p).add(q).multiplyScalar(.5); o.up.set(0, 1, 0); if (Math.abs(q.y - p.y) > .98 * p.distanceTo(q)) o.up.copy(dir); o.lookAt(q); o.scale.set(w, w, p.distanceTo(q) + w * .4); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); M.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (instanceMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; uniform vec3 flash;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(.42,.34,.24)*.22*exp(-abs(vW.y-60.)*.022)+flash*.12;'); s.uniforms.flash = U.flash; };
  scene.add(im); BR.mat = M;
  const deck = new THREE.Mesh(new THREE.BoxGeometry(L + 390, 2.4, 49), new THREE.MeshStandardMaterial({ color: 0x4c5056, roughness: .9, emissive: 0xffa85a, emissiveIntensity: .045 })); deck.position.copy(at(L / 2, 56, 0)); deck.rotation.y = Math.atan2(-dir.z, dir.x); scene.add(deck);
  for (let x = -188; x < L + 198; x += 17) for (const s of [-24, 24]) lampAt(...at(x, 63, s).toArray(), 1, .70, .40, 1);
  for (let i = 0; i <= 56; i++) lampAt(...at(i / 56 * L, hi(i / 56) + 1.5, 15).toArray(), .55, .75, 1, .75);
  /* granite pylons, tapered, with a cornice and an opening */
  const PY = new THREE.MeshStandardMaterial({ color: 0xc9b695, roughness: .95 }), pg = [];
  for (const x of [-22, L + 22]) for (const s of [-31, 31]) for (const [y0, y1, w0, w1] of [[0, 50, 21, 19], [50, 76, 16.5, 15], [76, 79, 18, 18], [79, 86, 14, 13], [86, 89, 15.5, 15.5]]) { const g = new THREE.CylinderGeometry(w1 * .707, w0 * .707, y1 - y0, 4); g.rotateY(Math.PI / 4); g.scale(1.25, 1, .85); g.rotateY(Math.atan2(-dir.z, dir.x)); const c = at(x, (y0 + y1) / 2, s); g.translate(c.x, c.y, c.z); pg.push(g.toNonIndexed()); }
  PY.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
    float cr = fract(vW.y/2.2), cs = 1.-.25*(1.-smoothstep(.03,.03+fwidth(vW.y/2.2)*1.5,cr)); totalEmissiveRadiance += vec3(.50,.33,.18)*cs*(.55*exp(-max(vW.y-2.,0.)*.03)+.42*exp(-max(vW.y-60.,0.)*.055)*step(58.,vW.y));`); };
  const pm = mergeGeometries(pg); pm.computeVertexNormals(); scene.add(new THREE.Mesh(pm, PY));
}

/* metres from the line between the photographer and the opera house: no boats there */
const sight = (x, y) => { const k = clamp(((x + 266) * 266 + (y - 362) * -362) / (266 * 266 + 362 * 362), 0, 1); return Math.hypot(x + 266 - 266 * k, y - 362 + 362 * k); };
/* ---------- boats: a hull, a cabin, a mast light ---------- */
const boats = [];
{ const hull = new THREE.Shape(); hull.moveTo(-1, -.28); hull.lineTo(.45, -.28); hull.quadraticCurveTo(.85, -.2, 1.08, 0); hull.quadraticCurveTo(.85, .2, .45, .28); hull.lineTo(-1, .28);
  const hg = new THREE.ExtrudeGeometry(hull, { depth: .24, bevelEnabled: false }); hg.rotateX(-Math.PI / 2); const cab = new THREE.ExtrudeGeometry(hull, { depth: .16, bevelEnabled: false }); cab.rotateX(-Math.PI / 2); cab.scale(.62, 1, .72); cab.translate(-.12, .24, 0);
  const n = small ? 26 : 44, H = new THREE.InstancedMesh(hg, new THREE.MeshStandardMaterial({ color: 0x9aa3ad, roughness: .6 }), n), K = new THREE.InstancedMesh(cab, new THREE.MeshBasicMaterial({ color: 0xffb066 }), n), o = new THREE.Object3D(); let i = 0, g = 0;
  while (i < n && g++ < 4000) { const x = lerp(-420, 760, rnd()), y = lerp(-250, 620, rnd()); if (D.land.some(p => inside(p, x, y)) || D.land.some(p => p.some(q => Math.hypot(q[0] - x, q[1] - y) < 26))) continue; if (Math.hypot(x - 400, y + 96) < 190 || Math.hypot(x - 235, y - 262) < 150 || sight(x, y) < 75 || (x > 40 && x < 330 && y > -100 && y < 60)) continue;
    const s = rnd() < .16 ? 17 : 4 + rnd() * 4; o.position.set(x, -.3, -y); o.rotation.y = rnd() * 6.3; o.scale.setScalar(s); o.updateMatrix(); H.setMatrixAt(i, o.matrix); K.setMatrixAt(i, o.matrix); lampAt(x, s * .85, -y, 1, .9, .75, .7); i++; }
  H.count = K.count = i; K.material.color.multiplyScalar(.30); scene.add(H, K); boats.push(H, K); }

/* ---------- all small lights in one draw ---------- */
{ const g = new THREE.BufferGeometry(), n = lamps.length / 4, p = new Float32Array(n * 3), s = new Float32Array(n); for (let i = 0; i < n; i++) { p.set(lamps.slice(i * 4, i * 4 + 3), i * 3); s[i] = lamps[i * 4 + 3]; }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('s', new THREE.BufferAttribute(s, 1)); g.setAttribute('c', new THREE.Float32BufferAttribute(lampC, 3));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { px: { value: 1 }, time: U.time },
    vertexShader: 'attribute float s; attribute vec3 c; uniform float px, time; varying vec3 k; void main(){ vec4 m = modelViewMatrix*vec4(position,1.); float d = -m.z; float a = abs(s); float tw = s<0. ? step(.55,fract(sin(position.x*31.7+position.z*17.3)*437.+time*.23)) : 1.; float ps = a*px*2600./d; k = c*tw*clamp(ps/2.2,.15,1.)*(s<0.?.9:1.5)*exp(-d*.00025); gl_PointSize = clamp(ps,2.2,26.*px); gl_Position = projectionMatrix*m; }',
    fragmentShader: 'varying vec3 k; void main(){ float r = length(gl_PointCoord-.5)*2.; float a = exp(-r*r*7.)*1.6+.16*max(0.,1.-r); gl_FragColor = vec4(k*a*(1.-step(1.,r)),1.); }' })); m.frustumCulled = false; scene.add(m); U.lampPx = m.material.uniforms.px; }

/* ---------- fireworks: every spark is worked out in the vertex shader ---------- */
const MAX = small ? 60000 : 130000;
const fw = (() => {
  const g = new THREE.BufferGeometry(), A = {}; for (const [k, n] of [['position', 3], ['vel', 3], ['col', 3], ['inf', 4]]) { A[k] = new THREE.BufferAttribute(new Float32Array(MAX * n), n); A[k].setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, A[k]); }
  A.inf.array.fill(-1e6);
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { time: U.time, px: { value: 1 } },
    vertexShader: `attribute vec3 vel, col; attribute vec4 inf; uniform float time, px; varying vec3 k;
    void main(){ float age = time-inf.x, life = inf.y, drag = inf.w; float e = age/life;
      if(age<0.||e>1.){ gl_Position = vec4(2.,2.,2.,1.); gl_PointSize = 0.; k = vec3(0.); return; }
      vec3 p = position + vel*(1.-exp(-drag*age))/drag; p.y -= 4.9*min(age*age, age*2.2)*.55;
      vec4 m = modelViewMatrix*vec4(p,1.); float fade = pow(1.-e,1.5); float sp = .75+.25*sin(time*31.+inf.x*900.+position.x);
      float tw = inf.z<0. ? step(.35,fract(sin(dot(vel,vec3(12.9,78.2,37.7)))*437.+time*3.1)) : 1.;
      float open = mix(.3,1.,smoothstep(0.,.45,age)); k = open*mix(col, vec3(1.6,1.5,1.3), exp(-age*8.)*.7)*fade*sp*tw*2.7; float ps = abs(inf.z)*px*2100./-m.z; k *= clamp(ps/1.8,0.,1.); gl_PointSize = clamp(ps,1.8,22.*px); gl_Position = projectionMatrix*m; }`,
    fragmentShader: 'varying vec3 k; void main(){ float r = length(gl_PointCoord-.5)*2.; gl_FragColor = vec4(k*exp(-r*r*4.5)*(1.-step(1.,r)),1.); }' }));
  m.frustumCulled = false; scene.add(m); let head = 0, dirty = [];
  const put = (o, v, c, t0, life, size, drag) => { const i = head; head = (head + 1) % MAX; A.position.array.set([o.x, o.y, o.z], i * 3); A.vel.array.set([v.x, v.y, v.z], i * 3); A.col.array.set(c, i * 3); A.inf.array.set([t0, life, size, drag], i * 4); dirty.push(i); };
  const flush = () => { if (!dirty.length) return; const a = dirty[0], b = dirty[dirty.length - 1], wrap = b < a; for (const k in A) { const n = A[k].itemSize; A[k].clearUpdateRanges(); if (!wrap) A[k].addUpdateRange(a * n, (b - a + 1) * n); A[k].needsUpdate = true; } dirty = []; };
  return { put, flush, px: m.material.uniforms.px };
})();
const PAL = { gold: [1, .62, .18], white: [1, .92, .78], red: [1, .12, .10], blue: [.16, .38, 1], cyan: [.10, .85, 1], green: [.22, 1, .32], pink: [1, .20, .62], violet: [.55, .22, 1], orange: [1, .36, .06] }, pals = Object.keys(PAL);
const pick = a => a[Math.floor(Math.random() * a.length)], rr = (a, b) => a + (b - a) * Math.random();
const events = [];                                                                  /* bursts still to come: {t, fn} */
function burst(p, t, kind, col, size) {
  const c = PAL[col], c2 = PAL[pick(pals)], big = small ? .55 : 1;
  const n = Math.round({ peony: 190, willow: 120, ring: 76, crackle: 210, palm: 30 }[kind] * big), trail = { peony: 15, willow: 22, ring: 11, crackle: 4, palm: 34 }[kind];
  const sp = size * { peony: 1, willow: .8, ring: 1, crackle: .95, palm: .9 }[kind], life = { peony: 2.1, willow: 3.9, ring: 1.8, crackle: 2.6, palm: 2.7 }[kind], drag = kind === 'willow' ? .95 : 1.35;
  const ax = new V3(rr(-1, 1), rr(.2, 1), rr(-1, 1)).normalize(), e1 = new V3(1, 0, 0).cross(ax).normalize(), e2 = ax.clone().cross(e1);
  for (let i = 0; i < n; i++) { let v; if (kind === 'ring') { const a = i / n * 6.283; v = e1.clone().multiplyScalar(Math.cos(a)).addScaledVector(e2, Math.sin(a)); } else { const y = 1 - 2 * (i + .5) / n, f = i * 2.39996, r = Math.sqrt(1 - y * y); v = new V3(Math.cos(f) * r, y, Math.sin(f) * r); }
    const inner = kind === 'peony' && i % 3 === 0; v.multiplyScalar(sp * drag * (inner ? .55 : rr(.92, 1.04))); const k = kind === 'willow' ? PAL.gold : inner ? c2 : c;
    for (let j = 0; j < trail; j++) fw.put(p, v, k, t + j * .024, (life - j * .024) * rr(.88, 1), (kind === 'crackle' ? -1 : 1) * (1.9 - 1.45 * j / trail) * (size / 80), drag); }
  events.push({ t, fn: () => { const l = burstLights[lightN++ % 2]; l.position.copy(p); l.color.setRGB(...c); l.power0 = clamp(size / 90, .4, 1.5); l.t0 = t; const d = p.distanceTo(camera.position); boom(d / 343, size); } });
}
let lightN = 0;
function shell(from, height, t, opt = {}) {
  const up = height - from.y, T = opt.fly ?? 1.25 + up / 260, to = from.clone().add(new V3(rr(-1, 1) * up * .10, up, rr(-1, 1) * up * .10)), v = to.clone().sub(from).divideScalar(T);
  for (let j = 0; j < 34; j++) { const q = j / 34, e = 1 - (1 - q) ** 2; fw.put(from.clone().lerp(to, e), new V3(rr(-1, 1), -4, rr(-1, 1)), PAL.gold, t + q * T, .55, .62, 1.2); }
  void v; burst(to, t + T, opt.kind ?? pick(['peony', 'peony', 'willow', 'ring', 'crackle', 'palm']), opt.col ?? pick(pals), opt.size ?? rr(72, 118));
}
/* launch places: barges on the harbour and roofs in the city; only those in front of the viewer are used */
const barges = [[-190, 470, 3], [60, 520, 3], [310, 430, 3], [-420, 330, 3], [520, 330, 3], [-620, -578, 262], [-346, -808, 226], [-441, -559, 168], [-180, -330, 20], [-560, -250, 60], [-260, 60, 3]].map(([x, n, y]) => new V3(x, y, -n));
const ahead = () => { const f = camera.getWorldDirection(new V3()).setY(0).normalize(), hw = Math.atan(Math.tan(camera.fov * Math.PI / 360) * camera.aspect) * .92; const l = barges.filter(b => { const d = b.clone().sub(camera.position).setY(0); return d.length() > 260 && d.angleTo(f) < hw; }); return l.length ? l : barges; };
function comet(from, dir, t, col) { for (let j = 0; j < 44; j++) fw.put(from, dir, PAL[col], t + j * .022, 1.7, 2.1 - j * .035, 1.1); }
function fan(t, col) { for (let i = 0; i <= 14; i++) { const u = i / 14; comet(BR.at(u), new V3((u - .5) * 60 + rr(-6, 6), rr(95, 125), rr(-12, 12)), t + Math.abs(u - .5) * .9, col); } }
function waterfall(t) { for (let i = 0; i < (small ? 900 : 2200); i++) { const u = rr(.08, .92), p = BR.deck(u, 24); fw.put(p, new V3(rr(-1, 1), rr(-9, -2), rr(-1, 1)), PAL.white, t + rr(0, 7), rr(1.4, 2.2), 1.1, .7); } }

/* ---------- sound: made in the browser, off until asked for ---------- */
let ac = null, soundOn = false, noise = null;
function boom(delay, size) {
  if (!soundOn || !ac) return; const t = ac.currentTime + Math.min(delay, 4), s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = noise; s.playbackRate.value = rr(.7, 1.1); f.type = 'lowpass'; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(70, t + .9); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.5 * size / 70, t + .012); g.gain.exponentialRampToValueAtTime(.001, t + 1.5); s.connect(f).connect(g).connect(ac.destination); s.start(t); s.stop(t + 1.6);
}

/* ---------- water: a mirror broken up by ripples ---------- */
const water = new Reflector(new THREE.CircleGeometry(8800, 128), { textureWidth: 1024, textureHeight: 512, clipBias: 0.02, multisample: 0,
  shader: { name: 'Harbour', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, time: { value: 0 }, fogC: { value: FOG } },
    vertexShader: 'uniform mat4 textureMatrix; varying vec4 u; varying vec3 w; void main(){ u = textureMatrix*vec4(position,1.); w = (modelMatrix*vec4(position,1.)).xyz; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float time; uniform vec3 fogC; varying vec4 u; varying vec3 w;
    float h(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
    float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
    float hgt(vec2 p){ return n(p*.09+time*vec2(.10,.05))*1.5 + n(p*.27-time*vec2(.13,.19))*.62 + n(p*.8+time*vec2(.32,-.21))*.24; }
    void main(){ float d = distance(w,cameraPosition); vec3 v = normalize(cameraPosition-w); float e = .35+d*.0022;
      float a = hgt(w.xz), bx = hgt(w.xz+vec2(e,0.)), bz = hgt(w.xz+vec2(0.,e)); vec2 g = vec2(bx-a,bz-a)/e; float soft = 1./(1.+d*.0035); vec3 nn = normalize(vec3(-g.x*.20*soft,1.,-g.y*.20*soft));
      vec2 uv = u.xy/u.w; vec2 off = vec2(nn.x*.05, nn.z*.05); vec3 r = vec3(0.); float ws = 0.;
      for(int i=0;i<7;i++){ float k = float(i)/6.; float jit = h(gl_FragCoord.xy*.013+float(i)*7.1)-.5; vec2 q = uv+off*(.55+k*1.1)+vec2(0., -(k*k)*.055 - jit*.006); q = clamp(q,.002,.998); float ww = 1.-.62*k; r += min(texture2D(tDiffuse,q).rgb,vec3(5.))*ww; ws += ww; } r /= ws;
      float f = .06+.94*pow(1.-max(dot(nn,v),0.),3.2); vec3 deep = vec3(.0035,.013,.026)*(1.+a*.5); vec3 c = mix(deep, r*vec3(.86,.93,1.), clamp(f,0.,.90));
      c = mix(c, fogC, 1.-exp(-d*d*.00000005)); gl_FragColor = vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` } });
water.rotation.x = -Math.PI / 2; scene.add(water);


/* ---------- views ---------- */
const controls = new OrbitControls(camera, $('c')); Object.assign(controls, { enableDamping: true, dampingFactor: .05, enablePan: false, minDistance: 90, maxDistance: 1500, maxPolarAngle: Math.PI * .62, rotateSpeed: .45 });
const pcam = D.cams['15'], F = 2821;
const VIEWS = {
  cove: { p: [345, 7, 84], t: [-98, 74, -104], fov: 38 },
  harbour: { p: [196, 7, -240], t: [-62, 72, 40], fov: 42 },
  above: { p: [330, 210, 330], t: [-90, 30, -110], fov: 40 },
  photo: { p: [pcam[0], pcam[2], -pcam[1]], photo: true }
};
let view = 'harbour', idleAt = 0, fly = null, baseFov = 42;
const fit = f => { const a = camera.aspect; return a >= 1.6 ? f : clamp(2 * Math.atan(Math.tan(f * Math.PI / 360) * Math.min(1.75, 1.6 / a)) * 180 / Math.PI, f, 66); };
function go(name, now) {
  view = name; const v = VIEWS[name]; document.querySelectorAll('[data-view]').forEach(b => b.setAttribute('aria-pressed', b.dataset.view === name)); document.body.classList.toggle('comparing', !!v.photo); controls.enabled = !v.photo;
  if (v.photo) { const [e, n, u, yaw, pit, rol] = pcam, dv = new V3(Math.sin(yaw) * Math.cos(pit), Math.sin(pit), -Math.cos(yaw) * Math.cos(pit)); camera.position.set(e, u, -n); camera.up.set(0, 1, 0); camera.lookAt(camera.position.clone().add(dv)); camera.rotateZ(-rol); fly = null; if (!$('real').src) $('real').src = $('real').dataset.src; size(); return; }
  const p = new V3(...v.p), t = new V3(...v.t); baseFov = v.fov; if (camera.aspect < 1) t.y += 14;
  if (now || calm) { camera.position.copy(p); controls.target.copy(t); fly = null; } else fly = { a: camera.position.clone(), b: p, c: controls.target.clone(), d: t, f0: camera.fov, k: 0 };
  camera.fov = fly ? camera.fov : fit(baseFov); camera.updateProjectionMatrix(); if (!fly) { controls.update(); }
}
controls.addEventListener('start', () => { idleAt = 1e9; fly = null; }); controls.addEventListener('end', () => { idleAt = clock + 12; });

/* ---------- picture chain ---------- */
const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: small ? 2 : 4 });
const composer = new EffectComposer(renderer, rt); composer.addPass(new RenderPass(scene, camera)); const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .40, .60, 1.0); composer.addPass(bloom); composer.addPass(new OutputPass());
let ratio = Math.min(devicePixelRatio || 1, small ? 1.4 : 1.5);
function size() {
  const w = innerWidth, h = innerHeight; camera.aspect = w / h;
  if (VIEWS[view].photo) { const s = Math.min(w / 1920, h / 1080); camera.fov = 2 * Math.atan(h / s / 2 / F) * 180 / Math.PI; Object.assign($('real').style, { width: 1920 * s + 'px', height: 1080 * s + 'px' }); } else camera.fov = fit(baseFov);
  camera.updateProjectionMatrix(); renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); composer.setPixelRatio(ratio); composer.setSize(w, h); water.getRenderTarget().setSize(Math.round(w * ratio * .6), Math.round(h * ratio * .6)); fw.px.value = U.lampPx.value = h * ratio / 900;
}
addEventListener('resize', size);

/* ---------- the clock ---------- */
const LOCAL = +new Date(2027, 0, 1), SYD = Date.UTC(2026, 11, 31, 13); let target = LOCAL, shift = 0, show = null;
const left = () => (target - Date.now() - shift) / 1000;
const el = { d: $('d'), h: $('h'), m: $('m'), s: $('s') }; let shown = '';
function clockFace(sec) { const s = Math.max(0, Math.ceil(sec)), v = [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60], key = v.join(); if (key === shown) return; shown = key; const two = n => String(n).padStart(2, '0'); el.d.textContent = v[0]; el.h.textContent = two(v[1]); el.m.textContent = two(v[2]); el.s.textContent = two(v[3]); document.body.classList.toggle('happy', sec <= 0); $('real2').textContent = over() ? 'See midnight again' : 'Back to the countdown'; }
$('now').onclick = () => { shift = target - Date.now() - 10900; show = null; shown = ''; idleAt = clock + 40; };
const over = () => Date.now() >= target;
$('real2').onclick = () => { if (over()) return $('now').onclick(); shift = 0; show = null; shown = ''; };
document.querySelectorAll('[data-view]').forEach(b => b.onclick = () => go(b.dataset.view));
document.querySelectorAll('[data-zone]').forEach(b => b.onclick = () => { target = b.dataset.zone === 'syd' ? SYD : LOCAL; shift = 0; show = null; shown = ''; document.querySelectorAll('[data-zone]').forEach(x => x.setAttribute('aria-pressed', x === b)); });
$('snd').onclick = async () => { soundOn = !soundOn; $('snd').setAttribute('aria-pressed', soundOn); $('snd').textContent = soundOn ? 'Sound on' : 'Sound off'; if (soundOn && !ac) { try { ac = new AudioContext(); noise = ac.createBuffer(1, ac.sampleRate * 1.8, ac.sampleRate); const a = noise.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; } catch { soundOn = false; } } if (ac && ac.state === 'suspended') ac.resume().catch(() => {}); };
$('mix').oninput = e => { $('real').style.opacity = e.target.value / 100; };

/* ---------- the show ---------- */
let nextShell = 3, nextFan = 0, nextFall = 0;
function direct(t, sec) {
  if (sec > 0) { show = null; if (sec > 12 && t > nextShell) { { const b = pick(ahead()); shell(b, b.y * .55 + rr(165, 225), t, { size: rr(54, 76) }); } nextShell = t + rr(4.5, 8.5); } nextFan = nextFall = 0; return; }
  if (!show) { show = { t0: t }; const front = ahead(); for (let i = 0; i < 10; i++) shell(front[i % front.length], front[i % front.length].y * .55 + rr(190, 300), t + i * .06, { kind: 'peony', size: rr(100, 135), fly: 1.0 }); fan(t, 'gold'); nextShell = t + 1.2; nextFan = t + 3; nextFall = t + 9; }
  const age = t - show.t0, heavy = age < 60 ? 1 : age % 40 < 14 ? .8 : .3;
  if (t > nextShell) { const b = view === 'cove' && Math.random() < .4 ? BR.at(rr(.15, .85)) : pick(ahead()); shell(b, Math.max(b.y * .55 + rr(165, 310), b.y + 70), t); nextShell = t + rr(.13, .4) / heavy; }
  if (t > nextFan) { fan(t, pick(pals)); nextFan = t + rr(4, 7) / heavy; }
  if (t > nextFall) { waterfall(t); nextFall = t + rr(16, 24) / heavy; }
}

/* ---------- frame ---------- */
let clock = 0, last = performance.now(), slow = 0, frames = 0; const tmp = new THREE.Color();
function frame(nowMs) {
  requestAnimationFrame(frame); const dt = Math.min(.1, (nowMs - last) / 1000); last = nowMs; clock += dt; tick(dt);
  frames++; if (frames > 90) { slow = slow * .97 + dt * .03; if (slow > .036 && ratio > .7) { ratio = Math.max(.7, ratio * .85); size(); slow = .02; frames = 0; } }
}
function tick(dt) {
  const t = U.time.value = clock, sec = left(); water.material.uniforms.time.value = t; clockFace(sec); direct(t, sec);
  for (let i = events.length - 1; i >= 0; i--) if (events[i].t <= t) events.splice(i, 1)[0].fn(); fw.flush();
  const f = U.flash.value.setRGB(0, 0, 0); for (const l of burstLights) { const a = l.t0 === undefined ? 9 : t - l.t0, k = a < 0 ? 0 : Math.exp(-a * 2.6) * (l.power0 || 0); l.intensity = k * .8; f.add(tmp.copy(l.color).multiplyScalar(k * .20)); }
  /* sails: white light, a slow wash of colour, the last seconds, the year */
  const cyc = (t % 48), wa = sec > 60 ? THREE.MathUtils.smoothstep(cyc, 26, 30) * (1 - THREE.MathUtils.smoothstep(cyc, 43, 47)) : 0, h = (Math.floor(t / 48) * .27 + .52) % 1; tmp.setHSL(h, .85, .5); U.wash.value.set(tmp.r, tmp.g, tmp.b).multiplyScalar(wa);
  if (sec > 0 && sec <= 10.5) { const n = Math.ceil(sec); tmp.setHSL(((n * 47) % 360) / 360, .9, .5); U.wash.value.set(tmp.r, tmp.g, tmp.b).multiplyScalar(.55 + .8 * Math.pow(sec - n + 1, 1.6)); } /* a pulse of light for each of the last ten seconds */
  if (sec <= 0) { tmp.setHSL((.55 + t * .018) % 1, .85, .5); U.wash.value.set(tmp.r, tmp.g, tmp.b); } /* after midnight: coloured light on the sails, no writing */
  if (fly) { fly.k = Math.min(1, fly.k + dt / 3.2); const e = fly.k * fly.k * (3 - 2 * fly.k); camera.position.lerpVectors(fly.a, fly.b, e); camera.position.y += Math.sin(e * Math.PI) * 45; controls.target.lerpVectors(fly.c, fly.d, e); camera.fov = lerp(fly.f0, fit(baseFov), e); camera.updateProjectionMatrix(); if (fly.k >= 1) { fly = null; idleAt = clock + 2; } }
  if (!VIEWS[view].photo) { controls.autoRotate = !calm && !fly && clock > idleAt; controls.autoRotateSpeed = .10 * Math.sin((clock - Math.min(idleAt, clock)) * .06); controls.update(dt); if (camera.position.y < 3.5) camera.position.y = 3.5; }
  sky.position.copy(camera.position).setY(0); composer.render(dt);
}
size(); go('harbour', true);
window.__x = { go, renderer, scene, camera, shell, burst, barges, fan, waterfall, set shift(v) { shift = v; }, get target() { return target; }, tick, get clock() { return clock; }, set clock(v) { clock = v; }, get ratio() { return ratio; } };
const ready = () => { tick(0); document.body.classList.add('ready'); last = performance.now(); requestAnimationFrame(frame); };
(document.fonts?.load ? Promise.race([document.fonts.load('700 100px "Hanken Grotesk"'), new Promise(r => setTimeout(r, 1500))]) : Promise.resolve()).then(ready, ready);
