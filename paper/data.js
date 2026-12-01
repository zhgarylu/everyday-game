// 纸上星海 · 三族数据与地图
// 数值单位：距离 = 棋盘格（整张地图 64 × 40），时间 = 秒
export const MW = 64, MD = 40, HX = MW / 2, HZ = MD / 2;
export const POP_MAX = 60;

// 每个单位：hp 血、sh 护盾、spd 速度、r 半径、range 射程、dmg 伤害、cd 出手间隔、splash 溅射半径、
// air 是否飞行、aa 能否打空中、ag 能否打地面、pop 人口、fx 出手特效
export const UNITS = {
  // —— 铁盒联邦：铆钉纸箱、工业黄与海军蓝 ——
  scv: { fac: 'box', name: '工兵', hp: 45, spd: 3.6, r: 0.45, cost: 50, time: 11, pop: 1, worker: 1, sight: 6, desc: '自动采晶片' },
  marine: { fac: 'box', name: '步枪兵', hp: 50, spd: 3.1, r: 0.45, cost: 50, time: 13, pop: 1, range: 5.5, dmg: 7, cd: 0.6, aa: 1, ag: 1, sight: 8, fx: 'rifle', desc: '便宜，能打空中' },
  firebat: { fac: 'box', name: '火焰兵', hp: 95, spd: 3.0, r: 0.5, cost: 75, time: 17, pop: 1, range: 2.6, dmg: 10, cd: 0.7, splash: 1.7, ag: 1, sight: 7, fx: 'flame', desc: '近身喷火，烧一片' },
  tank: { fac: 'box', name: '坦克', hp: 260, spd: 2.3, r: 0.95, cost: 150, time: 26, pop: 3, range: 11, dmg: 40, cd: 2.5, splash: 2.1, ag: 1, sight: 11, fx: 'shell', desc: '射程最远，炮弹溅射' },
  kite: { fac: 'box', name: '纸鸢战机', hp: 140, spd: 4.6, r: 0.8, cost: 125, time: 22, pop: 2, range: 6, dmg: 13, cd: 0.8, air: 1, aa: 1, ag: 1, sight: 9, fx: 'missile', desc: '飞行，双发导弹' },
  // —— 墨菌巢群：紫色水彩、骨刺、发光孢点 ——
  drone: { fac: 'swarm', name: '工虫', hp: 45, spd: 3.6, r: 0.45, cost: 50, time: 11, pop: 1, worker: 1, sight: 6, desc: '自动采晶片' },
  crawler: { fac: 'swarm', name: '爬虫', hp: 44, spd: 4.5, r: 0.45, cost: 35, time: 11, pop: 1, range: 1.0, dmg: 7.5, cd: 0.55, ag: 1, sight: 8, fx: 'bite', desc: '又快又便宜' },
  spitter: { fac: 'swarm', name: '喷刺虫', hp: 105, spd: 3.1, r: 0.5, cost: 75, time: 16, pop: 1, range: 5, dmg: 12, cd: 1.0, aa: 1, ag: 1, sight: 8, fx: 'spine', desc: '吐骨刺，能打空中' },
  flyer: { fac: 'swarm', name: '翼虫', hp: 120, spd: 5.0, r: 0.75, cost: 100, time: 20, pop: 2, range: 4.5, dmg: 11, cd: 0.9, air: 1, aa: 1, ag: 1, sight: 9, fx: 'acid', desc: '飞行，酸液弹' },
  behemoth: { fac: 'swarm', name: '巨角兽', hp: 860, spd: 2.6, r: 1.3, cost: 275, time: 34, pop: 4, range: 1.9, dmg: 32, cd: 1.2, splash: 1.9, ag: 1, sight: 8, fx: 'smash', desc: '皮糙肉厚，一角挑一片' },
  // —— 晶纸圣殿：白纸金边、青色灵光、能量护盾 ——
  probe: { fac: 'crystal', name: '工匠', hp: 25, sh: 25, spd: 3.8, r: 0.45, cost: 50, time: 11, pop: 1, worker: 1, sight: 6, desc: '自动采晶片' },
  blade: { fac: 'crystal', name: '刃卫', hp: 110, sh: 88, spd: 3.4, r: 0.55, cost: 100, time: 15, pop: 2, range: 1.2, dmg: 17.5, cd: 0.75, ag: 1, sight: 8, fx: 'slash', desc: '双灵刃，冲上去砍' },
  lancer: { fac: 'crystal', name: '光矛手', hp: 88, sh: 78, spd: 3.0, r: 0.5, cost: 110, time: 16, pop: 2, range: 7, dmg: 22, cd: 1.0, aa: 1, ag: 1, sight: 9, fx: 'lance', desc: '光矛远射，能打空中' },
  crane: { fac: 'crystal', name: '纸鹤母舰', hp: 350, sh: 200, spd: 2.2, r: 1.6, cost: 300, time: 40, pop: 6, range: 8.5, dmg: 9, cd: 1.3, shots: 6, air: 1, aa: 1, ag: 1, sight: 11, fx: 'cranes', desc: '飞行，放出一群小纸鹤' },
};

