/* Namcity Games: ko'cha -> zal maketi -> xona ichi.
   Haqiqiy zalga moslash uchun: BRANCH, ROOMS va buildHall() ni o'zgartiring. */
{
const $ = s => document.querySelector(s), stage = $('#stage'), T = window.THREE;
const BRANCH = [{tel: '+998 99 691 91 91', color: 0xff1a26}, {tel: '+998 99 976 60 61', color: 0x1677ff}];
// Nomlar va narxlar lang.js da. eye/look: xona ichidagi kamera; mark: maketdagi yorliq nuqtasi
const ROOMS = [
  {k: 'vip', p: 'vip', mark: [-5, 2.6, -2.4], eye: [.7, 1.75, 2.1], look: [-6, .95, -3.4]},
  {k: 'kabina', p: 'kabina', mark: [5.8, 2.6, 3.2], eye: [5.35, 1.75, 5.6], look: [2.3, 1, 1.6]},
  {k: 'bar', mark: [-7.6, 2.4, 4], eye: [-3.4, 1.7, 1.2], look: [-8.4, 1.15, 4.6]},
];
const info = r => r.p ? `${NGL.price[r.p]} ${tr('sum')}. ${tr((r.k === 'online' ? r.k : r.p) + 'T')}` : tr(r.k + 'T');
const NODES = window.TOUR;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const el = (t, p = {}) => Object.assign(document.createElement(t), p);

function start() {
const cv = $('#gl');
const R = new T.WebGLRenderer({canvas: cv, antialias: true, powerPreference: 'high-performance'});
R.outputEncoding = T.sRGBEncoding; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.15;
R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.shadowMap.autoUpdate = false; // soya faqat o'zgarganda hisoblanadi
const scene = new T.Scene(), cam = new T.PerspectiveCamera(40, 1, .1, 600);
const BG = new T.Color(0x080a16); scene.background = BG; scene.fog = new T.Fog(BG, 60, 260);

/* ---------- yordamchilar ---------- */
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const canvasTex = (w, h, draw) => { const c = el('canvas', {width: w, height: h}); draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const std = (color, o = {}) => new T.MeshStandardMaterial({color, roughness: .6, metalness: .1, fog: false, envMapIntensity: .6, ...o});
const glow = (color, k = 1) => new T.MeshBasicMaterial({color: new T.Color(color).multiplyScalar(k), fog: false, toneMapped: false});
const BOX = new T.BoxGeometry(1, 1, 1).toNonIndexed(), CYL = new T.CylinderGeometry(.5, .5, 1, 14).toNonIndexed(), PLN = new T.PlaneGeometry(1, 1).toNonIndexed();
const RB = {}; // burchagi yumaloq quti
const rbox = (w, h, d, r = .05) => RB[[w, h, d, r]] ||= (() => { const s = new T.Shape(), x = w / 2 - r, y = h / 2 - r;
  s.absarc(x, y, r * .6, 0, 1.571); s.absarc(-x, y, r * .6, 1.571, 3.142); s.absarc(-x, -y, r * .6, 3.142, 4.713); s.absarc(x, -y, r * .6, 4.713, 6.284);
  return new T.ExtrudeGeometry(s, {depth: d - r * .8, bevelSize: r * .4, bevelThickness: r * .4, bevelSegments: 2, curveSegments: 3}).translate(0, 0, -(d - r * .8) / 2); })();
const mat4 = (x, y, z, sx = 1, sy = 1, sz = 1, ry = 0, rx = 0, rz = 0) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')), new T.Vector3(sx, sy, sz));
// Bir materialdagi barcha bo'laklarni bitta mesh qiladi: telefonda ham yengil ishlaydi
class Kit {
  constructor() { this.m = new Map(); this.base = new T.Matrix4(); }
  add(mat, geo, m) { const g = (geo.index ? geo.toNonIndexed() : geo.clone()).applyMatrix4(new T.Matrix4().multiplyMatrices(this.base, m));
    this.m.has(mat) ? this.m.get(mat).push(g) : this.m.set(mat, [g]); }
  box(mat, x, y, z, w, h, d, ry, rx, rz) { this.add(mat, BOX, mat4(x, y, z, w, h, d, ry, rx, rz)); }
  build(shadow = true) { const out = new T.Group();
    for (const [mat, gs] of this.m) { const g = new T.BufferGeometry();
      for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2]]) { const a = new Float32Array(gs.reduce((s, q) => s + q.attributes[k].array.length, 0)); let o = 0;
        for (const q of gs) { a.set(q.attributes[k].array, o); o += q.attributes[k].array.length; } g.setAttribute(k, new T.BufferAttribute(a, n)); }
      const mesh = new T.Mesh(g, mat); mesh.castShadow = shadow && !mat.transparent && mat.type !== 'MeshBasicMaterial'; mesh.receiveShadow = shadow; out.add(mesh); }
    return out; }
}

