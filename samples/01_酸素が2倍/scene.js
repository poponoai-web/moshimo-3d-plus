// お題：もし地球の酸素が2秒ごとに2倍になったら
// 流れ：ふだんの台所 → コンロの火がふくれる → 街で人が逃げる → 街じゅうが燃える → 地球が燃える
import { E, P, lerp, rnd } from 'cinema';
import { person, fire, car, building, tree } from 'moshimo';
export default function (K) {
  const T3 = K.THREE, PI = Math.PI;

  // ---------- 1・2番：台所（同じ部屋を2場面で使う） ----------
  const a = K.stage([1, 2]);
  K.box(10, 5.4, .2, K.mat('matte', '#f2dfc2'), a, [0, 2.7, -2.7]);                       // 奥の壁
  K.box(.2, 5.4, 8, K.mat('matte', '#ead3b2'), a, [-4.2, 2.7, 0]);                        // 左の壁
  K.box(10, .04, 8, K.mat('matte', '#c9955f'), a, [0, .02, 0], [0, 0, 0], .01);           // 床板
  K.panel(2.2, 1.7, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#7cc4ff'); g.addColorStop(1, '#dff3ff'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.fillRect(w * .485, 0, w * .03, h); x.fillRect(0, h * .48, w, h * .04); }, a, [1.6, 2.6, -2.58], [0, 0, 0], { power: 1.15 });
  K.box(2.4, .1, .1, K.mat('gloss', '#ffffff'), a, [1.6, 3.5, -2.56]); K.box(2.4, .1, .1, K.mat('gloss', '#ffffff'), a, [1.6, 1.7, -2.56]);
  K.box(1.1, 2.3, .9, K.mat('gloss', '#dfe6ee'), a, [-2.6, 1.15, -2.1], [0, 0, 0], .08);  // 冷蔵庫
  K.box(.06, .7, .06, K.mat('metal', '#9aa3b0'), a, [-2.15, 1.5, -1.62], [0, 0, 0], .02);
  K.box(2.2, .08, .5, K.mat('gloss', '#8a5a36'), a, [-.3, 2.9, -2.4], [0, 0, 0], .03);    // たな
  [['#e85d4a', -1.1], ['#4aa3e8', -.6], ['#f2c14e', -.1], ['#6cc27a', .45]].forEach(([c, x]) => K.tube(.13, .34, K.mat('gloss', c), a, [x, 3.11, -2.4]));
  K.box(3.0, .9, .9, K.mat('gloss', '#f7f4ee'), a, [0, .45, .5], [0, 0, 0], .05);         // 手前の台
  K.box(3.1, .07, 1.0, K.mat('gloss', '#3b3f4a'), a, [0, .93, .5], [0, 0, 0], .03);       // 天板
  K.box(.9, .03, .7, K.mat('gloss', '#15171c'), a, [.55, .975, .5], [0, 0, 0], .012);     // コンロ
  K.tube(.3, .09, K.mat('metal', '#5a606c'), a, [.55, 1.05, .5]);                         // フライパン
  K.box(.08, .05, .55, K.mat('rubber', '#1a1b20'), a, [.55, 1.06, 1.02], [0, 0, 0], .02);
  K.tube(.1, .3, K.mat('gloss', '#e85d4a'), a, [-.9, 1.12, .45]); K.tube(.08, .22, K.mat('gloss', '#f2c14e'), a, [-.6, 1.08, .6]);
  const cook = person(K, a, [.5, 0, -.62], 0, { shirt: '#f08a4b', pants: '#34436b' });
  const fl = fire(K, a, [.55, 1.1, .5], { w: .62, light: 7, solid: true, n: 30 });
  K.dust(a, { color: '#ffe9c4', n: 120 });
  K.on(1, t => { cook.stand(); cook.position.set(.5, 0, -.62); cook.armR.rotation.x = -.62 + Math.sin(t * 7) * .08; cook.armL.rotation.x = -.3; cook.head.rotation.x = .18; fl.burn(t, .3); });
  K.on(2, t => {
    const u = E.out(P(t, .3, .45)), back = E.out(P(t, .35, .9));
    fl.burn(t, lerp(.3, 2.9, u) + Math.sin(t * 9) * .12 * u);
    cook.position.set(.5 - back * .9, 0, -.62 - back * .85);
    if (t < .3) { cook.stand(); cook.armR.rotation.x = -.62; } else { cook.panic(t); cook.lean(.32 * (1 - P(t, 1.4, .8))); }
    cook.head.rotation.x = -.25 * u;
      });
  K.shake(2, .3, 1.6); K.shake(2, 1.5, .6);

  // ---------- 3番：街で、人が逃げる ----------
  const b = K.stage(3);
  K.box(9, .04, 60, K.mat('matte', '#3a3d46'), b, [0, .02, -18], [0, 0, 0], .01);         // 道
  for (let i = 0; i < 12; i++) K.box(.16, .01, 1.4, K.mat('matte', '#e9e4d2'), b, [0, .045, 4 - i * 3.2], [0, 0, 0], .004);
  const cols = ['#4a5878', '#6b5a6e', '#55667a', '#7a5f55', '#4e6b6a'];
  const tops = [];
  for (let i = 0; i < 7; i++) for (const m of [-1, 1]) { const h = 6 + ((i * 7 + (m > 0 ? 3 : 0)) % 5) * 1.6, x = m * 6.6, z = 3 - i * 4.4; building(K, b, [x, 0, z], 4, h, 4, cols[(i + (m > 0 ? 2 : 0)) % 5], i * 2 + (m > 0)); tops.push([x - m * 1.1, h, z]); }
  [-3.9, 3.9].forEach(x => [1, -5, -11].forEach(z => tree(K, b, [x, 0, z], 1.1)));
  const c1 = car(K, b, [2.3, 0, -6.5], -2.6, '#d9342b');
  const R = rnd(21), shirts = ['#3f7ad9', '#e8574a', '#f2c14e', '#57b66b', '#b06ad9', '#ffffff', '#f08a4b'];
  const crowd = Array.from({ length: 8 }, (_, i) => { const p = person(K, b, [0, 0, 0], 0, { shirt: shirts[i % 7], pants: i % 2 ? '#2a3350' : '#4a4038', s: .92 + R() * .16 }); p.k = [(i % 4 - 1.5) * 1.5 + (R() - .5) * .4, -2.2 - Math.floor(i / 4) * 2.6 - R() * 1.2, 2.9 + R() * .5, R() * 6, i % 3 === 0]; return p; });
  const fires3 = tops.slice(0, 10).map(([x, y, z], i) => fire(K, b, [x, y - .2, z], { w: 2.4, seed: i + 3 }));
  const fcar = fire(K, b, [2.3, 1.1, -6.5], { w: 1.6, seed: 40, light: 30 }), ftree = [fire(K, b, [-3.9, 2.4, -5], { w: 1.4, seed: 41 }), fire(K, b, [3.9, 2.4, -11], { w: 1.4, seed: 42 })];
  K.dust(b, { color: '#ffb066', n: 320, area: [12, 7, 26], rise: .5, size: .06, power: 2.2 });
  K.on(3, t => {
    crowd.forEach(p => { const [x, z0, v, ph, pan] = p.k; p.position.set(x + Math.sin(t * 2 + ph) * .12, 0, z0 + t * v); pan ? p.panic(t + ph) : p.run(t + ph); });
    fires3.forEach((f, i) => f.burn(t, E.out(P(t, i * .12, .8)) * (1.1 + .2 * Math.sin(t * 3 + i))));
    fcar.burn(t, E.out(P(t, .85, .4)) * 1.3); ftree.forEach((f, i) => f.burn(t, E.out(P(t, .4 + i * .8, .6))));
  });
  K.shake(3, .9, 1.2); K.shake(3, 1.8, .8);

  // ---------- 4番：街じゅうに、火が広がる ----------
  const c = K.stage(4); K.city(c, { deep: 26, power: 1.2 });
  const R4 = rnd(5), fires4 = Array.from({ length: 44 }, (_, i) => { const x = (i % 2 ? 1 : -1) * (2.4 + R4() * 5.5), z = -2 - R4() * 30; const f = fire(K, c, [x, 2.5 + R4() * 5.5, z], { w: 2 + R4() * 1.8, seed: i + 60, n: 14 }); f.at = R4() * 1.2 + (-z) * .03; return f; });
  K.dust(c, { color: '#ff9a4a', n: 420, area: [26, 12, 40], rise: .9, size: .09, power: 2.4 });
  K.on(4, t => { fires4.forEach((f, i) => f.burn(t, E.out(P(t, f.at - .5, .7)) * (1 + .18 * Math.sin(t * 4 + i)))); K.lightPower = 1 + t * .12; });
  K.shake(4, 0, .8); K.shake(4, 1.4, 1.0);

  // ---------- 5番：地球が燃える ----------
  const d = K.stage(5), pl = K.planet(d, [0, 1.7, 0], 1.7);
  const R5 = rnd(9), spots = Array.from({ length: 70 }, (_, i) => { const th = R5() * PI * 2, ph = Math.acos(R5() * 1.7 - .85), r = 1.705; const m = K.ball(.045 + R5() * .05, K.mat('glow', i % 3 ? '#ff6a1e' : '#ffc23a', { power: 2.6 }), pl.ball, [r * Math.sin(ph) * Math.cos(th), r * Math.cos(ph), r * Math.sin(ph) * Math.sin(th)]); m.at = R5() * 1.9; m.s0 = .7 + R5() * 1.1; return m; });
  const halo = new T3.Mesh(new T3.SphereGeometry(1.86, 64, 48), new T3.MeshBasicMaterial({ color: '#ff5a14', transparent: true, opacity: 0, blending: T3.AdditiveBlending, depthWrite: false, side: T3.BackSide })); halo.position.set(0, 1.7, 0); d.add(halo);
  K.on(5, (t, dur) => {
    pl.ball.rotation.y = .6 + t * .22;
    spots.forEach((m, i) => { const u = E.out(P(t, m.at * .75, .7)); m.scale.setScalar(Math.max(.001, u * m.s0 * (1 + .25 * Math.sin(t * 6 + i)) * (1 + t * .28))); });
    halo.material.opacity = lerp(0, .55, E.soft(P(t, 1.0, 2))); halo.scale.setScalar(1 + .03 * Math.sin(t * 5));
  });
  K.shake(5, .9, .7);
}
