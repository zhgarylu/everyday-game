// 纸上星海 · 素材：全部用画布现画
// 每样东西画三份：paint（水彩上色）、sketch（铅笔线稿，迷雾和施工中用）、glow（自发光部分）
export const INK = '#2a211a';
export const PAPER = '#f4efe3';

export function mulberry(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

// 纸纹：细碎纤维 + 颗粒
export function grain(ctx, w, h, k = 0.12, seed = 7) {
  const r = mulberry(seed);
  ctx.save();
  for (let i = 0; i < w * h / 90; i++) {
    const v = r() < 0.5 ? 0 : 255;
    ctx.fillStyle = `rgba(${v},${v},${v},${r() * k})`;
    ctx.fillRect(r() * w, r() * h, 1 + r() * 1.5, 1 + r() * 1.5);
  }
  ctx.strokeStyle = `rgba(90,70,50,${k * 0.5})`; ctx.lineWidth = 0.6;
  for (let i = 0; i < w * h / 2500; i++) { const x = r() * w, y = r() * h, a = r() * 6.3, l = 3 + r() * 10; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); ctx.stroke(); }
  ctx.restore();
}

// 铅笔线：抖一点、描两遍
function pencil(ctx, pts, r, w = 1.3, a = 0.55, close = false) {
  for (let k = 0; k < 2; k++) {
    ctx.strokeStyle = `rgba(70,64,58,${a * (k ? 0.55 : 1)})`; ctx.lineWidth = w * (k ? 0.7 : 1);
    ctx.beginPath();
    pts.forEach(([x, y], i) => { const jx = x + (r() - 0.5) * 1.6, jy = y + (r() - 0.5) * 1.6; i ? ctx.lineTo(jx, jy) : ctx.moveTo(jx, jy); });
    if (close) ctx.closePath();
    ctx.stroke();
  }
}
function hatch(ctx, x, y, w, h, r, gap = 7, a = 0.22) {
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.strokeStyle = `rgba(80,74,66,${a})`; ctx.lineWidth = 0.9;
  for (let i = -h; i < w; i += gap) { ctx.beginPath(); ctx.moveTo(x + i + (r() - 0.5) * 2, y + h); ctx.lineTo(x + i + h, y); ctx.stroke(); }
  ctx.restore();
}