/* ---------- teksturalar ---------- */
const softTex = canvasTex(128, 128, (c, w) => { const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); g.addColorStop(0, '#fff'); g.addColorStop(.35, '#777'); g.addColorStop(1, '#000'); c.fillStyle = g; c.fillRect(0, 0, w, w); });
const fallTex = canvasTex(4, 64, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#ddd'); g.addColorStop(.3, '#555'); g.addColorStop(1, '#000'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
const light = (color, map, o = .5) => new T.MeshBasicMaterial({color, map, transparent: true, opacity: o, blending: T.AdditiveBlending, depthWrite: false, fog: false, side: T.DoubleSide});
// Monitor tasvirlari: o'ylab topilgan o'yin sahnalari
const SKY = [['#f7a04b', '#7a2b3f', '#2b1a2d'], ['#8fd0ff', '#2d62a8', '#1b3550'], ['#b48cff', '#3b2a86', '#141233'], ['#8ff0d0', '#1e7a7d', '#0d2c38']];
const screens = SKY.map((p, i) => new T.MeshBasicMaterial({fog: false, toneMapped: false, map: canvasTex(256, 144, (c, w, h) => {
  const g = c.createLinearGradient(0, 0, 0, h * .7); g.addColorStop(0, p[1]); g.addColorStop(1, p[0]); c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.fillStyle = p[1]; for (let x = -10, k; x < w; x += k) { k = 18 + rnd() * 34; c.fillRect(x, h * (.28 + rnd() * .3), k, h); }
  c.fillStyle = p[2]; c.beginPath(); c.moveTo(0, h * .78); c.lineTo(w * .4, h * .6); c.lineTo(w * .62, h * .6); c.lineTo(w, h * .8); c.lineTo(w, h); c.lineTo(0, h); c.fill();
  c.fillStyle = '#11131c'; c.beginPath(); c.moveTo(w * .58, h); c.lineTo(w * .66, h * .7); c.lineTo(w * .72, h * .7); c.lineTo(w * .86, h); c.fill();
  c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.moveTo(w / 2 - 8, h / 2); c.lineTo(w / 2 - 3, h / 2); c.moveTo(w / 2 + 3, h / 2); c.lineTo(w / 2 + 8, h / 2); c.moveTo(w / 2, h / 2 - 8); c.lineTo(w / 2, h / 2 - 3); c.moveTo(w / 2, h / 2 + 3); c.lineTo(w / 2, h / 2 + 8); c.stroke();
  c.fillStyle = '#fffc'; c.fillRect(10, h - 16, 50 + i * 6, 6); c.fillRect(w - 46, h - 16, 34, 6); c.fillStyle = '#0007'; c.fillRect(8, 8, 36, 36); c.fillStyle = '#7dff9a'; c.fillRect(22 + i * 3, 24, 5, 5); })}));
const winTex = (cols, rows, lit, warm) => { const draw = e => (c, w, h) => { c.fillStyle = e ? '#000' : '#232739'; c.fillRect(0, 0, w, h); const cw = w / cols, ch = h / rows; seed = 91 + cols;
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { const on = rnd() < lit, v = rnd();
      c.fillStyle = on ? (v < warm ? ['#ffce85', '#ffb45e', '#ffe2b0'][v * 30 % 3 | 0] : '#a9c9ff') : e ? '#03040a' : '#10131f'; c.globalAlpha = on && e ? .45 + rnd() * .55 : 1;
      c.fillRect(x * cw + cw * .18, y * ch + ch * .2, cw * .64, ch * .58); c.globalAlpha = 1; } };
  return [0, 1].map(e => { const t = canvasTex(512, 512, draw(e)); t.wrapS = t.wrapT = T.RepeatWrapping; return t; }); };

/* ---------- materiallar ---------- */
const M = {
  floor: std(0x1b1d2b, {roughness: .42, metalness: .25}), red: std(0x3d0d15, {roughness: .85}), blue: std(0x0e2247, {roughness: .85}), wood: std(0x8a5a38, {roughness: .5}),
  wall: std(0x2c2f47, {roughness: .85}), cap: std(0xd9d8e6, {roughness: .8, emissive: 0x2a2a38}), ceil: std(0x10111b, {roughness: 1, metalness: 0, envMapIntensity: .15}), base: std(0x141622),
  desk: std(0x1a1c28, {roughness: .4}), dark: std(0x0d0e15, {roughness: .35, metalness: .4}), steel: std(0x9a9db0, {roughness: .3, metalness: .8}),
  chair: std(0x1c1e2b, {roughness: .5}), cr: std(0xe0141f, {roughness: .45}), cb: std(0x0d6fe8, {roughness: .45}), white: std(0xe9e8f2),
  sofa: std(0x2d3150, {roughness: .9}), nr: glow(0xff2a34), nb: glow(0x2f8bff), nw: glow(0xfff0d8), keys: glow(0x9a5bff),
  glass: new T.MeshStandardMaterial({color: 0x9cc4ff, transparent: true, opacity: .13, roughness: .05, metalness: .2, fog: false, depthWrite: false, side: T.DoubleSide}),
  yel: std(0xf4cc12, {roughness: .5}), black: std(0x15161f, {roughness: .5}), tile: std(0x5d6070, {roughness: .4}), lilac: std(0x7a3f9c, {roughness: .35}), purple: std(0x3a1f63, {roughness: .8}), grass: std(0x1f5a2c, {roughness: 1}), pink: std(0xe85a9a, {roughness: .9}), mural: std(0xb8703a, {roughness: .9}),
  np: glow(0xd36bff), ny: glow(0xffe23a), nt: glow(0x35e0ff), lp: light(0xb04bff, fallTex, .6), sp: light(0xc24dff, softTex, .5), sy: light(0xe8ff3a, softTex, .22), st: light(0x20d8ff, softTex, .4),
  lr: light(0xff2030, fallTex, .55), lb: light(0x1f78ff, fallTex, .55), sr: light(0xff2030, softTex, .4), sb: light(0x1f78ff, softTex, .4), sw: light(0xffb868, softTex, .35),
};

/* ---------- zal ---------- */
const H = 2.8;
function station(k, x, z, ry, c, n, wide = 1.3, sc = 1) {
  k.base = mat4(x, 0, z, sc, sc, sc, ry); const acc = c ? M.cr : M.cb, neon = c ? M.nr : M.nb;
  k.add(M.desk, rbox(wide, .06, .72, .03), mat4(0, .74, 0)); for (const s of [-1, 1]) k.box(M.dark, s * (wide / 2 - .06), .36, 0, .05, .72, .6);
  k.box(neon, 0, .7, .345, wide - .1, .018, .018);
  k.add(M.dark, rbox(.8, .47, .04, .02), mat4(-.08, 1.14, -.16)); k.add(screens[n % 4], PLN, mat4(-.08, 1.14, -.134, .76, .43));
  k.box(M.dark, -.08, .86, -.2, .06, .2, .05); k.box(M.dark, -.08, .78, -.18, .3, .02, .2);
  k.box(M.dark, -.12, .785, .14, .46, .025, .16); k.box(M.keys, -.12, .8, .14, .42, .006, .12); k.box(M.dark, .24, .785, .15, .07, .03, .11);
  if (wide > 1) k.box(M.dark, .47, 1, -.08, .22, .46, .46); if (wide > 1) k.box(neon, .47, 1, .155, .03, .38, .006); if (wide > 1) for (const y of [.88, 1.02, 1.16]) k.add(neon, CYL, mat4(.356, y, -.08, .12, .006, .12, 0, 0, 1.571));
  k.add(c ? M.sr : M.sb, PLN, mat4(0, .025, .3, 2, 2, 1, 0, -1.571));
  // kreslo
  const t = (rnd() - .5) * .7; k.base = k.base.clone().multiply(mat4(0, 0, .82, 1, 1, 1, t));
  k.add(M.chair, rbox(.52, .12, .52, .06), mat4(0, .5, 0)); k.add(M.chair, rbox(.5, .82, .12, .07), mat4(0, .98, .27, 1, 1, 1, 0, .14)); k.add(acc, rbox(.2, .74, .13, .04), mat4(0, .97, .262, 1, 1, 1, 0, .14));
  k.add(acc, rbox(.3, .14, .1, .04), mat4(0, 1.27, .23, 1, 1, 1, 0, .14));
  for (const s of [-1, 1]) { k.add(M.chair, rbox(.09, .13, .46, .03), mat4(s * .25, .58, 0)); k.box(M.dark, s * .32, .72, .02, .07, .04, .3); k.box(M.dark, s * .32, .6, .06, .04, .22, .05); }
  k.add(M.steel, CYL, mat4(0, .28, 0, .06, .34, .06)); for (let i = 0; i < 5; i++) k.box(M.dark, Math.sin(i * 1.257) * .15, .08, Math.cos(i * 1.257) * .15, .05, .05, .32, i * 1.257);
  k.base = new T.Matrix4();
}
function buildHall() {
  const k = new Kit(), wall = (x, z, w, d, h = H) => { k.box(M.wall, x, h / 2, z, w, h, d); k.box(M.cap, x, h + .03, z, w + .02, .06, d + .02); };
  k.box(M.base, 0, -.22, 0, 20.6, .4, 12.6);
  k.box(M.floor, -4.25, 0, 0, 11.5, .04, 12); k.box(M.red, 5.75, 0, -3.1, 8.5, .04, 5.8); k.box(M.red, 3.62, 0, 2.9, 4.25, .04, 6.2); k.box(M.blue, 7.88, 0, 2.9, 4.25, .04, 6.2); k.box(M.wood, -7.6, .012, 4.3, 4.8, .04, 3.4);
  wall(0, -6.1, 20.4, .2); wall(-10.1, 0, .2, 12.4); wall(10.1, 0, .2, 12.4);
  wall(1.5, -4, .14, 4.2); wall(1.5, .2, .14, 1.8); wall(1.5, 4.3, .14, 3.4); wall(5.8, -.2, 8.5, .14);
  k.box(M.glass, 5.75, H / 2, 3, .05, H, 6); k.box(M.cap, 5.75, H, 3, .08, .06, 6);
  for (const [x, w] of [[-6.4, 7.2], [.8, 1.4], [5.8, 8.4]]) k.box(M.glass, x, H / 2, 6.1, w, H, .05); k.box(M.cap, 0, H + .03, 6.1, 20.4, .06, .14);
  for (const x of [-10, -2.8, .1, 1.5, 5.75, 10]) k.box(M.dark, x, H / 2, 6.1, .12, H, .14);
  // neon tasmalar va devordagi yorug'lik
  const strip = (x, z, len, ry, c) => { k.box(c ? M.nr : M.nb, x, 2.45, z, len, .05, .05, ry); k.add(c ? M.lr : M.lb, PLN, mat4(x + Math.sin(ry) * .03, 1.55, z + Math.cos(ry) * .03, len, 1.8, 1, ry)); };
  strip(-4.3, -5.97, 11.3, 0, 0); strip(-9.97, -1.7, 8.4, 1.571, 0); strip(5.8, -5.97, 8.4, 0, 1); strip(9.97, -3.1, 5.6, -1.571, 1); strip(1.6, 4.3, 3.3, 1.571, 1); strip(9.97, 3, 5.8, -1.571, 0);
  for (let i = 0; i < 7; i++) station(k, -9 + i * 1.55, -5.5, 0, 0, i);
  for (let i = 0; i < 5; i++) { station(k, -8 + i * 1.5, -.85, 0, 0, i + 1); station(k, -8 + i * 1.5, -1.65, Math.PI, 1, i + 2); }
  for (let i = 0; i < 5; i++) station(k, 2.6 + i * 1.6, -5.5, 0, 1, i + 1, 1.45);
  for (let i = 0; i < 5; i++) { station(k, 2, .75 + i * 1.14, Math.PI / 2, 1, i, 1.12); station(k, 9.5, .75 + i * 1.14, -Math.PI / 2, 0, i + 2, 1.12); }
  // divanlar
  for (const [x, z, w] of [[4.2, -.75, 2.4], [-.9, 4.9, 1.6]]) { k.add(M.sofa, rbox(w, .36, .8, .1), mat4(x, .28, z)); k.add(M.sofa, rbox(w, .6, .22, .1), mat4(x, .6, z + .34)); for (const s of [-1, 1]) k.add(M.sofa, rbox(.2, .56, .8, .08), mat4(x + s * w / 2, .34, z)); }
  // bar
  k.add(M.dark, rbox(4, 1.02, .6, .04), mat4(-7.4, .55, 3.1)); k.add(M.white, rbox(4.2, .07, .76, .03), mat4(-7.4, 1.09, 3.1)); k.box(M.nw, -7.4, .98, 2.78, 3.9, .03, .03); k.add(M.sw, PLN, mat4(-7.4, .04, 2.3, 4.6, 2.4, 1, 0, -1.571));
  for (let i = 0; i < 4; i++) { k.add(i % 2 ? M.cr : M.cb, CYL, mat4(-8.8 + i * .95, .74, 2.3, .4, .09, .4)); k.add(M.steel, CYL, mat4(-8.8 + i * .95, .37, 2.3, .05, .7, .05)); k.add(M.steel, CYL, mat4(-8.8 + i * .95, .03, 2.3, .38, .03, .38)); }
  const cans = [M.cr, M.cb, M.white, M.nw];
  for (const y of [.7, 1.2, 1.7, 2.2]) { k.box(M.wood, -9.8, y, 4.7, .4, .05, 2.2); k.box(M.nw, -9.97, y + .3, 4.7, .02, .03, 2.1); for (let i = 0; i < 12; i++) k.add(cans[(i * 3 + y * 10 | 0) % 4], CYL, mat4(-9.74, y + .14, 3.75 + i * .172, .09, .2 + (i % 3) * .05, .09)); }
  k.box(M.white, -8.4, 1, 5.6, .9, 2, .7); k.box(M.nw, -8.4, 1.05, 5.24, .74, 1.7, .01); for (let y = 0; y < 5; y++) for (let i = 0; i < 6; i++) k.add(cans[(i + y) % 3], CYL, mat4(-8.68 + i * .112, .4 + y * .33, 5.21, .08, .2, .04));
  k.box(M.dark, -6.2, 1.3, 3.1, .36, .34, .3); k.box(screens[1], -6.2, 1.32, 3.26, .3, .22, .01);
  const g = k.build();
  // shift: faqat ichkaridan qaralganda ko'rinadi
  const c = new Kit(); c.box(M.ceil, 0, H + .12, 0, 20.2, .1, 12.2);
  for (const [x0, z0, nx, nz, m] of [[-9, -4.8, 6, 5, M.nw], [2.9, -4.7, 4, 3, M.nr], [2.8, 1.2, 2, 3, M.nr], [7.2, 1.2, 2, 3, M.nb]])
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) for (let s = 0; s < 6; s++) { const a = s * 1.0472, r = .62; c.box(m, x0 + i * 1.9 + (j % 2) * .6 + Math.cos(a) * r * .87, H + .05, z0 + j * 1.7 + Math.sin(a) * r * .87, .035, .03, r * .95, -a); }
  const ceil = c.build(false); ceil.visible = false; g.add(ceil); return {g, ceil};
}

