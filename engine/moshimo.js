// もしも系でよく使う物：人（歩く・走る・あわてる）、火、車、ビル、木
import * as THREE from 'three';
import { lerp, rnd, cl } from './kit.js';
const PI = Math.PI;

/* 人。足もとが原点・身長 約1.7。o = {shirt, pants, skin, hair, s(大きさ)}
   p.armL・p.armR・p.legL・p.legR…腕と足を1本ずつ動かす取っ手（rotation.x はマイナスが前）
   p.walk(t, 速さ)…その場で足と腕をふる（進むのは p.position を自分で動かす）
   p.run(t)…走る　p.panic(t)…両手を上げてあわてる　p.stand()…立つ　p.lean(角度)…のけぞる */
export function person(K, g, pos = [0, 0, 0], ry = 0, o = {}) {
  const p = new THREE.Group(), b = new THREE.Group(); p.add(b);
  const skin = K.mat('matte', o.skin || '#f0b48e'), shirt = K.mat('matte', o.shirt || '#3f7ad9'), pants = K.mat('matte', o.pants || '#2a3350'), hair = K.mat('matte', o.hair || '#3a2a22'), shoe = K.mat('matte', '#1c1d22');
  K.box(.5, .62, .28, shirt, b, [0, 1.12, 0], [0, 0, 0], .07);
  const head = new THREE.Group(); head.position.set(0, 1.56, 0); b.add(head);
  K.box(.34, .34, .32, skin, head, [0, 0, 0], [0, 0, 0], .08); K.box(.37, .16, .35, hair, head, [0, .12, -.01], [0, 0, 0], .06);
  for (const x of [-.08, .08]) K.box(.045, .06, .02, K.mat('matte', '#1b1b1f'), head, [x, -.01, .165], [0, 0, 0], .01);
  const mouth = K.box(.1, .03, .02, K.mat('matte', '#7a2f2a'), head, [0, -.1, .165], [0, 0, 0], .008);
  const limb = (x, y, len, w, m, foot) => { const h = new THREE.Group(); h.position.set(x, y, 0); b.add(h); K.box(w, len, w, m, h, [0, -len / 2, 0], [0, 0, 0], .05); if (foot) K.box(w + .02, .1, w + .12, shoe, h, [0, -len - .03, .05], [0, 0, 0], .03); else K.box(w - .01, .12, w - .01, skin, h, [0, -len - .04, 0], [0, 0, 0], .04); return h; };
  const aL = limb(-.33, 1.4, .52, .15, shirt), aR = limb(.33, 1.4, .52, .15, shirt), lL = limb(-.13, .82, .7, .19, pants, 1), lR = limb(.13, .82, .7, .19, pants, 1);
  p.position.set(...pos); p.rotation.y = ry; p.scale.setScalar(o.s || 1); (g || K.scene).add(p);
  const set = (sw, arm, bob, up = 0) => { lL.rotation.x = sw; lR.rotation.x = -sw; aL.rotation.x = up ? -2.7 + arm * .4 : -arm; aR.rotation.x = up ? -2.7 - arm * .4 : arm; aL.rotation.z = up ? -.35 : 0; aR.rotation.z = up ? .35 : 0; b.position.y = bob; };
  p.stand = () => { set(0, 0, 0); b.rotation.x = 0; mouth.scale.set(1, 1, 1); };
  p.walk = (t, sp = 1) => { const a = Math.sin(t * 6.5 * sp); set(a * .55, a * .5, Math.abs(Math.cos(t * 6.5 * sp)) * .04); b.rotation.x = .04; };
  p.run = (t, sp = 1) => { const a = Math.sin(t * 11 * sp); set(a * 1.0, a * 1.1, Math.abs(Math.cos(t * 11 * sp)) * .1); b.rotation.x = .22; mouth.scale.set(1, 2.6, 1); };
  p.panic = (t, sp = 1) => { const a = Math.sin(t * 11 * sp); set(a * .9, Math.sin(t * 17) * .5, Math.abs(Math.cos(t * 11 * sp)) * .09, 1); b.rotation.x = .12; mouth.scale.set(1.2, 3.2, 1); };
  p.lean = a => { b.rotation.x = -a; };
  p.head = head; p.body = b; p.armL = aL; p.armR = aR; p.legL = lL; p.legR = lR; p.mouth = mouth;
  return p;
}