/* ================= 地面：荒原纸板拼块 ================= */
// 返回同一布局的两张：上色版与铅笔版
export function groundTextures(W, H, cols, rows, rocks) {
  const out = {};
  for (const mode of ['paint', 'sketch']) {
    const c = canvas(W, H), g = c.getContext('2d');
    const r = mulberry(4242);
    const cw = W / cols, ch = H / rows;
    if (mode === 'paint') {
      const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#e6d3ad'); gr.addColorStop(0.5, '#e9d9b8'); gr.addColorStop(1, '#ddc7a0');
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
      // 水彩晕块
      for (let i = 0; i < 70; i++) {
        const x = r() * W, y = r() * H, R = 40 + r() * 180;
        const w = g.createRadialGradient(x, y, 2, x, y, R);
        const pal = ['rgba(196,150,96,.18)', 'rgba(236,222,190,.3)', 'rgba(170,128,86,.14)', 'rgba(150,160,120,.10)'];
        w.addColorStop(0, pal[(r() * pal.length) | 0]); w.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = w; g.beginPath(); g.arc(x, y, R, 0, 6.29); g.fill();
      }
    } else {
      g.fillStyle = '#f3eee2'; g.fillRect(0, 0, W, H);
    }
    // 拼块缝：每块略微歪
    for (let i = 0; i <= cols; i++) for (let j = 0; j <= rows; j++) {
      const x = i * cw, y = j * ch;
      if (mode === 'paint') {
        g.strokeStyle = 'rgba(120,88,56,.38)'; g.lineWidth = 1.6;
        g.beginPath(); g.moveTo(x + (r() - 0.5) * 3, y); g.lineTo(x + (r() - 0.5) * 3, y + ch); g.stroke();
        g.beginPath(); g.moveTo(x, y + (r() - 0.5) * 3); g.lineTo(x + cw, y + (r() - 0.5) * 3); g.stroke();
        g.strokeStyle = 'rgba(255,248,230,.45)'; g.lineWidth = 1;
        g.beginPath(); g.moveTo(x + 2, y + 2); g.lineTo(x + cw - 2, y + 2); g.stroke();
      } else {
        pencil(g, [[x, y], [x, y + ch]], r, 1, 0.3); pencil(g, [[x, y], [x + cw, y]], r, 1, 0.3);
      }
    }
    // 裂纹
    for (let i = 0; i < 90; i++) {
      let x = r() * W, y = r() * H; const pts = [[x, y]];
      for (let k = 0; k < 5; k++) { x += (r() - 0.5) * 50; y += (r() - 0.5) * 50; pts.push([x, y]); }
      if (mode === 'paint') { g.strokeStyle = 'rgba(110,80,50,.32)'; g.lineWidth = 1.1; g.beginPath(); pts.forEach(([a, b], k) => (k ? g.lineTo(a, b) : g.moveTo(a, b))); g.stroke(); }
      else pencil(g, pts, r, 0.9, 0.35);
    }
    // 陨坑和台地
    for (const [px, py, pr, kind] of rocks) {
      const x = px * W, y = py * H, R = pr * W;
      if (kind === 'crater') {
        if (mode === 'paint') {
          const gg = g.createRadialGradient(x - R * 0.2, y - R * 0.2, R * 0.2, x, y, R);
          gg.addColorStop(0, 'rgba(150,108,70,.35)'); gg.addColorStop(0.75, 'rgba(180,140,96,.2)'); gg.addColorStop(1, 'rgba(255,245,220,.0)');
          g.fillStyle = gg; g.beginPath(); g.ellipse(x, y, R, R * 0.8, 0, 0, 6.29); g.fill();
          g.strokeStyle = 'rgba(100,70,44,.5)'; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y, R * 0.92, R * 0.74, 0, 3.4, 6.1); g.stroke();
          g.strokeStyle = 'rgba(255,246,226,.6)'; g.beginPath(); g.ellipse(x, y, R * 0.92, R * 0.74, 0, 0.2, 2.9); g.stroke();
        } else {
          const pts = []; for (let k = 0; k <= 24; k++) { const a = k / 24 * 6.29; pts.push([x + Math.cos(a) * R * 0.92, y + Math.sin(a) * R * 0.74]); }
          pencil(g, pts, r, 1.2, 0.5); hatch(g, x - R * 0.6, y - R * 0.5, R * 0.8, R * 0.6, r, 6, 0.18);
        }
      } else {
        // 台地：一块深色的高地纸片
        const pts = []; const n = 9;
        for (let k = 0; k < n; k++) { const a = k / n * 6.29, rr = R * (0.75 + r() * 0.35); pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.75]); }
        if (mode === 'paint') {
          g.fillStyle = 'rgba(160,112,70,.28)'; g.beginPath(); pts.forEach(([a, b], k) => (k ? g.lineTo(a, b) : g.moveTo(a, b))); g.closePath(); g.fill();
          g.strokeStyle = 'rgba(96,66,40,.55)'; g.lineWidth = 2; g.stroke();
        } else pencil(g, pts, r, 1.3, 0.5, true);
      }
    }
    // 小石子与草丛记号
    for (let i = 0; i < 380; i++) {
      const x = r() * W, y = r() * H;
      if (mode === 'paint') { g.fillStyle = `rgba(${110 + r() * 40},${80 + r() * 30},${50 + r() * 20},.35)`; g.beginPath(); g.ellipse(x, y, 2 + r() * 4, 1.5 + r() * 2.5, r() * 3, 0, 6.29); g.fill(); }
      else if (r() < 0.4) pencil(g, [[x, y], [x + 4, y - 3], [x + 8, y]], r, 0.8, 0.35);
    }
    grain(g, W, H, mode === 'paint' ? 0.08 : 0.05, mode === 'paint' ? 11 : 12);
    out[mode] = c;
  }
  return out;
}

