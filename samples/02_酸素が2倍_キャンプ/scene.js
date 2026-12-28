// お題：もし地球の酸素が2秒ごとに2倍になったら
// 流れ：夜のキャンプのたき火 → たき火が火の柱になる → 商店街で、火の壁から人が逃げる → 屋上から見る街じゅうの火 → 地球に火が広がって、火の玉になる
import { E, P, lerp, rnd } from 'cinema';
import { person, fire, car, building, tree } from 'moshimo';
export default function (K) {
  const T3 = K.THREE, PI = Math.PI;

  // ---------- 1・2番：夜のキャンプ（同じ場所を2場面で使う） ----------
  const a = K.stage([1, 2]);
  K.box(40, .04, 40, K.mat('matte', '#2c4a33'), a, [0, .02, 0], [0, 0, 0], .01);                 // 草の地面
  for (let i = 0; i < 8; i++) K.ball(.11, K.mat('matte', '#7a7f88'), a, [Math.cos(i * PI / 4) * .42, .1, Math.sin(i * PI / 4) * .42]);   // たき火の石
  for (let i = 0; i < 3; i++) K.tube(.055, .72, K.mat('matte', '#5a3a22'), a, [0, .09, 0], [PI / 2, 0, i * PI / 3 + .3]);                  // まき
  K.mesh(new T3.ConeGeometry(1.35, 1.7, 4), K.mat('matte', '#e8a23a'), a, [1.25, .85, -2.1], [0, PI / 4, 0]);                              // テント
  K.tube(.2, 1.2, K.mat('matte', '#6b4a2e'), a, [-2.3, .2, -2.9], [PI / 2, 0, 1.2]);                                                       // 丸太のいす
  const TR = [[-2.9, -2.6, 1.3], [.2, -3.4, 1.6], [3.6, -3.2, 1.2], [-1.4, -4.4, 1.4], [1.9, -4.8, 1.5], [-4.2, -4.0, 1.5]];
  TR.forEach(([x, z, s]) => tree(K, a, [x, 0, z], s));
  const FACE = 1.0, FX = Math.sin(FACE), FZ = Math.cos(FACE), HOME = [-.95, 0, -.22];             // 人は、たき火の方を向く
  const camper = person(K, a, HOME, FACE, { shirt: '#d94a3a', pants: '#3a4668' });
  const stick = new T3.Group(); camper.armR.add(stick);
  K.tube(.018, .75, K.mat('matte', '#8a6a44'), stick, [0, -.9, 0]); K.ball(.07, K.mat('matte', '#fff6e8'), stick, [0, -1.28, 0]);            // 枝とマシュマロ
  const camp = fire(K, a, [0, .1, 0], { w: 1.0, light: 4.5, n: 26 });
  const pillar = [0, 1.5, 3.0].map((y, i) => fire(K, a, [0, y, 0], { w: 1.25 - i * .15, seed: 20 + i, n: 14, solid: true }));     // 火の柱（3つ重ねる。1つを大きくすると白く飛ぶ。大きい火は solid にすると、夜でも火の色に見える）
  const ftree = TR.map(([x, z, s], i) => fire(K, a, [x, 1.5 * s, z], { w: 1.3 * s, seed: 30 + i, n: 14, solid: true }));
  const ftent = fire(K, a, [1.25, 1.2, -2.1], { w: 1.4, seed: 44, n: 14, solid: true });
  K.dust(a, { color: '#ffd9a0', n: 140, area: [8, 4, 8], rise: .3, size: .04 });
  K.on(1, t => {
    const puff = Math.sin(PI * P(t, 1.2, .5));                                                    // 1.2秒に、火が1回だけ「ボッ」とふくれる（この先の予告）
    camper.stand(); camper.position.set(...HOME); camper.rotation.y = FACE; stick.visible = true;
    camper.armR.rotation.x = -.8 + Math.sin(t * 5) * .05 - puff * .3; camper.armL.rotation.x = -.2;
    camper.head.rotation.x = .25 - puff * .35;
    camp.burn(t, .4 + Math.sin(t * 13) * .03 + puff * .16); pillar.forEach(f => f.burn(t, 0));
    ftree.forEach(f => f.burn(t, 0)); ftent.burn(t, 0);
  });
  K.on(2, t => {
    const u = E.out(P(t, .25, .5)), back = E.out(P(t, .3, 1.0));
    camp.burn(t, lerp(.45, 1.1, u)); pillar.forEach((f, i) => f.burn(t, E.out(P(t, .25 + i * .1, .4)) * (1.15 + Math.sin(t * 9 + i) * .08)));
    camper.position.set(HOME[0] - .55 * back, 0, HOME[2] + .25 * back); camper.rotation.y = Math.atan2(-camper.position.x, -camper.position.z);   // 丸太のない左手前へ下がる。顔は火の方
    if (t < .25) { camper.stand(); camper.armR.rotation.x = -.8; stick.visible = true; }
    else { camper.panic(t); camper.lean(.3 * (1 - P(t, 1.4, .8))); stick.visible = false; }
    camper.head.rotation.x = -.3 * u;
    ftree.forEach((f, i) => f.burn(t, E.out(P(t, .9 + i * .22, .6))));
    ftent.burn(t, E.out(P(t, 1.5, .5)));
  });
  K.shake(2, .25, 1.6); K.shake(2, 1.5, .6);

  // ---------- 3番：商店街。火の壁が後ろからせまって、人がこっちへ逃げる ----------
  const b = K.stage(3);
  K.box(10, .04, 80, K.mat('matte', '#3a3d46'), b, [0, .02, -24], [0, 0, 0], .01);
  for (let i = 0; i < 14; i++) K.box(.16, .01, 1.4, K.mat('matte', '#e9e4d2'), b, [0, .045, 6 - i * 3.2], [0, 0, 0], .004);
  const cols = ['#55607c', '#6e5a70', '#4e6a78', '#7c6256', '#526e62'], tops = [];
  for (let i = 0; i < 8; i++) for (const m of [-1, 1]) { const h = 5.5 + ((i * 5 + (m > 0 ? 2 : 0)) % 4) * 1.9, z = 6 - i * 4.7; building(K, b, [m * 7.3, 0, z], 4.4, h, 4.4, cols[(i + (m > 0 ? 3 : 0)) % 5], i * 2 + 20 + (m > 0)); tops.push([m * 6.2, h, z]); }
  for (let i = 0; i < 6; i++) for (const m of [-1, 1]) { K.tube(.05, 3.2, K.mat('metal', '#8a8f9a'), b, [m * 4.5, 1.6, 4 - i * 6]); K.ball(.16, K.mat('glow', '#ffe9b0', { power: 2.4 }), b, [m * 4.5, 3.25, 4 - i * 6]); }
  const WALL = t => -24 + t * 6;                                                                  // 火の壁の位置（奥から手前へ）
  const cars = [[3.1, -9, PI, '#d9342b'], [-3.1, -14, 0, '#2f7fd9'], [3.1, -20, PI, '#e8c23a']].map(([x, z, r, c]) => { const o = car(K, b, [x, 0, z], r, c); o.f = fire(K, b, [x, 1.0, z], { w: 1.7, seed: 50 - z, light: 24, solid: true }); o.at = (z + 24) / 6; return o; });
  const wall = [-4.2, -2.1, 0, 2.1, 4.2].map((x, i) => fire(K, b, [x, 0, -24], { w: 3.0, seed: 70 + i, n: 16, solid: true }));
  const ftop = tops.map(([x, y, z], i) => { const f = fire(K, b, [x, y - .2, z], { w: 2.3, seed: 90 + i, n: 12, solid: true }); f.at = (z + 24) / 6; return f; });
  const R = rnd(33), shirts = ['#3f7ad9', '#f2c14e', '#57b66b', '#ffffff', '#b06ad9', '#e8574a', '#f08a4b'];
  const crowd = Array.from({ length: 9 }, (_, i) => { const p = person(K, b, [0, 0, 0], 0, { shirt: shirts[i % 7], pants: i % 2 ? '#2a3350' : '#4a4038', s: .9 + R() * .18 }); p.k = [(i % 4 - 1.5) * 1.05 + (R() - .5) * .3 + .1, -2.0 - Math.floor(i / 4) * 2.5 - R() * 1.2, 2.8 + R() * .5, R() * 6, i % 3 === 1]; return p; });
  K.dust(b, { color: '#ffb066', n: 320, area: [12, 7, 26], rise: .5, size: .06, power: 2.2 });
  K.on(3, t => {
    crowd.forEach(p => { const [x, z0, v, ph, pan] = p.k; p.position.set(x + Math.sin(t * 2 + ph) * .1, 0, z0 + t * v); pan ? p.panic(t + ph) : p.run(t + ph); });
    wall.forEach((f, i) => { f.position.z = WALL(t) + Math.sin(i * 1.7) * .8; f.burn(t, 1.0 + .4 * P(t, 0, 2.8) + .12 * Math.sin(t * 4 + i)); });
    cars.forEach(o => o.f.burn(t, E.out(P(t, o.at, .35)) * 1.3));
    ftop.forEach((f, i) => f.burn(t, E.out(P(t, f.at, .6)) * (1.1 + .2 * Math.sin(t * 3 + i))));
  });
  K.shake(3, .67, 1.0); K.shake(3, 1.67, 1.2); K.shake(3, 2.5, .8);

  // ---------- 4番：ビルの屋上から。街じゅうに、奥から火が広がってくる ----------
  const c = K.stage(4), TOP = 12;
  const town = K.city(c, { deep: 30, power: 1.3, seed: 6 }); town.position.z = -3;
  K.box(6.4, TOP, 10, K.mat('matte', '#4b5263'), c, [0, TOP / 2, 3.5], [0, 0, 0], .04);              // 自分たちが立っているビル
  K.box(6.4, .35, .2, K.mat('matte', '#6a7183'), c, [0, TOP + .17, -1.4]); K.box(.2, .35, 10, K.mat('matte', '#6a7183'), c, [-3.1, TOP + .17, 3.5]); K.box(.2, .35, 10, K.mat('matte', '#6a7183'), c, [3.1, TOP + .17, 3.5]);
  const lamp4 = new T3.PointLight('#ffb070', 16, 12, 1.4); lamp4.position.set(1.6, TOP + 2.2, 2.6); c.add(lamp4);                 // 屋上の人を照らす明かり   // 屋上のふち
  K.tube(.5, 1.0, K.mat('metal', '#9aa3b0'), c, [-2.0, TOP + .5, .6]);
  K.box(1.6, 1.5, 1.4, K.mat('matte', '#7a8296'), c, [-1.6, TOP + .75, 3.0], [0, 0, 0], .04); K.box(.6, 1.0, .05, K.mat('gloss', '#2f6f8f'), c, [-1.6, TOP + .5, 2.28]);   // 階段の小屋とドア
  [[-.2, 1.8], [.6, 2.6]].forEach(([x, z]) => K.box(.7, .45, .5, K.mat('metal', '#aab2c0'), c, [x, TOP + .22, z], [0, 0, 0], .04));   // 室外機                           // 水のタンク
  const watch = [[.6, '#3f7ad9'], [1.65, '#f2c14e'], [2.65, '#e8574a']].map(([x, col], i) => { const p = person(K, c, [x, TOP, -.6], PI, { shirt: col, pants: '#2a3350' }); p.x0 = x; p.ph = i * 2.1; return p; });
  const R4 = rnd(12), fires4 = Array.from({ length: 46 }, (_, i) => { const x = (i % 2 ? 1 : -1) * (1.5 + R4() * 13), z = -5 - R4() * 42; const f = fire(K, c, [x, 1.5 + R4() * 6.5, z], { w: 2.2 + R4() * 2.2, seed: i + 120, n: 12, solid: true, light: i < 3 ? 40 : 0 }); f.at = (47 + z) / 42 * 1.7 + R4() * .25; return f; });
  K.dust(c, { color: '#ff9a4a', n: 420, area: [30, 20, 44], rise: .9, size: .1, power: 2.4 });
  K.on(4, t => {
    fires4.forEach((f, i) => f.burn(t, E.out(P(t, f.at, .6)) * (1 + .18 * Math.sin(t * 4 + i))));
    K.lightPower = 1 + t * .14;
    const turn = E.io(P(t, 1.0, .3)), go = P(t, 1.25, 1.2);
    watch.forEach((p, i) => {
      p.rotation.y = PI * (1 - turn); p.position.set(p.x0, TOP, -.6 + go * 1.1);
      if (t < 1.0) { p.stand(); if (i === 1) p.armR.rotation.x = -1.5 * E.out(P(t, .2, .4)); p.head.rotation.x = -.1; }
      else if (t < 1.25) p.stand(); else p.panic(t + p.ph);
    });
  });
  K.shake(4, 0, .7); K.shake(4, 1.0, 1.0);

  // ---------- 5番：地球。1か所から火が広がって、最後は火の玉になる ----------
  const d = K.stage(5), C5 = [0, 1.7, 0], RAD = 1.7, pl = K.planet(d, C5, RAD);
  const spin = new T3.Group(); spin.position.set(...C5); d.add(spin);
  const p0 = new T3.Vector3(.3, .25, .92).normalize(), R5 = rnd(17);
  const spots = Array.from({ length: 110 }, (_, i) => { const th = R5() * PI * 2, cz = R5() * 2 - 1, sz = Math.sqrt(1 - cz * cz), v = new T3.Vector3(sz * Math.cos(th), cz, sz * Math.sin(th)); const m = K.ball(.05 + R5() * .05, K.mat('glow', i % 3 ? '#ff6a1e' : '#ffc23a', { power: 2.6 }), spin, [v.x * RAD * 1.003, v.y * RAD * 1.003, v.z * RAD * 1.003]); m.at = .1 + v.angleTo(p0) / PI * 2.0; m.s0 = .7 + R5() * 1.1; return m; });
  const first = K.ball(.07, K.mat('glow', '#ffd23a', { power: 3 }), spin, [p0.x * RAD * 1.003, p0.y * RAD * 1.003, p0.z * RAD * 1.003]);
  const shell = new T3.Mesh(new T3.SphereGeometry(RAD * 1.02, 64, 48), new T3.MeshBasicMaterial({ color: new T3.Color('#ff6a14').multiplyScalar(1.5), transparent: true, opacity: 0, depthWrite: false })); spin.add(shell);
  const halo = new T3.Mesh(new T3.SphereGeometry(RAD * 1.1, 64, 48), new T3.MeshBasicMaterial({ color: '#ff5a14', transparent: true, opacity: 0, blending: T3.AdditiveBlending, depthWrite: false, side: T3.BackSide })); halo.position.set(...C5); d.add(halo);
  K.on(5, t => {
    pl.ball.rotation.y = .6 + t * .2; spin.rotation.y = t * .2;
    first.scale.setScalar(.8 + .5 * E.out(P(t, 0, .5)) + .15 * Math.sin(t * 9));
    spots.forEach((m, i) => { const u = E.out(P(t, m.at, .6)); m.scale.setScalar(Math.max(.001, u * m.s0 * (1 + .25 * Math.sin(t * 6 + i)) * (1 + t * .3))); });
    shell.material.opacity = lerp(0, .78, E.io(P(t, 1.85, 1.0)));
    halo.material.opacity = lerp(0, .6, E.soft(P(t, 1.0, 1.6))); halo.scale.setScalar(1 + .03 * Math.sin(t * 5) + .08 * P(t, 1.85, 1.2));
  });
  K.shake(5, 1.85, 1.0);
}