/* 火。足もとが原点。f.burn(t, 大きさ0〜)…毎コマ呼ぶ。0で消える。o = {w(横幅), n(炎の粒の数), light(まわりを照らす強さ), solid(明るい部屋で使う時は true。白い背景でも見える)} */
export function fire(K, g, pos = [0, 0, 0], o = {}) {
  const f = new THREE.Group(), R = rnd(o.seed || 11), n = o.n || 22, w = o.w || 1, it = [], geo = new THREE.SphereGeometry(.5, 14, 10);
  const c0 = new THREE.Color(o.solid ? '#ffd83a' : '#fff3b0'), c1 = new THREE.Color(o.solid ? '#ff8a12' : '#ffae22'), c2 = new THREE.Color(o.solid ? '#e2300a' : '#ff3d0c'), pw = o.power || (o.solid ? 1.0 : .82);
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: o.solid ? THREE.NormalBlending : THREE.AdditiveBlending }));
    f.add(m); it.push([m, R() * 6.3, .35 + R() * .65, R(), .75 + R() * .7, R() * 6.3]);
  }
  if (o.light) { f.lamp = new THREE.PointLight('#ff8a2a', 0, 14 * w, 1.6); f.lamp.position.y = .8 * w; f.add(f.lamp); }
  f.position.set(...pos); (g || K.scene).add(f);
  f.burn = (t, k = 1) => {
    f.visible = k > .01; if (f.lamp) f.lamp.intensity = o.light * k * (1 + .15 * Math.sin(t * 23));
    it.forEach(([m, ang, rad, ph, sp, q]) => {
      const u = (t * sp * .9 + ph) % 1, r = rad * w * .42 * k * (1 - u * .75), s = w * k * (.62 - u * .5) * (1 + .12 * Math.sin(t * 15 + q));
      m.position.set(Math.cos(ang + u * 2) * r + Math.sin(t * 5 + q) * .04 * w * k, u * u * 2.3 * w * k + .12 * w * k, Math.sin(ang + u * 2) * r);
      m.scale.set(Math.max(.001, s), Math.max(.001, s * 1.7), Math.max(.001, s));
      const c = u < .35 ? c0.clone().lerp(c1, u / .35) : c1.clone().lerp(c2, (u - .35) / .65); m.material.color.copy(c).multiplyScalar(pw * (1 - u * (o.solid ? .15 : .55))); m.material.opacity = (o.solid ? .96 : .7) * (1 - u * u * (o.solid ? .6 : 1));
    });
  };
  f.burn(0, 0); return f;
}

/* 車。前が +z。長さ 約3.6 */
export function car(K, g, pos = [0, 0, 0], ry = 0, color = '#d9342b') {
  const c = new THREE.Group(), body = K.mat('gloss', color), dark = K.mat('gloss', '#101218'), tire = K.mat('rubber', '#15161a');
  K.box(1.6, .5, 3.6, body, c, [0, .55, 0], [0, 0, 0], .16); K.box(1.42, .5, 1.9, body, c, [0, 1.0, -.15], [0, 0, 0], .2); K.box(1.44, .34, 1.6, dark, c, [0, 1.02, -.15], [0, 0, 0], .1);
  c.wheels = [[-.8, 1.15], [.8, 1.15], [-.8, -1.15], [.8, -1.15]].map(([x, z]) => K.tube(.33, .24, tire, c, [x, .33, z], [0, 0, PI / 2]));
  for (const x of [-.55, .55]) { K.box(.3, .12, .04, K.mat('glow', '#fff3c4', { power: 2.6 }), c, [x, .6, 1.81], [0, 0, 0], .03); K.box(.3, .1, .04, K.mat('glow', '#ff2a2a', { power: 1.8 }), c, [x, .62, -1.81], [0, 0, 0], .03); }
  c.position.set(...pos); c.rotation.y = ry; (g || K.scene).add(c); c.roll = d => c.wheels.forEach(w => w.rotation.x = d / .33); return c;
}

/* ビル。足もとが原点。窓の明かりつき */
export function building(K, g, pos, w = 3, h = 8, d = 3, color = '#39445e', seed = 1) {
  const R = rnd(seed), b = new THREE.Group(); K.box(w, h, d, K.mat('matte', color), b, [0, h / 2, 0], [0, 0, 0], .04);
  const draw = (x, W, H) => { x.fillStyle = color; x.fillRect(0, 0, W, H); const cx = Math.max(2, Math.round(w / .9)), cy = Math.max(2, Math.round(h / 1.1)), gw = W / cx, gh = H / cy; for (let i = 0; i < cx; i++) for (let j = 0; j < cy; j++) { x.fillStyle = R() > .45 ? '#ffd98a' : '#1a2233'; x.fillRect(i * gw + gw * .2, j * gh + gh * .22, gw * .6, gh * .5); } };
  K.panel(w * .96, h * .97, draw, b, [0, h / 2, d / 2 + .012], [0, 0, 0], { power: 1.25 }); K.panel(d * .96, h * .97, draw, b, [w / 2 + .012, h / 2, 0], [0, PI / 2, 0], { power: 1.1 }); K.panel(d * .96, h * .97, draw, b, [-w / 2 - .012, h / 2, 0], [0, -PI / 2, 0], { power: 1.1 });
  b.position.set(...pos); (g || K.scene).add(b); b.h = h; return b;
}

/* 木 */
export function tree(K, g, pos, s = 1) {
  const t = new THREE.Group(); K.tube(.14, 1.2, K.mat('matte', '#6b4a2e'), t, [0, .6, 0]); K.ball(.75, K.mat('matte', '#3f8f4a'), t, [0, 1.75, 0]); K.ball(.5, K.mat('matte', '#4fa65a'), t, [.3, 2.25, .1]);
  t.position.set(...pos); t.scale.setScalar(s); (g || K.scene).add(t); return t;
}
export { lerp, rnd, cl };