/* ---------- Yangi bozor zali: 360° suratlardagi joylashuv bo'yicha (o'lchamlar taxminiy) ---------- */
function buildYangiBozor(sign) {
  const k = new Kit(), wall = (x, z, w, d, m = M.black, h = H) => { k.box(m, x, h / 2, z, w, h, d); k.box(M.cap, x, h + .03, z, w + .02, .06, d + .02); };
  const zWall = (x, a, b, doors, m) => { let z = a; for (const d of [...doors, null]) { const e = d === null ? b : d - .45; if (e > z) wall(x, (z + e) / 2, .14, e - z, m); if (d !== null) { z = d + .45; for (const s of [-1, 1]) k.box(M.yel, x, 1.1, d + s * .45, .2, 2.2, .1); k.box(M.yel, x, 2.25, d, .2, .16, 1); k.box(M.black, x, 2.26, d, .21, .17, .2); k.box(M.nb, x, 2.55, d, .22, .24, .5); } } };
  const top = (m, x, z, w, d) => k.add(m, PLN, mat4(x, .035, z, w, d, 1, 0, -1.571));
  k.box(M.base, 0, -.22, 0, 20.6, .4, 12.6);
  k.box(M.tile, -5.9, 0, 0, 8.2, .04, 12); k.box(M.tile, 4.1, 0, 3.6, 11.8, .04, 4.8); k.box(M.purple, .3, 0, -2.4, 4.2, .04, 7.2); k.box(M.purple, 7.9, 0, -2.4, 4.2, .04, 7.2); k.box(M.lilac, 4.1, 0, -2.4, 3.4, .04, 7.2);
  wall(0, -6.1, 20.4, .2); wall(-10.1, 0, .2, 12.4); wall(10.1, 0, .2, 12.4);
  // qora-sariq zona: VIP 1-6 kabinalari
  zWall(-6.8, -6, 6, [-3, 1, 5]); zWall(-5, -6, 1.4, [-5.2, .4]); zWall(-5, 2.6, 6, [5]); wall(-8.4, -2, 3.2, .14); wall(-8.4, 2, 3.2, .14); wall(-3.4, -2.3, 3.2, .14); wall(-3.4, 1.4, 3.2, .14); wall(-3.4, 2.6, 3.2, .14, M.grass);
  wall(-1.8, -2.3, .14, 7.4); wall(-1.8, 4.3, .14, 3.4);
  for (const z of [-4.2, 0, 3.6]) k.box(M.yel, -5.9, .03, z, 1.7, .02, .3);
  for (const x of [-6.7, -5.1]) { k.box(M.nw, x, .1, -.6, .03, .04, 10.6); k.box(M.nw, x, 2.5, -.6, .03, .04, 10.6); }
  for (let c = 0; c < 3; c++) for (let i = 0; i < 5; i++) { station(k, -9.6, -5.55 + c * 4 + i * .77, Math.PI / 2, c % 2, i + c, .93, .8); station(k, -2.24, [-5.6, -1.9, 2.95][c] + i * [.72, .72, .66][c], -Math.PI / 2, (c + 1) % 2, i + c + 1, .9, .72); }
  for (const [x, z] of [[-8.4, -4], [-8.4, 0], [-8.4, 4], [-3.5, -4.2], [-3.5, -.4], [-3.5, 4.4]]) top(M.sy, x, z, 3.2, 3.6);
  k.box(M.nr, -3.9, 1.7, 2.5, .5, .5, .04); k.box(M.nt, -3.3, 1.7, 2.5, .6, .5, .04);
  // parda (bardan 5x5 zonaga)
  for (let i = 0; i < 8; i++) k.box(i % 2 ? M.dark : M.black, -1.8, 1.2, 1.5 + i * .15, .05, 2.4, .15); k.box(M.nt, -1.72, 1.7, 2, .04, .4, .6);
  // ikkita online zal va o'rtadagi neon yo'lak
  for (const s of [-1, 1]) { const x = 4.1 + s * 1.7, o = 4.1 + s * 3.8;
    k.box(M.purple, x, .5, -2.4, .14, 1, 7.2); k.box(M.glass, x, 1.75, -2.4, .05, 1.5, 6.6); k.box(M.cap, x, H + .03, -2.4, .16, .06, 7.2); k.box(M.purple, x, 2.65, -2.4, .14, .3, 7.2); for (const z of [-5.9, -2.4, 1.1]) k.box(M.purple, x, 1.4, z, .15, H, .3);
    for (const y of [.55, .72]) for (const f of [-1, 1]) k.box(M.np, x + f * .09, y, -2.4, .03, .04, 6.4);
    k.add(M.lp, PLN, mat4(x - s * .1, 1.2, -2.4, 7, 2, 1, -s * 1.571)); top(M.sp, o, -2.4, 5, 8);
    wall(o - s * .35, 1.2, 2, .14); wall(o + s * 1.85, 1.2, .5, .14); k.box(M.glass, o - s * 1.6, 1.7, 1.2, .6, 1.4, .05); k.box(M.yel, o + s * 1.1, 1.05, 1.62, .9, 2.1, .06, s * .9);
    for (let i = 0; i < 8; i++) station(k, x + s * .5, -5.55 + i * .84, s * Math.PI / 2, i % 2, i + (s > 0 ? 2 : 0), .98, .84); }
  top(M.sp, 4.1, -2.4, 5, 9); top(M.sp, 4.1, -1, 4, 5); const ball = new T.IcosahedronGeometry(1, 1);
  for (const [x, z, p] of [[4.1, -5.3, 1], [3, .6, 0], [5.2, -2.6, 0], [3, -3.2, 1]]) { k.add(M.white, CYL, mat4(x, .4, z, .42, .8, .42)); for (let i = 0; i < 4; i++) k.add(p ? M.pink : M.grass, ball, mat4(x + rnd() * .3 - .15, 1.15 + i * .26, z + rnd() * .3 - .15, .38 - i * .05, .28, .38 - i * .05)); }
  k.box(M.black, 4.1, 2.55, 1.25, 3.4, .95, .18); k.add(sign, PLN, mat4(4.1, 2.58, 1.36, 1.25, .82)); k.box(M.nt, 2.95, 2.3, 1.36, .7, .04, .03); k.box(M.nr, 5.25, 2.3, 1.36, .7, .04, .03);
  // bar, muzlatgichlar, suratli devor
  k.add(M.black, rbox(2.6, .92, .62, .04), mat4(.7, .48, 3.6)); k.add(M.yel, rbox(2.7, .06, .74, .03), mat4(.7, .97, 3.6)); k.box(M.np, .7, .6, 3.93, 1.7, .12, .03); k.box(M.nt, .7, .06, 3.94, 2.5, .04, .03);
  k.add(M.black, rbox(.62, 1.1, 1.7, .04), mat4(-.3, .56, 4.75)); k.add(M.wood, rbox(.74, .06, 1.8, .03), mat4(-.3, 1.13, 4.75)); k.box(M.nt, .04, 1.05, 4.75, .03, .04, 1.6); top(M.st, .9, 3.9, 4.6, 3.6);
  k.box(M.dark, 1.5, 1.24, 3.55, .6, .36, .05); k.box(M.white, 1.5, 1.24, 3.58, .56, .32, .02);
  const cans = [M.cr, M.cb, M.yel, M.nt, M.ny]; for (const y of [1.4, 1.8, 2.2]) { k.box(M.ny, -1.6, y - .03, 3.75, .26, .03, 1.5); for (let i = 0; i < 11; i++) k.add(cans[(i * 3 + y * 5 | 0) % 5], CYL, mat4(-1.58, y + .1, 3.1 + i * .13, .08, .22, .08)); }
  k.box(M.mural, 9.98, 1.3, 2.4, .03, 2.4, 2.2); for (const z of [2, 2.8]) k.box(M.dark, 9.95, 1, z, .03, 1.7, .4); k.box(screens[1], 9.93, 2.3, 3.4, .04, .5, .9);
  for (const z of [4, 4.8]) { k.box(M.white, 9.6, 1, z, .7, 2, .74); k.box(M.nw, 9.24, 1.05, z, .01, 1.7, .6); for (let y = 0; y < 5; y++) for (let i = 0; i < 5; i++) k.add(cans[(i + y) % 3], CYL, mat4(9.22, .4 + y * .33, z - .22 + i * .11, .04, .2, .08)); }
  for (const y of [.4, .8, 1.2, 1.6]) { k.box(M.wood, 9.4, y, 5.65, 1, .04, .4); for (let i = 0; i < 6; i++) k.box(cans[(i + y * 5 | 0) % 3], 9 + i * .16, y + .1, 5.65, .13, .18, .2); }
  station(k, 9.3, 2.2, -Math.PI / 2, 1, 1, .98, .9);
  for (const [x, z] of [[2, 4.4], [6.4, 4.4]]) for (let s = 0; s < 3; s++) { const a = s * 2.094; k.box(M.ny, x + Math.cos(a) * .3, 2.75, z + Math.sin(a) * .3, .05, .04, 1.05, -a); }
  for (const [x, w] of [[-5.9, 8.2], [.9, 5.2], [7.5, 5]]) k.box(M.glass, x, H / 2, 6.1, w, H, .05); k.box(M.cap, 0, H + .03, 6.1, 20.4, .06, .14);
  for (const x of [-10, -1.8, 3.4, 4.9, 10]) k.box(M.dark, x, H / 2, 6.1, .12, H, .14); for (const x of [3.48, 4.82]) k.box(M.nw, x, 1.3, 6.1, .03, 2.6, .05);
  const g = k.build(), ceil = new T.Group(); g.add(ceil); return {g, ceil};
}

