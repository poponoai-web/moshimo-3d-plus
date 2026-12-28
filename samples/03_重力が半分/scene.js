// お題：もし地球の重力が半分になったら
// 流れ：公園でバスケのドリブル → ジャンプしたらリングの上まで浮く → 街で人も車もはねる → 屋上から見ると街じゅうの車が浮く → 月が地球からはなれていく
import { E, P, lerp, rnd } from 'cinema';
import { person, car, building, tree } from 'moshimo';
export default function (K) {
  const T3 = K.THREE, PI = Math.PI;
  const legs = p => p.body.children.slice(-2);                       // 人の足2本（部品に取っ手が無いので、体の中の最後の2つを使う）
  // 宙に浮いた人の手足。walk・run は使わない（地面を歩く動きになる）
  const floaty = (p, t, ph = 0) => {
    p.stand(); const [l1, l2] = legs(p);
    p.armL.rotation.x = -2.5 + Math.sin(t * 7 + ph) * .6; p.armR.rotation.x = -2.5 + Math.cos(t * 6 + ph) * .6; p.armL.rotation.z = -.4; p.armR.rotation.z = .4;
    l1.rotation.x = Math.sin(t * 5 + ph) * .6; l2.rotation.x = -Math.sin(t * 5 + ph + 1) * .6;
    p.body.rotation.x = -.2 + Math.sin(t * 2.2 + ph) * .15; p.mouth.scale.set(1.2, 3.2, 1);
  };

  // ---------- 1・2番：公園のバスケのコート ----------
  const a = K.stage([1, 2]);
  K.box(34, .04, 34, K.mat('matte', '#d9825a'), a, [0, .02, 0], [0, 0, 0], .01);                       // コート
  K.box(.08, .012, 10, K.mat('matte', '#ffffff'), a, [2.9, .05, 0]); K.ring(1.3, .035, K.mat('matte', '#ffffff'), a, [.3, .05, .2], [PI / 2, 0, 0]);
  K.box(34, 1.1, .5, K.mat('matte', '#4f9f5f'), a, [0, .55, -3.4], [0, 0, 0], .1);                    // 生けがき
  [[-2.8, -4.6, 1.5], [.3, -5.0, 1.8], [3.4, -4.6, 1.4]].forEach(([x, z, s]) => tree(K, a, [x, 0, z], s));
  [[-3.5, 7.5, -9, 1.0], [-2.3, 7.8, -9, .7], [3.2, 8.6, -10, .9], [4.3, 8.3, -10, .6]].forEach(([x, y, z, r]) => K.ball(r, K.mat('matte', '#ffffff'), a, [x, y, z]));   // 雲
  K.box(1.4, .08, .45, K.mat('gloss', '#8a5a36'), a, [-1.9, .45, -2.5], [0, 0, 0], .03); [-2.45, -1.35].forEach(x => K.box(.08, .42, .4, K.mat('metal', '#6a6f7a'), a, [x, .22, -2.5]));   // ベンチ
  const bag = K.box(.42, .34, .24, K.mat('gloss', '#3f7ad9'), a, [-2.1, .67, -2.5], [0, 0, 0], .06), bottle = K.tube(.06, .26, K.mat('gloss', '#57b66b'), a, [-1.55, .63, -2.5]);
  K.tube(.08, 3.4, K.mat('metal', '#8a8f9a'), a, [2.75, 1.7, .2]); K.box(.6, .08, .08, K.mat('metal', '#8a8f9a'), a, [2.45, 3.35, .2]);        // ゴールの柱
  K.box(.06, 1.0, 1.5, K.mat('gloss', '#ffffff'), a, [2.15, 3.45, .2], [0, 0, 0], .02); K.box(.02, .45, .6, K.mat('matte', '#e8443a'), a, [2.11, 3.3, .2]);  // 板
  K.ring(.23, .022, K.mat('gloss', '#ff6a1e'), a, [1.86, 3.05, .2], [PI / 2, 0, 0]);                                                           // リング
  K.tube(.19, .4, K.mat('glass', '#ffffff', { opacity: .5 }), a, [1.86, 2.84, .2]);                                                            // ネット
  const HOME = [-.5, 0, .2], hero = person(K, a, HOME, PI / 2, { shirt: '#f2c14e', pants: '#2a3350' });
  const ball = K.ball(.13, K.mat('matte', '#e8762a'), a, [.05, .13, .53]);
  K.on(1, t => {
    const hi = Math.sin(PI * P(t, 1.2, .7));                                                          // 1.2秒から、ボールが1回だけ高くはねる（この先の予告）
    const by = t < 1.2 ? Math.abs(Math.sin(t * 7.854)) * .78 : hi * 1.75;
    hero.stand(); hero.position.set(...HOME); ball.position.set(.05, .13 + by, .53);
    hero.armL.rotation.x = -.45 - Math.min(by, .78) * .3; hero.head.rotation.x = .15 - hi * .6;
    bag.position.y = .67; bottle.position.y = .63; bag.rotation.z = 0;
  });
  K.on(2, t => {
    const up = E.out(P(t, .25, 1.0)), fy = 2.5 * up + .2 * Math.sin(Math.max(0, t - 1.25) * 2.2), fx = lerp(HOME[0], 1.05, E.out(P(t, .25, 1.4)));
    if (t < .25) { hero.stand(); hero.position.set(HOME[0], -.1 * P(t, 0, .25), HOME[2]); hero.armL.rotation.x = hero.armR.rotation.x = .5; }   // しゃがんで、ためる
    else { floaty(hero, t); hero.position.set(fx, fy, HOME[2]); }
    hero.head.rotation.x = -.2 * up;
    ball.position.set(.05 - t * .35, .13 + 3.3 * E.out(P(t, 0, 1.6)) + .15 * Math.sin(t * 2), .53);   // 文字の下で止まって、浮いたまま
    const r = E.io(P(t, .5, 2.0)); bag.position.y = .67 + r * 1.9; bag.rotation.z = r * 1.4; bottle.position.y = .63 + r * 2.6;
  });
  K.shake(2, .25, 1.2);

  // ---------- 3番：街。人も車も、大きくはねながら進む ----------
  const b = K.stage(3);
  K.box(10, .04, 80, K.mat('matte', '#3a3d46'), b, [0, .02, -24], [0, 0, 0], .01);
  for (let i = 0; i < 14; i++) K.box(.16, .01, 1.4, K.mat('matte', '#e9e4d2'), b, [0, .045, 6 - i * 3.2], [0, 0, 0], .004);
  const cols = ['#5a6a8c', '#7a6076', '#4e7280', '#86685a', '#5a7868'];
  for (let i = 0; i < 8; i++) for (const m of [-1, 1]) building(K, b, [m * 7.3, 0, 6 - i * 4.7], 4.4, 6 + ((i * 3 + (m > 0 ? 1 : 0)) % 4) * 1.8, 4.4, cols[(i + (m > 0 ? 2 : 0)) % 5], i * 2 + 40 + (m > 0));
  for (let i = 0; i < 6; i++) for (const m of [-1, 1]) { K.tube(.05, 3.2, K.mat('metal', '#8a8f9a'), b, [m * 4.5, 1.6, 4 - i * 6]); K.ball(.16, K.mat('glow', '#ffe9b0', { power: 2.4 }), b, [m * 4.5, 3.25, 4 - i * 6]); }
  const hop = (t, T, ph) => { const u = ((t / T + ph) % 1 + 1) % 1; return 4 * u * (1 - u); };          // 0〜1。上でゆっくり、下で速い（ふわっとしたジャンプ）
  const R = rnd(51), shirts = ['#3f7ad9', '#f2c14e', '#57b66b', '#ffffff', '#b06ad9', '#e8574a', '#f08a4b'];
  const crowd = Array.from({ length: 7 }, (_, i) => { const p = person(K, b, [0, 0, 0], 0, { shirt: shirts[i % 7], pants: i % 2 ? '#2a3350' : '#4a4038', s: .9 + R() * .18 }); p.k = [(i % 4 - 1.5) * .92 + (R() - .5) * .25 + .05, -2.0 - Math.floor(i / 4) * 2.6 - R() * 1.2, 2.5 + R() * .4, R(), .8 + R() * .6]; return p; });
  const cars3 = [[2.7, -8, '#d9342b', .0], [-2.7, -11, '#2f7fd9', .45], [2.7, -15, '#e8c23a', .7]].map(([x, z, c, ph]) => { const o = car(K, b, [x, 0, z], 0, c); o.k = [x, z, ph]; return o; });
  const junk = Array.from({ length: 14 }, (_, i) => { const x = (R() - .5) * 8, z = 2 - R() * 22, kind = i % 3; const m = kind === 0 ? K.mesh(new T3.ConeGeometry(.2, .5, 16), K.mat('gloss', '#ff7a1e'), b, [x, 0, z]) : kind === 1 ? K.box(.45, .4, .45, K.mat('matte', '#c9a36a'), b, [x, 0, z], [0, 0, 0], .03) : K.ball(.16, K.mat('gloss', ['#e8574a', '#3f7ad9', '#57b66b'][i % 3]), b, [x, 0, z]); m.k = [.3 + R() * .5, .5 + R() * 1.4, R() * 6]; return m; });
  K.on(3, t => {
    crowd.forEach(p => { const [x, z0, v, ph, top] = p.k, h = hop(t, 1.5, ph); p.position.set(x, h * top, z0 + t * v); floaty(p, t, ph * 6); p.body.rotation.x = .1; p.armL.rotation.x = p.armR.rotation.x = -.6 - h * 1.9 + Math.sin(t * 6 + ph * 6) * .3; });
    cars3.forEach(o => { const [x, z, ph] = o.k, T = 1.3, h = hop(t, T, ph), u = ((t / T + ph) % 1 + 1) % 1; o.position.set(x, h * 2.0, z + t * 3); o.rotation.x = Math.sin(u * PI * 2) * -.22; o.roll(t * 3); });
    junk.forEach(m => { const [y0, v, ph] = m.k; m.position.y = y0 + t * v; m.rotation.set(t * 1.3 + ph, t * .9, ph); });
  });
  K.shake(3, 1.3, 1.0);

  // ---------- 4番：ビルの屋上から。街じゅうの車が、空へ浮いていく ----------
  const c = K.stage(4), TOP = 12;
  const town = K.city(c, { deep: 30, power: 1.3, seed: 9 }); town.position.z = -3;
  K.box(6.4, TOP, 10, K.mat('matte', '#4b5263'), c, [0, TOP / 2, 3.5], [0, 0, 0], .04);
  K.box(6.4, .35, .2, K.mat('matte', '#6a7183'), c, [0, TOP + .17, -1.4]); K.box(.2, .35, 10, K.mat('matte', '#6a7183'), c, [-3.1, TOP + .17, 3.5]); K.box(.2, .35, 10, K.mat('matte', '#6a7183'), c, [3.1, TOP + .17, 3.5]);
  K.box(1.6, 1.5, 1.4, K.mat('matte', '#7a8296'), c, [-1.6, TOP + .75, 3.0], [0, 0, 0], .04); K.box(.6, 1.0, .05, K.mat('gloss', '#2f6f8f'), c, [-1.6, TOP + .5, 2.28]);
  const units = [[-.4, 1.4], [-1.6, .2], [-2.3, 1.3]].map(([x, z]) => K.box(.7, .45, .5, K.mat('metal', '#aab2c0'), c, [x, TOP + .22, z], [0, 0, 0], .04));
  const lamp4 = new T3.PointLight('#ffd0a0', 9, 16, 1.2); lamp4.position.set(1.6, TOP + 4.6, 2.4); c.add(lamp4);
  const watch = [[.6, '#3f7ad9'], [1.65, '#f2c14e'], [2.65, '#e8574a']].map(([x, col], i) => { const p = person(K, c, [x, TOP, -.6], PI, { shirt: col, pants: '#2a3350' }); p.x0 = x; p.ph = i * 2.1; return p; });
  const R4 = rnd(23), ccol = ['#d9342b', '#2f7fd9', '#e8c23a', '#f4f4f4', '#57b66b', '#f08a4b'];
  const fly = Array.from({ length: 30 }, (_, i) => { const x = (i % 2 ? 1 : -1) * (2.5 + R4() * 11), z = -8 - R4() * 30; const o = car(K, c, [x, .5, z], R4() * 6.3, ccol[i % 6]); o.scale.setScalar(1.15);
    o.traverse(m => { if (m.material && m.material.emissive && !m.material.transparent) { m.material.emissive = m.material.color.clone(); m.material.emissiveIntensity = .3; } });   // 夜でも車の色が見えるように、少しだけ自分で光らせる
    o.k = [x, z, 5 + R4() * 7.5, R4() * .5, R4() * 6, (R4() - .5) * 1.2]; return o; });
  K.dust(c, { color: '#cfe4ff', n: 300, area: [30, 20, 44], rise: .6, size: .08, power: 1.8 });
  K.on(4, t => {
    K.lightPower = 1.5;
    fly.forEach(o => { const [x, z, top, at, ph, sp] = o.k, u = E.io(P(t, at, 2.4)); o.position.set(x, .5 + u * top, z); o.rotation.set(Math.sin(t * .8 + ph) * .5 * u, ph + t * sp * u, Math.cos(t * .7 + ph) * .5 * u); });
    const turn = E.io(P(t, .8, .8)), up = E.io(P(t, .8, 1.9));
    watch.forEach((p, i) => { p.rotation.y = PI * (1 - turn); p.position.set(p.x0, TOP + up * (.8 + i * .3), -.6 + up * .5); if (t < .8) { p.stand(); if (i === 1) p.armR.rotation.x = -1.5 * E.out(P(t, .2, .4)); } else floaty(p, t, p.ph); });
    units.forEach((m, i) => { m.position.y = TOP + .22 + up * (.6 + i * .5); m.rotation.z = up * (i - 1) * .6; });
  });
  K.shake(4, 0, .6);

  // ---------- 5番：地球と月。月が、だんだんはなれて、飛んでいく ----------
  const d = K.stage(5), C5 = [0, 1.9, 0], pl = K.planet(d, C5, 1.5);
  const moon = new T3.Group(); d.add(moon); K.ball(.36, K.mat('matte', '#c4c7cf'), moon, [0, 0, 0]);
  [[.2, .16, .23, .09], [-.22, .05, .25, .07], [.02, -.22, .26, .08], [-.1, .25, .2, .06]].forEach(([x, y, z, r]) => K.ball(r, K.mat('matte', '#8f939c'), moon, [x, y, z]));   // クレーター
  const trail = Array.from({ length: 14 }, () => K.ball(.035, K.mat('glow', '#bcd4ff', { power: 1.6 }), d, [0, 0, 0]));                                                      // 月の通ったあと
  const orbit = t => { const ang = PI * .8 - t * 1.0, r = 1.6; return [C5[0] + Math.cos(ang) * r, C5[1] + Math.sin(ang) * .3, C5[2] + Math.sin(ang) * r]; };   // 左の手前から、地球の前を右へ回る（奥から始めると、月が暗くて見えない）
  const path = t => { const tt = Math.min(t, 1.5), o = orbit(tt), g = E.in(P(t, 1.5, 1.9)) * 3.0 + Math.max(0, t - 1.5) * .4; return [o[0] + g * .6, o[1] + g * .75, o[2] - g * .3]; };   // 1.5秒から、右上へまっすぐ飛んでいく（画面の中に残る速さで）
  K.on(5, t => {
    pl.ball.rotation.y = .6 + t * .2;
    moon.position.set(...path(t)); moon.rotation.y = t * .6;
    trail.forEach((m, i) => { const tt = t - (i + 1) * .07; m.visible = tt > 0; if (tt > 0) m.position.set(...path(tt)); m.scale.setScalar(1 - i / 16); });
  });
  K.shake(5, 1.85, .6);
}
