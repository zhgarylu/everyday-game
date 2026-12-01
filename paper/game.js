// 纸上星海 · 回声游戏厅
// 折纸立体书里的三族即时战略：铁盒联邦、墨菌巢群、晶纸圣殿。采晶片、在建造位上折起建筑、出兵、插旗推平对面主基地。
import * as THREE from 'three';
import { groundTextures, wallTexture, petalTexture, crystalTexture, holyTexture, fleshTexture, mulberry, canvas as mkCanvas, grain } from './art.js';
import { unitFrames, portrait } from './units.js';
import { CMDR, GUIDE } from './talk.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { MW, MD, HX, HZ, POP_MAX, UNITS, BUILDS, FACTIONS, PADS, FIELDS, ROCKS, DIFF } from './data.js';

/* ================= 常量与工具 ================= */
const $ = (id) => document.getElementById(id);
const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[(Math.random() * a.length) | 0];
const easeOutBack = (t) => { const c1 = 1.6, c3 = c1 + 1, x = clamp(t, 0, 1) - 1; return 1 + c3 * x * x * x + c1 * x * x; };
const easeOut = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const FW = 128, FD = 80, CW = 64, CD = 40;
const TEAM_COL = ['#2f6fd0', '#d0402f'];
const Q = { on: false };       // 快进模拟时关掉特效和声音

/* ================= 渲染器与场景 ================= */
const cv = $('cv');
const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: /shot/.test(location.search) });
const LOWQ = Math.min(window.innerWidth, window.innerHeight) < 500;
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, LOWQ ? 1.5 : 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
scene.background = new THREE.Color('#2a2524');
scene.fog = new THREE.Fog('#2a2524', 90, 220);
const camera = new THREE.PerspectiveCamera(34, 1, 0.5, 500);
scene.add(new THREE.HemisphereLight('#fff1dc', '#5a4636', 0.95));
const sun = new THREE.DirectionalLight('#ffe8c8', 1.7);
sun.position.set(-22, 46, 24); sun.castShadow = true;
sun.shadow.mapSize.set(LOWQ ? 1024 : 2048, LOWQ ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 30, bottom: -30, near: 10, far: 120 });
sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02;
scene.add(sun); scene.add(sun.target);
// 后期：辉光 + 移轴景深（上下虚、中间实，像拍桌上的模型）
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.3, 0.5, 0.9);
composer.addPass(bloom);
const tilt = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uRes: { value: new THREE.Vector2(1, 1) }, uFocus: { value: 0.47 }, uBand: { value: 0.26 }, uAmt: { value: 1 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 uRes; uniform float uFocus, uBand, uAmt; varying vec2 vUv;
    void main(){
      vec4 c0 = texture2D(tDiffuse, vUv); vec3 col = c0.rgb;
      float coc = smoothstep(uBand * 0.5, 0.55, abs(vUv.y - uFocus) + abs(vUv.x - 0.5) * 0.12) * uAmt;
      if (coc > 0.01) {
        vec3 acc = vec3(0.0); float ws = 0.0; float rad = coc * 0.006; vec2 asp = vec2(1.0, uRes.x / max(uRes.y, 1.0));
        for (int i = 0; i < 14; i++) { float fi = float(i) + 0.5; float r = sqrt(fi / 14.0) * rad; float a = fi * 2.39996; vec3 s = texture2D(tDiffuse, clamp(vUv + vec2(cos(a), sin(a)) * r * asp, 0.002, 0.998)).rgb; acc += s; ws += 1.0; }
        col = mix(col, acc / ws, clamp(coc, 0.0, 1.0));
      }
      vec2 d = vUv - 0.5; col *= 1.0 - dot(d, d) * 0.35;
      gl_FragColor = vec4(col, c0.a);
    }`,
});
composer.addPass(tilt);
composer.addPass(new OutputPass());
let HIQ = !LOWQ;
try { const q = localStorage.getItem('echo_paper_q'); if (q) HIQ = q === '1'; } catch (e) { /* 无所谓 */ }

const tex = (c, srgb = true) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
const globalU = { uTime: { value: 0 } };
// 纸材质：铅笔稿 → 水彩，按 uReveal 从噪声边缘晕开；uHit 受击泛红；uShield 护盾泛青
function paperMat(set, o = {}) {
  const m = new THREE.MeshStandardMaterial({ map: set.paint, roughness: o.rough ?? 0.85, metalness: 0, side: o.double ? THREE.DoubleSide : THREE.FrontSide, flatShading: !!o.flat,
    color: o.color || '#ffffff', emissive: new THREE.Color('#ffffff'), emissiveMap: set.glow || null, emissiveIntensity: set.glow ? (o.glowK ?? 1) : 0 });
  const U = { uReveal: { value: o.reveal ?? 1 }, uHit: { value: 0 }, uSh: { value: 0 } };
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uSketch = { value: set.sketch };
    sh.uniforms.uReveal = U.uReveal; sh.uniforms.uHit = U.uHit; sh.uniforms.uSh = U.uSh; sh.uniforms.uTime = globalU.uTime;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D uSketch; uniform float uReveal, uHit, uSh, uTime; varying vec3 vWP;
      float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n21(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }`)
      .replace('#include <map_fragment>', `
        vec4 pS = texture2D(map, vMapUv); vec4 sS = texture2D(uSketch, vMapUv);
        float nn = n21(vWP.xz * 0.9 + vWP.y * 1.3) * 0.7 + n21(vWP.xz * 3.1) * 0.3;
        float rv = smoothstep(nn * 0.5, nn * 0.5 + 0.5, uReveal);
        vec3 cc = mix(sS.rgb, pS.rgb, rv) * (1.0 - sin(rv * 3.14159) * 0.12);
        cc = mix(cc, vec3(1.0, 0.25, 0.15), uHit * 0.55);
        diffuseColor *= vec4(cc, 1.0);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance *= smoothstep(0.6, 1.0, uReveal) * (0.8 + 0.2 * sin(uTime * 3.0 + vWP.x));
        totalEmissiveRadiance += vec3(0.25, 0.85, 1.0) * uSh * 0.6;`);
  };
  m.customProgramCacheKey = () => 'paper' + (set.glow ? 'g' : '') + (o.double ? 'd' : '');
  return { m, U };
}
function texSet(fn) { return { paint: tex(fn('paint')), sketch: tex(fn('sketch')), glow: tex(fn('glow')) }; }
const SETS = {};
for (const k of ['hq', 'rax', 'fac', 'sup', 'tur', 'roof']) SETS[k] = texSet((m) => wallTexture(k, m, k.length * 3 + 1));
SETS.petal = texSet(petalTexture);
SETS.crystal = texSet(crystalTexture);
SETS.holy = texSet(holyTexture);
SETS.flesh = texSet(fleshTexture);
const edgeMat = new THREE.MeshStandardMaterial({ color: '#c9b38f', roughness: 0.95 });
const steelMat = new THREE.MeshStandardMaterial({ color: '#5a5650', roughness: 0.6, metalness: 0.2 });
const boneMat = new THREE.MeshStandardMaterial({ color: '#e8dcc0', roughness: 0.7, flatShading: true });
const goldMat = new THREE.MeshStandardMaterial({ color: '#e6bf62', roughness: 0.45, metalness: 0.15, emissive: '#5a3c08', emissiveIntensity: 0.35 });
const cyanMat = new THREE.MeshStandardMaterial({ color: '#7fe8ff', emissive: '#3fc8ff', emissiveIntensity: 1.2, roughness: 0.3, transparent: true, opacity: 0.92 });
const sporeMat = new THREE.MeshStandardMaterial({ color: '#c8e05a', emissive: '#9ad040', emissiveIntensity: 0.9, roughness: 0.4 });