/* ---------- ko'cha ---------- */
const street = new T.Group(); scene.add(street);
{
  const sky = new T.Mesh(new T.SphereGeometry(420, 32, 16), new T.MeshBasicMaterial({side: T.BackSide, fog: false, depthWrite: false, toneMapped: false, map: canvasTex(1024, 512, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h * .53); g.addColorStop(0, '#060818'); g.addColorStop(.6, '#131d4a'); g.addColorStop(.88, '#3b3a7a'); g.addColorStop(1, '#8a4a78'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 500; i++) { c.fillStyle = `rgba(255,255,255,${rnd() * .8})`; c.fillRect(rnd() * w, rnd() * h * .4, 1, 1); } })})); sky.name = 'sky'; sky.renderOrder = -2; street.add(sky); street.sky = sky;
  const asphalt = std(0x151827, {roughness: .85, metalness: 0, fog: true}), road = std(0x0b0d16, {roughness: .8, metalness: 0, fog: true}), line = new T.MeshBasicMaterial({color: 0x8d8fa6}), lamp = new T.MeshBasicMaterial({color: 0xffd9a0, toneMapped: false}), pole = std(0x2a2d3d, {fog: true});
  const k = new Kit(); k.box(asphalt, 0, -.5, 0, 700, .2, 700);
  for (const z of [15, -13.5]) { k.box(road, 0, -.38, z, 500, .04, 8); for (let x = -110; x < 110; x += 5) k.box(line, x, -.35, z, 2.2, .01, .14); }
  const pool = new T.MeshBasicMaterial({color: 0xffa94d, map: softTex, transparent: true, opacity: .33, blending: T.AdditiveBlending, depthWrite: false});
  for (let x = -60; x <= 60; x += 15) for (const z of [10, -18.5]) { k.box(pole, x, 3, z, .12, 7, .12); k.box(pole, x, 6.4, z + .7, .1, .1, 1.5); k.box(lamp, x, 6.32, z + 1.2, .3, .06, .6); k.add(pool, PLN, mat4(x, -.33, z + 1.5, 13, 10, 1, 0, -1.571)); }
  const [wm, we] = winTex(16, 16, .3, .75), city = new T.MeshStandardMaterial({map: wm, emissiveMap: we, emissive: 0xffffff, emissiveIntensity: .85, roughness: .7}), roof = std(0x191c2c, {fog: true});
  const tower = (x, z, w, h, d) => { const g = BOX.clone(), u = g.attributes.uv, n = g.attributes.normal, o = (rnd() * 16 | 0) / 16;
    for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * Math.round((Math.abs(n.getX(i)) > .5 ? d : w) / 2.2) / 16 + o, u.getY(i) * Math.round(h / 3.2) / 16 + o); k.add(city, g, mat4(x, h / 2 - .4, z, w, h, d)); k.box(roof, x, h - .35, z, w + .3, .3, d + .3); if (h > 24) k.box(roof, x, h + 1.2, z, w * .4, 3, d * .4); };
  for (let i = -8; i <= 8; i++) for (let j = 0; j < 4; j++) { const far = j * 17; tower(i * 15 + rnd() * 5, -40 - far - rnd() * 6, 8 + rnd() * 5, 9 + rnd() * rnd() * 46 + far * .25, 8 + rnd() * 4); }
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) tower(s * (42 + i * 15 + rnd() * 3), -1 - rnd() * 4, 10 + rnd() * 3, 8 + rnd() * 22, 10);
  // daraxtlar
  const leaf = std(0x1d4a38, {roughness: 1, fog: true}), ball = new T.IcosahedronGeometry(1, 1); for (let i = 0; i < 18; i++) { const x = -64 + i * 7.5; if (Math.abs(x % 15) < 1) continue; k.box(pole, x, .7, 9.4, .16, 2.2, .16); for (let j = 0; j < 4; j++) k.add(leaf, ball, mat4(x + rnd() - .5, 2.2 + rnd() * .9, 9.4 + rnd() - .5, .8 + rnd() * .3, .8, .8)); }
  street.add(k.build());
  // mashinalar
  street.cars = [0, 1, 2, 3, 4].map(i => { const c = new Kit(), body = std([0xe6e7ee, 0x8d1a24, 0x24408a, 0x30323f, 0xc9ccd8][i], {fog: true, metalness: .5, roughness: .3}), dk = std(0x07080d, {fog: true, roughness: .1}), hl = new T.MeshBasicMaterial({color: 0xfff3d6, toneMapped: false}), tl = new T.MeshBasicMaterial({color: 0xff2020, toneMapped: false});
    c.add(body, rbox(4.3, .7, 1.8, .2), mat4(0, .25, 0)); c.add(dk, rbox(2.3, .6, 1.56, .25), mat4(-.2, .8, 0)); for (const s of [-1, 1]) { c.box(hl, 2.14, .3, s * .62, .06, .14, .32); c.box(tl, -2.14, .34, s * .62, .06, .12, .34); for (const x of [-1.3, 1.35]) c.add(dk, CYL, mat4(x, -.05, s * .85, .66, .2, .66, 0, 1.571)); }
    c.add(new T.MeshBasicMaterial({color: 0xfff0cc, map: softTex, transparent: true, opacity: .4, blending: T.AdditiveBlending, depthWrite: false}), PLN, mat4(5.6, -.32, 0, 8, 3.4, 1, 0, -1.571));
    const g = c.build(false), dir = i % 2 ? 1 : -1; g.rotation.y = dir > 0 ? 0 : Math.PI; g.userData = {dir, v: 7 + i * 1.3, x: -50 + i * 23, z: i < 3 ? 15 : -13.5}; street.add(g); return g; });
}