// 建筑：size 是纸箱尺寸（宽、深、高），r 是碰撞半径；hq 能采矿落点；pop 加人口；prod 能造的单位；
// req 前置建筑；def 防御塔；creep 铺菌毯半径；power 供能半径
export const BUILDS = {
  // 铁盒联邦
  hq: { fac: 'box', name: '指挥部', hp: 1500, cost: 400, time: 55, r: 3.0, hq: 1, pop: 10, sight: 10, prod: ['scv'], desc: '采矿落点，造工兵，人口 +10' },
  rax: { fac: 'box', name: '兵营', hp: 750, cost: 150, time: 22, r: 2.2, sight: 7, prod: ['marine', 'firebat'], desc: '训练步枪兵、火焰兵' },
  fac: { fac: 'box', name: '工厂', hp: 900, cost: 200, time: 32, r: 2.5, sight: 7, prod: ['tank'], req: 'rax', desc: '造坦克（要先有兵营）' },
  port: { fac: 'box', name: '机场', hp: 850, cost: 200, time: 30, r: 2.4, sight: 8, prod: ['kite'], req: 'fac', desc: '造纸鸢战机（要先有工厂）' },
  sup: { fac: 'box', name: '补给箱', hp: 380, cost: 100, time: 15, r: 1.6, pop: 8, sight: 5, desc: '人口 +8' },
  tur: { fac: 'box', name: '炮塔', hp: 450, cost: 100, time: 17, r: 1.3, sight: 9, def: 1, range: 7.5, dmg: 10, cd: 0.42, aa: 1, ag: 1, fx: 'rifle', desc: '自动打靠近的敌人，能打空中' },
  // 墨菌巢群：除主巢和菌瘤外，都要盖在菌毯上
  hive: { fac: 'swarm', name: '主巢', hp: 1700, cost: 350, time: 55, r: 3.2, hq: 1, pop: 10, sight: 10, prod: ['drone'], par: 2, creep: 12.5, desc: '采矿落点，孵工虫，人口 +10，铺菌毯' },
  pool: { fac: 'swarm', name: '孵化池', hp: 750, cost: 150, time: 20, r: 2.2, sight: 7, prod: ['crawler', 'spitter'], par: 2, creep: 4, desc: '孵爬虫、喷刺虫，能同时孵两只' },
  spire: { fac: 'swarm', name: '尖塔', hp: 800, cost: 200, time: 30, r: 2.0, sight: 8, prod: ['flyer'], par: 2, req: 'pool', creep: 4, desc: '孵翼虫（要先有孵化池）' },
  den: { fac: 'swarm', name: '巨兽窟', hp: 950, cost: 225, time: 34, r: 2.5, sight: 7, prod: ['behemoth'], req: 'pool', creep: 4, desc: '孵巨角兽（要先有孵化池）' },
  pod: { fac: 'swarm', name: '菌瘤', hp: 350, cost: 75, time: 12, r: 1.4, pop: 8, sight: 6, creep: 9.5, anywhere: 1, desc: '人口 +8，往外铺菌毯' },
  spine: { fac: 'swarm', name: '刺塔', hp: 480, cost: 100, time: 16, r: 1.3, sight: 9, def: 1, range: 7, dmg: 14, cd: 0.7, aa: 1, ag: 1, fx: 'spine', creep: 3, desc: '吐骨刺防守，能打空中' },
  // 晶纸圣殿：除圣核和晶塔外，都要在晶塔的供能圈里
  nexus: { fac: 'crystal', name: '圣核', hp: 1000, sh: 700, cost: 400, time: 55, r: 3.0, hq: 1, pop: 10, sight: 10, prod: ['probe'], power: 6, desc: '采矿落点，造工匠，人口 +10，自带供能' },
  pylon: { fac: 'crystal', name: '晶塔', hp: 300, sh: 200, cost: 100, time: 15, r: 1.3, pop: 8, sight: 7, power: 8, anywhere: 1, desc: '人口 +8，给周围建筑供能' },
  gate: { fac: 'crystal', name: '折门', hp: 600, sh: 400, cost: 150, time: 24, r: 2.2, sight: 7, prod: ['blade', 'lancer'], desc: '召来刃卫、光矛手' },
  stargate: { fac: 'crystal', name: '鹤坊', hp: 700, sh: 450, cost: 250, time: 36, r: 2.4, sight: 8, prod: ['crane'], req: 'gate', desc: '折出纸鹤母舰（要先有折门）' },
  cannon: { fac: 'crystal', name: '光炮', hp: 300, sh: 300, cost: 125, time: 18, r: 1.3, sight: 9, def: 1, range: 7, dmg: 16, cd: 0.9, aa: 1, ag: 1, fx: 'orb', desc: '青光弹防守，能打空中' },
};