/* ================= 书桌与立体书 ================= */
function woodTex() {
  const c = mkCanvas(512, 512), g = c.getContext('2d'), r = mulberry(9);
  g.fillStyle = '#4a2f1e'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 140; i++) { const y = r() * 512; g.strokeStyle = `rgba(${r() < 0.5 ? '30,16,8' : '110,70,40'},${0.15 + r() * 0.25})`; g.lineWidth = 1 + r() * 3; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= 512; x += 32) g.lineTo(x, y + Math.sin(x * 0.02 + i) * 4); g.stroke(); }
  const t = tex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(8, 8); return t;
}
const desk = new THREE.Mesh(new THREE.PlaneGeometry(420, 420), new THREE.MeshStandardMaterial({ map: woodTex(), roughness: 0.75 }));
desk.rotation.x = -Math.PI / 2; desk.position.y = -1.6; desk.receiveShadow = true; scene.add(desk);
const cover = new THREE.Mesh(new THREE.BoxGeometry(MW + 5, 0.5, MD + 5), new THREE.MeshStandardMaterial({ color: '#1f3a6e', roughness: 0.7 }));
cover.position.y = -1.35; cover.receiveShadow = true; cover.castShadow = true; scene.add(cover);
function pageEdgeTex() {
  const c = mkCanvas(64, 256), g = c.getContext('2d'); g.fillStyle = '#efe6d2'; g.fillRect(0, 0, 64, 256);
  for (let y = 0; y < 256; y += 3) { g.fillStyle = `rgba(120,100,80,${0.15 + Math.random() * 0.2})`; g.fillRect(0, y, 64, 1); }
  return tex(c);
}
const pageMat = new THREE.MeshStandardMaterial({ map: pageEdgeTex(), roughness: 0.95 });
const BOOK = { L: new THREE.Group(), R: new THREE.Group() };
scene.add(BOOK.L, BOOK.R);
const ground = {};
{
  const T = groundTextures(2048, 1280, 16, 10, [[0.55, 0.25, 0.035, 'crater'], [0.52, 0.72, 0.03, 'crater'], [0.62, 0.48, 0.024, 'mesa'], [0.39, 0.66, 0.02, 'mesa'], [0.78, 0.18, 0.03, 'crater'], [0.2, 0.86, 0.025, 'crater'], [0.3, 0.12, 0.02, 'mesa']]);
  ground.paint = tex(T.paint); ground.sketch = tex(T.sketch);
  ground.fogData = new Uint8Array(FW * FD * 4); ground.fog = new THREE.DataTexture(ground.fogData, FW, FD); ground.fog.magFilter = ground.fog.minFilter = THREE.LinearFilter; ground.fog.needsUpdate = true;
  ground.creepData = new Uint8Array(CW * CD * 4); ground.creep = new THREE.DataTexture(ground.creepData, CW, CD); ground.creep.magFilter = ground.creep.minFilter = THREE.LinearFilter; ground.creep.needsUpdate = true;
  const mat = new THREE.MeshStandardMaterial({ map: ground.paint, roughness: 0.92 });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uSketch = { value: ground.sketch }; sh.uniforms.uFog = { value: ground.fog }; sh.uniforms.uCreep = { value: ground.creep }; sh.uniforms.uTime = globalU.uTime;
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D uSketch, uFog, uCreep; uniform float uTime;
      float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n21(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }`)
      .replace('#include <map_fragment>', `
        vec2 bp = vMapUv * vec2(${MW}.0, ${MD}.0);
        vec4 pS = texture2D(map, vMapUv); vec4 sS = texture2D(uSketch, vMapUv);
        vec2 fuv = vec2(vMapUv.x, 1.0 - vMapUv.y);
        vec4 fg = texture2D(uFog, fuv);
        float nn = n21(bp * 0.8) * 0.65 + n21(bp * 2.7) * 0.35;
        float ex = smoothstep(0.3, 0.7, fg.r + (nn - 0.5) * 0.55);
        float vs = smoothstep(0.3, 0.7, fg.g + (nn - 0.5) * 0.45);
        vec3 cc = mix(sS.rgb, pS.rgb, ex);
        cc *= mix(1.0, 0.8, ex * (1.0 - vs));
        cc *= 1.0 - sin(ex * 3.14159) * 0.1;
        float cr = texture2D(uCreep, fuv).r;
        float cm = smoothstep(0.35, 0.65, cr + (nn - 0.5) * 0.4);
        vec3 crc = mix(vec3(0.27, 0.08, 0.31), vec3(0.52, 0.2, 0.55), n21(bp * 1.3));
        vec2 cell = fract(bp * 1.1) - 0.5; float dot0 = smoothstep(0.1, 0.05, length(cell + vec2(h21(floor(bp*1.1)) - 0.5) * 0.5));
        crc = mix(crc, vec3(0.85, 0.95, 0.42), dot0 * (0.6 + 0.4 * sin(uTime * 2.0 + h21(floor(bp*1.1)) * 6.0)));
        cc = mix(cc, mix(cc * vec3(0.8, 0.6, 0.85), crc, ex), cm);
        diffuseColor *= vec4(cc, 1.0);`);
  };
  for (const side of ['L', 'R']) {
    const geo = new THREE.PlaneGeometry(MW / 2, MD, 1, 1);
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 0.5 + (side === 'R' ? 0.5 : 0));
    const m = new THREE.Mesh(geo, mat);
    m.rotation.x = -Math.PI / 2; m.position.set(side === 'R' ? MW / 4 : -MW / 4, 0.01, 0); m.receiveShadow = true;
    const block = new THREE.Mesh(new THREE.BoxGeometry(MW / 2 + 0.3, 1.3, MD + 0.8), [pageMat, pageMat, edgeMat, edgeMat, pageMat, pageMat]);
    block.position.set(side === 'R' ? MW / 4 + 0.15 : -MW / 4 - 0.15, -0.66, 0); block.castShadow = true; block.receiveShadow = true;
    BOOK[side].add(m, block);
  }
}
function setBookOpen(k) { BOOK.R.rotation.z = (1 - easeOut(k)) * Math.PI * 0.999; BOOK.R.position.y = Math.sin(k * Math.PI) * 0.6; }
setBookOpen(0);

/* ================= 立牌单位（实例化，三帧） ================= */
const ARMY = {};
const CAP = { scv: 50, drone: 50, probe: 50, marine: 100, firebat: 60, tank: 30, kite: 30, crawler: 140, spitter: 80, flyer: 40, behemoth: 20, blade: 70, lancer: 60, crane: 14 };
const dummy = new THREE.Object3D(); dummy.rotation.order = 'YXZ';
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
const baseGeo = new THREE.CylinderGeometry(0.34, 0.38, 0.07, 16).translate(0, 0.035, 0);
for (const k of Object.keys(CAP)) {
  const T = unitFrames(k);
  const geo = new THREE.PlaneGeometry(T.w, T.h).translate(0, T.h / 2 - T.foot + 0.06, 0);
  const A = { fr: {}, w: T.w, h: T.h, n: {} };
  for (const f of ['a', 'b', 'x']) {
    const map = tex(T[f].paint), glow = tex(T[f].glow);
    const mat = new THREE.MeshStandardMaterial({ map, emissiveMap: glow, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 1.4, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.85 });
    const card = new THREE.InstancedMesh(geo, mat, CAP[k]);
    card.castShadow = true; card.frustumCulled = false;
    card.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: 0.5 });
    card.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(CAP[k] * 3).fill(1), 3);
    for (let i = 0; i < CAP[k]; i++) card.setMatrixAt(i, ZERO);
    scene.add(card); A.fr[f] = card; A.n[f] = 0;
  }
  const base = new THREE.InstancedMesh(baseGeo, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.8 }), CAP[k]);
  base.frustumCulled = false; base.receiveShadow = true;
  base.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(CAP[k] * 3).fill(1), 3);
  for (let i = 0; i < CAP[k]; i++) base.setMatrixAt(i, ZERO);
  scene.add(base); A.base = base; A.bn = 0;
  ARMY[k] = A;
}
const tintC = new THREE.Color();

/* ================= 特效池 ================= */
function pool(geo, mat, n) { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); for (let i = 0; i < n; i++) m.setMatrixAt(i, ZERO); scene.add(m); return { m, n, items: [] }; }
const FX = {
  paper: pool(new THREE.PlaneGeometry(1, 1), new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), 900),
  smoke: pool(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ flatShading: true }), 300),
  glow: pool(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, map: tex((() => { const c = mkCanvas(64, 64), g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 1, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return c; })()) }), 700),
  beam: pool(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), 220),
  ball: pool(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshStandardMaterial({ roughness: 0.6 }), 160),
};
const PAPER_COLS = ['#f3ead6', '#e3b232', '#1f3a6e', '#c2482c', '#d9c6a0', '#7a2c78', '#b4579a'];
function addFx(kind, o) { const P = FX[kind]; if (P.items.length >= P.n) P.items.shift(); P.items.push(Object.assign({ life: 0, max: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: 0.2, col: '#ffffff', g: 0, rot: 0, vr: 0 }, o)); }
function confetti(x, y, z, n, cols = PAPER_COLS, pow = 1) {
  if (Q.on) return;
  for (let i = 0; i < n; i++) { const a = Math.random() * TAU, sp = rnd(1.5, 5) * pow; addFx('paper', { x, y, z, vx: Math.cos(a) * sp, vy: rnd(3, 8) * pow, vz: Math.sin(a) * sp, s: rnd(0.12, 0.32) * Math.sqrt(pow), col: pick(cols), g: 14, max: rnd(1.2, 2.2), rot: Math.random() * TAU, vr: rnd(-12, 12), ax: Math.random(), ay: Math.random() }); }
}
function puff(x, y, z, n, col = '#8a7f74', s = 0.5, up = 1.5) { if (Q.on) return; for (let i = 0; i < n; i++) addFx('smoke', { x: x + rnd(-0.5, 0.5), y, z: z + rnd(-0.5, 0.5), vx: rnd(-1, 1), vy: rnd(0.4, up), vz: rnd(-1, 1), s: s * rnd(0.6, 1.2), grow: 1.2, col, max: rnd(0.7, 1.4) }); }
function flash(x, y, z, s, col, max = 0.18) { if (Q.on) return; addFx('glow', { x, y, z, s, col, max, grow: 0.6 }); }
function beam(a, b, col = '#ffe08a', th = 0.06, max = 0.07) { if (Q.on) return; addFx('beam', { x: a.x, y: a.y, z: a.z, bx: b.x, by: b.y, bz: b.z, th, col, max }); }
const _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _e = new THREE.Euler(), _c = new THREE.Color();
function updFx(dt) {
  for (const k in FX) {
    const P = FX[k], A = P.items;
    for (let i = A.length - 1; i >= 0; i--) {
      const p = A[i]; p.life += dt;
      if (p.life >= p.max) { A.splice(i, 1); continue; }
      p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      if (k === 'paper') { if (p.y < 0.03) { p.y = 0.03; p.vx *= 0.6; p.vz *= 0.6; p.vy = 0; p.vr *= 0.8; } else { p.vx *= 0.985; p.vz *= 0.985; } p.rot += p.vr * dt; }
      if (k === 'smoke') { p.vx *= 0.96; p.vz *= 0.96; p.s += (p.grow || 0) * dt; }
      if (k === 'glow') p.s += (p.grow || 0) * dt * p.s;
    }
  }
}
function drawFx(cam) {
  for (const k in FX) {
    if (k === 'ball') continue;
    const P = FX[k], A = P.items, M = P.m;
    for (let i = 0; i < P.n; i++) {
      const p = A[i];
      if (!p) { if (i < (P.last || 0)) M.setMatrixAt(i, ZERO); else break; continue; }
      const a = 1 - p.life / p.max;
      if (k === 'beam') {
        _v.set(p.bx - p.x, p.by - p.y, p.bz - p.z); const L = _v.length();
        dummy.position.set((p.x + p.bx) / 2, (p.y + p.by) / 2, (p.z + p.bz) / 2);
        dummy.quaternion.setFromUnitVectors(_v2.set(0, 0, 1), _v.normalize());
        dummy.scale.set(p.th * a, p.th * a, L);
      } else if (k === 'paper') {
        dummy.position.set(p.x, p.y, p.z); _e.set(p.rot * p.ax * 2, p.rot, p.rot * p.ay); dummy.quaternion.setFromEuler(_e);
        const s = p.s * Math.min(1, a * 4); dummy.scale.set(s, s * 0.7, s);
      } else if (k === 'glow') {
        dummy.position.set(p.x, p.y, p.z); dummy.quaternion.copy(cam.quaternion); dummy.scale.setScalar(p.s * (0.4 + 0.6 * a));
      } else if (k === 'smoke') {
        dummy.position.set(p.x, p.y, p.z); dummy.quaternion.identity(); dummy.scale.setScalar(p.s * Math.min(1, a * 2));
      } else { dummy.position.set(p.x, p.y, p.z); dummy.quaternion.identity(); dummy.scale.setScalar(p.s); }
      dummy.updateMatrix(); M.setMatrixAt(i, dummy.matrix);
      _c.set(p.col); if (k === 'glow' || k === 'beam') _c.multiplyScalar(Math.min(1, a * 1.5)); M.setColorAt(i, _c);
    }
    P.last = A.length;
    M.instanceMatrix.needsUpdate = true; if (M.instanceColor) M.instanceColor.needsUpdate = true;
  }
}

function addFold(root, w, d, h, wallSet, roofSet, reveal = 0) {
  const { m: wm, U: wU } = paperMat(wallSet, { double: true, reveal });
  const { m: rm, U: rU } = paperMat(roofSet || wallSet, { double: true, reveal });
  const th = 0.07, E = edgeMat;
  const mk = (geo, mats, x, y, z) => { const m = new THREE.Mesh(geo, mats); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; return m; };
  const front = new THREE.Group(); front.position.set(0, 0, d / 2); front.add(mk(new THREE.BoxGeometry(w, h, th), [E, E, E, E, wm, wm], 0, h / 2, 0));
  const back = new THREE.Group(); back.position.set(0, 0, -d / 2); back.add(mk(new THREE.BoxGeometry(w, h, th), [E, E, E, E, wm, wm], 0, h / 2, 0));
  const left = new THREE.Group(); left.position.set(-w / 2, 0, 0); left.add(mk(new THREE.BoxGeometry(th, h, d), [wm, wm, E, E, E, E], 0, h / 2, 0));
  const right = new THREE.Group(); right.position.set(w / 2, 0, 0); right.add(mk(new THREE.BoxGeometry(th, h, d), [wm, wm, E, E, E, E], 0, h / 2, 0));
  const roof = new THREE.Group(); roof.position.set(0, h, 0); roof.add(mk(new THREE.BoxGeometry(w + 0.12, th, d + 0.12), [E, E, rm, rm, E, E], 0, 0, -d / 2));
  front.add(roof); root.add(front, back, left, right);
  return { U: [wU, rU], set(f) {
    const wf = easeOutBack(clamp(f * 1.3, 0, 1)), rf = easeOutBack(clamp((f - 0.4) * 1.7, 0, 1));
    front.rotation.x = lerp(Math.PI * 0.495, 0, wf); back.rotation.x = lerp(-Math.PI * 0.495, 0, wf);
    left.rotation.z = lerp(Math.PI * 0.495, 0, wf); right.rotation.z = lerp(-Math.PI * 0.495, 0, wf);
    roof.rotation.x = lerp(-Math.PI * 0.5, 0, rf);
  } };
}
function petalGeo(w, len) {
  const g = new THREE.PlaneGeometry(w, len, 1, 6); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) + len / 2, t = y / len; p.setXYZ(i, p.getX(i) * (1 - t * t * 0.85), y, -Math.sin(t * Math.PI * 0.9) * len * 0.12); }
  g.computeVertexNormals(); return g;
}

/* ================= 三族建筑 ================= */
const ringMat = [0, 1].map((t) => new THREE.MeshBasicMaterial({ color: TEAM_COL[t], transparent: true, opacity: 0.55, depthWrite: false }));
const bubbleMat = new THREE.MeshBasicMaterial({ color: '#6fe8ff', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
function buildMesh(type, team) {
  const B = BUILDS[type], root = new THREE.Group();
  const Us = [], parts = [], spin = [];
  let head = null, bubble = null, fold = null;
  const pm = (set, o) => { const r = paperMat(set, o); Us.push(r.U); return r.m; };
  const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; return m; };
  // 部件：随折叠进度从地面长出来（delay 越大越晚出现）
  const part = (obj, delay = 0.3, k = 2.2, axis = 'y') => { const g = new THREE.Group(); g.add(obj); root.add(g); parts.push({ g, delay, k, axis }); return g; };
  // 地上一圈阵营色
  const ring = new THREE.Mesh(new THREE.RingGeometry(B.r + 0.15, B.r + 0.45, 40), ringMat[team]); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.04; root.add(ring);
  const F = B.fac;
  if (F === 'box') {
    const size = { hq: [5, 4, 2.6], rax: [3.6, 3, 2.1], fac: [4.2, 3.4, 2.4], port: [4, 3.6, 1.5], sup: [2.4, 2.4, 1.5], tur: [2, 2, 0.9] }[type];
    const [w, d, h] = size;
    fold = addFold(root, w, d, h, SETS[type === 'port' ? 'fac' : type], SETS.roof); Us.push(...fold.U);
    if (type === 'hq') {
      part(mesh(new THREE.BoxGeometry(1.5, 2.0, 1.5), pm(SETS.hq), 1.2, h + 1.0, -0.6), 0.65, 3);
      part(mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.4, 6), steelMat, 1.2, h + 3.2, -0.6), 0.75, 3);
      const dish = mesh(new THREE.ConeGeometry(0.7, 0.35, 12, 1, true), pm(SETS.roof, { double: true }), -1.3, h + 0.5, 0.8); dish.rotation.x = Math.PI; part(dish, 0.7, 3);
    } else if (type === 'rax') {
      part(mesh(new THREE.CylinderGeometry(0.05, 0.05, 2, 6), steelMat, -1.4, h + 1, 1.1), 0.7, 3);
      part(mesh(new THREE.PlaneGeometry(0.9, 0.55), new THREE.MeshStandardMaterial({ color: TEAM_COL[team], side: THREE.DoubleSide }), -0.95, h + 1.7, 1.1), 0.75, 3);
    } else if (type === 'fac') {
      part(mesh(new THREE.CylinderGeometry(0.45, 0.55, 2.2, 10), pm(SETS.fac), 1.3, h + 1.1, -0.8), 0.65, 3);
      part(mesh(new THREE.CylinderGeometry(0.35, 0.42, 1.5, 10), pm(SETS.fac), 0.3, h + 0.75, -0.9), 0.7, 3);
    } else if (type === 'port') {
      part(mesh(new THREE.CylinderGeometry(0.55, 0.65, 2.6, 8), pm(SETS.hq), -1.4, h + 1.3, -1.1), 0.6, 3);
      part(mesh(new THREE.BoxGeometry(1.5, 0.7, 1.5), cyanMat, -1.4, h + 2.9, -1.1), 0.75, 3);
      const strip = mesh(new THREE.PlaneGeometry(2.6, 0.5), new THREE.MeshStandardMaterial({ color: '#e3b232' }), 0.5, h + 0.06, 0.6); strip.rotation.x = -Math.PI / 2; part(strip, 0.7, 3);
    } else if (type === 'sup') {
      const c2 = mesh(new THREE.BoxGeometry(1.6, 0.9, 1.6), pm(SETS.sup), 0.1, h + 0.45, 0); c2.rotation.y = 0.35; part(c2, 0.65, 3);
    } else if (type === 'tur') {
      head = new THREE.Group();
      head.add(mesh(new THREE.BoxGeometry(1.2, 0.7, 1.2), pm(SETS.tur), 0, 0.35, 0));
      const bar = mesh(new THREE.CylinderGeometry(0.11, 0.13, 1.5, 8), steelMat, 0.9, 0.42, 0.18); bar.rotation.z = Math.PI / 2; head.add(bar);
      const bar2 = bar.clone(); bar2.position.z = -0.18; head.add(bar2);
      const hg = new THREE.Group(); hg.position.y = h; hg.add(head); part(hg, 0.6, 3);
    }
  } else if (F === 'swarm') {
    const flesh = pm(SETS.flesh), petal = pm(SETS.petal, { double: true });
    if (type === 'hive' || type === 'pod') {
      const big = type === 'hive', R = big ? 2.8 : 1.0, n = big ? 10 : 6, len = big ? 4.6 : 1.8;
      const petals = [];
      for (let i = 0; i < n; i++) { const g = new THREE.Group(); g.rotation.y = i / n * TAU; root.add(g); const hinge = new THREE.Group(); hinge.position.set(0, 0, R); g.add(hinge); hinge.add(mesh(petalGeo(R * (big ? 0.95 : 1.4), len), petal)); petals.push(hinge); }
      const core = mesh(new THREE.SphereGeometry(big ? 1.4 : 0.85, 16, 12), big ? sporeMat : flesh, 0, big ? 1.2 : 0.9, 0); core.scale.y = big ? 1 : 1.25; part(core, 0.3, 2);
      if (big) for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * TAU, rr = R + 1.4; const s = mesh(new THREE.ConeGeometry(0.22, 2.2, 5), boneMat, Math.cos(a) * rr, 1.0, Math.sin(a) * rr); s.rotation.z = Math.cos(a) * 0.5; s.rotation.x = -Math.sin(a) * 0.5; part(s, 0.4 + i * 0.02, 2.5); }
      else for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; part(mesh(new THREE.SphereGeometry(0.14, 8, 6), sporeMat, Math.cos(a) * 0.75, 1.25 + Math.sin(i * 2) * 0.2, Math.sin(a) * 0.75), 0.6, 3); }
      parts.push({ custom: (f, t) => { for (let i = 0; i < petals.length; i++) { const k = easeOutBack(clamp(f * 1.4 - i * 0.04, 0, 1)); petals[i].rotation.x = lerp(Math.PI * 0.48, (big ? -0.62 : -0.35) + Math.sin(t * 1.6 + i) * 0.03, k); } } });
    } else if (type === 'pool') {
      const petals = [];
      for (let i = 0; i < 9; i++) { const g = new THREE.Group(); g.rotation.y = i / 9 * TAU; root.add(g); const hinge = new THREE.Group(); hinge.position.set(0, 0, 1.8); g.add(hinge); hinge.add(mesh(petalGeo(1.4, 1.8), petal)); petals.push(hinge); }
      const pool = mesh(new THREE.CircleGeometry(1.75, 28), new THREE.MeshStandardMaterial({ color: '#7ac04a', emissive: '#4a9a20', emissiveIntensity: 0.8, roughness: 0.2 }), 0, 0.3, 0); pool.rotation.x = -Math.PI / 2; part(pool, 0.4, 3);
      for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.5; const s = mesh(new THREE.ConeGeometry(0.16, 1.8, 5), boneMat, Math.cos(a) * 0.9, 0.9, Math.sin(a) * 0.9); s.rotation.z = Math.cos(a) * 0.4; part(s, 0.55, 3); }
      parts.push({ custom: (f, t) => { for (let i = 0; i < petals.length; i++) { const k = easeOutBack(clamp(f * 1.4 - i * 0.04, 0, 1)); petals[i].rotation.x = lerp(Math.PI * 0.48, 0.35 + Math.sin(t * 2 + i) * 0.05, k); } } });
    } else if (type === 'spire') {
      const hs = [[1.5, 1.6], [1.15, 1.5], [0.8, 1.4], [0.45, 1.3]]; let y = 0;
      hs.forEach(([r, h], i) => { const c = mesh(new THREE.ConeGeometry(r, h * 1.4, 7), flesh, 0, y + h * 0.7, 0); c.rotation.y = i * 0.5; part(c, 0.15 + i * 0.12, 2.6); y += h * 0.85; });
      const tip = mesh(new THREE.SphereGeometry(0.35, 12, 8), sporeMat, 0, y + 0.6, 0); part(tip, 0.7, 3); spin.push({ o: tip, bob: 1 });
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; const s = mesh(new THREE.ConeGeometry(0.12, 1.4, 4), boneMat, Math.cos(a) * 1.2, 1.2, Math.sin(a) * 1.2); s.rotation.z = Math.cos(a) * 0.8; s.rotation.x = -Math.sin(a) * 0.8; part(s, 0.5, 3); }
    } else if (type === 'den') {
      const mound = mesh(new THREE.SphereGeometry(2.1, 16, 10, 0, TAU, 0, Math.PI / 2), flesh, 0, 0, 0); mound.scale.y = 0.55; part(mound, 0.05, 2.4);
      for (let i = 0; i < 6; i++) { const rib = mesh(new THREE.TorusGeometry(1.9, 0.16, 6, 16, Math.PI), boneMat, 0, 0, -1.6 + i * 0.64); rib.scale.y = 1.3 - Math.abs(i - 2.5) * 0.12; part(rib, 0.3 + i * 0.05, 2.6); }
      part(mesh(new THREE.SphereGeometry(0.35, 10, 8), sporeMat, 0, 1.1, 0), 0.6, 3);
    } else if (type === 'spine') {
      const mound = mesh(new THREE.SphereGeometry(1.2, 12, 8, 0, TAU, 0, Math.PI / 2), flesh); mound.scale.y = 0.5; part(mound, 0, 2.4);
      head = new THREE.Group();
      const c = mesh(new THREE.ConeGeometry(0.42, 2.8, 6), boneMat, 0, 1.4, 0); head.add(c);
      for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; const s = mesh(new THREE.ConeGeometry(0.12, 0.9, 4), boneMat, Math.cos(a) * 0.4, 1.0 + i * 0.3, Math.sin(a) * 0.4); s.rotation.z = Math.cos(a) * 1.1; s.rotation.x = -Math.sin(a) * 1.1; head.add(s); }
      head.add(mesh(new THREE.SphereGeometry(0.2, 8, 6), sporeMat, 0, 2.6, 0));
      const hg = new THREE.Group(); hg.position.y = 0.3; hg.add(head); part(hg, 0.35, 2.4);
    }
  } else {
    // 晶纸圣殿
    const holy = pm(SETS.holy, { flat: true });
    bubble = new THREE.Mesh(new THREE.SphereGeometry(B.r * 1.25, 20, 14), bubbleMat.clone()); bubble.position.y = B.r * 0.5; root.add(bubble);
    if (type === 'nexus') {
      part(mesh(new THREE.CylinderGeometry(2.8, 3.1, 0.7, 8), holy, 0, 0.35, 0), 0, 2.4);
      part(mesh(new THREE.TorusGeometry(2.4, 0.12, 6, 32), goldMat, 0, 0.75, 0).rotateX(Math.PI / 2), 0.25, 3);
      for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + Math.PI / 4; const p = mesh(new THREE.BoxGeometry(1.2, 2.6, 0.3), holy, Math.cos(a) * 1.9, 1.9, Math.sin(a) * 1.9); p.rotation.y = -a + Math.PI / 2; p.rotation.x = 0.25; part(p, 0.2 + i * 0.06, 2.4); }
      const gem = mesh(new THREE.OctahedronGeometry(1, 0), cyanMat, 0, 3.6, 0); gem.scale.set(1.0, 1.7, 1.0); part(gem, 0.6, 2.4); spin.push({ o: gem, rot: 0.8, bob: 0.2 });
      for (let i = 0; i < 3; i++) { const sh = mesh(new THREE.TetrahedronGeometry(0.28, 0), goldMat, 0, 3.6, 0); part(sh, 0.75, 3); spin.push({ o: sh, orbit: 1.9, ph: i / 3 * TAU, y: 3.6 }); }
    } else if (type === 'pylon') {
      part(mesh(new THREE.CylinderGeometry(0.9, 1.1, 0.35, 6), holy, 0, 0.17, 0), 0, 2.4);
      const gem = mesh(new THREE.OctahedronGeometry(1, 0), cyanMat, 0, 2.0, 0); gem.scale.set(0.65, 1.5, 0.65); part(gem, 0.3, 2.4); spin.push({ o: gem, rot: 1.2, bob: 0.15 });
      part(mesh(new THREE.TorusGeometry(0.95, 0.06, 6, 24), goldMat, 0, 1.2, 0).rotateX(Math.PI / 2), 0.5, 3);
    } else if (type === 'gate') {
      part(mesh(new THREE.BoxGeometry(3.6, 0.35, 1.6), holy, 0, 0.17, 0), 0, 2.4);
      part(mesh(new THREE.BoxGeometry(0.65, 3.0, 0.8), holy, -1.4, 1.85, 0), 0.15, 2.4);
      part(mesh(new THREE.BoxGeometry(0.65, 3.0, 0.8), holy, 1.4, 1.85, 0), 0.2, 2.4);
      part(mesh(new THREE.BoxGeometry(3.8, 0.5, 1.0), goldMat, 0, 3.55, 0), 0.4, 3);
      const portal = mesh(new THREE.PlaneGeometry(2.1, 2.7), new THREE.MeshBasicMaterial({ color: '#7fe8ff', transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false }), 0, 1.85, 0); portal.castShadow = false; part(portal, 0.6, 3);
    } else if (type === 'stargate') {
      part(mesh(new THREE.BoxGeometry(3.4, 0.4, 1.4), holy, 0, 0.2, 0), 0, 2.4);
      part(mesh(new THREE.TorusGeometry(1.9, 0.32, 8, 32), holy, 0, 2.4, 0), 0.2, 2.2);
      part(mesh(new THREE.TorusGeometry(1.5, 0.08, 6, 32), goldMat, 0, 2.4, 0), 0.45, 3);
      const disc = mesh(new THREE.CircleGeometry(1.5, 32), new THREE.MeshBasicMaterial({ color: '#7fe8ff', transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false }), 0, 2.4, 0); disc.castShadow = false; part(disc, 0.6, 3);
    } else if (type === 'cannon') {
      part(mesh(new THREE.ConeGeometry(1.25, 1.1, 4), holy, 0, 0.55, 0).rotateY(Math.PI / 4), 0, 2.4);
      head = new THREE.Group();
      head.add(mesh(new THREE.SphereGeometry(0.42, 16, 12), cyanMat, 0, 0.55, 0));
      for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; const c = mesh(new THREE.BoxGeometry(0.12, 0.9, 0.2), goldMat, Math.cos(a) * 0.5, 0.55, Math.sin(a) * 0.5); c.rotation.z = Math.cos(a) * 0.5; c.rotation.x = -Math.sin(a) * 0.5; head.add(c); }
      const hg = new THREE.Group(); hg.position.y = 1.2; hg.add(head); part(hg, 0.4, 2.6);
    }
  }
  return { root, Us, head, set(f, reveal, t, hit, shHit) {
    if (fold) fold.set(f);
    for (const p of parts) {
      if (p.custom) { p.custom(f, t); continue; }
      const k = Math.max(0.001, easeOutBack(clamp((f - p.delay) * p.k, 0, 1)));
      p.g.scale.set(1, k, 1);
    }
    for (const s of spin) {
      if (s.rot) s.o.rotation.y = t * s.rot;
      if (s.orbit) s.o.position.set(Math.cos(t + s.ph) * s.orbit, s.y + Math.sin(t * 2 + s.ph) * 0.2, Math.sin(t + s.ph) * s.orbit);
      else if (s.bob) s.o.position.y = (s.y0 ??= s.o.position.y) + Math.sin(t * 2) * s.bob;
    }
    for (const U of Us) { U.uReveal.value = reveal; U.uHit.value = hit; }
    if (bubble) bubble.material.opacity = shHit * 0.32;
  } };
}
// 晶片矿：一簇折纸晶体
const cryMat = paperMat(SETS.crystal, { flat: true, rough: 0.4 });
function crystalMesh() {
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const h = 0.9 + Math.random() * 0.9, r = 0.32 + Math.random() * 0.12;
    const geo = new THREE.OctahedronGeometry(1, 0); geo.scale(r, h, r); geo.translate(0, h * 0.7, 0);
    const m = new THREE.Mesh(geo, cryMat.m); m.position.set((i - 1) * 0.4 + rnd(-0.1, 0.1), 0, rnd(-0.25, 0.25)); m.rotation.set(rnd(-0.2, 0.2), rnd(0, 3), rnd(-0.25, 0.25)); m.castShadow = true;
    g.add(m);
  }
  scene.add(g); return g;
}
function rockMesh(r) {
  const geo = new THREE.DodecahedronGeometry(r, 0); geo.scale(1, 0.55, 0.85); geo.translate(0, r * 0.3, 0);
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#b08a60', flatShading: true, roughness: 0.95 }));
  m.castShadow = true; m.receiveShadow = true; m.rotation.y = Math.random() * 3; scene.add(m); return m;
}
const mkPadTex = (col, fill) => { const c = mkCanvas(128, 128), g = c.getContext('2d'); g.strokeStyle = col; g.lineWidth = 6; g.setLineDash([14, 10]); g.beginPath(); g.arc(64, 64, 56, 0, TAU); g.stroke(); g.setLineDash([]); g.fillStyle = fill; g.beginPath(); g.arc(64, 64, 54, 0, TAU); g.fill(); g.fillStyle = col; g.font = '900 54px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('+', 64, 66); return tex(c); };
const padMat = new THREE.MeshBasicMaterial({ map: mkPadTex('rgba(31,58,110,.85)', 'rgba(31,58,110,.12)'), transparent: true, depthWrite: false });
const padHqMat = new THREE.MeshBasicMaterial({ map: mkPadTex('rgba(200,140,20,.95)', 'rgba(227,178,50,.2)'), transparent: true, depthWrite: false });
const padNoMat = new THREE.MeshBasicMaterial({ map: mkPadTex('rgba(110,100,90,.55)', 'rgba(110,100,90,.08)'), transparent: true, depthWrite: false });
// 供能圈（圣殿）
const powerMat = new THREE.MeshBasicMaterial({ color: '#5fe0ff', transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide });
const POWER_RINGS = [];
function powerRing(i) { if (!POWER_RINGS[i]) { const m = new THREE.Mesh(new THREE.RingGeometry(0.96, 1, 64), powerMat); m.rotation.x = -Math.PI / 2; m.position.y = 0.05; scene.add(m); POWER_RINGS[i] = m; } return POWER_RINGS[i]; }
// 集结旗
const flagG = new THREE.Group();
{
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 3.2, 8), steelMat); pole.position.y = 1.6; pole.castShadow = true; flagG.add(pole);
  const c = mkCanvas(128, 80), g = c.getContext('2d'); g.fillStyle = '#1f3a6e'; g.fillRect(0, 0, 128, 80); g.fillStyle = '#e3b232'; g.fillRect(0, 60, 128, 10); g.fillStyle = '#f6eedc'; g.font = '900 40px "PingFang SC", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('集结', 64, 32); grain(g, 128, 80, 0.1);
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1, 8, 1).translate(0.8, 0, 0), new THREE.MeshStandardMaterial({ map: tex(c), side: THREE.DoubleSide, roughness: 0.8 })); cloth.position.y = 2.6; cloth.castShadow = true; flagG.add(cloth); flagG.userData.cloth = cloth;
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.6, 1.85, 40), new THREE.MeshBasicMaterial({ color: '#1f3a6e', transparent: true, opacity: 0.55, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.04; flagG.add(ring); flagG.userData.ring = ring;
  flagG.visible = false; scene.add(flagG);
}
// 纸飞机（联邦大招）
function planeGeo() {
  const g = new THREE.BufferGeometry();
  const v = [0, 0, 1.6, -1.4, 0.1, -1, 0, 0, -0.6, 0, 0, 1.6, 0, 0, -0.6, 1.4, 0.1, -1, 0, 0, 1.6, 0, -0.45, -0.8, 0, 0, -0.6];
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g;
}
const PLANES = [];
for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(planeGeo(), new THREE.MeshStandardMaterial({ color: '#fbf6ea', side: THREE.DoubleSide, roughness: 0.7 })); m.castShadow = true; m.visible = false; m.scale.setScalar(1.3); scene.add(m); PLANES.push(m); }
// 风暴（圣殿大招）：一圈旋转的纸刃
const STORM = new THREE.Group(); STORM.visible = false; scene.add(STORM);
{
  const m = new THREE.MeshStandardMaterial({ color: '#f3ede0', emissive: '#3fc8ff', emissiveIntensity: 0.5, side: THREE.DoubleSide });
  for (let i = 0; i < 36; i++) { const s = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.18), m); s.userData = { a: Math.random() * TAU, r: 0.6 + Math.random() * 4, y: 0.4 + Math.random() * 3, sp: 2 + Math.random() * 4 }; STORM.add(s); }
  const disc = new THREE.Mesh(new THREE.CircleGeometry(4.6, 40), new THREE.MeshBasicMaterial({ color: '#5fe0ff', transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false })); disc.rotation.x = -Math.PI / 2; disc.position.y = 0.06; STORM.add(disc);
}

/* ================= 声音：Web Audio 现场合成 ================= */
const AU = { ctx: null, out: null, mus: null, noise: null, on: true, last: {}, beat: 0, step: 0 };
function auInit() {
  if (!AU.on) return;
  if (!AU.ctx) {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try {
      AU.ctx = new AC();
      const comp = AU.ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5;
      AU.out = AU.ctx.createGain(); AU.out.gain.value = 0.85; AU.out.connect(comp); comp.connect(AU.ctx.destination);
      AU.mus = AU.ctx.createGain(); AU.mus.gain.value = 0.5; AU.mus.connect(AU.out);
      const n = AU.ctx.sampleRate; AU.noise = AU.ctx.createBuffer(1, n, n); const d = AU.noise.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) { AU.ctx = null; return; }
  }
  if (AU.ctx.state === 'suspended') AU.ctx.resume().catch(() => {});
}
const live = () => AU.on && AU.ctx && AU.ctx.state === 'running' && !Q.on;
function gate(k, gap) { const t = AU.ctx.currentTime; if ((AU.last[k] || -1) + gap > t) return false; AU.last[k] = t; return true; }
function tone(type, f0, f1, dur, vol, delay = 0, dest) {
  const c = AU.ctx, t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.012, dur * 0.2)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(dest || AU.out); o.start(t); o.stop(t + dur + 0.03);
}
function noise(dur, vol, type = 'bandpass', f0 = 1000, f1 = null, q = 1, delay = 0) {
  const c = AU.ctx, t = c.currentTime + delay, s = c.createBufferSource(); s.buffer = AU.noise;
  const f = c.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.012, dur * 0.25)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(AU.out); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.03);
}
// 只有看得见的地方才出声
let hearX = 0, hearZ = 0;
const near0 = (x, z) => x === undefined || Math.hypot(x - hearX, z - hearZ) < 26;
const sfx = {
  rifle(x, z) { if (!live() || !near0(x, z) || !gate('rifle', 0.045)) return; noise(0.05, 0.07, 'highpass', 2200, null, 0.8); tone('square', 420, 160, 0.04, 0.025); },
  flame(x, z) { if (!live() || !near0(x, z) || !gate('flame', 0.12)) return; noise(0.3, 0.09, 'lowpass', 900, 300, 0.7); },
  tank(x, z) { if (!live() || !near0(x, z) || !gate('tank', 0.15)) return; tone('sine', 110, 40, 0.4, 0.25); noise(0.25, 0.14, 'lowpass', 1200, 200, 0.7); },
  missile(x, z) { if (!live() || !near0(x, z) || !gate('mis', 0.1)) return; noise(0.2, 0.06, 'bandpass', 800, 2400, 1.5); },
  boom(big, x, z) { if (!live() || !near0(x, z) || !gate('boom', 0.07)) return; tone('sine', big ? 90 : 130, 34, big ? 0.7 : 0.4, big ? 0.35 : 0.2); noise(big ? 0.6 : 0.3, big ? 0.3 : 0.16, 'lowpass', 1600, 120, 0.6); },
  bite(x, z) { if (!live() || !near0(x, z) || !gate('bite', 0.08)) return; noise(0.06, 0.06, 'bandpass', 1400, 600, 3); },
  spit(x, z) { if (!live() || !near0(x, z) || !gate('spit', 0.12)) return; tone('sawtooth', 700, 300, 0.08, 0.03); },
  smash(x, z) { if (!live() || !near0(x, z) || !gate('smash', 0.2)) return; tone('sine', 120, 40, 0.35, 0.25); noise(0.2, 0.12, 'lowpass', 600, 120, 0.8); },
  slash(x, z) { if (!live() || !near0(x, z) || !gate('slash', 0.08)) return; noise(0.12, 0.08, 'bandpass', 3800, 1200, 2); tone('sine', 1400, 900, 0.1, 0.03); },
  lance(x, z) { if (!live() || !near0(x, z) || !gate('lance', 0.1)) return; tone('sawtooth', 1800, 600, 0.18, 0.04); tone('sine', 900, 1800, 0.12, 0.04); },
  crane(x, z) { if (!live() || !near0(x, z) || !gate('crane', 0.2)) return; noise(0.3, 0.06, 'highpass', 2500, 5000, 0.7); },
  orb(x, z) { if (!live() || !near0(x, z) || !gate('orb', 0.12)) return; tone('sine', 600, 1200, 0.15, 0.05); },
  squish(x, z) { if (!live() || !near0(x, z) || !gate('squish', 0.05)) return; noise(0.12, 0.08, 'lowpass', 900, 250, 2); tone('sine', 300, 90, 0.12, 0.05); },
  paper(x, z) { if (!live() || !near0(x, z) || !gate('paper', 0.06)) return; noise(0.18, 0.1, 'highpass', 2500, 5000, 0.7); },
  shatter(x, z) { if (!live() || !near0(x, z) || !gate('shat', 0.06)) return; tone('triangle', 2200, 900, 0.2, 0.05); noise(0.15, 0.06, 'highpass', 4000, null, 0.7); },
  fold() { if (!live()) return; noise(0.22, 0.12, 'highpass', 1800, 4000, 0.7); tone('sine', 160, 90, 0.2, 0.15, 0.18); },
  done() { if (!live()) return; [523, 659, 784].forEach((f, i) => tone('triangle', f, f, 0.25, 0.07, i * 0.07)); },
  ready() { if (!live() || !gate('ready', 0.15)) return; tone('square', 880, 1320, 0.07, 0.03); },
  click() { if (!live()) return; tone('sine', 900, 700, 0.05, 0.08); },
  deny() { if (!live()) return; tone('square', 200, 150, 0.12, 0.05); },
  coin() { if (!live() || !gate('coin', 0.09)) return; tone('sine', 1800, 1800, 0.06, 0.015); },
  alarm() { if (!live() || !gate('alarm', 4)) return; [440, 330, 440, 330].forEach((f, i) => tone('square', f, f, 0.14, 0.04, i * 0.16)); },
  ult(fac) { if (!live()) return; if (fac === 'box') noise(2.2, 0.08, 'bandpass', 400, 1400, 1.2); else if (fac === 'swarm') { tone('sawtooth', 90, 50, 1.2, 0.08); noise(1, 0.1, 'lowpass', 500, 150, 0.8); } else { tone('sine', 300, 1200, 1.5, 0.06); noise(2.5, 0.06, 'highpass', 2000, 6000, 0.7); } },
  win() { if (!live()) return; [392, 523, 659, 784, 1046].forEach((f, i) => tone('triangle', f, f, 0.6, 0.08, i * 0.12)); },
  lose() { if (!live()) return; [392, 330, 262, 196].forEach((f, i) => tone('triangle', f, f * 0.98, 0.7, 0.08, i * 0.2)); },
  blip(fac) { if (!live()) return; if (fac === 'box') tone('square', rnd(170, 220), 150, 0.04, 0.02); else if (fac === 'swarm') tone('sawtooth', rnd(80, 110), 60, 0.06, 0.02); else tone('sine', rnd(900, 1300), 1100, 0.05, 0.02); },
  flag() { if (!live()) return; noise(0.12, 0.08, 'highpass', 1500, 3000, 0.7); tone('sine', 520, 780, 0.1, 0.06); },
};
const CHORDS = [[110, 165, 220, 277], [98, 147, 196, 247], [87, 131, 175, 220], [104, 156, 208, 262]];
function music() {
  if (!live() || mode !== 'play') return;
  const now = AU.ctx.currentTime;
  if (AU.beat < now) AU.beat = now + 0.05;
  const war = S.fight > 0;
  while (AU.beat < now + 0.15) {
    const d = AU.beat - now, st = AU.step % 16;
    if (st === 0) { const ch = CHORDS[(AU.step / 16 | 0) % 4]; ch.forEach((f) => tone('triangle', f, f, 3.6, 0.018, d, AU.mus)); }
    if (st % 4 === 0 && Math.random() < 0.7) { const ch = CHORDS[(AU.step / 16 | 0) % 4]; const f = pick(ch) * 2; tone('sine', f, f, 0.5, 0.025, d, AU.mus); }
    if (war && st % 4 === 0) tone('sine', 120, 45, 0.25, 0.12, d, AU.mus);
    if (war && st % 8 === 6) tone('sine', 140, 50, 0.2, 0.07, d, AU.mus);
    AU.beat += 0.25; AU.step++;
  }
}

/* ================= 游戏状态 ================= */
let mode = 'title', S = null, diff = 1, pickFac = 'box', pickFoe = 'rand';
let units = [], builds = [], shots = [], crystals = [], pads = [], floats = [];
let nextId = 1, sel = null;
const fog = { ex: new Float32Array(FW * FD), vis: new Float32Array(FW * FD), cur: new Float32Array(FW * FD) };
const creep = { cur: new Float32Array(CW * CD) };
const rockObjs = ROCKS.map((r) => ({ ...r, m: rockMesh(r.r) }));
rockObjs.forEach((r) => { r.m.position.set(r.x, 0, r.z); r.m.visible = false; });
const HOME = [{ x: -24, z: 0 }, { x: 24, z: 0 }];
const FRONT = [{ x: -9, z: 0.5 }, { x: 9, z: -0.5 }];

function clearWorld() {
  for (const b of builds) scene.remove(b.mesh.root);
  for (const c of crystals) scene.remove(c.m);
  for (const p of pads) scene.remove(p.m);
  units = []; builds = []; shots = []; crystals = []; pads = []; floats = [];
  for (const k in FX) FX[k].items.length = 0;
  for (const k in ARMY) { const A = ARMY[k]; for (const f in A.fr) { for (let i = 0; i < CAP[k]; i++) A.fr[f].setMatrixAt(i, ZERO); A.fr[f].instanceMatrix.needsUpdate = true; A.n[f] = 0; } for (let i = 0; i < CAP[k]; i++) A.base.setMatrixAt(i, ZERO); A.base.instanceMatrix.needsUpdate = true; A.bn = 0; }
  PLANES.forEach((p) => (p.visible = false)); STORM.visible = false;
  sel = null;
}
function newGame(pf = pickFac, ef) {
  clearWorld();
  if (!ef) ef = pickFoe === 'rand' ? pick(Object.keys(FACTIONS).filter((k) => k !== pf)) : pickFoe;
  const D = DIFF[diff];
  S = { t: -2.2, fac: [pf, ef], res: [100, 100 + D.start], pop: [0, 0], cap: [10, 10], ult: [0, 0], mineK: [1, D.mine], speed: 1,
    flag: [{ ...FRONT[0] }, { ...FRONT[1] }], attacking: [false, false], flagMode: false, ultMode: false,
    kills: 0, lost: 0, bKilled: 0, built: 0, trained: 0, mined: 0, won: false, over: false, auto: false, ai: [{ t: 2, alarm: 0 }, { t: 1, alarm: 0 }],
    fogT: 0, creepT: 0, strikes: [], storms: [], bursts: [], uiT: 0, shake: 0, fight: 0, alarmT: 0, alertAt: null, gi: 0, gShown: -1, sighted: false, ultSaid: false, lossLog: [], evT: 0 };
  nextId = 1;
  fog.ex.fill(0); fog.vis.fill(0); fog.cur.fill(0); creep.cur.fill(0);
  PADS.forEach((p, i) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(p.hq ? 6.4 : 5, p.hq ? 6.4 : 5), p.hq ? padHqMat : padMat);
    m.rotation.x = -Math.PI / 2; m.position.set(p.x, 0.05, p.z); m.visible = false; scene.add(m);
    pads.push({ ...p, i, m, b: null, born: 0.6 + (i % 12) * 0.05 });
  });
  FIELDS.forEach((f, i) => { const m = crystalMesh(); m.position.set(f.x, 0, f.z); m.scale.setScalar(0.001); crystals.push({ ...f, m, born: 0.2 + (i % 20) * 0.03, workers: 0 }); });
  for (const team of [0, 1]) {
    const F = FACTIONS[S.fac[team]], P = pads.find((p) => p.main && p.side === team);
    const hq = mkBuild(F.hq, team, P.x, P.z, 1); hq.born = 0.4; P.b = hq; hq.pad = P;
    const sx = team ? 1 : -1;
    for (let i = 0; i < 5; i++) { const u = mkUnit(F.worker, team, P.x + sx * 3.6, P.z - 2 + i); u.born = 1.2 + i * 0.1; }
  }
  updateCreep(true); updateFog(true);
  const un = FACTIONS[pf].ult.name; $('ult').querySelector('b').textContent = un.length > 3 ? un.slice(0, 3) : un;
  cmdrSetup(pf);
}
function mkBuild(type, team, x, z, prog = 0) {
  const B = BUILDS[type];
  const b = { id: nextId++, type, team, B, x, z, r: B.r, max: B.hp, hp: B.hp * (prog >= 1 ? 1 : 0.1), shMax: B.sh || 0, sh: prog >= 1 ? B.sh || 0 : 0, prog, done: prog >= 1,
    born: S.t, dead: false, dieT: 0, queue: [], cd: 0, hit: 0, shHit: 0, calm: 9, creepR: 0, aim: 0, powered: true };
  b.mesh = buildMesh(type, team); b.mesh.root.position.set(x, 0, z); b.mesh.root.rotation.y = B.fac === 'box' ? 0 : B.fac === 'swarm' ? rnd(0, TAU) : (team ? Math.PI : 0); scene.add(b.mesh.root);
  builds.push(b);
  return b;
}
function mkUnit(type, team, x, z) {
  const d = UNITS[type];
  const u = { id: nextId++, type, d, team, x, z, vx: 0, vz: 0, hp: d.hp, max: d.hp, sh: d.sh || 0, shMax: d.sh || 0, cd: rnd(0, 0.5), tgt: null, tgtT: 0, face: team ? -1 : 1, dead: false, dieT: 0, born: S.t, hit: 0, shHit: 0, calm: 9, atkT: 0,
    state: 'go', carry: 0, node: null, mineT: 0, goal: null, slot: 0, bob: Math.random() * TAU, ttl: 0 };
  units.push(u);
  return u;
}
const alive = (e) => e && !e.dead;
const isB = (e) => !!e.B;
const facOf = (team) => FACTIONS[S.fac[team]];
function popCap(team) { let p = 0; for (const b of builds) if (b.team === team && b.done && !b.dead && b.B.pop) p += b.B.pop; return Math.min(POP_MAX, p); }
function popUsed(team) { let p = 0; for (const u of units) if (u.team === team && !u.dead && !u.ttl) p += u.d.pop; for (const b of builds) if (b.team === team && !b.dead) for (const q of b.queue) p += UNITS[q.type].pop; return p; }
const mine = (team) => builds.filter((b) => b.team === team && !b.dead);
const count = (type, team, done = false) => builds.filter((b) => b.type === type && b.team === team && !b.dead && (!done || b.done)).length;
const armyOf = (team) => units.filter((u) => u.team === team && !u.dead && !u.d.worker && u.born <= S.t);

/* ================= 迷雾、菌毯、供能 ================= */
function fogIdx(x, z) { const i = clamp(Math.floor((x + HX) / MW * FW), 0, FW - 1), j = clamp(Math.floor((z + HZ) / MD * FD), 0, FD - 1); return j * FW + i; }
const visible = (x, z) => fog.vis[fogIdx(x, z)] > 0.5;
const explored = (x, z) => fog.ex[fogIdx(x, z)] > 0.5;
function stamp(x, z, r) {
  const cx = (x + HX) / MW * FW, cz = (z + HZ) / MD * FD, rr = r / MW * FW;
  const i0 = Math.max(0, Math.floor(cx - rr)), i1 = Math.min(FW - 1, Math.ceil(cx + rr)), j0 = Math.max(0, Math.floor(cz - rr)), j1 = Math.min(FD - 1, Math.ceil(cz + rr));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { if (Math.hypot(i + 0.5 - cx, j + 0.5 - cz) <= rr) { const k = j * FW + i; fog.vis[k] = 1; fog.ex[k] = 1; } }
}
function updateFog(force) {
  fog.vis.fill(0);
  for (const u of units) if (u.team === 0 && !u.dead) stamp(u.x, u.z, u.d.sight);
  for (const b of builds) if (b.team === 0 && !b.dead) stamp(b.x, b.z, b.B.sight);
  stamp(S.flag[0].x, S.flag[0].z, 3);
  if (Q.on) return;
  const D = ground.fogData;
  for (let k = 0; k < FW * FD; k++) { fog.cur[k] = force ? fog.vis[k] : lerp(fog.cur[k], fog.vis[k], 0.45); D[k * 4] = fog.ex[k] * 255; D[k * 4 + 1] = fog.cur[k] * 255; }
  ground.fog.needsUpdate = true;
}
function creepAt(x, z) { const i = clamp(Math.floor((x + HX) / MW * CW), 0, CW - 1), j = clamp(Math.floor((z + HZ) / MD * CD), 0, CD - 1); return creep.cur[j * CW + i]; }
function updateCreep(force) {
  const src = builds.filter((b) => !b.dead && b.creepR > 0).map((b) => [b.x, b.z, b.creepR]).concat(S.bursts.map((q) => [q.x, q.z, q.r * clamp(q.t / 1.5, 0, 1) * clamp((25 - q.t) / 3, 0, 1)]));
  for (let j = 0; j < CD; j++) for (let i = 0; i < CW; i++) {
    const x = (i + 0.5) / CW * MW - HX, z = (j + 0.5) / CD * MD - HZ;
    let v = 0; for (const [sx, sz, r] of src) { const d = Math.hypot(x - sx, z - sz); if (d < r + 2) v = Math.max(v, clamp((r - d) / 1.6, 0, 1)); }
    const k = j * CW + i; creep.cur[k] = force ? v : lerp(creep.cur[k], v, 0.25);
  }
  if (Q.on) return;
  const D = ground.creepData; for (let k = 0; k < CW * CD; k++) D[k * 4] = creep.cur[k] * 255;
  ground.creep.needsUpdate = true;
}
function powerAt(team, x, z) { for (const b of builds) if (b.team === team && b.done && !b.dead && b.B.power && Math.hypot(b.x - x, b.z - z) <= b.B.power) return true; return false; }
// 能不能在这个建造位盖：返回原因，空串表示可以
function canPlace(team, p, type) {
  const B = BUILDS[type], fac = S.fac[team];
  if (p.b) return '已经有建筑';
  if (B.hq && !p.hq) return '要金色建造位';
  if (B.req && !count(B.req, team, true)) return `先盖${BUILDS[B.req].name}`;
  const cr = creepAt(p.x, p.z) > 0.5;
  if (fac === 'swarm' && !B.hq && !B.anywhere && !cr) return '要在菌毯上';
  if (fac !== 'swarm' && cr) return '菌毯上不能盖';
  if (fac === 'crystal' && !B.hq && !B.anywhere && !powerAt(team, p.x, p.z)) return '没有晶塔供能';
  if (units.some((u) => u.team !== team && !u.dead && !u.d.air && Math.hypot(u.x - p.x, u.z - p.z) < 3)) return '附近有敌人';
  if (S.res[team] < B.cost) return '晶片不够';
  return '';
}

/* ================= 空间网格 ================= */
const GRID = new Map(), GC = 4;
function gridBuild() { GRID.clear(); for (const u of units) { if (u.dead) continue; const k = ((u.x + 40) / GC | 0) * 100 + ((u.z + 40) / GC | 0); let a = GRID.get(k); if (!a) GRID.set(k, (a = [])); a.push(u); } }
function near(x, z, r, fn) {
  const i0 = (x - r + 40) / GC | 0, i1 = (x + r + 40) / GC | 0, j0 = (z - r + 40) / GC | 0, j1 = (z + r + 40) / GC | 0;
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const a = GRID.get(i * 100 + j); if (a) for (const u of a) fn(u); }
}

/* ================= 战斗 ================= */
const canHit = (d, t) => (isB(t) ? !!d.ag : t.d.air ? !!d.aa : !!d.ag);
const posY = (e) => (isB(e) ? 1 : e.d.air ? 3.1 : 0.7);
function hurt(e, dmg, team) {
  if (!alive(e)) return;
  if (isB(e) && !e.done) dmg *= 1.2;
  e.calm = 0;
  if (e.sh > 0) { const a = Math.min(e.sh, dmg); e.sh -= a; dmg -= a; e.shHit = 0.3; }
  if (dmg <= 0) return;
  e.hp -= dmg; e.hit = 0.18;
  if (e.team === 0 && !S.alertAt && (isB(e) || e.d.worker)) S.alertAt = { x: e.x, z: e.z, t: 0 };
  if (e.hp <= 0) kill(e, team);
}
const TEAM_PAPER = { box: ['#f3ead6', '#e3b232', '#2c4a82', '#b5492c', '#d9c6a0'], swarm: ['#6a2a6e', '#8e3c8a', '#3a1240', '#d4f070', '#eadcc0'], crystal: ['#f3ede0', '#d4ad55', '#5fe0ff', '#c9c0ae', '#ffffff'] };
function kill(e, by) {
  e.dead = true; e.dieT = 0;
  const fac = (isB(e) ? e.B : e.d).fac, cols = TEAM_PAPER[fac];
  if (by !== undefined && by !== e.team) S.ult[by] = Math.min(100, S.ult[by] + (isB(e) ? 8 : e.d.pop * 1.2));
  if (isB(e)) {
    const big = !!e.B.hq;
    confetti(e.x, 1.5, e.z, big ? 140 : 60, cols, big ? 1.6 : 1.2);
    puff(e.x, 0.6, e.z, big ? 18 : 10, fac === 'swarm' ? '#4a2a4a' : '#6a625a', 0.8, 2);
    flash(e.x, 1.5, e.z, big ? 9 : 5, fac === 'crystal' ? '#8ff0ff' : '#ffb060', 0.35);
    sfx.boom(true, e.x, e.z); S.shake = Math.max(S.shake, big ? 1 : 0.4);
    if (e.pad) e.pad.b = null;
    if (e.team === 1) { S.bKilled++; floatTxt(e.x, 3, e.z, `${e.B.name} · 摧毁`, '#c2482c', true); }
    else { S.lost++; floatTxt(e.x, 3, e.z, `${e.B.name}被毁`, '#c2482c', true); }
    if (e.B.hq && !builds.some((b) => b.B.hq && b.team === e.team && !b.dead)) finish(e.team === 1);
    if (sel && sel.ref === e) closePanel();
  } else {
    confetti(e.x, e.d.air ? 3 : 0.8, e.z, e.type === 'behemoth' || e.type === 'crane' ? 40 : 12, cols, e.d.pop > 2 ? 1.3 : 0.8);
    if (e.team === 1) S.kills++; else if (!e.ttl) { S.lost++; S.lossLog.push(S.t); }
    if (fac === 'swarm') sfx.squish(e.x, e.z); else if (fac === 'crystal') sfx.shatter(e.x, e.z); else sfx.paper(e.x, e.z);
    if (e.d.pop >= 4) { sfx.boom(false, e.x, e.z); S.shake = Math.max(S.shake, 0.4); }
  }
}
function acquire(u) {
  let best = null, bd = 1e9; const R = u.d.sight;
  near(u.x, u.z, R, (o) => { if (o.team === u.team || o.dead || o.born > S.t || !canHit(u.d, o)) return; const d = Math.hypot(o.x - u.x, o.z - u.z) - (o.d.worker ? -1.5 : 0); if (d < R && d < bd) { bd = d; best = o; } });
  if (best || !u.d.ag) return best;
  for (const b of builds) { if (b.team === u.team || b.dead) continue; const d = Math.hypot(b.x - u.x, b.z - u.z) - b.r + (b.B.def ? -2 : 3); if (d < R && d < bd) { bd = d; best = b; } }
  return best;
}
const reach = (u, t) => Math.hypot(t.x - u.x, t.z - u.z) - (isB(t) ? t.r : t.d.r) - u.d.r;
function attack(u, t) {
  const d = u.d; u.cd = d.cd * rnd(0.9, 1.1); u.atkT = 0.14;
  const tx = t.x, tz = t.z, ty = posY(t), uy = d.air ? 3.1 : 0;
  u.face = tx > u.x ? 1 : -1;
  const mz = u.z, mx = u.x + u.face * (d.r + 0.2);
  switch (d.fx) {
    case 'rifle': beam({ x: mx, y: uy + 1.05, z: mz }, { x: tx + rnd(-0.2, 0.2), y: ty, z: tz + rnd(-0.2, 0.2) }, '#ffe08a', 0.05, 0.06); flash(mx, uy + 1.05, mz, 0.6, '#ffd060', 0.08); hurt(t, d.dmg, u.team); sfx.rifle(u.x, u.z); break;
    case 'flame':
      if (!Q.on) for (let i = 0; i < 4; i++) { const k = rnd(0.2, 1); addFx('glow', { x: lerp(u.x, tx, k), y: 0.9, z: lerp(u.z, tz, k) + rnd(-0.3, 0.3), vx: (tx - u.x) * 1.2, vy: 0.6, vz: (tz - u.z) * 1.2, s: rnd(0.6, 1.1), col: pick(['#ff8a2a', '#ffb347', '#ff5a2a']), max: 0.3, grow: 0.8 }); }
      splash(tx, tz, d.splash, d.dmg, u.team, false); sfx.flame(u.x, u.z); break;
    case 'shell': shots.push({ k: 'shell', team: u.team, x: mx, y: 1.1, z: mz, sx: mx, sy: 1.1, sz: mz, tx, tz, ty: 0.3, t: 0, T: 0.6, arc: 3, dmg: d.dmg, splash: d.splash, air: false }); flash(mx + u.face * 0.4, 1.1, mz, 1.4, '#ffd080', 0.12); puff(mx, 1, mz, 2, '#9a9088', 0.4, 0.6); sfx.tank(u.x, u.z); break;
    case 'missile': for (const o of [-0.25, 0.25]) shots.push({ k: 'missile', team: u.team, x: mx, y: uy + 0.4, z: mz + o, sx: mx, sy: uy + 0.4, sz: mz + o, tx, tz, ty, t: 0, T: 0.35, arc: 0.6, dmg: d.dmg / 2, tgt: t }); sfx.missile(u.x, u.z); break;
    case 'bite': hurt(t, d.dmg, u.team); flash(tx, ty, tz, 0.5, '#ff6a6a', 0.08); sfx.bite(u.x, u.z); break;
    case 'smash': splash(tx, tz, d.splash, d.dmg, u.team, false); flash(tx, 1, tz, 1.6, '#ff7a3a', 0.15); S.shake = Math.max(S.shake, near0(u.x, u.z) ? 0.15 : 0); sfx.smash(u.x, u.z); break;
    case 'spine': shots.push({ k: 'spine', team: u.team, x: u.x, y: uy + 1.6, z: u.z, sx: u.x, sy: uy + 1.6, sz: u.z, tx, tz, ty, t: 0, T: Math.max(0.15, Math.hypot(tx - u.x, tz - u.z) / 14), arc: 0.3, dmg: d.dmg, tgt: t }); sfx.spit(u.x, u.z); break;
    case 'acid': shots.push({ k: 'acid', team: u.team, x: u.x, y: uy, z: u.z, sx: u.x, sy: uy, sz: u.z, tx, tz, ty, t: 0, T: 0.4, arc: 1, dmg: d.dmg, splash: 0.9, tgt: t, air: !!t.d?.air }); sfx.spit(u.x, u.z); break;
    case 'slash': hurt(t, d.dmg, u.team); if (!Q.on) for (let i = 0; i < 5; i++) addFx('glow', { x: tx + rnd(-0.5, 0.5), y: ty + rnd(-0.2, 0.6), z: tz + rnd(-0.3, 0.3), s: rnd(0.4, 0.8), col: '#7fe8ff', max: 0.16, grow: 0.5 }); sfx.slash(u.x, u.z); break;
    case 'lance': beam({ x: mx + u.face * 0.6, y: uy + 1.7, z: mz }, { x: tx, y: ty, z: tz }, '#8ff0ff', 0.14, 0.14); flash(tx, ty, tz, 1, '#8ff0ff', 0.14); hurt(t, d.dmg, u.team); sfx.lance(u.x, u.z); break;
    case 'cranes': for (let i = 0; i < d.shots; i++) shots.push({ k: 'crane', team: u.team, x: u.x, y: 3, z: u.z, sx: u.x + rnd(-1, 1), sy: 3.4, sz: u.z + rnd(-1, 1), tx, tz, ty, t: -i * 0.12, T: 0.7, arc: 2.2, dmg: d.dmg, tgt: t }); sfx.crane(u.x, u.z); break;
  }
}
function splash(x, z, R, dmg, team, hitsAir) {
  near(x, z, R + 1.5, (o) => { if (o.team === team || o.dead) return; if (!!o.d.air !== !!hitsAir) return; const d = Math.hypot(o.x - x, o.z - z); if (d <= R + o.d.r) hurt(o, dmg * (1 - 0.6 * clamp(d / (R + o.d.r), 0, 1)), team); });
  if (!hitsAir) for (const b of builds) if (b.team !== team && !b.dead && Math.hypot(b.x - x, b.z - z) <= R + b.r) hurt(b, dmg * 0.8, team);
}
function defenseShoot(b, dt) {
  b.cd -= dt; if (b.cd > 0) return;
  let t = null, bd = 1e9; near(b.x, b.z, b.B.range + 1, (o) => { if (o.team !== b.team && !o.dead && o.born <= S.t) { const d = Math.hypot(o.x - b.x, o.z - b.z); if (d < b.B.range && d < bd) { bd = d; t = o; } } });
  if (!t) { b.cd = 0.2; return; }
  b.cd = b.B.cd; b.aim = Math.atan2(-(t.z - b.z), t.x - b.x);
  const ty = posY(t);
  if (b.B.fx === 'rifle') { const mx = b.x + Math.cos(b.aim) * 1.5, mz = b.z - Math.sin(b.aim) * 1.5; beam({ x: mx, y: 1.3, z: mz }, { x: t.x, y: ty, z: t.z }, '#ffe08a', 0.06); flash(mx, 1.3, mz, 0.7, '#ffd060', 0.08); hurt(t, b.B.dmg, b.team); sfx.rifle(b.x, b.z); }
  else if (b.B.fx === 'spine') { shots.push({ k: 'spine', team: b.team, x: b.x, y: 2.8, z: b.z, sx: b.x, sy: 2.8, sz: b.z, tx: t.x, tz: t.z, ty, t: 0, T: Math.max(0.15, bd / 16), arc: 0.4, dmg: b.B.dmg, tgt: t }); sfx.spit(b.x, b.z); }
  else { shots.push({ k: 'orb', team: b.team, x: b.x, y: 1.75, z: b.z, sx: b.x, sy: 1.75, sz: b.z, tx: t.x, tz: t.z, ty, t: 0, T: Math.max(0.2, bd / 12), arc: 0.6, dmg: b.B.dmg, tgt: t }); sfx.orb(b.x, b.z); }
}

/* ================= 每帧推进 ================= */
function step(dt) {
  S.t += dt;
  if (S.t < 0) return;
  gridBuild();
  for (const b of builds) {
    if (b.hit > 0) b.hit -= dt; if (b.shHit > 0) b.shHit -= dt;
    if (b.dead) { b.dieT += dt; continue; }
    if (b.born > S.t) continue;
    b.calm += dt;
    if (b.shMax && b.calm > 4) b.sh = Math.min(b.shMax, b.sh + 6 * dt);
    if (b.B.fac === 'swarm' && b.calm > 5) b.hp = Math.min(b.max, b.hp + b.max * 0.005 * dt);
    if (b.B.creep) b.creepR = Math.min(b.B.creep * (b.done ? 1 : 0.4 + 0.6 * b.prog), b.creepR + dt * 1.4);
    if (!b.done) {
      const add = dt / b.B.time; b.prog = Math.min(1, b.prog + add); b.hp = Math.min(b.max, b.hp + b.max * 0.9 * add);
      if (b.prog >= 1) { b.done = true; b.sh = b.shMax; S.built++; if (b.hp > b.max * 0.97) b.hp = b.max; if (b.team === 0) { floatTxt(b.x, 3.5, b.z, `${b.B.name}完工`, '#1f3a6e'); sfx.done(); if (b.B.hq) line('expand', 'happy'); else if (b.B.prod && count(b.type, 0) === 1 && S.gi >= GUIDE[S.fac[0]].length) line('built', 'calm', b.B.name, 8); } }
      continue;
    }
    if (b.B.def) defenseShoot(b, dt);
    if (b.queue.length && b.powered) for (let qi = Math.min(b.B.par || 1, b.queue.length) - 1; qi >= 0; qi--) {
      const q = b.queue[qi]; q.t += dt;
      if (q.t >= UNITS[q.type].time) {
        b.queue.splice(qi, 1);
        const f = S.flag[b.team], dx = f.x - b.x, dz = f.z - b.z, L = Math.hypot(dx, dz) || 1;
        mkUnit(q.type, b.team, b.x + dx / L * (b.r + 0.9), b.z + dz / L * (b.r + 0.9));
        if (b.team === 0) { S.trained++; sfx.ready(); }
        confetti(b.x + dx / L * (b.r + 0.9), 0.6, b.z + dz / L * (b.r + 0.9), 6, TEAM_PAPER[b.B.fac]);
      }
    }
  }
  if ((S.powT = (S.powT || 0) - dt) <= 0) { S.powT = 0.5; for (const b of builds) if (b.B.fac === 'crystal' && !b.B.hq && !b.B.anywhere) b.powered = powerAt(b.team, b.x, b.z); }
  let fight = 0;
  for (const u of units) {
    if (u.hit > 0) u.hit -= dt; if (u.shHit > 0) u.shHit -= dt; if (u.atkT > 0) u.atkT -= dt;
    if (u.dead) { u.dieT += dt; continue; }
    if (u.born > S.t) continue;
    u.calm += dt;
    if (u.shMax && u.calm > 4) u.sh = Math.min(u.shMax, u.sh + 2.5 * dt);
    if (u.d.fac === 'swarm' && u.calm > 3) u.hp = Math.min(u.max, u.hp + 1 * dt);
    if (u.ttl && (u.ttl -= dt) <= 0) { kill(u); continue; }
    if (u.d.worker) workerAI(u, dt); else { combatAI(u, dt); if (u.tgt && u.team === 0) fight = 1; }
  }
  S.fight = fight;
  for (const u of units) if (!u.dead && u.born <= S.t) move(u, dt);
  for (let i = units.length - 1; i >= 0; i--) if (units[i].dead && units[i].dieT > 0.7) units.splice(i, 1);
  for (let i = builds.length - 1; i >= 0; i--) { const b = builds[i]; if (b.dead && b.dieT > 1.2) { scene.remove(b.mesh.root); builds.splice(i, 1); } }
  // 弹道
  for (let i = shots.length - 1; i >= 0; i--) {
    const s = shots[i]; s.t += dt; if (s.t < 0) continue;
    const k = Math.min(1, s.t / s.T);
    if (s.tgt && alive(s.tgt)) { s.tx = s.tgt.x; s.tz = s.tgt.z; s.ty = posY(s.tgt); }
    s.x = lerp(s.sx, s.tx, k); s.z = lerp(s.sz, s.tz, k);
    s.y = s.k === 'bomb' ? lerp(s.y0, 0.2, k * k) : lerp(s.sy, s.ty, k) + Math.sin(k * Math.PI) * (s.arc || 0);
    if (k >= 1) {
      shots.splice(i, 1);
      if (s.tgt) { if (alive(s.tgt)) hurt(s.tgt, s.dmg, s.team); flash(s.x, s.y, s.z, s.k === 'crane' ? 0.7 : 0.5, s.k === 'acid' || s.k === 'spine' ? '#c0e050' : s.k === 'missile' ? '#ffb060' : '#8ff0ff', 0.12); if (s.splash) splash(s.tx, s.tz, s.splash, s.dmg * 0.5, s.team, s.air); }
      else {
        splash(s.tx, s.tz, s.splash, s.dmg, s.team, false);
        flash(s.tx, 0.6, s.tz, s.splash * 1.7, '#ffb060', 0.25); puff(s.tx, 0.3, s.tz, 4, '#6a5a4a', 0.5, 1.4); confetti(s.tx, 0.3, s.tz, 5, ['#8a6a4a', '#b08a60', '#5a4a3a'], 0.7);
        sfx.boom(s.k === 'bomb', s.tx, s.tz); if (near0(s.tx, s.tz)) S.shake = Math.max(S.shake, s.k === 'bomb' ? 0.3 : 0.12);
      }
    }
  }
  ultStep(dt);
  S.fogT -= dt; if (S.fogT <= 0) { S.fogT = 0.2; updateFog(false); }
  S.creepT -= dt; if (S.creepT <= 0) { S.creepT = 0.5; updateCreep(false); }
  for (const team of [0, 1]) { S.ult[team] = Math.min(100, S.ult[team] + dt * 0.3); S.cap[team] = popCap(team); S.pop[team] = popUsed(team); }
  if (S.alertAt) { S.alertAt.t += dt; if (S.alertAt.t > 6) S.alertAt = null; else if (S.alertAt.t < dt * 1.5) { line('attacked', 'shout', undefined, 20); if (!visibleOnScreen(S.alertAt.x, S.alertAt.z)) { toast('基地遭到攻击 · 点小地图上的红圈过去'); sfx.alarm(); } } }
  aiStep(1, dt);
  if (S.auto) aiStep(0, dt);
  updFx(dt);
  for (let i = floats.length - 1; i >= 0; i--) { floats[i].t += dt; if (floats[i].t > floats[i].max) floats.splice(i, 1); }
}
function workerAI(u, dt) {
  const hqs = builds.filter((b) => b.B.hq && b.team === u.team && b.done && !b.dead);
  if (!hqs.length) { u.goal = null; return; }
  if (u.state === 'go' && (!u.node || u.node.amt <= 0)) {
    if (u.node) u.node.workers--;
    let best = null, bs = 1e9;
    for (const c of crystals) { if (c.amt <= 0) continue; let hd = 1e9; for (const h of hqs) hd = Math.min(hd, dist(h, c)); if (hd > 12) continue; const s = dist(u, c) + c.workers * 4; if (s < bs) { bs = s; best = c; } }
    u.node = best; if (best) best.workers++;
  }
  if (u.state === 'go') {
    if (!u.node) { u.goal = null; return; }
    const h = hqs.reduce((a, b) => (dist(a, u.node) < dist(b, u.node) ? a : b));
    const dx = h.x - u.node.x, dz = h.z - u.node.z, L = Math.hypot(dx, dz) || 1;
    u.goal = { x: u.node.x + dx / L * 1.0, z: u.node.z + dz / L * 1.0 };
    if (Math.hypot(u.goal.x - u.x, u.goal.z - u.z) < 0.6) { u.state = 'mine'; u.mineT = 2.6 / S.mineK[u.team]; }
  } else if (u.state === 'mine') {
    u.goal = null; u.mineT -= dt; u.face = u.node && u.node.x > u.x ? 1 : -1; u.atkT = Math.sin(u.mineT * 9) > 0.6 ? 0.05 : 0;
    if (Math.random() < dt * 3 && u.node && u.team === 0) flash(u.node.x, 0.8, u.node.z, 0.5, '#9fd8f5', 0.12);
    if (u.mineT <= 0) { if (u.node && u.node.amt > 0) { const take = Math.min(4, u.node.amt); u.node.amt -= take; u.carry = take; } u.state = 'back'; }
  } else if (u.state === 'back') {
    const h = hqs.reduce((a, b) => (dist(a, u) < dist(b, u) ? a : b));
    u.goal = { x: h.x, z: h.z };
    if (Math.hypot(h.x - u.x, h.z - u.z) < h.r + 0.8) { S.res[u.team] += u.carry; if (u.team === 0) { S.mined += u.carry; sfx.coin(); } u.carry = 0; u.state = 'go'; }
  }
}
function combatAI(u, dt) {
  u.cd -= dt; u.tgtT -= dt;
  if (u.tgtT <= 0 || !alive(u.tgt) || (u.tgt && Math.hypot(u.tgt.x - u.x, u.tgt.z - u.z) > u.d.sight + 4)) { u.tgtT = 0.3 + Math.random() * 0.1; u.tgt = acquire(u); }
  const t = u.tgt;
  if (t) {
    if (reach(u, t) <= u.d.range) { u.goal = null; if (u.cd <= 0) attack(u, t); return; }
    u.goal = { x: t.x, z: t.z }; u.dash = u.type === 'blade' && reach(u, t) < 6; return;
  }
  u.dash = false;
  const f = S.flag[u.team], a = u.slot * 2.39996, r = (u.d.air ? 1.4 : 0.95) * Math.sqrt(u.slot);
  u.goal = { x: f.x + Math.cos(a) * r, z: f.z + Math.sin(a) * r };
  if (Math.hypot(u.goal.x - u.x, u.goal.z - u.z) < 0.5) u.goal = null;
}
function move(u, dt) {
  let dx = 0, dz = 0;
  const air = !!u.d.air;
  const onCreep = u.d.fac === 'swarm' && !air && creepAt(u.x, u.z) > 0.5;
  const spd = u.d.spd * (onCreep ? 1.3 : 1) * (u.dash ? 1.9 : 1);
  if (u.goal) { const gx = u.goal.x - u.x, gz = u.goal.z - u.z, L = Math.hypot(gx, gz); if (L > 0.15) { const k = Math.min(1, L / 0.8); dx = gx / L * spd * k; dz = gz / L * spd * k; } }
  let px = 0, pz = 0;
  near(u.x, u.z, 3, (o) => { if (o === u || o.dead || !!o.d.air !== air) return; const ox = u.x - o.x, oz = u.z - o.z, L = Math.hypot(ox, oz), R = (u.d.r + o.d.r) * (air ? 1.3 : 1.05); if (L < R && L > 1e-4) { const k = (R - L) / R * (o.team === u.team ? 1 : 1.5); px += ox / L * k; pz += oz / L * k; } else if (L <= 1e-4) { px += rnd(-1, 1); pz += rnd(-1, 1); } });
  if (!air) {
    const avoid = (x, z, r) => { const ox = u.x - x, oz = u.z - z, L = Math.hypot(ox, oz), R = r + u.d.r + 0.2; if (L < R + 1.2 && L > 1e-4) { if (L < R) { px += ox / L * (R - L) * 3; pz += oz / L * (R - L) * 3; } if (u.goal && (dx || dz)) { const tx = -oz / L, tz = ox / L, s = tx * dx + tz * dz >= 0 ? 1 : -1; const w = clamp((R + 1.2 - L) / 1.2, 0, 1) * 0.8; dx += tx * s * spd * w; dz += tz * s * spd * w; } } };
    for (const b of builds) { if (b.dead || b === u.tgt) continue; if (u.d.worker && b.B.hq && b.team === u.team) continue; avoid(b.x, b.z, b.r * 0.9); }
    for (const r of ROCKS) avoid(r.x, r.z, r.r);
  }
  u.vx = dx + px * 6; u.vz = dz + pz * 6;
  u.x = clamp(u.x + u.vx * dt, -HX + 0.6, HX - 0.6); u.z = clamp(u.z + u.vz * dt, -HZ + 0.6, HZ - 0.6);
  if (Math.abs(dx) > 0.3) u.face = dx > 0 ? 1 : -1;
  if (dx || dz) u.bob += dt * spd * 2.6;
}

/* ================= 大招 ================= */
function fireUlt(team, x, z) {
  if (S.ult[team] < 100) return false;
  S.ult[team] = 0;
  const fac = S.fac[team];
  if (team === 0) { S.ultMode = false; setCmdHot(); }
  if (fac === 'box') S.strikes.push({ team, x, z, t: 0, drops: [0, 0, 0], dir: team ? -1 : 1 });
  else if (fac === 'swarm') {
    S.bursts.push({ x, z, r: 7, t: 0 });
    splash(x, z, 4, 70, team, false); splash(x, z, 4, 50, team, true);
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; const u = mkUnit('crawler', team, x + Math.cos(a) * 1.5, z + Math.sin(a) * 1.5); u.ttl = 25; }
    flash(x, 1, z, 8, '#c8e05a', 0.5); puff(x, 0.4, z, 14, '#5a2a5a', 0.9, 2); confetti(x, 0.5, z, 60, TEAM_PAPER.swarm, 1.4);
    updateCreep(false);
  } else S.storms.push({ team, x, z, t: 0, T: 3.6, r: 4.5 });
  const F = FACTIONS[fac];
  if (team === 0) stampShow('大招', F.ult.name, F.ult.desc, F.col);
  else if (visible(x, z) || Math.abs(x - hearX) < 30) { stampShow('敌方大招', F.ult.name, '当心！', '#c2482c'); line('enemyUlt', 'shout', undefined, 10); }
  if (team === 0) S.ultSaid = false;
  sfx.ult(fac);
  return true;
}
function ultStep(dt) {
  for (let i = S.strikes.length - 1; i >= 0; i--) {
    const s = S.strikes[i]; s.t += dt;
    for (let k = 0; k < 3; k++) {
      const off = (k - 1) * 2.4, lag = Math.abs(k - 1) * 1.6;
      const px = s.x - s.dir * 46 + s.dir * (s.t * 30 - lag), pz = s.z + off;
      const p = PLANES[k]; p.visible = !Q.on; p.position.set(px, 7 + Math.sin(s.t * 3 + k) * 0.3, pz); p.rotation.set(0, s.dir * Math.PI / 2, Math.sin(s.t * 4 + k) * 0.15);
      while (s.drops[k] < 7 && s.dir * (px - (s.x - s.dir * 8 + s.dir * s.drops[k] * 2.6)) > 0) {
        const bx = s.x - s.dir * 8 + s.dir * (s.drops[k] * 2.6 + 1.2), bz = pz + rnd(-0.6, 0.6);
        shots.push({ k: 'bomb', team: s.team, x: px, y: 7, y0: 7, z: pz, sx: px, sz: pz, tx: bx, tz: bz, t: 0, T: 0.55, dmg: 115, splash: 2.6 });
        s.drops[k]++;
      }
    }
    if (s.t > 3.6) { S.strikes.splice(i, 1); PLANES.forEach((p) => (p.visible = false)); }
  }
  STORM.visible = false;
  for (let i = S.storms.length - 1; i >= 0; i--) {
    const s = S.storms[i]; s.t += dt;
    near(s.x, s.z, s.r + 1, (o) => { if (o.team !== s.team && !o.dead && Math.hypot(o.x - s.x, o.z - s.z) < s.r) hurt(o, 46 * dt, s.team); });
    for (const b of builds) if (b.team !== s.team && !b.dead && Math.hypot(b.x - s.x, b.z - s.z) < s.r + b.r * 0.5) hurt(b, 22 * dt, s.team);
    if (!Q.on) {
      STORM.visible = true; STORM.position.set(s.x, 0, s.z);
      const fade = clamp(s.t / 0.3, 0, 1) * clamp((s.T - s.t) / 0.4, 0, 1);
      STORM.children.forEach((c, j) => { const d = c.userData; if (!d.a) { c.material.opacity = 0.18 * fade; return; } const a = d.a + s.t * d.sp; c.position.set(Math.cos(a) * d.r, d.y + Math.sin(s.t * 3 + j) * 0.3, Math.sin(a) * d.r); c.rotation.set(s.t * 5 + j, a, s.t * 3); c.scale.setScalar(fade); });
      if (Math.random() < dt * 12) beam({ x: s.x + rnd(-3, 3), y: 4, z: s.z + rnd(-3, 3) }, { x: s.x + rnd(-3, 3), y: 0.2, z: s.z + rnd(-3, 3) }, '#8ff0ff', 0.1, 0.1);
    }
    if (s.t >= s.T) S.storms.splice(i, 1);
  }
  for (let i = S.bursts.length - 1; i >= 0; i--) if ((S.bursts[i].t += dt) > 25) S.bursts.splice(i, 1);
}

/* ================= 电脑（对手，也给你代打用） ================= */
const PLAN = {
  box: { prod: [['rax', 0], ['rax', 100], ['fac', 150], ['port', 230], ['rax', 270], ['fac', 330]], mix: { rax: [['marine', 0.7], ['firebat', 0.3]], fac: [['tank', 1]], port: [['kite', 1]] } },
  swarm: { prod: [['pool', 0], ['pool', 90], ['den', 170], ['spire', 220], ['pool', 260], ['den', 330]], mix: { pool: [['crawler', 0.55], ['spitter', 0.45]], den: [['behemoth', 1]], spire: [['flyer', 1]] } },
  crystal: { prod: [['gate', 0], ['gate', 110], ['stargate', 200], ['gate', 270], ['stargate', 340]], mix: { gate: [['blade', 0.5], ['lancer', 0.5]], stargate: [['crane', 1]] }, vs: { box: { gate: [['blade', 0.3], ['lancer', 0.7]] } } },
};
function aiPad(team, type) {
  const home = HOME[team], B = BUILDS[type];
  const ok = pads.filter((p) => !p.b && (p.side === team || p.x * (team ? 1 : -1) > -2) && (!B.hq || p.hq) && (B.hq || !p.hq || pads.filter((q) => !q.b && !q.hq && q.side === team && !canPlace(team, q, type)).length === 0) && !canPlace(team, p, type));
  ok.sort((a, b) => dist(a, home) - dist(b, home));
  return ok[0];
}
function aiPlace(team, type) {
  const p = aiPad(team, type); if (p) return placeBuilding(team, p, type, true);
  const fac = S.fac[team], sup = facOf(team).supply;
  // 菌毯或供能不够：先在最近的空位放菌瘤 / 晶塔
  const growing = builds.some((b) => b.team === team && !b.dead && b.type === sup && (!b.done || (b.B.creep && b.creepR < b.B.creep - 0.2)));
  if ((fac === 'swarm' || fac === 'crystal') && type !== sup && !BUILDS[type].hq && !growing) { const q = aiPad(team, sup); if (q) return placeBuilding(team, q, sup, true); }
  return false;
}
function aiStep(team, dt) {
  const A = S.ai[team]; A.t -= dt; if (A.t > 0) return;
  A.t = team === 1 ? DIFF[diff].think : 0.5;
  const F = facOf(team), P = PLAN[F.id], t = S.t;
  const my = mine(team), hqs = my.filter((b) => b.B.hq);
  const workers = units.filter((u) => u.team === team && u.d.worker && !u.dead).length;
  const wantW = Math.min(26, hqs.filter((h) => h.done).length * 11 + 3);
  for (const h of hqs) if (h.done && h.queue.length < (h.B.par || 1) && workers + h.queue.length < wantW) enqueue(team, h, F.worker, true);
  const cap = S.cap[team], used = S.pop[team];
  if (cap - used <= 5 && cap < POP_MAX && !my.some((b) => b.type === F.supply && !b.done) && S.res[team] >= BUILDS[F.supply].cost) { if (aiPlace(team, F.supply)) return; }
  const nProd = my.filter((b) => P.mix[b.type]).length, due = P.prod.filter(([, at]) => at <= t);
  if (workers >= 8 && nProd < due.length) { const [type] = due[nProd]; if (S.res[team] >= BUILDS[type].cost) { if (aiPlace(team, type)) return; } else if (BUILDS[type].req && !count(BUILDS[type].req, team)) { /* 等前置 */ } }
  if (hqs.length < 2 && t > 250 && S.res[team] >= BUILDS[F.hq].cost) { if (aiPlace(team, F.hq)) return; }
  const defs = my.filter((b) => b.B.def).length;
  if ((t > 200 && defs < 1) || (A.alarm > t - 20 && defs < 3 && t > 120)) if (S.res[team] >= BUILDS[F.defense].cost + 50 && aiPlace(team, F.defense)) return;
  for (const b of my) {
    if (!b.done || b.queue.length >= (b.B.par || 1) + 1 || !P.mix[b.type]) continue;
    const mix = (P.vs && P.vs[S.fac[1 - team]] && P.vs[S.fac[1 - team]][b.type]) || P.mix[b.type]; let r = Math.random(), type = mix[0][0]; for (const [k, w] of mix) { if ((r -= w) <= 0) { type = k; break; } }
    enqueue(team, b, type, true);
  }
  // 部队：先守家，再进攻
  const army = armyOf(team), sup = army.reduce((a, u) => a + u.d.cost, 0);
  const foes = units.filter((u) => u.team !== team && !u.dead && !u.d.worker && my.some((b) => Math.hypot(b.x - u.x, b.z - u.z) < 12));
  const need = (team === 1 ? DIFF[diff].army : 1200) + t * 3;
  if (foes.length >= 2) {
    A.alarm = t;
    const cx = foes.reduce((a, u) => a + u.x, 0) / foes.length, cz = foes.reduce((a, u) => a + u.z, 0) / foes.length;
    setFlag(team, cx, cz, true); S.attacking[team] = false;
  } else if (sup >= need || (S.attacking[team] && sup >= need * 0.45) || (t > 300 && sup >= 400 && armyOf(1 - team).reduce((a, u) => a + u.d.cost, 0) * 1.6 < sup)) {
    const cx = army.length ? army.reduce((a, u) => a + u.x, 0) / army.length : FRONT[team].x, cz = army.length ? army.reduce((a, u) => a + u.z, 0) / army.length : 0;
    const tgt = nearestEnemyBuilding(team, cx, cz);
    if (tgt) { const dx = cx - tgt.x, dz = cz - tgt.z, L = Math.hypot(dx, dz) || 1; setFlag(team, tgt.x + dx / L * (tgt.r + 1.5), tgt.z + dz / L * (tgt.r + 1.5), true); S.attacking[team] = true; }
  } else { setFlag(team, FRONT[team].x, FRONT[team].z, true); S.attacking[team] = false; }
  if (S.ult[team] >= 100) {
    let best = null, bn = 5;
    for (const u of units) { if (u.team === team || u.dead || u.d.worker) continue; let n = 0; near(u.x, u.z, 4.5, (o) => { if (o.team !== team && !o.dead) n += o.d.pop; }); if (n > bn) { bn = n; best = u; } }
    if (best) fireUlt(team, best.x, best.z);
  }
}
function nearestEnemyBuilding(team, x, z) { let b0 = null, bd = 1e9; for (const b of builds) if (b.team !== team && !b.dead) { const d = Math.hypot(b.x - x, b.z - z) + (b.B.hq ? 4 : 0) - (b.B.def ? 2 : 0); if (d < bd) { bd = d; b0 = b; } } return b0; }

/* ================= 下令 ================= */
function placeBuilding(team, p, type, quiet) {
  const why = canPlace(team, p, type);
  if (why) { if (!quiet) { toast(why); sfx.deny(); } return false; }
  S.res[team] -= BUILDS[type].cost;
  const b = mkBuild(type, team, p.x, p.z, 0); p.b = b; b.pad = p;
  if (team === 0) { sfx.fold(); puff(p.x, 0.2, p.z, 6, '#c8b89a', 0.5, 0.8); }
  return b;
}
function enqueue(team, b, type, quiet) {
  const d = UNITS[type];
  const why = !b.done ? '还没盖好' : !b.powered ? '断电了，先盖晶塔' : b.queue.length >= 5 ? '队列满了' : S.res[team] < d.cost ? '晶片不够' : popUsed(team) + d.pop > popCap(team) ? (popCap(team) >= POP_MAX ? '人口到顶了' : `人口不够 · 造${BUILDS[facOf(team).supply].name}`) : '';
  if (why) { if (!quiet) { toast(why); sfx.deny(); } return false; }
  S.res[team] -= d.cost; b.queue.push({ type, t: 0 }); S.pop[team] = popUsed(team);
  return true;
}
function cancelQ(b, i) { const q = b.queue[i]; if (!q) return; S.res[b.team] += UNITS[q.type].cost; b.queue.splice(i, 1); sfx.click(); }
let flagPop = 0;
function setFlag(team, x, z, quiet) {
  const f = S.flag[team]; f.x = clamp(x, -HX + 1, HX - 1); f.z = clamp(z, -HZ + 1, HZ - 1);
  armyOf(team).sort((a, b) => dist(a, f) - dist(b, f)).forEach((u, i) => { u.slot = i; });
  if (!quiet && team === 0) { sfx.flag(); flagPop = 1; }
}

/* ================= 镜头 ================= */
const camS = { x: -13, z: 2, zoom: 1.15, tx: -13, tz: 2, tzoom: 1.15 };
function camPlace(x, z, zoom, cam = camera) { cam.position.set(x, 33 * zoom, z + 25 * zoom); cam.lookAt(x, 0, z - 0.5); }
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), gplane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hitP = new THREE.Vector3();
function groundAt(cx, cy, cam = camera) { ndc.set(cx / window.innerWidth * 2 - 1, -(cy / window.innerHeight) * 2 + 1); cam.updateMatrixWorld(); ray.setFromCamera(ndc, cam); return ray.ray.intersectPlane(gplane, hitP) ? { x: hitP.x, z: hitP.z } : null; }
function toScreen(x, y, z) { _v.set(x, y, z).project(camera); return [(_v.x + 1) / 2 * window.innerWidth, (1 - _v.y) / 2 * window.innerHeight, _v.z]; }
function visibleOnScreen(x, z) { const [sx, sy, sz] = toScreen(x, 0, z); return sz < 1 && sx > 0 && sy > 0 && sx < window.innerWidth && sy < window.innerHeight; }
const tmpCam = camera.clone();

/* ================= 标签层：血条、护盾、浮字 ================= */
const lab = document.createElement('canvas'); lab.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:5'; document.body.appendChild(lab);
const lg = lab.getContext('2d');
function floatTxt(x, y, z, text, col = '#2a211a', big = false) { if (Q.on) return; floats.push({ x, y, z, text, col, big, t: 0, max: big ? 2.2 : 1.5 }); }
let toastT = 0, toastMsg = '';
function toast(m) { if (Q.on) return; toastMsg = m; toastT = 2; }
function drawLabels() {
  const dpr = Math.min(2, window.devicePixelRatio || 1), W = window.innerWidth, H = window.innerHeight;
  if (lab.width !== Math.round(W * dpr)) { lab.width = Math.round(W * dpr); lab.height = Math.round(H * dpr); }
  lg.setTransform(dpr, 0, 0, dpr, 0, 0); lg.clearRect(0, 0, W, H);
  if (mode !== 'play' && mode !== 'over' && mode !== 'pause') return;
  const zs = 1 / camS.zoom;
  const bar = (x, y, w, k, col, k2 = 0) => { lg.fillStyle = 'rgba(30,20,14,.55)'; lg.fillRect(x - w / 2 - 1, y - 1, w + 2, 5); lg.fillStyle = col; lg.fillRect(x - w / 2, y, w * clamp(k, 0, 1), 3); if (k2 > 0) { lg.fillStyle = '#5fe0ff'; lg.fillRect(x - w / 2, y - 4, w * clamp(k2, 0, 1), 2.5); } };
  for (const u of units) {
    if (u.dead || u.born > S.t || (u.hp >= u.max && u.sh >= u.shMax)) continue;
    if (u.team === 1 && !visible(u.x, u.z)) continue;
    const [sx, sy, sz] = toScreen(u.x, (u.d.air ? 3.1 : 0) + ARMY[u.type].h * 0.82, u.z); if (sz > 1) continue;
    bar(sx, sy, (u.d.pop >= 4 ? 46 : u.d.pop >= 2 ? 32 : 22) * zs, u.hp / u.max, u.team ? '#d0402f' : '#4a9a3a', u.shMax ? u.sh / u.shMax : 0);
  }
  for (const b of builds) {
    if (b.dead || b.born > S.t) continue;
    if (b.team === 1 && !explored(b.x, b.z)) continue;
    const [sx, sy, sz] = toScreen(b.x, 4.2, b.z); if (sz > 1) continue;
    if (b.hp < b.max || b.sh < b.shMax || b.team === 1) bar(sx, sy, 60 * zs, b.hp / b.max, b.team ? '#d0402f' : '#4a9a3a', b.shMax ? b.sh / b.shMax : 0);
    if (b.team !== 0) continue;
    let txt = '';
    if (!b.done) txt = `施工 ${Math.floor(b.prog * 100)}%`; else if (!b.powered) txt = '断电';
    if (txt) { lg.font = '800 12px "PingFang SC", sans-serif'; lg.textAlign = 'center'; lg.textBaseline = 'middle'; const w = lg.measureText(txt).width + 12; lg.fillStyle = b.powered ? 'rgba(246,238,220,.92)' : 'rgba(194,72,44,.92)'; lg.fillRect(sx - w / 2, sy - 22, w, 17); lg.fillStyle = b.powered ? '#1f3a6e' : '#fff'; lg.fillText(txt, sx, sy - 13); }
    else if (b.queue.length) { const q = b.queue[0]; lg.fillStyle = 'rgba(246,238,220,.85)'; lg.fillRect(sx - 21 * zs, sy + 5, 42 * zs, 5); lg.fillStyle = '#1f3a6e'; lg.fillRect(sx - 20 * zs, sy + 6, 40 * zs * q.t / UNITS[q.type].time, 3); }
  }
  lg.textAlign = 'center'; lg.textBaseline = 'middle'; lg.lineJoin = 'round';
  for (const f of floats) {
    const [sx, sy, sz] = toScreen(f.x, f.y + f.t * 0.8, f.z); if (sz > 1) continue;
    lg.globalAlpha = f.t > f.max - 0.4 ? (f.max - f.t) / 0.4 : 1; lg.font = `900 ${f.big ? 17 : 13}px "PingFang SC", sans-serif`;
    lg.strokeStyle = 'rgba(250,244,230,.95)'; lg.lineWidth = 4; lg.strokeText(f.text, sx, sy); lg.fillStyle = f.col; lg.fillText(f.text, sx, sy);
  }
  lg.globalAlpha = 1;
  document.querySelectorAll('.hint').forEach((el) => { if (el.id !== guideTarget) el.classList.remove('hint'); });
  if (typeof guideTarget === 'string') $(guideTarget).classList.add('hint');
  else if (guideTarget && mode === 'play') {
    const gx = guideTarget.x, gz = guideTarget.z, bob = Math.sin(performance.now() / 160) * 6;
    let [sx, sy] = toScreen(gx, isB(guideTarget) ? 4.5 : 1.2, gz); const on = sx > 40 && sy > 60 && sx < W - 40 && sy < H - 40;
    if (!on) { sx = clamp(sx, 50, W - 50); sy = clamp(sy, 80, H - 120); }
    lg.save(); lg.translate(sx, sy - 18 + bob); if (!on) lg.rotate(Math.atan2(toScreen(gx, 0, gz)[1] - sy, toScreen(gx, 0, gz)[0] - sx) - Math.PI / 2);
    lg.fillStyle = '#e3b232'; lg.strokeStyle = '#2a211a'; lg.lineWidth = 3;
    lg.beginPath(); lg.moveTo(0, 16); lg.lineTo(-14, -2); lg.lineTo(-6, -2); lg.lineTo(-6, -20); lg.lineTo(6, -20); lg.lineTo(6, -2); lg.lineTo(14, -2); lg.closePath(); lg.fill(); lg.stroke();
    lg.restore();
  }
  if (S.flagMode || S.ultMode) {
    const F = facOf(0), t = S.ultMode ? `点一下地图：${F.ult.name}（${F.ult.desc}）` : '点一下地图：把集结旗插过去';
    lg.font = '800 15px "PingFang SC", sans-serif'; const w = lg.measureText(t).width + 26;
    lg.fillStyle = S.ultMode ? 'rgba(194,72,44,.92)' : 'rgba(31,58,110,.92)'; lg.fillRect(W / 2 - w / 2, 70, w, 32); lg.fillStyle = '#fbf1d6'; lg.fillText(t, W / 2, 86);
  }
  if (toastT > 0) {
    lg.globalAlpha = clamp(toastT / 0.3, 0, 1); lg.font = '800 15px "PingFang SC", sans-serif'; const w = lg.measureText(toastMsg).width + 28;
    lg.fillStyle = 'rgba(246,238,220,.95)'; lg.fillRect(W / 2 - w / 2, H * 0.62, w, 32); lg.strokeStyle = 'rgba(60,44,30,.4)'; lg.strokeRect(W / 2 - w / 2, H * 0.62, w, 32);
    lg.fillStyle = '#c2482c'; lg.fillText(toastMsg, W / 2, H * 0.62 + 16); lg.globalAlpha = 1;
  }
}

/* ================= 每帧画面同步 ================= */
const camDir = new THREE.Vector3();
function syncVisuals(t, rdt) {
  globalU.uTime.value = t;
  camera.getWorldDirection(camDir);
  const yaw = Math.atan2(camDir.x, camDir.z) + Math.PI;
  const idx = {}; for (const k in ARMY) idx[k] = { a: 0, b: 0, x: 0, base: 0 };
  for (const u of units) {
    const A = ARMY[u.type]; if (!A) continue;
    if (u.born > S.t || (u.team === 1 && !visible(u.x, u.z) && !u.dead)) continue;
    const moving = !!u.goal && !u.dead;
    const fr = u.atkT > 0 ? 'x' : moving && Math.sin(u.bob) > 0 ? 'b' : 'a';
    const I = idx[u.type]; if (I[fr] >= CAP[u.type]) continue;
    const pop = easeOutBack(clamp((S.t - u.born) / 0.4, 0, 1));
    const die = u.dead ? clamp(u.dieT / 0.45, 0, 1) : 0;
    const air = u.d.air;
    const y = air ? 2.6 + Math.sin(t * 2.2 + u.id) * 0.18 - die * 2.4 : moving ? Math.abs(Math.sin(u.bob)) * 0.1 : 0;
    dummy.position.set(u.x, y, u.z);
    // 朝左时转半圈看背面（双面贴图），不用负缩放，免得光照反了
    const fl = u.face < 0 ? -1 : 1;
    dummy.rotation.set(fl * (-0.12 - die * (air ? 0.3 : 1.35)), yaw + (fl < 0 ? Math.PI : 0), air ? Math.sin(t * 1.7 + u.id) * 0.05 : Math.sin(u.bob) * (moving ? 0.05 : 0.015));
    dummy.scale.set(Math.max(0.001, pop) * (1 - die * 0.3), Math.max(0.001, pop), 1);
    dummy.updateMatrix(); A.fr[fr].setMatrixAt(I[fr], dummy.matrix);
    if (u.hit > 0) tintC.setRGB(1.6, 0.6, 0.5); else if (u.shHit > 0) tintC.setRGB(0.7, 1.4, 1.7); else if (u.ttl) tintC.setRGB(1.1, 1.2, 0.8); else tintC.setRGB(1, 1, 1);
    A.fr[fr].setColorAt(I[fr], tintC); I[fr]++;
    if (!air) {
      dummy.position.set(u.x, 0.02, u.z); dummy.rotation.set(0, 0, 0); const bs = (u.d.r / 0.45) * Math.max(0.001, pop) * (1 - die); dummy.scale.set(bs, 1, bs); dummy.updateMatrix();
      A.base.setMatrixAt(I.base, dummy.matrix); A.base.setColorAt(I.base, tintC.set(u.team ? '#c88a7a' : '#8aa6d8')); I.base++;
    }
  }
  for (const k in ARMY) {
    const A = ARMY[k], I = idx[k];
    for (const f of ['a', 'b', 'x']) { const M = A.fr[f]; for (let i = I[f]; i < A.n[f]; i++) M.setMatrixAt(i, ZERO); A.n[f] = I[f]; M.instanceMatrix.needsUpdate = true; M.instanceColor.needsUpdate = true; }
    for (let i = I.base; i < A.bn; i++) A.base.setMatrixAt(i, ZERO); A.bn = I.base; A.base.instanceMatrix.needsUpdate = true; A.base.instanceColor.needsUpdate = true;
  }
  let pr = 0;
  for (const b of builds) {
    const vis = b.team === 0 || explored(b.x, b.z);
    b.mesh.root.visible = vis && b.born <= S.t;
    if (b.team === 0 && b.B.power && b.done && !b.dead) { const m = powerRing(pr++); m.visible = !!(sel && sel.kind === 'pad') || mode === 'play' && S.t < 120; m.position.set(b.x, 0.05, b.z); m.scale.setScalar(b.B.power); }
    if (!b.mesh.root.visible) continue;
    let f = clamp((S.t - b.born) / 0.9, 0, 1);
    if (b.dead) f = 1 - clamp(b.dieT / 0.8, 0, 1);
    b.mesh.set(Math.max(0.001, f), b.prog, t + b.id, b.hit > 0 ? b.hit / 0.18 : 0, b.shHit > 0 ? b.shHit / 0.3 : 0);
    if (b.dead) b.mesh.root.position.y = -b.dieT * 0.3;
    if (b.mesh.head) b.mesh.head.rotation.y = lerp(b.mesh.head.rotation.y, b.aim, 0.2);
    if (b.type === 'fac' && b.queue.length && Math.random() < rdt * 4) puff(b.x + 1.3, 5.2, b.z - 0.8, 1, '#9a9088', 0.4, 1.2);
    if (b.B.fac === 'swarm') b.mesh.root.scale.setScalar(1 + Math.sin(t * 2 + b.id) * 0.015);
  }
  for (let i = pr; i < POWER_RINGS.length; i++) POWER_RINGS[i].visible = false;
  for (const c of crystals) { const k = easeOutBack(clamp((S.t - c.born) / 0.6, 0, 1)) * (c.amt > 0 ? 0.55 + 0.45 * Math.min(1, c.amt / 600) : Math.max(0, 1 - (c.gone = (c.gone || 0) + rdt))); c.m.scale.setScalar(Math.max(0.001, k)); }
  for (const p of pads) {
    const show = !p.b && S.t > p.born && (p.side === 0 || explored(p.x, p.z));
    p.m.visible = show;
    if (show) {
      const ok = !canPlaceAny(p); p.m.material = ok ? (p.hq ? padHqMat : padMat) : padNoMat;
      const k = easeOutBack(clamp((S.t - p.born) / 0.5, 0, 1)); const pulse = sel && sel.ref === p ? 1.1 + Math.sin(t * 6) * 0.05 : 1; p.m.scale.setScalar(Math.max(0.001, k) * pulse);
    }
  }
  rockObjs.forEach((r, i) => { r.m.visible = S.t > -0.2; r.m.scale.setScalar(Math.max(0.001, easeOutBack(clamp((S.t + 0.2 - i * 0.08) / 0.6, 0, 1)))); });
  const f0 = S.flag[0];
  flagG.visible = S.t > 1; flagG.position.set(f0.x, 0, f0.z);
  flagPop = Math.max(0, flagPop - rdt * 3); flagG.scale.setScalar(1 + flagPop * 0.4);
  flagG.userData.cloth.rotation.y = Math.sin(t * 3) * 0.25; flagG.userData.ring.material.opacity = 0.35 + Math.sin(t * 4) * 0.15;
  const BP = FX.ball; let n = 0;
  for (const s of shots) {
    if (n >= BP.n || s.t < 0) continue;
    if (s.team === 1 && !visible(s.x, s.z)) continue;
    dummy.position.set(s.x, s.y, s.z); dummy.rotation.set(0, Math.atan2(s.tx - s.sx, s.tz - s.sz), 0);
    const sc = { bomb: 0.28, shell: 0.2, spine: 0.12, acid: 0.18, missile: 0.11, orb: 0.22, crane: 0.2 }[s.k] || 0.15;
    dummy.scale.set(s.k === 'crane' ? sc * 2.2 : sc, s.k === 'crane' ? sc * 0.4 : sc, s.k === 'spine' || s.k === 'missile' ? sc * 2.8 : sc);
    dummy.updateMatrix(); BP.m.setMatrixAt(n, dummy.matrix);
    BP.m.setColorAt(n, _c.set({ spine: '#e8dcc0', acid: '#b6e04a', orb: '#7fe8ff', crane: '#ffffff', missile: '#c2482c' }[s.k] || '#2a2420')); n++;
    if (s.k === 'orb' || s.k === 'acid' || s.k === 'missile') if (Math.random() < 0.5) flash(s.x, s.y, s.z, s.k === 'missile' ? 0.35 : 0.5, s.k === 'orb' ? '#7fe8ff' : s.k === 'acid' ? '#b6e04a' : '#ffb060', 0.12);
  }
  for (let i = n; i < (BP.lastN || 0); i++) BP.m.setMatrixAt(i, ZERO);
  BP.lastN = n; BP.m.instanceMatrix.needsUpdate = true; BP.m.instanceColor.needsUpdate = true;
  drawFx(camera);
}
function canPlaceAny(p) { const F = facOf(0); return (p.hq ? [F.hq] : []).concat(F.builds).some((t) => { const w = canPlace(0, p, t); return !w || w === '晶片不够'; }) ? '' : 'no'; }

/* ================= 界面 ================= */
const H = { min: $('hMin'), pop: $('hPop'), popBox: $('hPopBox'), time: $('hTime'), wTxt: $('wTxt'), wFill: $('waveFill'), wSub: $('wSub'), ultFill: $('ultFill'), ultTxt: $('ultTxt'), ult: $('ult') };
const lastH = {};
const setT = (el, k, v) => { if (lastH[k] !== v) { lastH[k] = v; el.textContent = v; } };
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function hud() {
  if (!S) return;
  setT(H.min, 'm', String(Math.floor(S.res[0])));
  setT(H.pop, 'p', `${S.pop[0]}/${S.cap[0]}`);
  H.popBox.classList.toggle('warn', S.pop[0] >= S.cap[0]);
  setT(H.time, 't', clock(Math.max(0, S.t)));
  const mineArmy = armyOf(0).reduce((a, u) => a + u.d.pop, 0);
  const seen = units.filter((u) => u.team === 1 && !u.dead && !u.d.worker && visible(u.x, u.z)).reduce((a, u) => a + u.d.pop, 0);
  setT(H.wTxt, 'wt', `对手 · ${facOf(1).name}`);
  setT(H.wSub, 'ws', `我方兵力 ${mineArmy} · 看到敌军 ${seen}`);
  H.wFill.style.width = `${clamp(mineArmy / Math.max(1, mineArmy + seen), 0, 1) * 100}%`;
  const u = Math.floor(S.ult[0]);
  if (lastH.u !== u) { lastH.u = u; H.ultFill.style.height = u + '%'; H.ultTxt.textContent = u >= 100 ? '点我出击' : u + '%'; H.ult.classList.toggle('ready', u >= 100); }
}
function openSel(s) { sel = s; renderPanel(true); sfx.click(); }
function closePanel() { sel = null; $('panel').classList.remove('show'); }
let panelKey = '';
function renderPanel(force) {
  if (!sel || mode !== 'play') { $('panel').classList.remove('show'); return; }
  const P = $('panel'); P.classList.add('show');
  const r = sel.ref, F = facOf(0);
  if (sel.kind === 'pad') {
    if (r.b) { openSel({ kind: 'build', ref: r.b }); return; }
    const opts = (r.hq ? [F.hq] : []).concat(F.builds);
    const key = 'pad' + r.i + opts.map((t) => canPlace(0, r, t)).join() + Math.floor(S.res[0] / 25);
    if (!force && key === panelKey) return; panelKey = key;
    $('pName').textContent = r.hq ? '金色建造位' : '建造位'; $('pSub').textContent = r.hq ? `能盖${BUILDS[F.hq].name}，靠近晶片矿` : F.mech;
    $('pHp').style.display = 'none';
    $('pBtns').innerHTML = opts.map((t) => { const B = BUILDS[t], why = canPlace(0, r, t); return `<button class="pb${why ? ' no' : ''}" data-b="${t}"><em>${B.cost}</em><b>${B.name}</b><small>${why || B.desc}</small></button>`; }).join('');
    $('pQueue').innerHTML = '';
    $('pNote').textContent = F.id === 'swarm' ? '除了主巢和菌瘤，别的都得盖在菌毯上；菌瘤能把菌毯铺过来' : F.id === 'crystal' ? '除了圣核和晶塔，别的都得在晶塔的青色供能圈里' : '';
    P.querySelectorAll('[data-b]').forEach((el) => el.addEventListener('click', (e) => { e.stopPropagation(); const b = placeBuilding(0, r, el.dataset.b); if (b) openSel({ kind: 'build', ref: b }); }));
    return;
  }
  const b = r;
  if (b.dead) { closePanel(); return; }
  const B = b.B;
  $('pHp').style.display = ''; $('pHpFill').style.width = `${b.hp / b.max * 100}%`; $('pHpFill').style.background = b.team ? '#d0402f' : '#4a8a3a';
  const prod = b.team === 0 && B.prod ? B.prod : [];
  const key = 'b' + b.id + b.done + b.powered + prod.map((t) => canTrain(b, t)).join() + b.queue.map((q) => q.type).join() + Math.floor(S.res[0] / 25);
  $('pName').textContent = B.name;
  $('pSub').textContent = b.team ? facOf(1).name : !b.done ? `施工中 ${Math.floor(b.prog * 100)}%` : !b.powered ? '断电' : b.queue.length ? '生产中' : B.pop ? `人口 +${B.pop}` : B.shMax ? `护盾 ${Math.round(b.sh)}` : '';
  [...$('pQueue').children].forEach((el, i) => { const q = b.queue[i]; if (q && el.firstElementChild) el.firstElementChild.style.width = `${i >= (B.par || 1) ? 0 : q.t / UNITS[q.type].time * 100}%`; });
  if (!force && key === panelKey) return; panelKey = key;
  $('pBtns').innerHTML = b.done ? prod.map((t) => { const d = UNITS[t], why = canTrain(b, t); return `<button class="pb${why ? ' no' : ''}" data-u="${t}"><em>${d.cost}</em><b>${d.name}</b><small>${why || d.desc + (d.pop > 1 ? ` · 占 ${d.pop} 人口` : '')}</small></button>`; }).join('') : '';
  $('pQueue').innerHTML = b.queue.map((q, i) => `<div class="q" data-q="${i}" title="点一下取消">${UNITS[q.type].name[0]}<i style="width:0"></i></div>`).join('');
  $('pNote').textContent = b.team ? '拆掉它；对面的主基地全倒了就赢' : !b.done ? B.desc : !b.powered ? '附近的晶塔没了，盖一座晶塔恢复供能' : b.queue.length ? '点队列里的方块可以取消，退回晶片' : B.desc;
  P.querySelectorAll('[data-u]').forEach((el) => el.addEventListener('click', (e) => { e.stopPropagation(); if (enqueue(0, b, el.dataset.u)) sfx.click(); renderPanel(true); }));
  P.querySelectorAll('[data-q]').forEach((el) => el.addEventListener('click', (e) => { e.stopPropagation(); cancelQ(b, +el.dataset.q); renderPanel(true); }));
}
function canTrain(b, t) { const d = UNITS[t]; if (!b.powered) return '断电'; if (S.res[0] < d.cost) return '晶片不够'; if (S.pop[0] + d.pop > S.cap[0]) return '人口不够'; if (b.queue.length >= 5) return '队列满了'; return ''; }
function setCmdHot() { $('cFlag').classList.toggle('hot', !!(S && S.flagMode)); H.ult.classList.toggle('hot', !!(S && S.ultMode)); }
const mini = $('miniCv'), mg = mini.getContext('2d');
function drawMini() {
  const W = mini.width, Hh = mini.height, sx = W / MW, sz = Hh / MD, X = (x) => (x + HX) * sx, Z = (z) => (z + HZ) * sz;
  mg.fillStyle = '#e8dcc0'; mg.fillRect(0, 0, W, Hh);
  mg.fillStyle = 'rgba(70,64,58,.55)';
  for (let j = 0; j < FD; j += 2) for (let i = 0; i < FW; i += 2) if (fog.ex[j * FW + i] < 0.5) mg.fillRect(i / FW * W, j / FD * Hh, W / FW * 2 + 0.5, Hh / FD * 2 + 0.5);
  mg.fillStyle = 'rgba(122,44,120,.5)';
  for (let j = 0; j < CD; j++) for (let i = 0; i < CW; i++) if (creep.cur[j * CW + i] > 0.5 && fog.ex[fogIdx((i + 0.5) / CW * MW - HX, (j + 0.5) / CD * MD - HZ)] > 0.5) mg.fillRect(i / CW * W, j / CD * Hh, W / CW + 0.5, Hh / CD + 0.5);
  for (const c of crystals) if (c.amt > 0) { mg.fillStyle = '#5aa6d8'; mg.fillRect(X(c.x) - 2, Z(c.z) - 2, 4, 4); }
  for (const b of builds) { if (b.dead || (b.team && !explored(b.x, b.z))) continue; mg.fillStyle = TEAM_COL[b.team]; const r = b.r * sx; mg.fillRect(X(b.x) - r, Z(b.z) - r, r * 2, r * 2); }
  for (const u of units) { if (u.dead || (u.team && !visible(u.x, u.z))) continue; mg.fillStyle = u.team ? '#ff6a5a' : u.d.worker ? '#e3b232' : '#2f5ad0'; const s = u.d.air ? 4 : 3; mg.fillRect(X(u.x) - s / 2, Z(u.z) - s / 2, s, s); }
  mg.fillStyle = '#1f3a6e'; mg.beginPath(); mg.arc(X(S.flag[0].x), Z(S.flag[0].z), 4, 0, TAU); mg.fill();
  if (S.alertAt && Math.sin(S.alertAt.t * 10) > 0) { mg.strokeStyle = '#e02020'; mg.lineWidth = 3; mg.beginPath(); mg.arc(X(S.alertAt.x), Z(S.alertAt.z), 10, 0, TAU); mg.stroke(); }
  const c = [[0, 0], [window.innerWidth, 0], [window.innerWidth, window.innerHeight], [0, window.innerHeight]].map(([a, b]) => groundAt(a, b) || { x: camS.x, z: camS.z });
  mg.strokeStyle = 'rgba(42,33,26,.8)'; mg.lineWidth = 2; mg.beginPath(); c.forEach((p, i) => (i ? mg.lineTo(X(p.x), Z(p.z)) : mg.moveTo(X(p.x), Z(p.z)))); mg.closePath(); mg.stroke();
}
mini.addEventListener('pointerdown', (e) => { e.stopPropagation(); const r = mini.getBoundingClientRect(); camS.tx = clamp((e.clientX - r.left) / r.width * MW - HX, -HX + 4, HX - 4); camS.tz = clamp((e.clientY - r.top) / r.height * MD - HZ + 2, -HZ + 2, HZ + 6); });
let stampTimer = 0;
function stampShow(no, title, sub, col) {
  if (Q.on) return;
  const el = $('stamp'); $('sNo').textContent = no; $('sTitle').textContent = title; $('sSub').textContent = sub; el.style.color = col; el.classList.add('show');
  clearTimeout(stampTimer); stampTimer = setTimeout(() => el.classList.remove('show'), 2400);
}

/* ================= 纸板指挥官与开局引导 ================= */
const CM = { el: $('cmdr'), img: $('cmdrImg'), txt: $('cmdrTxt'), step: $('cmdrStep'), name: $('cmdrName'), full: '', shown: 0, hold: 0, guide: false, imgs: {}, last: {}, fac: 'box', blipT: 0 };
const PORTRAITS = {};
function cmdrSetup(fac) {
  CM.fac = fac; CM.name.textContent = CMDR[fac].name;
  if (!PORTRAITS[fac]) PORTRAITS[fac] = { calm: portrait(fac, 'calm').toDataURL(), shout: portrait(fac, 'shout').toDataURL(), happy: portrait(fac, 'happy').toDataURL() };
  CM.imgs = PORTRAITS[fac]; CM.img.src = CM.imgs.calm; CM.el.classList.remove('talk'); CM.full = ''; CM.guide = false; CM.last = {};
}
function say(text, mood = 'calm', hold = 4.5, guideStep = '') {
  if (Q.on || !text) return;
  CM.full = text; CM.shown = 0; CM.hold = hold; CM.guide = !!guideStep; CM.step.textContent = guideStep; CM.txt.textContent = '';
  CM.img.src = CM.imgs[mood] || CM.imgs.calm;
  CM.el.classList.remove('talk'); void CM.el.offsetWidth; CM.el.classList.add('talk');
}
function line(kind, mood = 'calm', key, cool = 25) {
  if (Q.on || !S) return;
  const L = CMDR[CM.fac].lines[kind]; if (!L) return;
  if (CM.last[kind] !== undefined && S.t - CM.last[kind] < cool) return;
  CM.last[kind] = S.t;
  let t = Array.isArray(L) ? pick(L) : typeof L === 'object' ? L[key] : L;
  if (key && typeof L === 'string') t = L.replace('{b}', key);
  say(t, mood, 4.8);
}
function cmdrTick(dt) {
  if (CM.shown < CM.full.length) {
    CM.shown = Math.min(CM.full.length, CM.shown + dt * 30); CM.txt.textContent = CM.full.slice(0, Math.ceil(CM.shown));
    if ((CM.blipT -= dt) <= 0) { CM.blipT = 0.07; sfx.blip(CM.fac); }
  } else if (!CM.guide && CM.full) {
    CM.hold -= dt;
    if (CM.hold <= 0) { CM.full = ''; CM.el.classList.remove('talk'); if (S && S.gShown >= 0) S.gShown = -1; }
  }
}
const GT = {
  count: (t) => count(t, 0),
  freePad: (t) => { let b0 = null, bd = 1e9; for (const p of pads) { if (p.b || p.hq) continue; const w = canPlace(0, p, t); if (w && w !== '晶片不够') continue; const d = dist(p, HOME[0]); if (d < bd) { bd = d; b0 = p; } } return b0; },
  building: (t) => builds.find((b) => b.team === 0 && b.type === t && !b.dead && b.done) || builds.find((b) => b.team === 0 && b.type === t && !b.dead),
  trained: (ts) => units.filter((u) => u.team === 0 && ts.includes(u.type)).length + builds.reduce((a, b) => a + (b.team === 0 ? b.queue.filter((q) => ts.includes(q.type)).length : 0), 0),
  attacked: () => S.flag[0].x > -3,
};
let guideTarget = null;
function guideTick() {
  guideTarget = null;
  const steps = GUIDE[S.fac[0]];
  if (S.gi >= steps.length || S.t < 3) return;
  let st = steps[S.gi];
  while (st && st.done(GT)) { S.gi++; st = steps[S.gi]; if (!st) { say('引导完成。剩下的仗，你说了算！', 'happy', 5); sfx.done(); return; } }
  const tg = st.target(GT);
  if (tg === 'cAtk' && armyOf(0).reduce((a, u) => a + u.d.cost, 0) < 300) { if (S.gShown === S.gi) { CM.guide = false; CM.hold = 0; } return; }
  guideTarget = tg;
  if (S.gShown !== S.gi && (!CM.full || CM.guide)) { S.gShown = S.gi; say(st.say, 'calm', 0, `引导 ${S.gi + 1} / ${steps.length}`); }
}
function eventsTick() {
  if (!S.sighted && (units.some((u) => u.team === 1 && !u.dead && !u.d.worker && visible(u.x, u.z)) || builds.some((b) => b.team === 1 && !b.dead && visible(b.x, b.z)))) { S.sighted = true; line('sighted', 'calm', S.fac[1]); }
  if (S.ult[0] >= 100 && !S.ultSaid) { S.ultSaid = true; line('ult', 'happy', undefined, 0); }
  const val = armyOf(0).reduce((a, u) => a + u.d.cost, 0);
  if (val >= 1500 && S.flag[0].x < -3) line('big', 'happy', undefined, 70);
  S.lossLog = S.lossLog.filter((t) => S.t - t < 8);
  if (S.lossLog.length >= 8) { S.lossLog = []; line('losing', 'shout', undefined, 40); }
}

/* ================= 输入 ================= */
const ptrs = new Map();
let drag = null, pinch = null;
cv.addEventListener('pointerdown', (e) => {
  auInit();
  if (mode !== 'play') return;
  try { cv.setPointerCapture(e.pointerId); } catch (er) { /* 无所谓 */ }
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: camS.tzoom }; drag = null; return; }
  const [fx, fy] = toScreen(S.flag[0].x, 2.6, S.flag[0].z);
  drag = { sx: e.clientX, sy: e.clientY, g: groundAt(e.clientX, e.clientY), cx: camS.tx, cz: camS.tz, moved: false, flag: Math.hypot(fx - e.clientX, fy - e.clientY) < 34 && !S.ultMode };
});
cv.addEventListener('pointermove', (e) => {
  if (!ptrs.has(e.pointerId)) return;
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pinch && ptrs.size === 2) { const [a, b] = [...ptrs.values()]; camS.tzoom = clamp(pinch.z * pinch.d / Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)), 0.42, 1.5); return; }
  if (!drag) return;
  if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 7) drag.moved = true;
  if (!drag.moved) return;
  if (drag.flag) { const g = groundAt(e.clientX, e.clientY); if (g) { S.flag[0].x = clamp(g.x, -HX + 1, HX - 1); S.flag[0].z = clamp(g.z, -HZ + 1, HZ - 1); } return; }
  camPlace(drag.cx, drag.cz, camS.zoom, tmpCam);
  const g = groundAt(e.clientX, e.clientY, tmpCam);
  if (g && drag.g) { camS.tx = clamp(drag.cx - (g.x - drag.g.x), -HX + 4, HX - 4); camS.tz = clamp(drag.cz - (g.z - drag.g.z), -HZ + 2, HZ + 6); camS.x = camS.tx; camS.z = camS.tz; }
});
function up(e) {
  ptrs.delete(e.pointerId);
  if (ptrs.size < 2) pinch = null;
  if (!drag || mode !== 'play') { drag = null; return; }
  const d = drag; drag = null;
  if (d.flag && d.moved) { setFlag(0, S.flag[0].x, S.flag[0].z); return; }
  if (d.moved) return;
  const g = groundAt(e.clientX, e.clientY); if (g) tap(g.x, g.z);
}
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
cv.addEventListener('wheel', (e) => { e.preventDefault(); camS.tzoom = clamp(camS.tzoom * (e.deltaY > 0 ? 1.1 : 0.9), 0.42, 1.5); }, { passive: false });
function tap(x, z) {
  if (S.ultMode) { if (!fireUlt(0, x, z)) toast('大招还没好'); return; }
  if (S.flagMode) { S.flagMode = false; setCmdHot(); setFlag(0, x, z); return; }
  for (const b of builds) if (!b.dead && (b.team === 0 || explored(b.x, b.z)) && Math.hypot(b.x - x, b.z - z) < b.r + 0.4) { openSel({ kind: 'build', ref: b }); return; }
  for (const p of pads) if (!p.b && p.m.visible && Math.hypot(p.x - x, p.z - z) < (p.hq ? 3.2 : 2.6)) { openSel({ kind: 'pad', ref: p }); return; }
  closePanel();
}
$('cAtk').addEventListener('click', () => { if (!S) return; const a = armyOf(0); const cx = a.length ? a.reduce((s, u) => s + u.x, 0) / a.length : S.flag[0].x, cz = a.length ? a.reduce((s, u) => s + u.z, 0) / a.length : S.flag[0].z; const t = nearestEnemyBuildingSeen(cx, cz); if (t) { const dx = cx - t.x, dz = cz - t.z, L = Math.hypot(dx, dz) || 1; setFlag(0, t.x + dx / L * (t.r + 1.5), t.z + dz / L * (t.r + 1.5)); toast(`全军压向${t.B.name}`); } else { setFlag(0, 6, 0); toast('还没找到敌方建筑，先往前探路'); } });
function nearestEnemyBuildingSeen(x, z) { let b0 = null, bd = 1e9; for (const b of builds) if (b.team === 1 && !b.dead && explored(b.x, b.z)) { const d = Math.hypot(b.x - x, b.z - z); if (d < bd) { bd = d; b0 = b; } } return b0; }
$('cDef').addEventListener('click', () => { if (!S) return; setFlag(0, FRONT[0].x, FRONT[0].z); camS.tx = -14; camS.tz = 2; });
$('cFlag').addEventListener('click', () => { if (!S) return; S.flagMode = !S.flagMode; S.ultMode = false; setCmdHot(); sfx.click(); });
H.ult.addEventListener('click', () => { if (!S) return; if (S.ult[0] < 100) { toast(`${facOf(0).ult.name}还在准备（${Math.floor(S.ult[0])}%）· 多打敌人`); sfx.deny(); return; } S.ultMode = !S.ultMode; S.flagMode = false; setCmdHot(); sfx.click(); });
function setQual() { const b = $('bQual'); b.textContent = HIQ ? '高' : '低'; b.classList.toggle('on', HIQ); b.title = HIQ ? '画质：高（景深、辉光）' : '画质：低（更流畅）'; }
$('bQual').addEventListener('click', () => { HIQ = !HIQ; setQual(); try { localStorage.setItem('echo_paper_q', HIQ ? '1' : '0'); } catch (e) { /* 无所谓 */ } toast(HIQ ? '画质：高 · 景深和辉光打开' : '画质：低 · 更流畅'); });
setQual();
$('bSpeed').addEventListener('click', () => { if (!S) return; S.speed = S.speed === 1 ? 2 : 1; $('bSpeed').textContent = 'x' + S.speed; $('bSpeed').classList.toggle('on', S.speed === 2); });
function toggleMute() { AU.on = !AU.on; if (AU.out) AU.out.gain.value = AU.on ? 0.85 : 0; if (AU.on) auInit(); $('bMute').classList.toggle('on', !AU.on); $('bMute').textContent = AU.on ? '♪' : '×'; }
$('bMute').addEventListener('click', toggleMute);
$('bPause').addEventListener('click', () => pause(true));
$('pResume').addEventListener('click', () => pause(false));
$('pRestart').addEventListener('click', () => { $('pause').classList.remove('on'); startGame(); });
$('pHome').addEventListener('click', () => { location.href = '../'; });
const keys = {};
window.addEventListener('keydown', (e) => {
  auInit(); const k = e.key.toLowerCase(); keys[k] = true;
  if (mode !== 'play') { if (k === 'escape' || k === 'p') pause(false); return; }
  if (k === 'q') $('cAtk').click(); if (k === 'e') $('cDef').click(); if (k === 'f') $('cFlag').click(); if (k === ' ') { e.preventDefault(); H.ult.click(); }
  if (k === 'm') toggleMute(); if (k === 'p' || k === 'escape') { if (S.flagMode || S.ultMode) { S.flagMode = S.ultMode = false; setCmdHot(); } else pause(true); }
});
window.addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });
function pause(on) {
  if (on && mode === 'play') { mode = 'pause'; $('pause').classList.add('on'); }
  else if (!on && mode === 'pause') { mode = 'play'; $('pause').classList.remove('on'); last = performance.now(); }
}
document.addEventListener('visibilitychange', () => { if (document.hidden && !window.__noPause) pause(true); });

/* ================= 标题、开局、结算 ================= */
const best = () => { try { return +localStorage.getItem('echo_paper_best') || 0; } catch (e) { return 0; } };
const FAC_ART = {};
function facCard(id) {
  if (!FAC_ART[id]) { const T = unitFrames({ box: 'marine', swarm: 'spitter', crystal: 'blade' }[id]); FAC_ART[id] = T.a.paint.toDataURL(); }
  return FAC_ART[id];
}
function showTitle() {
  mode = 'title'; document.body.classList.remove('play');
  const b = best();
  const ids = Object.keys(FACTIONS);
  $('sheet').innerHTML = `<div class="tag">回声游戏厅 · 第 18 期</div>
    <h1>纸上星海</h1>
    <div class="sub" style="margin:6px 0 10px">桌上摊开一本立体书。三族在一颗荒原星球上抢晶片，推平对面主基地就赢。</div>
    <div class="facs">${ids.map((id) => { const F = FACTIONS[id]; return `<button class="fac${id === pickFac ? ' on' : ''}" data-f="${id}" style="--c:${F.col}"><img src="${facCard(id)}" alt=""><b>${F.name}</b><small>${F.mech}</small></button>`; }).join('')}</div>
    <div class="sub" id="facBlurb" style="font-size:12.5px;margin:8px 0 4px">${FACTIONS[pickFac].blurb}</div>
    <div class="diff"><span style="font-size:12px;opacity:.7;align-self:center">对手</span>${['rand', ...ids].map((id) => `<button data-o="${id}" class="${id === pickFoe ? 'on' : ''}">${id === 'rand' ? '随机' : FACTIONS[id].short}</button>`).join('')}</div>
    <div class="diff"><span style="font-size:12px;opacity:.7;align-self:center">难度</span>${DIFF.map((d, i) => `<button data-d="${i}" class="${i === diff ? 'on' : ''}">${d.name}</button>`).join('')}</div>
    <div class="help" style="margin-top:10px">点虚线圈盖房子，点房子出兵；拖<b>集结旗</b>或按<b>进攻</b>全军推过去；攒满大招点右下角圆钮。拖地图平移，滚轮或双指缩放。</div>
    ${b ? `<div class="sub" style="margin:8px 0 0">最高战绩 <b>${b.toLocaleString()}</b></div>` : ''}
    <button class="go" id="goBtn">开卷</button>`;
  $('screen').classList.add('on');
  const S2 = $('sheet');
  S2.querySelectorAll('[data-f]').forEach((el) => el.addEventListener('click', () => { pickFac = el.dataset.f; S2.querySelectorAll('[data-f]').forEach((x) => x.classList.toggle('on', x === el)); $('facBlurb').textContent = FACTIONS[pickFac].blurb; sfx.click(); }));
  S2.querySelectorAll('[data-o]').forEach((el) => el.addEventListener('click', () => { pickFoe = el.dataset.o; S2.querySelectorAll('[data-o]').forEach((x) => x.classList.toggle('on', x === el)); sfx.click(); }));
  S2.querySelectorAll('[data-d]').forEach((el) => el.addEventListener('click', () => { diff = +el.dataset.d; S2.querySelectorAll('[data-d]').forEach((x) => x.classList.toggle('on', x === el)); sfx.click(); }));
  $('goBtn').addEventListener('click', () => { auInit(); startGame(); });
}
let openT = 0;
function startGame() {
  newGame();
  mode = 'opening'; openT = 0;
  $('screen').classList.remove('on'); $('pause').classList.remove('on');
  Object.keys(lastH).forEach((k) => delete lastH[k]);
  S.speed = 1; $('bSpeed').textContent = 'x1'; $('bSpeed').classList.remove('on');
  setCmdHot(); closePanel();
  camS.tx = camS.x = -13; camS.tz = camS.z = 2; camS.tzoom = camS.zoom = 1.15;
  setBookOpen(0); sfx.fold();
  if (!window.__noHub) try { const hh = JSON.parse(localStorage.getItem('echo_hub')) || {}, d = new Date(), k = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); (hh.days = hh.days || {})[k] = 'paper'; (hh.played = hh.played || {}).paper = k; hh.last = 'paper'; localStorage.setItem('echo_hub', JSON.stringify(hh)); } catch (e) { /* 存不了就算了 */ }
}
function scoreOf() { return S.kills * 12 + S.bKilled * 300 + S.trained * 15 + Math.floor(S.mined / 10) + (S.won ? 5000 + diff * 3000 + Math.max(0, Math.round((900 - S.t) * 6)) : 0); }
function finish(won) {
  if (S.over) return;
  S.over = true; S.won = won; mode = 'over';
  if (Q.on) return;
  const sc = scoreOf(), b = best(), nb = sc > b;
  if (nb && !window.__noHub) try { localStorage.setItem('echo_paper_best', String(sc)); } catch (e) { /* 存不了就算了 */ }
  won ? sfx.win() : sfx.lose();
  line(won ? 'win' : 'lose', won ? 'happy' : 'shout', undefined, 0);
  stampShow(won ? '终章' : '败局', won ? '对面主基地倒了' : '主基地失守', won ? `${facOf(1).name}溃散` : '这本书得重新翻开', won ? '#1f3a6e' : '#c2482c');
  if (won) for (let i = 0; i < 6; i++) setTimeout(() => confetti(HOME[1].x + rnd(-6, 6), 4, HOME[1].z + rnd(-5, 5), 50, TEAM_PAPER[S.fac[0]], 1.5), i * 220);
  setTimeout(() => {
    document.body.classList.remove('play'); closePanel();
    $('sheet').innerHTML = `<div class="tag">${facOf(0).name} 对 ${facOf(1).name}</div>
      <h1 style="font-size:50px">${won ? '书 页 合 上' : '纸 板 倒 了'}</h1>
      <div class="sub">${won ? '对面的主基地折回了纸里，右页只剩几道水渍。' : '主基地被推平，这本书得重新翻开。'}</div>
      <div class="big">${sc.toLocaleString()}</div>
      <div class="sub" style="margin:0">${DIFF[diff].name}难度${nb ? ' · 新纪录' : ''}</div>
      <table>
        <tr><td>用时</td><td>${clock(S.t)}</td></tr>
        <tr><td>消灭敌军</td><td>${S.kills}</td></tr>
        <tr><td>拆掉建筑</td><td>${S.bKilled}</td></tr>
        <tr><td>训练部队</td><td>${S.trained}</td></tr>
        <tr><td>采集晶片</td><td>${S.mined}</td></tr>
      </table>
      <button class="go" id="goBtn">再开一局</button> <button class="go" id="menuBtn" style="background:#fffaf0;color:#2a211a;border-color:#6a5a4a">换一族</button>`;
    $('screen').classList.add('on');
    $('goBtn').addEventListener('click', () => startGame());
    $('menuBtn').addEventListener('click', () => showTitle());
  }, won ? 2600 : 1800);
}

/* ================= 主循环 ================= */
function resize() { const w = window.innerWidth, h = window.innerHeight; renderer.setSize(w, h, false); composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w, h); tilt.uniforms.uRes.value.set(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); tmpCam.aspect = w / h; tmpCam.updateProjectionMatrix(); }
window.addEventListener('resize', resize);
let last = performance.now(), titleA = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const raw = clamp((now - last) / 1000, 0, 0.1); last = now;
  try {
    const t = now / 1000;
    if (mode === 'title') { titleA += raw * 0.12; camera.position.set(Math.cos(titleA) * 70, 46, Math.sin(titleA) * 70); camera.lookAt(0, -2, 0); sun.position.set(-22, 46, 24); sun.target.position.set(0, 0, 0); }
    else if (mode === 'opening') {
      openT += raw; setBookOpen(clamp(openT / 2.0, 0, 1)); S.t = -2.2 + openT;
      const e = easeOut(clamp(openT / 2.4, 0, 1));
      camPlace(camS.tx, camS.tz, camS.tzoom, tmpCam);
      camera.position.lerpVectors(_v2.set(Math.cos(titleA) * 70, 46, Math.sin(titleA) * 70), tmpCam.position, e);
      camera.lookAt(lerp(0, camS.tx, e), lerp(-2, 0, e), lerp(0, camS.tz - 0.5, e));
      if (openT > 0.3 && openT - raw <= 0.3) stampShow('第一幕', '开卷', `${facOf(0).name} 对 ${facOf(1).name}`, facOf(0).col);
      if (openT >= 2.4) { mode = 'play'; S.t = 0.2; document.body.classList.add('play'); line('start', 'happy', undefined, 0); }
      updFx(raw);
    } else if (mode === 'play') {
      for (let i = 0; i < S.speed && mode === 'play'; i++) step(raw);
      if ((S.evT -= raw) <= 0) { S.evT = 0.3; guideTick(); eventsTick(); }
      const ps = 22 * raw * camS.zoom;
      if (keys.w || keys.arrowup) camS.tz -= ps; if (keys.s || keys.arrowdown) camS.tz += ps; if (keys.a || keys.arrowleft) camS.tx -= ps; if (keys.d || keys.arrowright) camS.tx += ps;
      camS.tx = clamp(camS.tx, -HX + 4, HX - 4); camS.tz = clamp(camS.tz, -HZ + 2, HZ + 6);
    } else if (mode === 'over') { S.t += raw; updFx(raw); }
    if (mode === 'play' || mode === 'over' || mode === 'pause') {
      camS.x = lerp(camS.x, camS.tx, 0.2); camS.z = lerp(camS.z, camS.tz, 0.2); camS.zoom = lerp(camS.zoom, camS.tzoom, 0.15);
      camPlace(camS.x, camS.z, camS.zoom); hearX = camS.x; hearZ = camS.z - 2;
      if (S.shake > 0) { camera.position.x += rnd(-1, 1) * S.shake * 0.35; camera.position.y += rnd(-1, 1) * S.shake * 0.35; S.shake = Math.max(0, S.shake - raw * 2.5); }
      sun.position.set(camS.x - 22, 46, camS.z + 24); sun.target.position.set(camS.x, 0, camS.z);
    }
    if (toastT > 0) toastT -= raw;
    if (mode !== 'title') cmdrTick(raw);
    if (S) syncVisuals(t, raw);
    if (HIQ) composer.render(); else renderer.render(scene, camera);
    drawLabels();
    if (mode === 'play') { hud(); S.uiT -= raw; if (S.uiT <= 0) { S.uiT = 0.2; renderPanel(false); drawMini(); } music(); }
  } catch (err) { console.error(err); }
}
resize();
newGame();
showTitle();
$('loading').style.display = 'none';
requestAnimationFrame((n) => { last = n; frame(n); });

/* ================= 调试 ================= */
function sim(sec, stp = 1 / 30) { Q.on = true; const n = Math.round(sec / stp); for (let i = 0; i < n; i++) { step(stp); if (S.over) break; } Q.on = false; updateFog(true); updateCreep(true); }
function quickStart(pf, ef) { newGame(pf, ef); mode = 'play'; setBookOpen(1); S.t = 0.2; document.body.classList.add('play'); $('screen').classList.remove('on'); }
const qs = new URLSearchParams(location.search);
if (qs.has('sim') || qs.has('shot')) {
  window.__noHub = window.__noPause = 1;
  if (qs.has('d')) diff = +qs.get('d');
  quickStart(qs.get('p') || 'box', qs.get('e') || 'swarm'); S.auto = true; sim(+qs.get('sim') || 330); S.auto = qs.has('auto');
  const a = armyOf(0);
  if (a.length) { const cx = a.reduce((s, u) => s + u.x, 0) / a.length, cz = a.reduce((s, u) => s + u.z, 0) / a.length; camS.tx = camS.x = cx + 2; camS.tz = camS.z = cz + 2; }
  if (qs.has('x')) { camS.tx = camS.x = +qs.get('x'); camS.tz = camS.z = +(qs.get('z') || 2); }
  if (qs.has('zoom')) camS.zoom = camS.tzoom = +qs.get('zoom');
  if (qs.has('clean')) setTimeout(() => { document.body.classList.remove('play'); lab.style.display = 'none'; }, 30);
  if (qs.has('pad')) setTimeout(() => openSel({ kind: 'pad', ref: pads[+qs.get('pad')] }), 50);
}
window.__paper = {
  get S() { return S; }, get units() { return units; }, get builds() { return builds; }, get mode() { return mode; },
  quickStart, sim, auto(on = true) { S.auto = on; }, diff(d) { diff = d; }, FACTIONS, UNITS, BUILDS, fireUlt, setFlag, placeBuilding, enqueue, pads: () => pads, cam: camS, finish, spawn: mkUnit,
  bench(n = 20) { const r = { step: 0, sync: 0, render: 0 }; for (let i = 0; i < n; i++) { let t0 = performance.now(); step(1 / 60); r.step += performance.now() - t0; t0 = performance.now(); syncVisuals(i / 60, 1 / 60); r.sync += performance.now() - t0; t0 = performance.now(); renderer.render(scene, camera); renderer.getContext().finish(); r.render += performance.now() - t0; } for (const k in r) r[k] = +(r[k] / n).toFixed(2); r.calls = renderer.info.render.calls; return r; },
};