/* ---------- filial binolari ---------- */
const logo = new T.TextureLoader().load('logo.png'); logo.encoding = T.sRGBEncoding; logo.anisotropy = 8;
const estTex = canvasTex(512, 112, () => {}), drawEst = () => { const c = estTex.image.getContext('2d'); c.clearRect(0, 0, 512, 112); c.font = '600 66px Unbounded, Onest, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.fillText('EST. 2016', 256, 60, 500); estTex.needsUpdate = true; };
drawEst(); document.fonts?.load('600 66px Unbounded', 'EST. 2016').then(drawEst, () => {});
const halls = BRANCH.map((b, i) => {
  const root = new T.Group(), {g, ceil} = i ? buildHall() : buildYangiBozor(new T.MeshBasicMaterial({map: logo, transparent: true, fog: false, toneMapped: false})); root.add(g); scene.add(root);
  const [wm, we] = winTex(14, 2, .6, .8), shellMats = [], keep = m => (shellMats.push(m), m);
  const face = keep(std(0x2a2e45, {roughness: .55})), win = keep(new T.MeshStandardMaterial({map: wm, emissiveMap: we, emissive: 0xffffff, emissiveIntensity: .9, fog: false})), neon = keep(glow(b.color)), black = keep(std(0x0a0b12, {roughness: .3})), sign = keep(new T.MeshBasicMaterial({map: logo, transparent: true, fog: false, toneMapped: false})), halo = keep(light(b.color, softTex, .55)); halo.userData.o = .55;
  const k = new Kit(); k.box(face, 0, 6.6, 0, 20.8, 7.2, 12.8); k.add(win, PLN, mat4(0, 6.1, 6.42, 20, 5.4)); for (const s of [-1, 1]) k.add(win, PLN, mat4(s * 10.42, 6.1, 0, 12, 5.4, 1, s * 1.571));
  for (const y of [3, 10.2]) k.box(black, 0, y, 0, 21.3, .34, 13.3); k.box(black, 0, 3.15, 7.1, 21.3, .2, 1.8);
  k.box(neon, 0, 3.05, 8.02, 21.3, .1, .06); k.box(neon, 0, 10.4, 6.66, 21.3, .08, .06); for (const s of [-1, 1]) { k.box(neon, s * 10.66, 6.6, 6.5, .08, 7, .08); k.box(neon, s * 10.66, 10.4, 0, .06, .08, 13.3); }
  const est = keep(new T.MeshBasicMaterial({map: estTex, transparent: true, fog: false, toneMapped: false})); est.userData.o = 1; k.add(est, PLN, mat4(7.35, 9.5, 6.46, 5, 1.1)); k.box(black, 0, 6.5, 6.6, 8.2, 5.6, .3); k.add(sign, PLN, mat4(0, 6.5, 6.78, 7.4, 4.9)); k.add(halo, PLN, mat4(0, 6.5, 6.5, 22, 15));
  k.box(black, 6.5, 11, -2, 3, 1.4, 2.4); k.box(black, -6, 10.8, -1, 2, 1, 2);
  const shell = k.build(); shell.traverse(o => o.castShadow = false); root.add(shell);
  const pad = new T.Mesh(new T.PlaneGeometry(60, 46), light(b.color, softTex, .3)); pad.rotation.x = -Math.PI / 2; pad.position.y = -.3; root.add(pad);
  const front = new T.PointLight(b.color, 2.2, 26, 1.6); front.position.set(0, 3, 10); root.add(front);
  return {root, g, ceil, shell, shellMats, pad, front, open: 0, hot: 0};
});

/* ---------- yorug'lik ---------- */
{ const s = new T.Scene(); for (const [c, x, y, z, w, h, d] of [[0x20243c, 0, 0, 0, 40, 40, 40], [0xffffff, 0, 9, 0, 8, .4, 3], [0xff3040, -12, 4, 2, .4, 5, 12], [0x2f80ff, 12, 4, 2, .4, 5, 12], [0xffd8a0, 0, 3, -12, 10, 2, .4]]) { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({color: c, side: T.DoubleSide})); m.position.set(x, y, z); s.add(m); }
  const p = new T.PMREMGenerator(R); scene.environment = p.fromScene(s, .04).texture; p.dispose(); }
const hemi = new T.HemisphereLight(0x93a4ff, 0x2a2038, .55); scene.add(hemi);
const sun = new T.DirectionalLight(0xfff1e0, 0); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, {left: -13, right: 13, top: 11, bottom: -11, near: 1, far: 50}); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; scene.add(sun, sun.target);
const LAMPS = [[[0xd8ddff, .75, -5.9, 2.4, -1, 11], [0xb45cff, 1.2, .3, 2.4, -2.6, 7], [0xb45cff, 1.2, 7.9, 2.4, -2.6, 7], [0xe070ff, 1.3, 4.1, 2.2, -1.6, 7], [0x7fc8ff, 1, 4, 2.4, 4.2, 9]], [[0xbcd0ff, .9, -5, 2.5, -3.2, 11], [0xff5a60, 1.1, 5.8, 2.4, -3, 8], [0xff5a60, .9, 3.8, 2.4, 3, 6], [0x4f9aff, 1, 7.8, 2.4, 3, 6], [0xffc27a, 1, -7.4, 2.3, 4, 7]]];
const setLamps = b => inner.children.forEach((l, i) => { const [c, p, x, y, z, d] = LAMPS[b][i]; l.color.set(c); l.position.set(x, y, z); l.distance = d; l.userData.i = p; });
const inner = new T.Group(); for (const [c, i, x, y, z, d] of [[0xbcd0ff, .9, -5, 2.5, -3.2, 11], [0xff5a60, 1.1, 5.8, 2.4, -3, 8], [0xff5a60, .9, 3.8, 2.4, 3, 6], [0x4f9aff, 1, 7.8, 2.4, 3, 6], [0xffc27a, 1, -7.4, 2.3, 4, 7]]) { const l = new T.PointLight(c, i, d, 1.4); l.position.set(x, y, z); l.userData.i = i; inner.add(l); } scene.add(inner);

/* ---------- holat va kamera ---------- */
let mode = 'street', cur = 0, room = 0, tall = false, W = 1, HT = 1, th = .5, ph = .95, yaw = 0, pit = 0, mx = 0, my = 0, smx = 0, smy = 0, tw = null, seen = true;
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), pose = {p: V(), t: V(), f: 40, dark: 0, ox: 0, oy: 0}, spin = {v: 0};
function goal() { // joriy holat uchun kerakli kamera
  const o = halls[cur].root.position, tan = Math.tan(20 * Math.PI / 180), asp = W / HT;
  if (mode === 'street') return tall ? {p: V(smx * 4, 52 - smy * 2, Math.max(58, 14.5 / tan / asp + 2)), t: V(0, 2, -14), f: 40, dark: 0, ox: 0, oy: .01}
    : {p: V(smx * 6, 9 - smy * 3, Math.max(40, 33.5 / tan / asp)), t: V(0, 7.2, 0), f: 40, dark: 0, ox: 0, oy: 0};
  if (mode === 'hall') { const side = W > 760, free = side ? (W - 390) / W : 1, r = Math.max((tall ? 9.2 : 12.8) / tan / asp / free, (tall ? stage.hasAttribute('data-full') ? 15 : 11 : side ? 10.4 : 9.4) / tan / (side ? 1 : .62));
    return {p: V(Math.sin(th) * Math.sin(ph), Math.cos(ph), Math.cos(th) * Math.sin(ph)).multiplyScalar(r).add(o), t: V(0, .4, 0).add(o), f: 40, dark: 1, ox: side ? 195 / W : 0, oy: side ? 0 : stage.hasAttribute('data-full') ? .17 : .1}; }
  const q = ROOMS[room], e = V(...q.eye).add(o), d = V(...q.look).sub(V(...q.eye)), a = Math.atan2(d.x, d.z) + yaw, b = Math.max(-1.1, Math.min(.9, Math.atan2(d.y, Math.hypot(d.x, d.z)) + pit));
  return {p: e, t: V(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)).multiplyScalar(5).add(e), f: tall ? 78 : 62, dark: 1, ox: 0, oy: 0};
}
/* ---------- haqiqiy 360° suratlar ---------- */
const pano = {on: false, n: 0, yaw: 0, pit: 0, vy: 0, vp: 0, zoom: 0, idle: true, busy: false, gen: 0, still: 0, seen: '', ratio: 2}, ps = new T.Scene(), pc = new T.PerspectiveCamera(70, 1, .1, 50);
/* Surat 32 bo'lakdan iborat (pano/<n>h.bin 8K, m.bin 4K; tartibi pack.py da). Avval yengil nusxa ko'rinadi, keyin faqat
   ko'rinayotgan bo'laklar alohida oqimda ochilib, har kadrda bittadan video xotiraga o'tadi: shuning uchun ekran qotmaydi. */