/* ================= 建筑墙面 ================= */
// kind：hq / rax / fac / sup / tur / roof；三种模式同一构图
export function wallTexture(kind, mode, seed = 1) {
  const S = 256, c = canvas(S, S), g = c.getContext('2d'), r = mulberry(seed * 97 + kind.length);
  const pal = {
    hq: ['#c9a46a', '#2f4a7a'], rax: ['#b98a5a', '#8e2f24'], fac: ['#a89a84', '#3e3a36'], sup: ['#bfa36c', '#566a3a'], tur: ['#b49a72', '#2f4a7a'], roof: ['#8d7656', '#3a3a3a'],
  }[kind];
  const sketch = mode === 'sketch', glow = mode === 'glow';
  const fill = (col, isGlow = false) => (glow ? (isGlow ? col : '#000') : col);
  if (sketch) { g.fillStyle = '#f5f0e4'; g.fillRect(0, 0, S, S); }
  else { g.fillStyle = fill(pal[0]); g.fillRect(0, 0, S, S); }
  // 钢板分格
  const rows = kind === 'roof' ? 3 : 2, cols = 2;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const x = 6 + i * (S - 12) / cols, y = 6 + j * (S - 12) / rows, w = (S - 12) / cols - 6, h = (S - 12) / rows - 6;
    if (sketch) { pencil(g, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], r, 1.2, 0.5, true); if ((i + j) % 2) hatch(g, x, y, w, h, r, 9, 0.12); }
    else if (!glow) {
      const gg = g.createLinearGradient(x, y, x, y + h); gg.addColorStop(0, 'rgba(255,240,210,.18)'); gg.addColorStop(1, 'rgba(60,40,20,.16)');
      g.fillStyle = gg; g.fillRect(x, y, w, h);
      g.strokeStyle = 'rgba(60,40,24,.55)'; g.lineWidth = 2; g.strokeRect(x, y, w, h);
      g.fillStyle = 'rgba(50,35,20,.6)';
      for (const [a, b] of [[x + 6, y + 6], [x + w - 6, y + 6], [x + 6, y + h - 6], [x + w - 6, y + h - 6]]) { g.beginPath(); g.arc(a, b, 3, 0, 6.29); g.fill(); }
    }
  }
  if (kind !== 'roof') {
    // 警示条
    const by = S - 46;
    if (sketch) { pencil(g, [[0, by], [S, by]], r, 1.2, 0.5); pencil(g, [[0, by + 24], [S, by + 24]], r, 1.2, 0.5); for (let x = -24; x < S; x += 28) pencil(g, [[x, by + 24], [x + 24, by]], r, 1, 0.4); }
    else if (!glow) {
      g.fillStyle = '#e8b524'; g.fillRect(0, by, S, 24);
      g.fillStyle = '#26211c'; for (let x = -24; x < S; x += 28) { g.beginPath(); g.moveTo(x, by + 24); g.lineTo(x + 14, by + 24); g.lineTo(x + 28, by); g.lineTo(x + 14, by); g.fill(); }
    }
    // 窗或门
    if (kind === 'rax' || kind === 'fac') {
      const dw = 90, dh = 100, dx = S / 2 - dw / 2, dy = by - dh;
      if (sketch) { pencil(g, [[dx, dy + dh], [dx, dy], [dx + dw, dy], [dx + dw, dy + dh]], r, 1.4, 0.6); for (let k = 1; k < 5; k++) pencil(g, [[dx, dy + k * 20], [dx + dw, dy + k * 20]], r, 0.8, 0.3); }
      else { g.fillStyle = fill(pal[1]); g.fillRect(dx, dy, dw, dh); if (!glow) { g.strokeStyle = 'rgba(0,0,0,.35)'; for (let k = 1; k < 5; k++) { g.beginPath(); g.moveTo(dx, dy + k * 20); g.lineTo(dx + dw, dy + k * 20); g.stroke(); } } }
      const lx = S / 2, ly = dy - 18;
      if (!sketch) { g.fillStyle = fill('#ffd76a', true); g.beginPath(); g.arc(lx, ly, 7, 0, 6.29); g.fill(); }
    } else {
      for (let k = 0; k < 3; k++) {
        const wx = 26 + k * 74, wy = 70, ww = 52, wh = 34;
        if (sketch) pencil(g, [[wx, wy], [wx + ww, wy], [wx + ww, wy + wh], [wx, wy + wh]], r, 1.2, 0.55, true);
        else { g.fillStyle = fill(kind === 'sup' ? '#3a3020' : '#ffcf5a', kind !== 'sup'); g.fillRect(wx, wy, ww, wh); if (!glow) { g.strokeStyle = INK; g.lineWidth = 2.5; g.strokeRect(wx, wy, ww, wh); } }
      }
      if (kind === 'sup' && !glow) {
        g.fillStyle = sketch ? 'rgba(70,64,58,.6)' : '#f4ead0'; g.font = '900 54px "PingFang SC", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText('补给', S / 2, 150);
      }
    }
    // 色带（阵营色）
    if (!sketch && !glow) { g.fillStyle = pal[1]; g.fillRect(0, 0, S, 14); }
  } else if (!sketch) {
    // 屋顶：停机坪圆圈
    if (!glow) { g.strokeStyle = '#e8b524'; g.lineWidth = 8; g.beginPath(); g.arc(S / 2, S / 2, 70, 0, 6.29); g.stroke(); }
    g.fillStyle = fill('#7fd6ff', true); for (let k = 0; k < 8; k++) { const a = k / 8 * 6.29; g.beginPath(); g.arc(S / 2 + Math.cos(a) * 92, S / 2 + Math.sin(a) * 92, 5, 0, 6.29); g.fill(); }
  } else {
    const pts = []; for (let k = 0; k <= 30; k++) { const a = k / 30 * 6.29; pts.push([S / 2 + Math.cos(a) * 70, S / 2 + Math.sin(a) * 70]); }
    pencil(g, pts, r, 1.3, 0.5);
  }
  if (!glow) grain(g, S, S, sketch ? 0.05 : 0.1, seed);
  if (!sketch && !glow) { g.strokeStyle = 'rgba(40,28,18,.7)'; g.lineWidth = 6; g.strokeRect(0, 0, S, S); }
  return c;
}

