// 纸上星海 · 单位立牌（全部现画）
// 每个单位三帧：a 站立 / b 迈步 / x 出手。画法：分块渐变上色 + 左上边光 + 墨线描边，最后外扩一圈白色模切边。
// 同一套绘制在 glow 模式下只留发光部件，用作自发光贴图。
import { grain } from './art.js';

const INK = '#1d1712';
let G = null, GLOW = false, FR = 'a';
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
function mix(hex, t, k) { const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255; r = Math.round(r + (t - r) * k); g = Math.round(g + (t - g) * k); b = Math.round(b + (t - b) * k); return `rgb(${r},${g},${b})`; }
const lt = (c, k) => mix(c, 255, k), dk = (c, k) => mix(c, 0, k);

// 分块上色：fn 画路径，c 主色，y0/y1 渐变范围
function F(fn, c, y0, y1, o = {}) {
  G.beginPath(); fn(G);
  if (GLOW) { G.fillStyle = o.glow ? c : '#000'; G.fill(); if (!o.glow && o.lw !== 0) { G.strokeStyle = '#000'; G.lineWidth = o.lw || 3; G.stroke(); } return; }
  if (o.flat) G.fillStyle = c;
  else { const gr = G.createLinearGradient(o.gx || 0, y0, o.gx2 || 0, y1); gr.addColorStop(0, lt(c, o.hi ?? 0.3)); gr.addColorStop(0.5, c); gr.addColorStop(1, dk(c, o.lo ?? 0.35)); G.fillStyle = gr; }
  G.fill();
  if (o.rim !== false && !o.glow) { G.save(); G.clip(); G.translate(2.2, 2.6); G.beginPath(); fn(G); G.strokeStyle = 'rgba(255,248,230,.42)'; G.lineWidth = 3.5; G.stroke(); G.restore(); }
  if (o.lw !== 0) { G.beginPath(); fn(G); G.strokeStyle = INK; G.lineWidth = o.lw || 3; G.lineJoin = 'round'; G.stroke(); }
}
// 发光部件
function Gl(fn, c, blur = 10) {
  G.beginPath(); fn(G); G.fillStyle = c;
  if (!GLOW) { G.save(); G.shadowColor = c; G.shadowBlur = blur; G.fill(); G.restore(); } else G.fill();
}
function L(pts, w, c, a = 1) { if (GLOW) return; G.beginPath(); pts.forEach(([x, y], i) => (i ? G.lineTo(x, y) : G.moveTo(x, y))); G.strokeStyle = c; G.globalAlpha = a; G.lineWidth = w; G.lineCap = 'round'; G.lineJoin = 'round'; G.stroke(); G.globalAlpha = 1; }
function dots(pts, r = 2.2, c = '#3a2a1a') { if (GLOW) return; G.fillStyle = c; for (const [x, y] of pts) { G.beginPath(); G.arc(x, y, r, 0, 6.29); G.fill(); } G.fillStyle = 'rgba(255,240,210,.5)'; for (const [x, y] of pts) { G.beginPath(); G.arc(x - 0.6, y - 0.7, r * 0.4, 0, 6.29); G.fill(); } }
function T(t, x, y, size, c, rot = 0) { if (GLOW) return; G.save(); G.translate(x, y); G.rotate(rot); G.font = `900 ${size}px "PingFang SC", "Arial Black", sans-serif`; G.textAlign = 'center'; G.textBaseline = 'middle'; G.fillStyle = c; G.fillText(t, 0, 0); G.restore(); }
function stripes(x, y, w, h, n = 6) { if (GLOW) return; G.save(); G.beginPath(); G.rect(x, y, w, h); G.clip(); G.fillStyle = '#e8b524'; G.fillRect(x, y, w, h); G.fillStyle = '#1d1712'; const s = w / n; for (let i = -1; i < n + 2; i++) { G.beginPath(); G.moveTo(x + i * s, y + h); G.lineTo(x + i * s + s / 2, y + h); G.lineTo(x + i * s + s, y); G.lineTo(x + i * s + s / 2, y); G.fill(); } G.restore(); G.strokeStyle = INK; G.lineWidth = 2; G.strokeRect(x, y, w, h); }
const rr = (g, x, y, w, h, r) => { g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
const poly = (pts) => (g) => { pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
const ell = (x, y, a, b, r = 0) => (g) => g.ellipse(x, y, a, b, r, 0, 6.29);
const rect = (x, y, w, h, r = 4) => (g) => rr(g, x, y, w, h, r);

// 腿：根据帧给出迈步偏移
const step = (k = 1) => (FR === 'b' ? k : FR === 'x' ? -k * 0.3 : -k * 0.4);

/* ================= 铁盒联邦 ================= */
const NAVY = '#2c4a82', MUST = '#d6a43a', KRAFT = '#b99464', STEEL = '#6e6a64', OLIVE = '#8d8a5a', RUST = '#b5492c';
function armoredLeg(x, y, len, s, c) {
  // 大腿 + 护膝 + 小腿 + 靴
  const kx = x + s * 6, ky = y + len * 0.5, fx = x + s * 2, fy = y + len;
  F(poly([[x - 10, y], [x + 10, y], [kx + 9, ky], [kx - 9, ky]]), c, y, ky);
  F(poly([[kx - 9, ky], [kx + 9, ky], [fx + 10, fy - 10], [fx - 9, fy - 10]]), dk(c, 0.1), ky, fy);
  F(ell(kx, ky, 10, 8), STEEL, ky - 8, ky + 8);
  F(rect(fx - 13, fy - 14, 30, 14, 5), '#3a342e', fy - 14, fy);
}
const ART = {};
ART.marine = { W: 170, H: 250, h: 1.95, draw() {
  const s = step(7);
  armoredLeg(70, 150, 95, -s, NAVY);
  // 背包与天线
  F(rect(28, 72, 34, 66, 8), STEEL, 72, 138); L([[40, 72], [34, 30]], 3, INK); Gl(ell(34, 28, 4, 4), '#ff6040', 6);
  F(rect(32, 84, 10, 40, 3), dk(STEEL, 0.2), 84, 124, { rim: false });
  armoredLeg(96, 150, 95, s, NAVY);
  // 躯干胸甲
  F(poly([[54, 74], [118, 74], [124, 120], [112, 158], [60, 158], [50, 118]]), KRAFT, 74, 158);
  F(poly([[62, 96], [110, 96], [106, 138], [66, 138]]), MUST, 96, 138, { lw: 2 });
  L([[86, 96], [86, 138]], 2, 'rgba(40,25,10,.5)'); dots([[68, 102], [104, 102], [70, 132], [102, 132]], 2);
  F(rect(58, 146, 58, 14, 4), '#3a342e', 146, 160);
  // 肩甲（带编号）
  F(poly([[40, 68], [84, 60], [92, 92], [46, 100]]), NAVY, 60, 100);
  T('07', 66, 82, 15, '#e8d6a8', -0.12);
  // 头盔
  F(ell(92, 50, 26, 25), NAVY, 25, 75);
  F(poly([[78, 44], [120, 42], [118, 58], [80, 60]]), '#1b2440', 42, 60, { rim: false });
  Gl(rect(84, 46, 32, 7, 3), '#6ff0ff', 12);
  L([[70, 34], [100, 26]], 2.5, 'rgba(255,255,255,.4)');
  // 步枪
  const rx = FR === 'x' ? -4 : 0;
  F(rect(80 + rx, 104, 78, 13, 3), '#3d3b38', 104, 117);
  F(rect(140 + rx, 100, 26, 8, 2), '#2a2826', 100, 108);
  F(rect(98 + rx, 116, 16, 24, 3), '#3d3b38', 116, 140);
  F(ell(126 + rx, 122, 9, 11), '#4b4742', 111, 133);
  F(rect(64, 106, 26, 20, 7), NAVY, 106, 126);
  if (FR === 'x') { Gl(poly([[166, 104], [196, 92], [186, 105], [200, 114], [168, 112]]), '#ffd35a', 16); }
} };
ART.firebat = { W: 190, H: 255, h: 2.0, draw() {
  const s = step(7);
  armoredLeg(78, 152, 95, -s, '#5a2a22');
  // 燃料罐
  F(rect(20, 66, 30, 92, 14), '#7b736a', 66, 158); F(rect(42, 60, 30, 96, 14), '#8a8278', 60, 156);
  stripes(22, 110, 26, 10, 3); L([[56, 64], [56, 40], [96, 46]], 5, INK);
  armoredLeg(108, 152, 95, s, '#6a3026');
  // 厚重躯干
  F(poly([[58, 70], [136, 70], [144, 118], [130, 162], [64, 162], [52, 118]]), RUST, 70, 162);
  F(poly([[70, 92], [126, 92], [122, 140], [74, 140]]), '#8a3020', 92, 140, { lw: 2 });
  dots([[76, 98], [120, 98], [78, 134], [118, 134]], 2.4);
  F(rect(62, 150, 70, 14, 4), '#3a2a24', 150, 164);
  // 双肩
  F(ell(60, 82, 24, 20), '#5a2a22', 62, 102); F(ell(132, 84, 22, 19), '#5a2a22', 64, 104);
  // 头盔：护目镜
  F(ell(98, 50, 25, 24), '#4a2420', 26, 74);
  F(rect(80, 44, 40, 14, 6), '#1a1210', 44, 58, { rim: false });
  Gl(ell(91, 51, 6, 4.5), '#ffb347', 10); Gl(ell(109, 51, 6, 4.5), '#ffb347', 10);
  // 臂炮喷嘴
  F(rect(118, 108, 46, 18, 6), STEEL, 108, 126); F(rect(158, 104, 12, 26, 3), '#3a3632', 104, 130);
  Gl(ell(172, 117, 4, 6), FR === 'x' ? '#fff0a0' : '#ff7a2a', 8);
  if (FR === 'x') { Gl(poly([[172, 110], [190, 98], [186, 112], [192, 126], [172, 124]]), '#ff8a2a', 20); }
} };
ART.scv = { W: 170, H: 160, h: 1.3, draw() {
  const s = step(4);
  // 履带
  F(rect(20, 118, 128, 32, 16), '#2b2724', 118, 150);
  for (let i = 0; i < 5; i++) { F(ell(36 + i * 24 + (FR === 'b' ? 4 : 0), 134, 10, 10), '#615a52', 124, 144, { lw: 2 }); dots([[36 + i * 24 + (FR === 'b' ? 4 : 0), 134]], 3, '#2b2724'); }
  // 机身
  F(poly([[30, 54], [122, 54], [134, 86], [130, 120], [30, 120], [24, 86]]), MUST, 54, 120);
  stripes(30, 106, 100, 12, 6);
  F(rect(46, 62, 62, 34, 8), '#21324f', 62, 96);
  Gl(rect(54, 70, 46, 10, 4), '#7ff0ff', 12);
  T('S-12', 112, 70, 11, '#3a2a10');
  dots([[34, 62], [118, 62], [34, 100]], 2.2);
  // 排气管
  F(rect(24, 30, 12, 30, 4), STEEL, 30, 60); if (!GLOW) { G.fillStyle = 'rgba(120,110,100,.35)'; G.beginPath(); G.arc(30, 22, 8, 0, 6.29); G.arc(36, 12, 6, 0, 6.29); G.fill(); }
  // 机械臂与钻头
  const ax = FR === 'x' ? 8 : 0;
  L([[122, 86], [146 + ax, 96 + s]], 9, INK); L([[122, 86], [146 + ax, 96 + s]], 5, '#8a8278');
  F(poly([[142 + ax, 88 + s], [168 + ax, 98 + s], [142 + ax, 108 + s]]), '#c9c2b6', 88, 108);
  if (FR === 'x') Gl(ell(168 + ax, 98, 6, 6), '#9fe8ff', 12);
  L([[64, 54], [64, 30]], 3, INK); Gl(ell(64, 28, 4.5, 4.5), '#ff5a3a', 8);
} };
ART.tank = { W: 320, H: 190, h: 1.6, draw() {
  // 履带与负重轮
  F(rect(22, 116, 260, 54, 26), '#2a2622', 116, 170);
  const off = FR === 'b' ? 9 : 0;
  for (let i = 0; i < 7; i++) { const x = 50 + i * 34; F(ell(x, 143, 17, 17), '#6b645a', 126, 160, { lw: 2.5 }); F(ell(x, 143, 7, 7), '#3a3530', 136, 150, { rim: false }); if (!GLOW) { L([[x - 10 * Math.cos(off), 143 - 10 * Math.sin(off * 0.1)], [x + 10 * Math.cos(off), 143 + 10 * Math.sin(off * 0.1)]], 2, '#2a2622'); } }
  for (let i = 0; i < 26; i++) { const x = 32 + i * 10 + (off % 10); if (!GLOW && x < 274) { G.fillStyle = '#4a443e'; G.fillRect(x, 114, 5, 6); G.fillRect(x, 166, 5, 6); } }
  // 车体：斜装甲
  F(poly([[14, 118], [34, 80], [262, 80], [292, 118], [270, 124], [30, 124]]), OLIVE, 80, 124);
  F(poly([[34, 80], [262, 80], [252, 92], [44, 92]]), lt(OLIVE, 0.15), 80, 92, { lw: 2 });
  stripes(48, 98, 200, 10, 14);
  dots([[44, 112], [96, 112], [148, 112], [200, 112], [252, 112]], 2.4);
  // 储物箱
  F(rect(36, 60, 40, 22, 4), KRAFT, 60, 82); T('补', 56, 71, 13, '#5a3a18');
  // 炮塔
  F(poly([[92, 38], [186, 38], [204, 62], [196, 82], [86, 82], [80, 60]]), dk(OLIVE, 0.08), 38, 82);
  F(rect(110, 46, 36, 12, 3), '#1e2a3e', 46, 58, { rim: false }); Gl(rect(114, 49, 28, 6, 2), '#7ff0ff', 8);
  T('T-07', 168, 64, 13, '#2e2a1c');
  // 车长探头
  F(ell(128, 32, 12, 9), '#3a3a3a', 23, 41); F(ell(128, 24, 9, 9), '#d8b48a', 15, 33);
  F(poly([[118, 22], [138, 18], [140, 26], [118, 28]]), NAVY, 18, 28, { lw: 2 });
  // 天线
  L([[98, 40], [80, 4]], 2.5, INK); Gl(ell(80, 4, 3.5, 3.5), '#ff5a3a', 6);
  // 主炮
  const rc = FR === 'x' ? -10 : 0;
  F(rect(196 + rc, 50, 104, 15, 4), '#4a4640', 50, 65);
  F(rect(288 + rc, 46, 20, 23, 4), '#343130', 46, 69);
  F(rect(204 + rc, 47, 22, 21, 4), '#3e3a36', 47, 68);
  if (FR === 'x') Gl(poly([[306, 44], [318, 30], [316, 50], [320, 70], [306, 70]]), '#ffd070', 22);
} };
ART.kite = { W: 300, H: 180, h: 1.55, draw() {
  const flap = FR === 'b' ? 6 : 0;
  // 远侧机翼
  F(poly([[120, 86], [188, 20 + flap], [206, 26 + flap], [170, 92]]), lt(MUST, 0.1), 20, 92, { hi: 0.4 });
  L([[140, 80], [192, 30 + flap]], 1.5, 'rgba(40,25,10,.4)');
  // 机身：折纸三棱
  F(poly([[30, 104], [64, 82], [230, 82], [286, 100], [230, 116], [64, 120]]), '#f2e8d2', 82, 120);
  F(poly([[64, 82], [230, 82], [286, 100], [70, 100]]), '#fffaf0', 82, 100, { lw: 2 });
  L([[70, 100], [286, 100]], 1.8, 'rgba(60,40,20,.5)');
  // 座舱
  F(poly([[178, 84], [212, 72], [244, 86], [214, 92]]), '#1e3354', 72, 92); Gl(poly([[190, 82], [212, 75], [234, 86], [212, 89]]), '#8ff4ff', 10);
  // 涂装
  F(poly([[90, 84], [150, 84], [140, 96], [84, 96]]), NAVY, 84, 96, { lw: 2 }); T('联', 116, 90, 11, '#e8d6a8');
  stripes(236, 100, 30, 8, 3);
  // 近侧机翼
  F(poly([[100, 104], [170, 106], [126, 168 - flap], [104, 168 - flap]]), MUST, 104, 168);
  L([[120, 108], [114, 164 - flap]], 1.5, 'rgba(40,25,10,.45)');
  // 导弹挂架
  F(rect(112, 128, 46, 9, 4), '#5a5650', 128, 137); F(poly([[158, 128], [168, 132.5], [158, 137]]), '#c2482c', 128, 137, { lw: 1.5 });
  // 尾喷口
  F(rect(18, 94, 20, 18, 4), '#3a3632', 94, 112);
  Gl(poly([[18, 96], [FR === 'b' ? -6 : 2, 103], [18, 110]]), '#7fd8ff', 14);
  if (FR === 'x') Gl(poly([[168, 126], [190, 120], [184, 133], [192, 142], [168, 140]]), '#ffd060', 14);
} };

/* ================= 墨菌巢群 ================= */
const PUR = '#6a2a6e', PUR2 = '#8e3c8a', DEEP = '#3a1240', BONE = '#eadcc0', SPORE = '#d4f070';
function bugLeg(x, y, dx, dy, w = 6) { L([[x, y], [x + dx * 0.55, y + dy * 0.3 - 10], [x + dx, y + dy]], w + 3, INK); L([[x, y], [x + dx * 0.55, y + dy * 0.3 - 10], [x + dx, y + dy]], w, '#4a1a46'); }
function spores(pts, r = 3.5) { for (const [x, y] of pts) Gl(ell(x, y, r, r), SPORE, 8); }
ART.drone = { W: 170, H: 140, h: 1.2, draw() {
  const s = step(5);
  for (let i = 0; i < 3; i++) bugLeg(56 + i * 26, 100, (i % 2 ? s : -s) - 8, 34, 5);
  // 透明翅
  if (!GLOW) { G.fillStyle = 'rgba(220,200,240,.55)'; G.beginPath(); G.ellipse(70, 54 - (FR === 'b' ? 6 : 0), 40, 14, -0.35, 0, 6.29); G.fill(); G.strokeStyle = INK; G.lineWidth = 2; G.stroke(); }
  F(ell(84, 86, 56, 30), PUR, 56, 116);
  for (let i = 0; i < 4; i++) F((g) => g.ellipse(52 + i * 22, 80, 16, 22, 0, 3.3, 6.1), PUR2, 58, 90, { lw: 2.2 });
  F(ell(140, 92, 24, 20), DEEP, 72, 112);
  // 钳子
  F(poly([[150, 100], [172, 96 + s], [160, 112 + s], [150, 108]]), BONE, 96, 112);
  spores([[146, 86], [134, 84]], 3.4); spores([[62, 98], [90, 104], [112, 98]], 2.4);
} };
ART.crawler = { W: 220, H: 140, h: 1.05, draw() {
  const s = step(8), lunge = FR === 'x' ? 10 : 0;
  for (let i = 0; i < 3; i++) bugLeg(64 + i * 30, 96, (i % 2 ? s : -s) - 12, 36, 6);
  // 尾刺
  F(poly([[18, 70], [44, 80], [44, 96], [4, 92]]), DEEP, 70, 96);
  // 甲壳
  F(ell(92 + lunge * 0.4, 78, 66, 30), PUR, 48, 108);
  for (let i = 0; i < 4; i++) F((g) => g.ellipse(54 + i * 26 + lunge * 0.4, 70, 18, 24, 0, 3.25, 6.15), PUR2, 46, 80, { lw: 2.2 });
  // 背刺
  for (let i = 0; i < 5; i++) F(poly([[46 + i * 24, 52], [54 + i * 24, 26 - (i % 2) * 6], [62 + i * 24, 52]]), BONE, 26, 52, { lw: 2 });
  // 前肢镰刀
  F(poly([[140 + lunge, 84], [176 + lunge, 70 - s], [196 + lunge, 82 - s], [170 + lunge, 82], [150 + lunge, 100]]), BONE, 70, 100);
  // 头部与颚
  F(ell(160 + lunge, 86, 26, 22), DEEP, 64, 108);
  const open = FR === 'x' ? 8 : 2;
  F(poly([[176 + lunge, 90], [204 + lunge, 86 - open], [186 + lunge, 98]]), BONE, 80, 98, { lw: 2 });
  F(poly([[176 + lunge, 98], [204 + lunge, 104 + open], [184 + lunge, 106]]), BONE, 98, 110, { lw: 2 });
  spores([[166 + lunge, 80], [154 + lunge, 78]], 3.6); spores([[80, 92], [110, 96]], 2.4);
} };
ART.spitter = { W: 180, H: 270, h: 2.1, draw() {
  const sway = FR === 'b' ? 4 : 0;
  // 蛇身
  F((g) => { g.moveTo(40, 262); g.quadraticCurveTo(10, 190, 60, 140); g.quadraticCurveTo(104, 100 + sway, 86, 58); g.lineTo(120, 60); g.quadraticCurveTo(144, 116, 98, 150); g.quadraticCurveTo(62, 186, 84, 262); g.closePath(); }, PUR, 58, 262, { gx: 20, gx2: 140 });
  // 腹甲环
  for (let i = 0; i < 7; i++) { const y = 248 - i * 22; L([[40 + i * 4, y], [84 + i * 3, y - 4]], 2.4, 'rgba(240,220,200,.65)'); }
  // 侧刺
  for (let i = 0; i < 4; i++) F(poly([[30 + i * 6, 220 - i * 30], [8 + i * 6, 206 - i * 30], [34 + i * 6, 204 - i * 30]]), BONE, 200 - i * 30, 222 - i * 30, { lw: 2 });
  // 头冠骨扇
  for (let i = 0; i < 6; i++) F(poly([[84 + i * 6, 64], [62 + i * 14, 14 + (i % 2) * 10], [96 + i * 6, 58]]), i % 2 ? BONE : '#c9b498', 14, 64, { lw: 2 });
  // 头
  F(ell(112, 70, 26, 18, 0.25), DEEP, 52, 88);
  const op = FR === 'x' ? 9 : 3;
  F(poly([[124, 72], [152, 64 - op], [136, 80]]), BONE, 64, 80, { lw: 2 }); F(poly([[124, 80], [150, 90 + op], [132, 88]]), BONE, 80, 92, { lw: 2 });
  Gl(ell(140, 78, 6 + op * 0.4, 4 + op * 0.4), FR === 'x' ? '#e8ff8a' : '#9be35a', 12);
  spores([[104, 62], [116, 58]], 3.6); spores([[70, 170], [66, 200], [74, 230]], 2.6);
} };
ART.flyer = { W: 280, H: 200, h: 1.6, draw() {
  const up = FR === 'b' ? -1 : 1;
  // 远侧膜翼
  F(poly([[140, 86], [190, 24 + (up < 0 ? 40 : 0)], [238, 40 + (up < 0 ? 30 : 0)], [176, 96]]), '#9a5a98', 24, 96, { hi: 0.35 });
  // 尾巴与尾刺
  F((g) => { g.moveTo(98, 100); g.quadraticCurveTo(50, 122, 14, 98); g.lineTo(10, 108); g.quadraticCurveTo(52, 138, 100, 112); g.closePath(); }, PUR, 96, 130);
  F(poly([[16, 96], [-2, 92], [12, 110]]), BONE, 92, 110, { lw: 2 });
  // 身躯
  F(ell(150, 104, 54, 26), PUR, 78, 130);
  for (let i = 0; i < 3; i++) F((g) => g.ellipse(122 + i * 24, 96, 15, 20, 0, 3.3, 6.1), PUR2, 76, 104, { lw: 2.2 });
  // 发光酸囊
  Gl(ell(140, 120, 18, 10), FR === 'x' ? '#f4ff9a' : '#b6e04a', 14);
  F(ell(204, 98, 22, 18), DEEP, 80, 116);
  F(poly([[220, 102], [246, 98], [228, 112]]), BONE, 98, 112, { lw: 2 });
  spores([[210, 92], [198, 90]], 3.4);
  // 近侧膜翼（翼骨 + 半透明膜）
  const tip = up > 0 ? [[150, 106], [200, 184], [118, 196], [76, 150]] : [[150, 100], [212, 22], [150, 14], [92, 58]];
  if (!GLOW) { G.fillStyle = 'rgba(190,120,190,.82)'; G.beginPath(); tip.forEach(([x, y], i) => (i ? G.lineTo(x, y) : G.moveTo(x, y))); G.closePath(); G.fill(); G.strokeStyle = INK; G.lineWidth = 3; G.stroke(); }
  for (let i = 1; i < 4; i++) L([tip[0], tip[i]], 3, '#3a1240');
} };
ART.behemoth = { W: 380, H: 270, h: 2.6, draw() {
  const s = step(10), ram = FR === 'x' ? 16 : 0;
  // 远侧腿
  for (let i = 0; i < 2; i++) { F(rect(110 + i * 110 - s, 160, 34, 80, 12), DEEP, 160, 240); F(rect(104 + i * 110 - s, 226, 46, 20, 8), '#2a0a28', 226, 246); }
  // 身躯：厚甲
  F(ell(190, 140, 140, 72), PUR, 68, 212);
  for (let i = 0; i < 5; i++) F((g) => g.ellipse(98 + i * 46, 118, 34, 44, 0, 3.25, 6.15), PUR2, 74, 124, { lw: 2.5 });
  // 背刺
  for (let i = 0; i < 7; i++) F(poly([[74 + i * 34, 82], [86 + i * 34, 30 - (i % 3) * 8], [98 + i * 34, 82]]), BONE, 30, 82, { lw: 2.2 });
  // 近侧腿
  for (let i = 0; i < 2; i++) { F(rect(130 + i * 110 + s, 170, 40, 78, 14), PUR, 170, 248); F(rect(124 + i * 110 + s, 234, 54, 22, 9), '#3a1240', 234, 256); F(poly([[128 + i * 110 + s, 256], [134 + i * 110 + s, 266], [144 + i * 110 + s, 256]]), BONE, 256, 266, { lw: 1.5 }); }
  // 头与巨角
  F(ell(320 + ram, 150, 46, 40), DEEP, 110, 190);
  F((g) => { g.moveTo(322 + ram, 126); g.quadraticCurveTo(396 + ram, 96, 372 + ram, 26); g.quadraticCurveTo(366 + ram, 92, 304 + ram, 136); g.closePath(); }, BONE, 26, 136, { lo: 0.25 });
  F((g) => { g.moveTo(330 + ram, 160); g.quadraticCurveTo(400 + ram, 150, 392 + ram, 92); g.quadraticCurveTo(372 + ram, 146, 318 + ram, 170); g.closePath(); }, '#d8c8a8', 92, 170, { lo: 0.25 });
  Gl(ell(334 + ram, 150, 7, 6), '#ff7a3a', 12); Gl(ell(314 + ram, 146, 6, 5), '#ff7a3a', 10);
  spores([[150, 160], [200, 172], [250, 160], [120, 140]], 3.4);
} };

/* ================= 晶纸圣殿 ================= */
const WHITE = '#f3ede0', GOLD = '#d4ad55', CYAN = '#5fe0ff', SHADE = '#c9c0ae';
function goldTrim(pts, w = 3) { L(pts, w + 2, INK); L(pts, w, GOLD); }
ART.probe = { W: 160, H: 160, h: 1.25, draw() {
  const bob = FR === 'b' ? -5 : 0;
  // 光晕底
  if (!GLOW) { const gr = G.createRadialGradient(80, 140, 2, 80, 140, 36); gr.addColorStop(0, 'rgba(95,224,255,.55)'); gr.addColorStop(1, 'rgba(95,224,255,0)'); G.fillStyle = gr; G.fillRect(40, 120, 80, 40); }
  Gl(ell(80, 140, 16, 5), '#7fe8ff', 12);
  // 折纸菱形身
  F(poly([[80, 34 + bob], [130, 80 + bob], [80, 122 + bob], [30, 80 + bob]]), WHITE, 34, 122);
  F(poly([[80, 34 + bob], [130, 80 + bob], [80, 80 + bob]]), lt(WHITE, 0.4), 34, 80, { lw: 2 });
  F(poly([[30, 80 + bob], [80, 80 + bob], [80, 122 + bob]]), SHADE, 80, 122, { lw: 2 });
  goldTrim([[30, 80 + bob], [80, 122 + bob], [130, 80 + bob]], 2.5);
  // 侧鳍
  F(poly([[120, 70 + bob], [154, 52 + bob], [138, 86 + bob]]), WHITE, 52, 86, { lw: 2 }); F(poly([[40, 70 + bob], [8, 54 + bob], [24, 88 + bob]]), SHADE, 54, 88, { lw: 2 });
  Gl(ell(92, 76 + bob, 11, 11), FR === 'x' ? '#d8ffff' : CYAN, 16);
  if (FR === 'x') L([[100, 84], [150, 116]], 3, 'rgba(120,240,255,.9)');
} };
ART.blade = { W: 210, H: 260, h: 2.05, draw() {
  const s = step(7), sw = FR === 'x';
  // 披风
  F(poly([[60, 78], [92, 74], [80, 210], [30, 232], [40, 160]]), '#2a7ea0', 74, 232, { hi: 0.25 });
  // 腿
  F(poly([[84, 150], [104, 150], [100 - s, 236], [80 - s, 236]]), SHADE, 150, 236); F(rect(70 - s, 228, 38, 14, 5), GOLD, 228, 242);
  F(poly([[100, 150], [122, 150], [124 + s, 236], [104 + s, 236]]), WHITE, 150, 236); F(rect(98 + s, 228, 40, 14, 5), GOLD, 228, 242);
  // 躯干：多面折纸胸甲
  F(poly([[70, 74], [136, 74], [142, 116], [124, 156], [80, 156], [64, 116]]), WHITE, 74, 156);
  F(poly([[103, 74], [136, 74], [142, 116], [103, 120]]), lt(WHITE, 0.5), 74, 120, { lw: 2 });
  F(poly([[64, 116], [103, 120], [80, 156]]), SHADE, 116, 156, { lw: 2 });
  goldTrim([[70, 74], [103, 94], [136, 74]], 3); Gl(ell(103, 108, 8, 8), CYAN, 14);
  // 肩甲
  F(poly([[54, 66], [92, 62], [84, 98], [46, 94]]), GOLD, 62, 98); F(poly([[118, 64], [156, 68], [152, 98], [118, 96]]), GOLD, 64, 98);
  // 头盔 + 高冠
  F(poly([[90, 20], [126, 20], [130, 58], [104, 70], [86, 58]]), WHITE, 20, 70);
  F(poly([[100, 22], [112, -2 + 10], [124, 22]]), GOLD, 8, 22, { lw: 2 });
  F(poly([[92, 22], [60, 4], [88, 40]]), GOLD, 4, 40, { lw: 2 });
  Gl(poly([[106, 40], [126, 38], [124, 46], [106, 48]]), CYAN, 12);
  // 臂与灵刃
  const ax = sw ? 18 : 0, ay = sw ? -24 : 0;
  F(poly([[132, 92], [154 + ax, 112 + ay], [146 + ax, 124 + ay], [124, 108]]), WHITE, 92, 124);
  F(rect(144 + ax, 108 + ay, 20, 18, 5), GOLD, 108, 126);
  Gl(poly([[160 + ax, 112 + ay], [204 + ax, (sw ? 50 : 80) + ay * 0.5], [210 + ax, (sw ? 56 : 88) + ay * 0.5], [166 + ax, 124 + ay]]), sw ? '#d8ffff' : CYAN, sw ? 22 : 14);
  F(poly([[60, 96], [44, 132], [56, 138], [72, 104]]), SHADE, 96, 138);
  Gl(poly([[46, 134], [20, 172], [28, 178], [56, 140]]), CYAN, 10);
} };
ART.lancer = { W: 200, H: 270, h: 2.15, draw() {
  const s = step(5), fire = FR === 'x';
  // 光环
  if (!GLOW) { G.strokeStyle = 'rgba(212,173,85,.9)'; G.lineWidth = 4; G.beginPath(); G.ellipse(96, 30, 26, 8, -0.1, 0, 6.29); G.stroke(); }
  Gl((g) => g.ellipse(96, 30, 26, 8, -0.1, 3.4, 6.0), 'rgba(140,240,255,.7)', 8);
  // 长袍
  F(poly([[70, 80], [124, 80], [146, 240 + s], [52, 240 - s]]), '#2a7ea0', 80, 240);
  F(poly([[84, 80], [112, 80], [118, 240], [78, 240]]), WHITE, 80, 240, { lw: 2 });
  goldTrim([[52, 236 - s], [146, 236 + s]], 3); goldTrim([[78, 120], [118, 120]], 2);
  for (let i = 0; i < 4; i++) L([[90 + i * 6, 130], [86 + i * 9, 232]], 1.4, 'rgba(60,80,100,.35)');
  // 肩鳍
  F(poly([[70, 80], [34, 64], [48, 102]]), GOLD, 64, 102, { lw: 2 }); F(poly([[124, 80], [160, 62], [150, 104]]), GOLD, 62, 104, { lw: 2 });
  // 头罩
  F(poly([[78, 44], [114, 40], [122, 76], [96, 88], [74, 76]]), WHITE, 40, 88);
  Gl(poly([[96, 58], [118, 56], [116, 64], [96, 66]]), CYAN, 12);
  // 光矛
  const tip = fire ? 14 : 0;
  L([[60, 190], [176 + tip, 70]], 7, INK); L([[60, 190], [176 + tip, 70]], 4, GOLD);
  Gl(poly([[172 + tip, 64], [196 + tip, 44], [184 + tip, 78]]), fire ? '#e8ffff' : CYAN, fire ? 26 : 14);
  if (fire) Gl(ell(190 + tip, 56, 12, 12), 'rgba(160,250,255,.85)', 30);
  F(ell(128, 120, 10, 10), WHITE, 110, 130);
} };
ART.crane = { W: 420, H: 240, h: 2.4, draw() {
  const flap = FR === 'b' ? 12 : 0;
  // 远侧翼
  F(poly([[150, 108], [240, 18 + flap], [300, 22 + flap], [230, 112]]), SHADE, 18, 112, { hi: 0.4 });
  L([[180, 100], [254, 30 + flap]], 1.6, 'rgba(60,50,30,.45)');
  // 尾羽
  F(poly([[40, 104], [96, 96], [100, 130], [20, 150]]), WHITE, 96, 150);
  F(poly([[20, 150], [100, 130], [60, 156]]), SHADE, 130, 156, { lw: 2 });
  // 主船身：多面折纸
  F(poly([[90, 100], [160, 70], [290, 74], [320, 108], [270, 150], [120, 150]]), WHITE, 70, 150);
  F(poly([[160, 70], [290, 74], [250, 110], [150, 108]]), lt(WHITE, 0.5), 70, 110, { lw: 2 });
  F(poly([[120, 150], [150, 108], [270, 150]]), SHADE, 108, 150, { lw: 2 });
  goldTrim([[90, 100], [150, 108], [250, 110], [320, 108]], 3);
  // 发光舱口
  Gl(rect(170, 118, 80, 14, 6), FR === 'x' ? '#e8ffff' : CYAN, 18);
  for (let i = 0; i < 4; i++) Gl(ell(186 + i * 16, 125, 3, 3), '#ffffff', 4);
  // 长颈与鹤首
  F(poly([[290, 86], [354, 30], [366, 38], [312, 100]]), WHITE, 30, 100);
  F(poly([[352, 26], [380, 30], [410, 44], [372, 46], [358, 40]]), WHITE, 26, 46, { lw: 2 });
  F(poly([[380, 30], [392, 22], [394, 34]]), '#c2482c', 22, 34, { lw: 1.5 });
  Gl(ell(374, 36, 3.5, 3.5), CYAN, 8);
  // 近侧翼
  F(poly([[160, 122], [250, 126], [196, 226 - flap], [150, 230 - flap]]), WHITE, 122, 230);
  F(poly([[196, 226 - flap], [250, 126], [222, 128]]), SHADE, 126, 226, { lw: 2 });
  goldTrim([[160, 122], [150, 230 - flap]], 2.5);
  if (FR === 'x') for (let i = 0; i < 3; i++) Gl(poly([[260 + i * 22, 120 + i * 10], [276 + i * 22, 114 + i * 10], [270 + i * 22, 126 + i * 10]]), '#ffffff', 10);
} };

/* ================= 生成纹理 ================= */
const SC = 2, PAD = 7;
export const UNIT_IDS = Object.keys(ART);
export function unitFrames(type) {
  const a = ART[type];
  const W = a.W * SC, H = a.H * SC, P = PAD * SC;
  const out = {};
  for (const fr of ['a', 'b', 'x']) {
    FR = fr;
    const body = cv(W + P * 2, H + P * 2); G = body.getContext('2d'); G.translate(P, P); G.scale(SC, SC); GLOW = false; a.draw();
    // 白色模切边
    const sil = cv(body.width, body.height), sg = sil.getContext('2d'); sg.drawImage(body, 0, 0); sg.globalCompositeOperation = 'source-in'; sg.fillStyle = '#fbf6ea'; sg.fillRect(0, 0, sil.width, sil.height);
    const paint = cv(body.width, body.height), pg = paint.getContext('2d');
    for (let k = 0; k < 20; k++) { const an = k / 20 * 6.29; pg.drawImage(sil, Math.cos(an) * P * 0.75, Math.sin(an) * P * 0.75); }
    // 白边外再描一道淡墨线，像纸板切口
    const edge = cv(body.width, body.height), eg = edge.getContext('2d'); eg.drawImage(paint, 0, 0); eg.globalCompositeOperation = 'source-in'; eg.fillStyle = 'rgba(90,70,50,.55)'; eg.fillRect(0, 0, edge.width, edge.height);
    const fin = cv(body.width, body.height), fg = fin.getContext('2d');
    for (let k = 0; k < 8; k++) { const an = k / 8 * 6.29; fg.drawImage(edge, Math.cos(an) * 1.5, Math.sin(an) * 1.5); }
    fg.drawImage(paint, 0, 0); fg.drawImage(body, 0, 0);
    fg.globalCompositeOperation = 'source-atop'; grain(fg, fin.width, fin.height, 0.07, a.W + fr.charCodeAt(0)); fg.globalCompositeOperation = 'source-over';
    // 自发光
    const glow = cv(body.width, body.height), gg = glow.getContext('2d'); gg.fillStyle = '#000'; gg.fillRect(0, 0, glow.width, glow.height);
    G = gg; G.save(); G.translate(P, P); G.scale(SC, SC); GLOW = true; a.draw(); G.restore(); GLOW = false;
    out[fr] = { paint: fin, glow };
  }
  const k = a.h / a.H;
  return { ...out, w: (a.W + PAD * 2) * k, h: (a.H + PAD * 2) * k, foot: PAD * k };
}

/* ================= 指挥官头像（三族各一位，三种表情） ================= */
const PORTRAIT = {
  box(m) {
    // 肩甲
    F(poly([[10, 200], [24, 150], [70, 136], [130, 136], [176, 150], [190, 200]]), NAVY, 136, 200);
    dots([[40, 160], [160, 160], [52, 184], [148, 184]], 3);
    F(rect(84, 150, 32, 22, 4), MUST, 150, 172, { lw: 2 }); T('07', 100, 161, 13, '#3a2a10');
    // 脖子与脸
    F(rect(78, 116, 44, 30, 6), '#d8a27a', 116, 146);
    F((g) => g.ellipse(100, 92, 46, 52, 0, 0, 6.29), '#e2b08a', 40, 144);
    // 胡子
    const mo = m === 'shout' ? 10 : m === 'happy' ? -2 : 3;
    F(poly([[58, 112], [100, 104], [142, 112], [134, 124], [100, 118], [66, 124]]), '#8a8a86', 104, 124, { lw: 2 });
    if (m === 'shout') F(ell(100, 128, 14, 10), '#5a1a14', 118, 138, { lw: 2 });
    else if (m === 'happy') L([[84, 128], [100, 134], [116, 128]], 3, INK);
    else L([[88, 130 + mo * 0.1], [112, 130]], 3, INK);
    // 眼睛与眉毛
    const brow = m === 'shout' ? 6 : m === 'happy' ? -4 : 0;
    for (const s of [-1, 1]) {
      F(ell(100 + s * 18, 88, 7, m === 'happy' ? 3 : 6), '#ffffff', 82, 94, { lw: 2, rim: false });
      if (!GLOW && m !== 'happy') { G.fillStyle = INK; G.beginPath(); G.arc(100 + s * 18, 89, 3, 0, 6.29); G.fill(); }
      L([[100 + s * 8, 76 + (s > 0 ? brow : brow)], [100 + s * 28, 74 - brow * 0.4]], 5, '#6a6a66');
    }
    F(poly([[96, 92], [104, 92], [106, 108], [94, 108]]), '#d09a72', 92, 108, { lw: 1.5 });
    // 头盔 + 推上去的护目镜
    F((g) => { g.moveTo(48, 70); g.quadraticCurveTo(52, 18, 100, 16); g.quadraticCurveTo(148, 18, 152, 70); g.closePath(); }, NAVY, 16, 70);
    F(rect(46, 64, 108, 12, 4), '#1b2440', 64, 76, { rim: false });
    stripes(84, 22, 32, 8, 3);
    for (const s of [-1, 1]) { F(ell(100 + s * 20, 52, 14, 11), '#3a3a3a', 41, 63, { lw: 2 }); Gl(ell(100 + s * 20, 52, 9, 7), '#7ff0ff', 8); }
    L([[140, 30], [160, 4]], 3, INK); Gl(ell(160, 4, 4, 4), '#ff5a3a', 6);
  },
  swarm(m) {
    // 骨质披肩
    F(poly([[6, 200], [30, 146], [100, 128], [170, 146], [194, 200]]), PUR, 128, 200);
    for (let i = 0; i < 6; i++) F(poly([[20 + i * 30, 160], [30 + i * 30, 132], [40 + i * 30, 160]]), BONE, 132, 160, { lw: 2 });
    spores([[40, 182], [80, 176], [120, 180], [160, 184]], 3.5);
    // 头颅
    F((g) => g.ellipse(100, 96, 48, 54, 0, 0, 6.29), DEEP, 42, 150);
    for (let i = 0; i < 3; i++) F((g) => g.ellipse(100, 64 + i * 6, 40 - i * 8, 22, 0, 3.3, 6.1), PUR2, 42, 70, { lw: 2 });
    // 骨冠
    for (let i = 0; i < 7; i++) { const a = -1.2 + i * 0.4; F(poly([[100 + Math.sin(a) * 34, 54 - Math.cos(a) * 20], [100 + Math.sin(a) * 74, 30 - Math.cos(a) * 50], [100 + Math.sin(a) * 44 + 8, 54 - Math.cos(a) * 18]]), BONE, 0, 60, { lw: 2 }); }
    // 四只眼
    const sq = m === 'happy' ? 2 : m === 'shout' ? 7 : 5;
    for (const [x, y, r] of [[82, 92, 7], [118, 92, 7], [88, 108, 4.5], [112, 108, 4.5]]) Gl(ell(x, y, r, Math.min(r, sq * r / 6)), m === 'shout' ? '#f4ff9a' : SPORE, 10);
    // 颚
    const op = m === 'shout' ? 14 : m === 'happy' ? 6 : 3;
    F(poly([[78, 128], [92, 150 + op], [98, 132]]), BONE, 128, 150, { lw: 2 });
    F(poly([[122, 128], [108, 150 + op], [102, 132]]), BONE, 128, 150, { lw: 2 });
    if (m === 'shout') Gl(ell(100, 140, 8, 6 + op * 0.3), '#9be35a', 12);
  },
  crystal(m) {
    // 光环
    if (!GLOW) { G.strokeStyle = GOLD; G.lineWidth = 5; G.beginPath(); G.ellipse(100, 34, 56, 14, 0, 0, 6.29); G.stroke(); }
    Gl((g) => g.ellipse(100, 34, 56, 14, 0, 3.3, 6.1), 'rgba(140,240,255,.8)', 10);
    // 折纸衣领
    F(poly([[4, 200], [40, 140], [100, 168], [160, 140], [196, 200]]), '#2a7ea0', 140, 200);
    F(poly([[40, 140], [100, 168], [70, 200], [20, 200]]), WHITE, 140, 200, { lw: 2 });
    F(poly([[160, 140], [100, 168], [130, 200], [180, 200]]), SHADE, 140, 200, { lw: 2 });
    goldTrim([[40, 140], [100, 168], [160, 140]], 3);
    // 多面折纸面具
    F(poly([[100, 40], [146, 70], [140, 126], [100, 156], [60, 126], [54, 70]]), WHITE, 40, 156);
    F(poly([[100, 40], [146, 70], [140, 126], [100, 100]]), lt(WHITE, 0.5), 40, 126, { lw: 2 });
    F(poly([[60, 126], [100, 100], [100, 156]]), SHADE, 100, 156, { lw: 2 });
    goldTrim([[100, 40], [100, 100]], 2.5);
    // 眼睛：青色光缝
    const eh = m === 'happy' ? 2 : m === 'shout' ? 7 : 4;
    for (const s of [-1, 1]) Gl((g) => { if (m === 'happy') { g.ellipse(100 + s * 20, 90, 11, 6, 0, 3.3, 6.1); } else rr(g, 100 + s * 20 - 11, 88 - eh / 2, 22, eh, 2); }, m === 'shout' ? '#e8ffff' : CYAN, m === 'shout' ? 18 : 10);
    // 额前金冠
    F(poly([[84, 46], [100, 14], [116, 46]]), GOLD, 14, 46, { lw: 2 }); Gl(ell(100, 36, 5, 5), CYAN, 10);
    if (m === 'shout') Gl(poly([[90, 124], [110, 124], [100, 136]]), '#bff6ff', 10);
    else L([[92, 126], [108, 126]], 2.5, 'rgba(60,80,100,.6)');
  },
};
export function portrait(fac, mood = 'calm') {
  const S0 = 200, SCP = 1.5, P = 8;
  const c = cv(S0 * SCP + P * 2, S0 * SCP + P * 2), g = c.getContext('2d');
  const bg = { box: ['#3a5a92', '#1f3a6e'], swarm: ['#8e3c8a', '#3a1240'], crystal: ['#4fb0d8', '#1f6a8e'] }[fac];
  g.save(); g.translate(P, P);
  g.beginPath(); rr(g, 0, 0, S0 * SCP, S0 * SCP, 22); g.clip();
  const gr = g.createRadialGradient(S0 * SCP * 0.5, S0 * SCP * 0.35, 10, S0 * SCP * 0.5, S0 * SCP * 0.5, S0 * SCP * 0.8); gr.addColorStop(0, bg[0]); gr.addColorStop(1, bg[1]);
  g.fillStyle = gr; g.fillRect(0, 0, S0 * SCP, S0 * SCP);
  G = g; GLOW = false; FR = 'a'; g.scale(SCP, SCP); PORTRAIT[fac](mood);
  g.restore();
  g.strokeStyle = '#fbf6ea'; g.lineWidth = 6; g.beginPath(); rr(g, P - 1, P - 1, S0 * SCP + 2, S0 * SCP + 2, 22); g.stroke();
  grain(g, c.width, c.height, 0.06, fac.length * 7);
  return c;
}