const patch = (r, i, w, h) => { const c = i % 8, q = i >> 3, g = i < 0 ? new T.SphereGeometry(r, 48, 32) : new T.SphereGeometry(r, w, h, c * Math.PI / 4, Math.PI / 4, q * Math.PI / 4, Math.PI / 4), u = g.attributes.uv; g.scale(-1, 1, 1); for (let k = 0; k < u.count; k++) u.setY(k, 1 - u.getY(k)); g.computeBoundingSphere(); return g; };
const ball360 = new T.Mesh(patch(20, -1), new T.MeshBasicMaterial({toneMapped: false, depthTest: false, depthWrite: false})); ps.add(ball360);
const tiles = Array.from({length: 32}, (_, i) => { const m = new T.Mesh(patch(20, i, 8, 8), new T.MeshBasicMaterial({toneMapped: false, depthTest: false, depthWrite: false, transparent: true, opacity: 0})); m.renderOrder = 1; m.visible = false; m.frustumCulled = false; ps.add(m); return {m, c: m.geometry.boundingSphere.center.clone().normalize(), blob: null, st: 0, bmp: null}; }); // st: 0 kutmoqda, 1 ochilmoqda, 2 tayyor, 3 ekranda
const bitmap = async b => { if (self.createImageBitmap) { try { return await createImageBitmap(b, {premultiplyAlpha: 'none', colorSpaceConversion: 'none'}); } catch (e) { try { return await createImageBitmap(b); } catch (x) {} } }
  const i = new Image(), u = URL.createObjectURL(b); i.src = u; await new Promise((ok, no) => { i.onload = ok; i.onerror = no; }); URL.revokeObjectURL(u); return i; };
const texture = (b, mip) => { const t = new T.Texture(b); t.encoding = T.sRGBEncoding; t.flipY = false; t.generateMipmaps = mip; t.minFilter = mip ? T.LinearMipmapLinearFilter : T.LinearFilter; if (mip) t.anisotropy = Math.min(4, R.capabilities.getMaxAnisotropy()); t.needsUpdate = true; t.onUpdate = () => { b.close?.(); t.onUpdate = null; }; return t; };
const blobs = {}, base360 = n => blobs[n] ||= fetch(`pano/${n}s.webp?v=3`).then(r => { if (!r.ok) throw new Error('pano ' + n); return r.blob(); }).catch(e => { delete blobs[n]; throw e; });
const setMap = (m, t) => { const o = m.map; m.map = t; if (!o !== !t) m.needsUpdate = true; if (o) o.dispose(); };
const dropTile = t => { t.m.visible = false; t.m.material.opacity = 0; if (t.st === 3) setMap(t.m.material, null); t.bmp?.close?.(); t.bmp = null; t.st = 0; };
let stream = null;
function clear360() { stream?.abort(); stream = null; pano.gen++; for (const t of tiles) { dropTile(t); t.blob = null; } }
async function stream360(n) { // bo'laklarni kelishi bilan taqsimlaydi
  const ac = stream = new AbortController(), gen = pano.gen, need = W * R.getPixelRatio() * 360 / (tall ? 62 : 88), q = need > 4700 && (navigator.deviceMemory || 4) >= 4 ? 'h' : 'm';
  const res = await fetch(`pano/${n}${q}.bin?v=3`, {signal: ac.signal}); if (!res.ok) throw new Error('pano ' + n + q);
  let head = null, k = 0, buf = [], len = 0; const need1 = 260, join = () => { const a = new Uint8Array(len); let o = 0; for (const b of buf) { a.set(b, o); o += b.length; } return a; };
  const feed = c => { buf.push(c); len += c.length; for (;;) { const want = head ? head[k]?.[1] : need1; if (want === undefined || len < want) return; const a = buf.length > 1 ? join() : buf[0]; const x = a.slice(0, want), rest = a.subarray(want); buf = rest.length ? [rest] : []; len = rest.length;
    if (!head) { const d = new DataView(x.buffer); head = Array.from({length: 32}, (_, i) => [d.getUint32(4 + i * 8, true), d.getUint32(8 + i * 8, true)]); } else { if (gen === pano.gen) tiles[head[k][0]].blob = new Blob([x], {type: 'image/webp'}); k++; } } };
  if (res.body?.getReader) { const rd = res.body.getReader(); for (;;) { const {done, value} = await rd.read(); if (done) break; feed(value); } } else feed(new Uint8Array(await res.arrayBuffer()));
}
const eye = new T.Vector3(), MAXT = matchMedia('(pointer:coarse)').matches ? 16 : 24;
function tick360(dt) { // ko'rinayotgan bo'laklarni tanlash; true: qayta chizish kerak
  pc.getWorldDirection(eye); const half = Math.hypot(Math.tan(pc.fov * RAD / 2), Math.tan(pc.fov * RAD / 2) * pc.aspect), ang = Math.atan(half) + .58, lim = Math.cos(Math.min(3, ang)); let ch = false, live = 0, busy = 0;
  const gen = pano.gen; for (const t of tiles) { t.d = t.c.dot(eye); if (t.st) live++; if (t.st === 1) busy++; }
  const by = [...tiles].sort((a, b) => b.d - a.d); let up = false;
  for (const t of by) {
    if (t.st === 2 && !up) { up = true; const x = texture(t.bmp, true); t.bmp = null; R.initTexture(x); setMap(t.m.material, x); t.m.visible = true; t.m.material.opacity = 0; t.m.material.transparent = true; t.st = 3; ch = true; }
    else if (t.st === 0 && t.blob && t.d > lim && busy < 2) {
      if (live >= MAXT) { const far = by[by.length - 1 - [...by].reverse().findIndex(o => o.st === 3)]; if (!far || far.st !== 3 || far.d > lim) continue; dropTile(far); live--; }
      t.st = 1; busy++; live++; bitmap(t.blob).then(b => { if (gen !== pano.gen || t.st !== 1) return b.close?.(); t.bmp = b; t.st = 2; }, () => { t.st = 0; t.blob = null; });
    }
    if (t.st === 3 && t.m.material.opacity < 1) { t.m.material.opacity = Math.min(1, t.m.material.opacity + dt * 5); t.m.material.transparent = t.m.material.opacity < 1; ch = true; }
    if (t.st === 3) t.m.visible = t.d > lim;
  }
  ball360.visible = tiles.some(t => t.d > lim && (t.st !== 3 || t.m.material.opacity < 1)); // hammasi tiniq bo'lsa, ostidagi yengil nusxa chizilmaydi
  return ch;
}
const dir360 = (y, p, d = 10) => V(-Math.cos(y) * Math.cos(p), Math.sin(p), -Math.sin(y) * Math.cos(p)).multiplyScalar(d), wait = ms => new Promise(r => setTimeout(r, ms)), fade = $('#fade'), RAD = Math.PI / 180;
async function go360(n, link) { // xonaga yoki keyingi nuqtaga kirish
  if (pano.busy) return; pano.busy = true; hover(-1); const ms = calm ? 0 : 420;
  try {
    stream?.abort(); const small = base360(n).then(bitmap); if (link) { pano.vy = pano.vp = 0; pano.aim = link; } else if (NODES[n].mark && mode === 'hall') tw = {a: copy(pose), k: 0, d: .9, dive: V(...NODES[n].mark).add(halls[0].root.position)};
    fade.className = 'on'; const [i] = await Promise.all([small, wait(ms)]);
    clear360(); { const t = texture(i, false); R.initTexture(t); setMap(ball360.material, t); } tw = null; pano.still = 0; pano.aim = null; pano.on = true; pano.n = n; pano.zoom = 0; pano.yaw = NODES[n].at[0] * RAD; pano.pit = NODES[n].at[1] * RAD; pano.vy = pano.vp = 0; mode = 'pano'; stage.className = 'room pano'; size(); ui();
    fade.className = ''; stream360(n).catch(e => e.name !== 'AbortError' && console.warn(e)).then(() => { if (pano.on && pano.n === n) NODES[n].go.forEach(g => base360(g[0]).catch(() => {})); });
  } catch (e) { console.error(e); fade.className = ''; tw = null; pano.aim = null; $('#rText').textContent = tr('err'); }
  pano.busy = false;
}
const copy = a => ({...a, p: a.p.clone(), t: a.t.clone()});
function go(m, i) {
  if (pano.busy) return; if (pano.on) { pano.on = false; pano.idle = true; clear360(); size(); Object.assign(pose, copy(((mode = 'hall'), goal()))); fade.className = 'on'; setTimeout(() => fade.className = '', 60); if (m === 'hall') { tw = null; stage.className = m; ui(); return; } }
  if (m === 'hall' && mode === 'street') { cur = i; setLamps(i); if (!i) setTimeout(() => [1, 4, 8, 6].forEach(n => base360(n).catch(() => {})), 1200); th = tall ? 1.05 : .55; ph = tall ? .72 : .86; }
  const fromRoom = mode === 'room' && m === 'room'; if (m === 'room') { room = i; yaw = pit = 0; }
  mode = m; stage.className = m; tw = {a: copy(pose), k: 0, d: calm ? .01 : fromRoom ? 1.5 : 1.9, hop: fromRoom}; ui();
}
function ui() {
  const b = BRANCH[cur]; $('#bName').textContent = tr(`b${cur}n`); $('#bAddr').textContent = tr('a' + cur); $('#bTel').textContent = b.tel; $('#bTel').href = 'tel:' + b.tel.replace(/\s/g, '');
  const N = pano.on && NODES[pano.n], q = N || ROOMS[room]; $('#rName').textContent = tr(q.k); $('#rText').textContent = info(q); $('#note').textContent = tr(mode === 'hall' && !cur ? 'note0' : 'note'); $('#start360').hidden = cur !== 0; $('#big').lastElementChild.textContent = tr(stage.hasAttribute('data-full') ? 'small' : 'big');
  marks.forEach(m => m.sz = null); pano.seen = ''; R.shadowMap.needsUpdate = true;
  TABS.forEach(t => { t.e.hidden = t.b !== cur; t.e.textContent = tr(t.k); t.e.setAttribute('aria-pressed', t.b ? t.i === room : t.i === pano.n || N && N.of === t.i); });
  marks.forEach(m => { m.e.hidden = m.mode !== mode || (m.b !== undefined && m.b !== cur) || (m.node !== undefined && m.node !== pano.n); if (m.mode === 'street') m.e.replaceChildren(tr('b' + m.i), el('small', {textContent: tr('in')})); else m.e.textContent = tr(m.k); });
  if (N) TABS.find(t => !t.b && t.e.getAttribute('aria-pressed') === 'true')?.e.scrollIntoView({block: 'nearest', inline: 'center'});
}
const marks = [], TABS = [];
BRANCH.forEach((b, i) => { const e = el('button', {onclick: () => go('hall', i)}); marks.push({e, mode: 'street', i, at: () => (tall ? V(0, 10.4, 5) : V(0, 12.4, 0)).add(halls[i].root.position)}); });
ROOMS.forEach((r, i) => { const e = el('button', {onclick: () => go('room', i)}); marks.push({e, mode: 'hall', b: 1, k: r.k, i, at: () => V(...r.mark).add(halls[cur].root.position)}); const t = el('button', {onclick: () => i !== room && go('room', i)}); $('#tabs').append(t); TABS.push({e: t, b: 1, i, k: r.k}); });
for (const n of [1, 4, 8, 9, 5, 7, 6, 2, 3]) { const N = NODES[n];
  if (N.mark) marks.push({e: el('button', {onclick: () => go360(n)}), mode: 'hall', b: 0, k: N.k, i: n, at: () => V(...N.mark).add(halls[0].root.position)});
  if (N.tab) { const t = el('button', {onclick: () => n !== pano.n && go360(n)}); $('#tabs').append(t); TABS.push({e: t, b: 0, i: n, k: N.k}); }
  for (const [to, y, p, name] of N.go) marks.push({e: el('button', {className: 'way', onclick: () => go360(to, [y * RAD, p * RAD])}), mode: 'pano', node: n, k: name || NODES[to].k, i: to, dir: dir360(y * RAD, p * RAD)}); }