// 虫巢花瓣：紫色叶脉
export function petalTexture(mode) {
  const W = 128, H = 256, c = canvas(W, H), g = c.getContext('2d'), r = mulberry(77);
  if (mode === 'sketch') {
    g.fillStyle = '#f5f0e4'; g.fillRect(0, 0, W, H);
    pencil(g, [[W / 2, H], [W / 2, 10]], r, 1.2, 0.5);
    for (let k = 0; k < 9; k++) { const y = 30 + k * 24; pencil(g, [[W / 2, y + 16], [W / 2 - 40, y]], r, 0.9, 0.35); pencil(g, [[W / 2, y + 16], [W / 2 + 40, y]], r, 0.9, 0.35); }
    return c;
  }
  const glow = mode === 'glow';
  if (glow) { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); }
  else {
    const gr = g.createLinearGradient(0, H, 0, 0); gr.addColorStop(0, '#3e1240'); gr.addColorStop(0.6, '#7a2c78'); gr.addColorStop(1, '#b4579a');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(30,6,30,.6)'; g.lineWidth = 3; g.beginPath(); g.moveTo(W / 2, H); g.lineTo(W / 2, 6); g.stroke();
    g.lineWidth = 1.6;
    for (let k = 0; k < 9; k++) { const y = 30 + k * 24; g.beginPath(); g.moveTo(W / 2, y + 16); g.quadraticCurveTo(W / 2 - 20, y + 4, W / 2 - 44, y); g.moveTo(W / 2, y + 16); g.quadraticCurveTo(W / 2 + 20, y + 4, W / 2 + 44, y); g.stroke(); }
  }
  for (let k = 0; k < 14; k++) { g.fillStyle = glow ? '#d8f06a' : '#e4f58a'; g.beginPath(); g.arc(14 + r() * (W - 28), 20 + r() * (H - 40), 2 + r() * 2.5, 0, 6.29); g.fill(); }
  if (!glow) grain(g, W, H, 0.1, 5);
  return c;
}

// 晶片矿：浅蓝折纸晶体
export function crystalTexture(mode) {
  const S = 128, c = canvas(S, S), g = c.getContext('2d'), r = mulberry(31);
  if (mode === 'sketch') { g.fillStyle = '#f5f0e4'; g.fillRect(0, 0, S, S); pencil(g, [[0, S], [S / 2, 0], [S, S]], r, 1.3, 0.5); hatch(g, 0, 0, S / 2, S, r, 8, 0.15); return c; }
  if (mode === 'glow') { g.fillStyle = '#000'; g.fillRect(0, 0, S, S); const gr = g.createLinearGradient(0, S, 0, 0); gr.addColorStop(0, '#000'); gr.addColorStop(1, '#4fb8ff'); g.fillStyle = gr; g.fillRect(0, 0, S, S); return c; }
  const gr = g.createLinearGradient(0, S, S, 0); gr.addColorStop(0, '#5aa6d8'); gr.addColorStop(0.5, '#9fd8f5'); gr.addColorStop(1, '#e6f7ff');
  g.fillStyle = gr; g.fillRect(0, 0, S, S);
  g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 2; for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(r() * S, S); g.lineTo(r() * S, 0); g.stroke(); }
  grain(g, S, S, 0.08, 3);
  return c;
}

