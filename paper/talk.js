// 纸上星海 · 指挥官台词与开局引导
// 三族各一位纸板指挥官：铁盒联邦·铆钉上校、墨菌巢群·孢后、晶纸圣殿·折光祭司
export const CMDR = {
  box: { name: '铆钉上校', lines: {
    start: ['开卷了，小子们！这页纸上全是晶片，先把兵营折起来。'],
    attacked: ['基地挨揍了！把旗插回去！', '有东西在啃咱们的纸箱！', '警报！后院起火了！'],
    sighted: { swarm: '紫乎乎的一大片……是巢群。别让菌毯铺到咱门口。', crystal: '亮闪闪的折纸，是圣殿那帮人。护盾会回充，别给他们喘气。', box: '对面也是铁盒？看谁的铆钉更硬！' },
    ult: ['纸飞机折好了，挑个人多的地方！'],
    enemyUlt: ['头顶有动静！散开！'],
    big: ['兵够多了，插旗，推过去！', '这么多人站着干嘛？进攻！'],
    losing: ['前线顶不住了，撤回来补兵！', '损失太大，先回防！'],
    built: '「{b}」折好了，干活！',
    expand: ['分矿开张，晶片管够！'],
    win: ['书页合上，收工！今晚加罐头。'],
    lose: ['……把我的纸板扶起来，再来一回。'],
  } },
  swarm: { name: '孢后', lines: {
    start: ['孩子们，醒醒。菌毯在哪，我们就在哪。'],
    attacked: ['有人踩到我的菌毯了……', '巢在流血。回来，孩子们。', '它们闯进来了。'],
    sighted: { box: '铁皮罐头……咬开就好。', crystal: '会发光的纸，嚼起来脆。', swarm: '另一个母巢？这一页只能有一个。' },
    ult: ['菌潮涨满了，选一处让它决堤。'],
    enemyUlt: ['天上掉下来的东西……躲开。'],
    big: ['虫群饿了。放出去吧。', '够了，去吃掉它们。'],
    losing: ['回来，回菌毯上。我们会再长出来。'],
    built: '「{b}」孵好了。',
    expand: ['新的巢，新的菌毯。'],
    win: ['这一页，归巢群了。'],
    lose: ['……孢子会再发芽的。'],
  } },
  crystal: { name: '折光祭司', lines: {
    start: ['光自折痕而来。先立晶塔，再开折门。'],
    attacked: ['圣殿受扰，护盾正在承压。', '有敌人越过了折痕。', '守住晶塔，它们是光的根。'],
    sighted: { box: '铆钉与铁皮，粗鄙，但坚固。', swarm: '墨污在蔓延……须以光净之。', crystal: '同源之光？那就比比谁折得更锐。' },
    ult: ['风暴已折成，指引它落下。'],
    enemyUlt: ['异象将至，注意避让。'],
    big: ['阵列齐备，向前推进。', '光已聚满，出征吧。'],
    losing: ['退守，护盾需要时间回充。'],
    built: '「{b}」已折成。',
    expand: ['新的圣核，新的光源。'],
    win: ['折痕抚平，此页归于光。'],
    lose: ['光会再折回来的。'],
  } },
};

// 开局引导：每步 { say, done(G), target(G) }，G 是游戏提供的小工具
export const GUIDE = {
  box: [
    { say: '第一步：点一个虚线圈，盖一座兵营。', done: (G) => G.count('rax') > 0, target: (G) => G.freePad('rax') },
    { say: '兵营折好后点它，训练步枪兵。', done: (G) => G.trained(['marine', 'firebat']) > 0, target: (G) => G.building('rax') },
    { say: '人口会不够用，再盖一个补给箱。', done: (G) => G.count('sup') > 0, target: (G) => G.freePad('sup') },
    { say: '攒到 6 个兵，按右下「进攻」或者拖着集结旗走。', done: (G) => G.attacked(), target: () => 'cAtk' },
  ],
  swarm: [
    { say: '主巢周围铺开了菌毯。点菌毯上的虚线圈，盖孵化池。', done: (G) => G.count('pool') > 0, target: (G) => G.freePad('pool') },
    { say: '孵化池好了就点它，孵爬虫和喷刺虫，能同时孵两只。', done: (G) => G.trained(['crawler', 'spitter']) > 0, target: (G) => G.building('pool') },
    { say: '盖个菌瘤：人口 +8，菌毯也会铺得更远。', done: (G) => G.count('pod') > 0, target: (G) => G.freePad('pod') },
    { say: '攒够一群就按右下「进攻」，或者拖着集结旗走。', done: (G) => G.attacked(), target: () => 'cAtk' },
  ],
  crystal: [
    { say: '先在虚线圈上立一座晶塔，它会亮出青色的供能圈。', done: (G) => G.count('pylon') > 0, target: (G) => G.freePad('pylon') },
    { say: '在青色圈里的建造位上开一座折门。', done: (G) => G.count('gate') > 0, target: (G) => G.freePad('gate') },
    { say: '点折门，召来刃卫和光矛手。', done: (G) => G.trained(['blade', 'lancer']) > 0, target: (G) => G.building('gate') },
    { say: '阵列够了就按右下「进攻」，或者拖着集结旗走。', done: (G) => G.attacked(), target: () => 'cAtk' },
  ],
};