$('#start360').onclick = () => go360(1);
marks.forEach(m => { $('#marks').append(m.e); m.e.onpointerenter = m.e.onfocus = () => hover(m.i); m.e.onpointerleave = m.e.onblur = () => hover(-1); });
let hov = -1; function hover(i) { hov = i; marks.forEach(m => m.e.classList.toggle('on', m.mode === mode && m.i === i)); cv.style.cursor = i >= 0 ? 'pointer' : ''; }
$('#toStreet').onclick = () => go('street'); $('#toHall').onclick = () => go('hall'); $('#home').onclick = () => { if (mode !== 'street') go('street'); };
/* ---------- ramka va to'liq ekran ---------- */
const big = $('#big'), isFull = () => stage.hasAttribute('data-full');
function setFull(on) { // iPhone'da brauzerning to'liq ekrani yo'q, shuning uchun sahifa ichida ham ishlaydi
  stage.toggleAttribute('data-full', on); big.setAttribute('aria-pressed', on); big.lastElementChild.textContent = tr(on ? 'small' : 'big');
  if (on) stage.requestFullscreen?.().catch(() => {}); else if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
}
big.onclick = () => setFull(!isFull()); document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && isFull()) setFull(false); });
addEventListener('keydown', e => { if (e.key === 'Escape') { if (isFull()) setFull(false); else if (mode !== 'street') go(mode === 'street' || mode === 'hall' ? 'street' : 'hall'); } if (mode === 'pano' && /Arrow(Left|Right)/.test(e.key) && !e.target.closest?.('.tabs')) { e.preventDefault(); pano.idle = false; pano.vy = e.key === 'ArrowRight' ? 1.4 : -1.4; } if (mode === 'room' && /Arrow(Left|Right)/.test(e.key)) { e.preventDefault(); go('room', (room + (e.key === 'ArrowRight' ? 1 : 2)) % 3); } });

/* ---------- sichqoncha / barmoq ---------- */
const ray = new T.Raycaster(), box = new T.Box3(), hit = V();
function pick(e) { const r = cv.getBoundingClientRect(); ray.setFromCamera({x: (e.clientX - r.left) / r.width * 2 - 1, y: 1 - (e.clientY - r.top) / r.height * 2}, cam); let best = -1, bd = 1e9;
  const test = (i, a, b, o) => { box.set(V(...a).add(o), V(...b).add(o)); if (ray.ray.intersectBox(box, hit)) { const d = hit.distanceTo(ray.ray.origin); if (d < bd) bd = d, best = i; } };
  if (mode === 'street') halls.forEach((h, i) => test(i, [-10.5, 0, -6.5], [10.5, 11, 8], h.root.position));
  if (mode === 'hall' && !cur) { [[6, [-10, 0, -6], [-6.8, 1, 6]], [5, [-6.8, 0, -6], [-1.8, 1, 6]], [8, [-1.8, 0, -6], [2.4, 1, 1.2]], [9, [2.4, 0, -6], [10, 1, 1.2]], [4, [-1.8, 0, 1.2], [10, 1, 6]]].forEach(b => test(b[0], b[1], b[2], halls[0].root.position)); return best; }
  if (mode === 'hall') [[[-10, 0, -6], [1.5, .9, 2]], [[1.5, 0, 0], [10, .9, 6]], [[-10, 0, 2], [-5, .9, 6]], [[1.5, 0, -6], [10, .9, -.3]]].forEach((b, i) => test(i % 3, b[0], b[1], halls[cur].root.position));
  return best; }
let dn = null;
cv.onpointerdown = e => { dn = {x: e.clientX, y: e.clientY, m: 0}; cv.setPointerCapture(e.pointerId); };
cv.onpointermove = e => { if (!pano.on) { const bx = cv.getBoundingClientRect(); mx = (e.clientX - bx.left) / W * 2 - 1; my = (e.clientY - bx.top) / HT * 2 - 1; }
  if (dn) { const dx = e.clientX - dn.x, dy = e.clientY - dn.y; dn.m += Math.abs(dx) + Math.abs(dy); dn.x = e.clientX; dn.y = e.clientY; if (dn.m > 6) stage.classList.add('drag');
    if (mode === 'hall') { th -= dx * .006; spin.v = 0; ph = Math.max(.35, Math.min(1.25, ph - dy * .004)); } if (mode === 'room') { yaw += dx * .004; pit += dy * .003; } if (pano.on) { pano.idle = false; const k = 2 * Math.atan(Math.tan(pc.fov * RAD / 2) * pc.aspect) / W * 1.15; pano.yaw -= dx * k; pano.pit += dy * k; pano.vy = -dx * k * 30; pano.vp = dy * k * 30; } }
  else if (e.pointerType === 'mouse' && mode !== 'room' && mode !== 'pano') { const i = pick(e); if (i !== hov) hover(i); } };
cv.onpointerup = e => { const tap = dn && dn.m < 7; dn = null; stage.classList.remove('drag'); if (tap && !tw) { const i = pick(e); if (i >= 0) { hover(-1); mode === 'street' ? go('hall', i) : mode === 'hall' && (cur ? go('room', i) : go360(i)); } } };
cv.onpointercancel = () => { dn = null; stage.classList.remove('drag'); }; cv.onpointerleave = () => hover(-1);