/* ================= 纸板立牌单位 ================= */
// 画法：先画本体，再按轮廓外扩一圈白边（模切纸板）；另出一张自发光图
const ART = {
  // 工兵：方盒小机器人
  scv: { w: 1.25, h: 1.25, px: [128, 128], draw(g, P) {
    P('#2a2520'); g.fillRect(18, 96, 92, 22); for (let i = 0; i < 4; i++) { P('#5c544a'); g.beginPath(); g.arc(30 + i * 23, 107, 8, 0, 6.29); g.fill(); }
    P('#e3b232'); rrect(g, 24, 36, 80, 62, 10); g.fill(); O(g);
    P('#2f4a7a'); rrect(g, 36, 46, 56, 24, 6); g.fill(); O(g);
    P('#7ff0ff', true); g.fillRect(48, 54, 32, 8);
    P('#c98a1e'); g.fillRect(24, 80, 80, 6);
    P('#3a3a3a'); g.beginPath(); g.moveTo(104, 70); g.lineTo(122, 80); g.lineTo(114, 92); g.lineTo(104, 84); g.closePath(); g.fill(); O(g);
    g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.moveTo(64, 36); g.lineTo(64, 16); g.stroke(); P('#ff5a3a', true); g.beginPath(); g.arc(64, 14, 5, 0, 6.29); g.fill();
  } },
  // 步枪兵
  marine: { w: 1.25, h: 1.9, px: [128, 196], draw(g, P) {
    P('#2b3a5c'); g.fillRect(44, 128, 16, 52); g.fillRect(68, 128, 16, 52); O(g, 44, 128, 16, 52); O(g, 68, 128, 16, 52);
    P('#1f1a16'); rrect(g, 38, 172, 26, 14, 4); g.fill(); rrect(g, 66, 172, 26, 14, 4); g.fill();
    P('#c9a04a'); rrect(g, 34, 70, 60, 64, 12); g.fill(); O(g);
    P('#2f4a7a'); rrect(g, 20, 64, 30, 30, 10); g.fill(); O(g); rrect(g, 78, 64, 30, 30, 10); g.fill(); O(g);
    P('#2f4a7a'); g.beginPath(); g.arc(64, 46, 26, 0, 6.29); g.fill(); O(g);
    P('#7ff0ff', true); rrect(g, 46, 40, 36, 10, 4); g.fill();
    P('#3d3d3d'); g.fillRect(56, 98, 68, 12); O(g, 56, 98, 68, 12); g.fillRect(70, 108, 12, 14);
    P('#e3b232'); g.fillRect(34, 112, 60, 6);
  } },
  // 火焰兵
  firebat: { w: 1.45, h: 1.95, px: [148, 200], draw(g, P) {
    P('#5a5048'); rrect(g, 14, 64, 26, 70, 10); g.fill(); O(g); rrect(g, 30, 60, 26, 74, 10); g.fill(); O(g);
    P('#3a2a24'); g.fillRect(52, 132, 18, 50); g.fillRect(78, 132, 18, 50); O(g, 52, 132, 18, 50); O(g, 78, 132, 18, 50);
    P('#1f1a16'); rrect(g, 46, 176, 28, 14, 4); g.fill(); rrect(g, 74, 176, 28, 14, 4); g.fill();
    P('#c2482c'); rrect(g, 44, 68, 68, 70, 14); g.fill(); O(g);
    P('#8e2f24'); g.beginPath(); g.arc(78, 50, 26, 0, 6.29); g.fill(); O(g);
    P('#ffb347', true); rrect(g, 64, 44, 30, 10, 4); g.fill();
    P('#3d3d3d'); g.fillRect(90, 100, 40, 14); O(g, 90, 100, 40, 14);
    P('#ff8a2a', true); g.beginPath(); g.moveTo(130, 96); g.quadraticCurveTo(146, 107, 130, 118); g.quadraticCurveTo(138, 107, 130, 96); g.fill();
    P('#e3b232'); g.fillRect(44, 118, 68, 6);
  } },
  // 攻城坦克（侧面）
  tank: { w: 2.6, h: 1.55, px: [256, 152], draw(g, P) {
    P('#2a2520'); rrect(g, 20, 100, 210, 40, 20); g.fill(); O(g);
    for (let i = 0; i < 6; i++) { P('#6a6258'); g.beginPath(); g.arc(42 + i * 34, 120, 14, 0, 6.29); g.fill(); O(g); P('#2a2520'); g.beginPath(); g.arc(42 + i * 34, 120, 5, 0, 6.29); g.fill(); }
    P('#a89a6a'); g.beginPath(); g.moveTo(16, 102); g.lineTo(30, 70); g.lineTo(222, 70); g.lineTo(238, 102); g.closePath(); g.fill(); O(g);
    P('#e3b232'); g.fillRect(36, 84, 186, 8); P('#26211c'); for (let x = 40; x < 220; x += 18) g.fillRect(x, 84, 8, 8);
    P('#7d7452'); rrect(g, 70, 36, 96, 38, 8); g.fill(); O(g);
    P('#3d3d3d'); g.fillRect(160, 46, 92, 12); O(g, 160, 46, 92, 12); g.fillRect(240, 42, 12, 20);
    P('#7ff0ff', true); g.fillRect(84, 46, 24, 8);
    P('#2f4a7a'); g.fillRect(70, 36, 96, 6);
  } },
  // 爬虫：紫色甲虫
  crawler: { w: 1.6, h: 1.0, px: [176, 110], draw(g, P) {
    g.strokeStyle = INK; g.lineWidth = 5; g.lineCap = 'round';
    for (let i = 0; i < 3; i++) { const x = 52 + i * 30; g.beginPath(); g.moveTo(x, 68); g.lineTo(x - 14, 84); g.lineTo(x - 8, 104); g.stroke(); }
    P('#5a1e5e'); g.beginPath(); g.ellipse(86, 60, 60, 30, 0, 0, 6.29); g.fill(); O(g);
    P('#8a3a8a'); for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(60 + i * 26, 52, 18, 20, 0, 3.4, 6.0); g.fill(); }
    g.strokeStyle = INK; g.lineWidth = 2.4; for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(60 + i * 26, 52, 18, 20, 0, 3.4, 6.0); g.stroke(); }
    P('#3e1240'); g.beginPath(); g.ellipse(146, 64, 24, 20, 0, 0, 6.29); g.fill(); O(g);
    P('#e8d8c0'); g.beginPath(); g.moveTo(162, 70); g.lineTo(176, 62); g.lineTo(166, 80); g.closePath(); g.fill(); O(g);
    P('#e4f58a', true); g.beginPath(); g.arc(152, 58, 4.5, 0, 6.29); g.fill(); g.beginPath(); g.arc(140, 56, 3.5, 0, 6.29); g.fill();
    P('#c06ab0'); for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(40 + i * 20, 34); g.lineTo(46 + i * 20, 18); g.lineTo(52 + i * 20, 34); g.fill(); }
  } },
  // 喷刺虫：直立长身，带刺头冠
  spitter: { w: 1.35, h: 2.1, px: [140, 218], draw(g, P) {
    P('#4a1a4e'); g.beginPath(); g.moveTo(40, 210); g.quadraticCurveTo(20, 150, 60, 110); g.quadraticCurveTo(96, 80, 76, 40); g.lineTo(104, 44); g.quadraticCurveTo(124, 96, 84, 128); g.quadraticCurveTo(56, 156, 76, 210); g.closePath(); g.fill(); O(g);
    P('#d8b0c8'); g.beginPath(); g.moveTo(62, 206); g.quadraticCurveTo(46, 156, 74, 124); g.lineTo(80, 130); g.quadraticCurveTo(58, 160, 70, 206); g.fill();
    P('#7a2c78'); for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(66 + i * 9, 50); g.lineTo(52 + i * 14, 8 + (i % 2) * 8); g.lineTo(80 + i * 9, 46); g.fill(); O(g); }
    P('#2a0a2c'); g.beginPath(); g.ellipse(104, 54, 18, 12, 0.3, 0, 6.29); g.fill(); O(g);
    P('#e4f58a', true); g.beginPath(); g.arc(96, 44, 4, 0, 6.29); g.fill(); P('#9be35a', true); g.beginPath(); g.arc(116, 60, 4, 0, 6.29); g.fill();
  } },
  // 巨兽：大角甲虫
  behemoth: { w: 3.4, h: 2.5, px: [300, 220], draw(g, P) {
    g.strokeStyle = INK; g.lineWidth = 9; g.lineCap = 'round';
    for (let i = 0; i < 3; i++) { const x = 90 + i * 56; g.beginPath(); g.moveTo(x, 150); g.lineTo(x - 22, 180); g.lineTo(x - 10, 210); g.stroke(); }
    P('#4a1640'); g.beginPath(); g.ellipse(150, 124, 120, 62, 0, 0, 6.29); g.fill(); O(g);
    P('#7a2c6e'); for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(80 + i * 46, 108, 34, 40, 0, 3.3, 6.1); g.fill(); g.stroke(); }
    P('#2e0e2a'); g.beginPath(); g.ellipse(258, 130, 40, 34, 0, 0, 6.29); g.fill(); O(g);
    P('#f0e2c8'); for (const [y0, y1] of [[110, 20], [128, 60]]) { g.beginPath(); g.moveTo(262, y0); g.quadraticCurveTo(320, y0 - 30, 290, y1); g.quadraticCurveTo(300, y0 - 20, 248, y0 + 14); g.closePath(); g.fill(); O(g); }
    P('#ff7a3a', true); g.beginPath(); g.arc(272, 128, 6, 0, 6.29); g.fill(); g.beginPath(); g.arc(254, 124, 5, 0, 6.29); g.fill();
    P('#c06ab0'); for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(60 + i * 30, 74); g.lineTo(70 + i * 30, 44); g.lineTo(80 + i * 30, 74); g.fill(); }
  } },
};
function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
let OUT = true;
function O(g, x, y, w, h) { if (!OUT) return; g.strokeStyle = INK; g.lineWidth = 3; if (x !== undefined) g.strokeRect(x, y, w, h); else g.stroke(); }