export const FACTIONS = {
  box: { id: 'box', name: '铁盒联邦', short: '联邦', col: '#1f3a6e', acc: '#e3b232', worker: 'scv', hq: 'hq', supply: 'sup', defense: 'tur',
    builds: ['rax', 'fac', 'port', 'sup', 'tur'], ult: { name: '纸飞机轰炸', desc: '三架纸飞机沿线投弹', aim: 'line' },
    blurb: '铆钉纸箱造的工业军团。建筑随处能盖，步枪兵加坦克稳扎稳打，大招是一排纸飞机地毯轰炸。', mech: '随处可建' },
  swarm: { id: 'swarm', name: '墨菌巢群', short: '巢群', col: '#7a2c78', acc: '#c8e05a', worker: 'drone', hq: 'hive', supply: 'pod', defense: 'spine',
    builds: ['pool', 'spire', 'den', 'pod', 'spine'], ult: { name: '菌潮', desc: '在一点涌出一群爬虫，菌毯炸开', aim: 'point' },
    blurb: '水彩晕开的虫群。兵便宜、跑得快，在菌毯上更快；房子只能盖在菌毯上，靠菌瘤往外铺。', mech: '菌毯上才能盖房' },
  crystal: { id: 'crystal', name: '晶纸圣殿', short: '圣殿', col: '#2a8fb8', acc: '#d9b45a', worker: 'probe', hq: 'nexus', supply: 'pylon', defense: 'cannon',
    builds: ['gate', 'stargate', 'pylon', 'cannon'], ult: { name: '折纸风暴', desc: '一团纸刃风暴，持续切割', aim: 'point' },
    blurb: '白纸金边的灵能折纸。兵贵而精，人人带会回充的护盾；房子要在晶塔的供能圈里。', mech: '护盾会回充，晶塔供能' },
};

// 对称地图：左边是你，右边是电脑
const LEFT_PADS = [
  { x: -24, z: 0, hq: 1, main: 1 },
  { x: -18.5, z: -7.5 }, { x: -18.5, z: 7.5 }, { x: -13.5, z: -2.8 }, { x: -13.5, z: 3.2 }, { x: -24.5, z: -10.5 }, { x: -24.5, z: 10.5 },
  { x: -10, z: -12.5, hq: 1 }, { x: -4, z: -15 },
  { x: -10, z: 12.5, hq: 1 }, { x: -4, z: 15 },
  { x: -6, z: 0.3 },
];
export const PADS = [...LEFT_PADS.map((p) => ({ ...p, side: 0 })), ...LEFT_PADS.map((p) => ({ ...p, x: -p.x, z: -p.z, side: 1 }))];
const LEFT_FIELDS = [];
for (let i = 0; i < 8; i++) { const z = -6 + i * 1.72; LEFT_FIELDS.push({ x: -29.6 + Math.abs(z) * 0.14, z, f: 0, amt: 1000 }); }
for (let i = 0; i < 6; i++) { LEFT_FIELDS.push({ x: -14.5 + i * 1.75, z: -18 + Math.abs(i - 2.5) * 0.25, f: 1, amt: 1100 }); LEFT_FIELDS.push({ x: -14.5 + i * 1.75, z: 18 - Math.abs(i - 2.5) * 0.25, f: 2, amt: 1100 }); }
export const FIELDS = [...LEFT_FIELDS, ...LEFT_FIELDS.map((f) => ({ ...f, x: -f.x, z: -f.z, f: f.f + 3 }))];
export const ROCKS = [{ x: 0, z: -8, r: 2.2 }, { x: 0, z: 8.5, r: 1.9 }, { x: -1.5, z: 0.6, r: 1.1 }, { x: 6.5, z: -4, r: 1.2 }, { x: -6.5, z: 5, r: 1.2 }];
export const DIFF = [
  { name: '新兵', mine: 0.78, army: 1500, think: 1.0, start: 0 },
  { name: '老兵', mine: 1.0, army: 1200, think: 0.6, start: 50 },
  { name: '指挥官', mine: 1.25, army: 1000, think: 0.4, start: 150 },
];