/* ---------- o'lcham ---------- */
let dpr = Math.min(devicePixelRatio || 1, 1.75);
function size() { W = stage.clientWidth; HT = stage.clientHeight; tall = W / HT < .95; R.setPixelRatio(pano.on ? Math.min(devicePixelRatio || 1, pano.ratio) : dpr); marks.forEach(m => m.sz = null); pano.seen = ''; R.shadowMap.needsUpdate = true;
  R.setSize(W, HT, false); cam.aspect = W / HT;
  halls[0].root.position.set(tall ? 0 : -15.5, 0, tall ? -30 : 0); halls[1].root.position.set(tall ? 0 : 15.5, 0, 0); if (!tw) Object.assign(pose, copy(goal())); }
new ResizeObserver(size).observe(stage); new IntersectionObserver(x => seen = x[0].isIntersecting).observe(stage);

/* ---------- kadr ---------- */
const ease = k => k < .5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2, mix = (a, b, k) => a + (b - a) * k;
let last = 0, slow = 0, P = V();
const box2 = m => m.sz ||= [m.e.offsetWidth, m.e.offsetHeight], fresh = () => { marks.forEach(m => m.sz = null); pano.seen = ''; }; // yorliq o'lchamini har kadrda o'lchamaslik uchun
document.fonts?.ready.then(() => fresh());
function step360(dt) {
  if (pano.aim) { const k = Math.min(1, dt * 5); let d = pano.aim[0] - pano.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); pano.yaw += d * k; pano.pit += (pano.aim[1] - pano.pit) * k; pano.zoom = Math.min(1, pano.zoom + dt * 2.4); }
  else if (!dn) { if (pano.idle && !calm && pano.still < 9) { pano.still += dt; pano.yaw += dt * .045 * Math.min(1, 9 - pano.still); } pano.yaw += pano.vy * dt; pano.pit += pano.vp * dt; const f = Math.exp(-dt * 4); pano.vy *= f; pano.vp *= f; }
  pano.pit = Math.max(-1.15, Math.min(1.25, pano.pit)); pc.aspect = W / HT; const h = tall ? 62 : 88; pc.fov = Math.min(84, 2 * Math.atan(Math.tan(h * RAD / 2) / pc.aspect) / RAD) * (1 - .3 * ease(pano.zoom)); pc.updateProjectionMatrix(); pc.lookAt(dir360(pano.yaw, pano.pit)); pc.updateMatrixWorld();
  const ch = tick360(dt), key = `${pano.yaw.toFixed(4)},${pano.pit.toFixed(4)},${pc.fov.toFixed(2)},${W},${HT},${pano.n},${!!pano.aim}`; if (!ch && key === pano.seen) return; // hech narsa o'zgarmasa, chizilmaydi
  if (key !== pano.seen) for (const m of marks) if (m.mode === 'pano' && m.node === pano.n) { P.copy(m.dir).applyMatrix4(pc.matrixWorldInverse); const [w, h] = box2(m), vis = P.z < -1; P.copy(m.dir).project(pc); const x = (P.x + 1) / 2 * W - w / 2, y = (1 - P.y) / 2 * HT - h / 2, ok = vis && x > -w && x < W; m.e.style.visibility = ok ? '' : 'hidden'; if (ok) { m.e.style.transform = `translate(${x.toFixed(1)}px,${Math.max(70, y).toFixed(1)}px)`; m.e.style.opacity = pano.aim ? 0 : 1; } }
  pano.seen = key; R.render(ps, pc);
}
function step(dt, time) {
  if (pano.on) return step360(dt);
  smx += (mx - smx) * Math.min(1, dt * 3); smy += (my - smy) * Math.min(1, dt * 3); if (mode === 'hall' && !dn && !tw && !calm) th += Math.cos(time * .25) * .035 * dt;
  const g = goal();
  if (tw) { tw.k = Math.min(1, tw.k + dt / tw.d); const e = ease(tw.k), a = tw.a; pose.p.lerpVectors(a.p, g.p, e); pose.t.lerpVectors(a.t, g.t, e); if (tw.dive) { pose.p.lerpVectors(a.p, tw.dive, e * .8); pose.t.lerpVectors(a.t, tw.dive, e); } if (tw.hop) { const up = Math.sin(e * Math.PI); pose.p.y += up * 7; } for (const k of ['f', 'dark', 'ox', 'oy']) pose[k] = mix(a[k], g[k], e); if (tw.k >= 1) tw = null; }
  else Object.assign(pose, g);
  cam.position.copy(pose.p); cam.lookAt(pose.t); cam.fov = pose.f; cam.setViewOffset(W, HT, pose.ox * W, pose.oy * HT, W, HT); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  const dk = pose.dark; scene.fog.near = mix(60, .1, Math.min(1, dk * 1.3)); scene.fog.far = mix(260, 1, Math.min(1, dk * 1.15) ** .5); street.sky.material.color.setScalar(1 - dk); street.visible = dk < .999; scene.background = BG;
  halls.forEach((h, i) => { const me = i === cur, o = me ? dk : 0; h.root.visible = me || dk < .75; h.hot += ((mode === 'street' && hov === i ? 1 : 0) - h.hot) * Math.min(1, dt * 7); const up = Math.min(1, o * 1.25); h.shell.position.y = up * up * 16; h.shell.visible = o < .78;
    const op = 1 - Math.max(0, Math.min(1, (o - .3) / .45)); for (const m of h.shellMats) { if (!m.userData.o && !m.map?.image?.src) m.transparent = op < 1; m.opacity = op * (m.userData.o ? m.userData.o * (1 + h.hot * .9) : 1); }
    h.front.intensity = (1.8 + h.hot * 3) * (1 - o); h.pad.material.opacity = me ? .22 + .12 * h.hot : .22 * (1 - dk); h.ceil.visible = me && cam.position.y < H; });
  const c = halls[cur].root.position; if (!cur) halls[0].ceil.visible = false; const inR = Math.max(0, Math.min(1, (6 - cam.position.y) / 4)) * dk; inner.position.copy(c); inner.children.forEach(l => l.intensity = l.userData.i * mix(.5, .85, dk)); sun.intensity = 1.15 * dk * (1 - inR * .72); sun.position.set(c.x - 8, 22, c.z + 9); sun.target.position.copy(c); hemi.intensity = mix(.55, .6, dk) - inR * .28;
  street.cars.forEach(k => { const u = k.userData; u.x += u.dir * u.v * dt * (calm ? 0 : 1); if (Math.abs(u.x) > 75) u.x = -75 * u.dir; k.position.set(u.x, 0, u.z + u.dir * 1.9); });
  const put = []; // yorliqlar bir-birini yopmasin
  for (const m of marks) if (m.mode === mode && !m.e.hidden) { P.copy(m.at()).project(cam); const [w, h] = box2(m); put.push({m, w, h, x: Math.max(8, Math.min(W - w - 8, (P.x + 1) / 2 * W - w / 2)), y: Math.max(62, (1 - P.y) / 2 * HT - h - 18)}); }
  put.sort((a, b) => a.y - b.y).forEach((q, i) => { for (const o of put.slice(0, i)) if (q.x < o.x + o.w + 4 && o.x < q.x + q.w + 4 && q.y < o.y + o.h + 4) q.y = o.y + o.h + 4; q.m.e.style.transform = `translate(${q.x}px,${q.y}px)`; q.m.e.style.opacity = tw ? Math.max(0, tw.k * 4 - 3) : 1; });
  R.render(scene, cam);
}
function frame(ms) { requestAnimationFrame(frame); if (!seen || window.HOLD) { last = ms; return; } const raw = (ms - last) / 1000, dt = Math.min(.05, raw); last = ms;
  if (pano.on) { if (dn || pano.aim) { if (raw > .045) slow += 2; else slow = Math.max(0, slow - 1); if (slow > 40 && pano.ratio > 1) { pano.ratio = Math.max(1, pano.ratio * .75); slow = 0; size(); } } } else if (raw > .034) slow++; else slow = Math.max(0, slow - 1); if (!pano.on && slow > 50 && dpr > .8) { dpr = Math.max(.8, dpr * .8); slow = 0; size(); } step(dt, ms / 1000); }
addEventListener('ng-lang', ui); document.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { // pastdagi suratlar sayrni o'sha xonada ochadi
  if (cur) { cur = 0; setLamps(0); } if (mode === 'room') mode = 'street'; tw = null; th = tall ? 1.05 : .55; ph = tall ? .72 : .86; $('.frame').scrollIntoView({behavior: calm ? 'auto' : 'smooth', block: 'center'}); go360(+b.dataset.go); });
window.NG = {step, go, go360, pano, size}; setLamps(0); ui(); size(); step(0, 0); requestAnimationFrame(frame); $('#load').classList.add('off');
}
try { start(); } catch (e) { console.error(e); $('#load').classList.add('off'); $('.frame').hidden = true; document.querySelectorAll('.shot').forEach(b => { b.disabled = true; }); $('#lede').dataset.t = 'no3d'; $('#lede').textContent = tr('no3d'); }
}