export const UNIT_ART = ART;
export function standeeTextures(type) {
  const a = ART[type], [W, H] = a.px, pad = 10;
  const body = canvas(W + pad * 2, H + pad * 2), bg = body.getContext('2d'); bg.translate(pad, pad);
  OUT = true; a.draw(bg, (col) => { bg.fillStyle = col; });
  // 白边：把轮廓往外扩一圈
  const sil = canvas(body.width, body.height), sg = sil.getContext('2d');
  sg.drawImage(body, 0, 0); sg.globalCompositeOperation = 'source-in'; sg.fillStyle = '#fbf6ea'; sg.fillRect(0, 0, sil.width, sil.height);
  const paint = canvas(body.width, body.height), pg = paint.getContext('2d');
  for (let k = 0; k < 16; k++) { const ang = k / 16 * 6.29; pg.drawImage(sil, Math.cos(ang) * 6, Math.sin(ang) * 6); }
  pg.globalCompositeOperation = 'source-atop'; pg.strokeStyle = 'rgba(120,100,80,.5)';
  pg.globalCompositeOperation = 'source-over';
  pg.drawImage(body, 0, 0);
  pg.globalCompositeOperation = 'source-atop';
  const sh = pg.createLinearGradient(0, 0, 0, paint.height); sh.addColorStop(0, 'rgba(255,250,235,.16)'); sh.addColorStop(0.6, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(30,15,5,.2)');
  pg.fillStyle = sh; pg.fillRect(0, 0, paint.width, paint.height);
  grain(pg, paint.width, paint.height, 0.1, W);
  pg.globalCompositeOperation = 'source-over';
  // 自发光
  const glow = canvas(body.width, body.height), gg = glow.getContext('2d');
  gg.fillStyle = '#000'; gg.fillRect(0, 0, glow.width, glow.height); gg.translate(pad, pad);
  OUT = false; a.draw(gg, (col, isGlow) => { gg.fillStyle = isGlow ? col : '#000'; gg.strokeStyle = '#000'; }); OUT = true;
  const sx = (W + pad * 2) / W;
  return { paint, glow, w: a.w * sx, h: a.h * (H + pad * 2) / H };
}

// 圣殿墙面：白纸、金色回纹、青色灵光线
export function holyTexture(mode) {
  const S = 256, c = canvas(S, S), g = c.getContext('2d'), r = mulberry(91);
  const glow = mode === 'glow', sketch = mode === 'sketch';
  g.fillStyle = glow ? '#000' : sketch ? '#f5f0e4' : '#f1ebdc'; g.fillRect(0, 0, S, S);
  if (!glow && !sketch) { const gr = g.createLinearGradient(0, 0, 0, S); gr.addColorStop(0, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(150,130,100,.18)'); g.fillStyle = gr; g.fillRect(0, 0, S, S); }
  // 折痕
  for (const [a, b] of [[[0, 0], [S, S]], [[S, 0], [0, S]], [[S / 2, 0], [S / 2, S]]]) {
    if (sketch) pencil(g, [a, b], r, 1, 0.35); else if (!glow) { g.strokeStyle = 'rgba(120,100,70,.25)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); }
  }
  // 金色回纹边
  for (const y of [14, S - 26]) {
    if (sketch) { pencil(g, [[0, y], [S, y]], r, 1.2, 0.5); pencil(g, [[0, y + 12], [S, y + 12]], r, 1.2, 0.5); continue; }
    if (glow) continue;
    g.fillStyle = '#c99d45'; g.fillRect(0, y, S, 12);
    g.strokeStyle = '#7a5a20'; g.lineWidth = 2;
    for (let x = 4; x < S; x += 24) { g.beginPath(); g.moveTo(x, y + 10); g.lineTo(x, y + 3); g.lineTo(x + 14, y + 3); g.lineTo(x + 14, y + 8); g.lineTo(x + 6, y + 8); g.stroke(); }
  }
  // 青色灵光纹
  if (!sketch) {
    g.strokeStyle = glow ? '#5fe0ff' : 'rgba(60,190,230,.85)'; g.lineWidth = glow ? 5 : 3;
    g.beginPath(); g.moveTo(S / 2, 46); g.lineTo(S / 2 + 46, S / 2); g.lineTo(S / 2, S - 46); g.lineTo(S / 2 - 46, S / 2); g.closePath(); g.stroke();
    g.beginPath(); g.arc(S / 2, S / 2, 14, 0, 6.29); g.fillStyle = glow ? '#bff6ff' : '#7fe8ff'; g.fill();
  } else { pencil(g, [[S / 2, 46], [S / 2 + 46, S / 2], [S / 2, S - 46], [S / 2 - 46, S / 2]], r, 1.2, 0.5, true); }
  if (!glow) grain(g, S, S, sketch ? 0.05 : 0.07, 17);
  return c;
}
// 虫巢肉质：深紫底、血管、孢点
export function fleshTexture(mode) {
  const S = 256, c = canvas(S, S), g = c.getContext('2d'), r = mulberry(53);
  const glow = mode === 'glow', sketch = mode === 'sketch';
  if (sketch) { g.fillStyle = '#f5f0e4'; g.fillRect(0, 0, S, S); for (let i = 0; i < 12; i++) { let x = r() * S, y = r() * S; const pts = [[x, y]]; for (let k = 0; k < 4; k++) { x += (r() - 0.5) * 70; y += (r() - 0.5) * 70; pts.push([x, y]); } pencil(g, pts, r, 1, 0.4); } return c; }
  if (glow) { g.fillStyle = '#000'; g.fillRect(0, 0, S, S); }
  else {
    const gr = g.createRadialGradient(S * 0.4, S * 0.35, 10, S / 2, S / 2, S * 0.75); gr.addColorStop(0, '#9a4a92'); gr.addColorStop(1, '#3a1240');
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
    g.strokeStyle = 'rgba(30,6,30,.55)'; g.lineWidth = 3;
    for (let i = 0; i < 14; i++) { let x = r() * S, y = r() * S; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (r() - 0.5) * 60; y += (r() - 0.5) * 60; g.lineTo(x, y); } g.stroke(); }
  }
  for (let i = 0; i < 22; i++) { g.fillStyle = '#d4f070'; g.beginPath(); g.arc(r() * S, r() * S, 2 + r() * 3.5, 0, 6.29); g.fill(); }
  if (!glow) grain(g, S, S, 0.08, 23);
  return c;
}
