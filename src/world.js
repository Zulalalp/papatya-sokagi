// Vintage dükkan: gerçekçi yüzeyler (CC0 fotoğraf dokuları) ve taranmış mobilyalarla 4 bölüm + gizli oda.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PER_STAND, STANDS_N, standCode, libGeometry, flowerMaterial } from './flowers.js';
import { ROOMS, KEYS, STICKERS } from './data.js';

export function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const H = 4.2;
export const colliders = [], camBlocks = [], vases = [], stands = [];
export const addCol = (x, z, w, d, h = 1) => { const c = { x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, h }; colliders.push(c); return c; };
export function roomAt(x, z) { if (x > 24) return 4; return z > 0 ? (x > 0 ? 0 : 1) : (x > 0 ? 2 : 3); }
export const kind = (v) => v.room % 2 ? 'pot' : v.i % 3 === 1 ? 'antique' : 'ceramic';

// yüzey: [tekrar başına metre, ortalama doğrusal renk]
const SURF = { parquet: 2.6, checker: 2.4, patio: 3.2, plaster: 3, brick: 2.3, planks: 1.7, oak: 1.3, stone: 2.6, path: 2.4, fabric: 1.1, grass: 2.6, dark: 1.6 };
const canvasTex = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

export function buildWorld(scene, A) {
  const R = rng(77), bins = {}, col = new THREE.Color(), avg = {};
  for (const k in SURF) { const c = document.createElement('canvas'); c.width = c.height = 1; const g = c.getContext('2d'); g.drawImage(A.tex[k].map.image, 0, 0, 1, 1); const d = g.getImageData(0, 0, 1, 1).data; avg[k] = new THREE.Color().setRGB(d[0] / 255, d[1] / 255, d[2] / 255, THREE.SRGBColorSpace); }
  // tint: hedef pastel renk (dokunun ortalaması bu renge çekilir) | null = dokunun kendi rengi | sayı = parlaklık çarpanı
  const setTint = (k, tint) => { if (tint == null) col.setRGB(1, 1, 1); else if (typeof tint === 'number') col.setScalar(tint); else { col.set(tint); const a = avg[k]; col.setRGB(Math.min(3, col.r / a.r), Math.min(3, col.g / a.g), Math.min(3, col.b / a.b)); } };
  const S = (k, tint, geo, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.scale(sx, sy, sz); g.computeVertexNormals && geo.type === 'BoxGeometry' && g.computeVertexNormals();
    const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2), s = SURF[k], ox = rx || ry || rz ? 0 : x, oy = rx || ry || rz ? 0 : y, oz = rx || ry || rz ? 0 : z;
    for (let i = 0; i < p.count; i += 3) { const a = Math.abs(n.getX(i)), b = Math.abs(n.getY(i)), c = Math.abs(n.getZ(i)), ax = b > a && b > c ? 0 : a > c ? 1 : 2; for (let j = i; j < i + 3; j++) { const X = p.getX(j) + ox, Y = p.getY(j) + oy, Z = p.getZ(j) + oz; uv[j * 2] = (ax === 1 ? Z : X) / s; uv[j * 2 + 1] = (ax === 0 ? Z : Y) / s; } }
    if (sx > sy * 3 && sx > sz * 3 && (k === 'oak' || k === 'dark')) for (let i = 0; i < p.count; i++) { const t = uv[i * 2]; uv[i * 2] = uv[i * 2 + 1]; uv[i * 2 + 1] = t; }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(1, 1, 1)));
    setTint(k, tint); const c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) c.set([col.r, col.g, col.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); (bins[k] ||= []).push(g);
  };
  const BOX = new THREE.BoxGeometry(1, 1, 1), box = (k, tint, x, y, z, w, h, d, ry = 0, rx = 0, rz = 0) => S(k, tint, BOX, x, y, z, rx, ry, rz, w, h, d);

  /* taranmış modeller: örneklenmiş (instanced) yerleşim */
  const inst = {}, put = (n, x, y, z, ry = 0, s = 1, solid = null) => { const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(s, s, s)); (inst[n] ||= []).push(m); if (solid) { const c = Math.abs(Math.cos(ry)), q = Math.abs(Math.sin(ry)); addCol(x, z, solid[0] * c + solid[1] * q, solid[0] * q + solid[1] * c, solid[2] ?? 1); } };

  const CREAM = '#ece2d0', WAINS = '#e8decb', TRIM = '#a88a6b', BLUSH = '#ecd7cc', SAGE = '#d0dac7', LILAC = '#d5c7db';
  /* zeminler */
  box('parquet', '#c9ab8a', 12, -.05, 10, 24, .1, 20); box('checker', 1.85, 12, -.05, -10, 24, .1, 20); box('patio', '#cfc3b0', -12, -.05, 10, 24, .1, 20); box('grass', '#8b9c70', -12, -.05, -10, 24, .1, 20); box('dark', 1.8, 29, -.05, -10, 10, .1, 10);
  box('grass', '#8b9c70', 0, -.09, 0, 90, .06, 80);
  const disc = new THREE.CylinderGeometry(1, 1, 1, 40); S('path', 1.5, disc, -12, .0, -10, 0, 0, 0, 3, .02, 3); box('path', 1.5, -12, 0, -4, 1.7, .016, 7.6); box('path', 1.5, -4.6, 0, -10, 9, .016, 1.7);
  /* duvarlar */
  const ST = { p0: ['plaster', BLUSH, WAINS], p2: ['plaster', SAGE, '#e4e3d3'], p4: ['fabric', LILAC, '#e6dccb'], br: ['brick', '#dccdbf'] };
  const face = (st, axis, c, a, b, y0, y1, dir) => { const m = (a + b) / 2, y = (y0 + y1) / 2, X = (k, t, off, yy, hh, th) => axis === 'x' ? box(k, t, c + dir * off, yy, m, th, hh, b - a) : box(k, t, m, yy, c + dir * off, b - a, hh, th); const [k, t, w] = ST[st]; X(k, t, .14, y, y1 - y0, .04); if (w && y0 < .1) { const top = Math.min(1.12, y1); X('planks', w, .165, top / 2, top, .03); X('planks', w, .185, .09, .18, .05); if (y1 > 1.12) X('planks', w, .195, 1.14, .06, .07); } if (w && y1 > 4) X('planks', w, .185, 4.1, .18, .06); };
  const wall = (axis, c, a, b, plus, minus, y0 = 0, y1 = H, solid = true) => { const m = (a + b) / 2; axis === 'x' ? box('plaster', CREAM, c, (y0 + y1) / 2, m, .26, y1 - y0, b - a) : box('plaster', CREAM, m, (y0 + y1) / 2, c, b - a, y1 - y0, .26); if (plus) face(plus, axis, c, a, b, y0, y1, 1); if (minus) face(minus, axis, c, a, b, y0, y1, -1); if (solid && y0 === 0) axis === 'x' ? addCol(c, m, .36, b - a, H) : addCol(m, c, b - a, .36, H); };
  const doorway = (axis, c, a, b, half, plus, minus) => { const m = (a + b) / 2; wall(axis, c, a, m - half, plus, minus); wall(axis, c, m + half, b, plus, minus); wall(axis, c, m - half, m + half, plus, minus, 3); for (const s of [-1, 1]) axis === 'x' ? box('planks', TRIM, c, 1.5, m + s * half, .46, 3, .14) : box('planks', TRIM, m + s * half, 1.5, c, .14, 3, .46); axis === 'x' ? box('planks', TRIM, c, 3.06, m, .48, .18, half * 2 + .34) : box('planks', TRIM, m, 3.06, c, half * 2 + .34, .18, .48); };
  doorway('z', 0, 0, 24, 2, 'p0', 'p2'); doorway('z', 0, -24, 0, 2, 'br', 'br'); doorway('x', 0, 0, 20, 2, 'p0', 'br'); doorway('x', 0, -20, 0, 2, 'p2', 'br');
  wall('x', 24, 0, 20, 'br', 'p0'); wall('z', -20, 0, 24, 'p2', 'br'); doorway('x', 24, -20, 0, 1, 'p4', 'p2'); wall('z', -15, 24, 34, 'p4', 'br'); wall('z', -5, 24, 34, 'br', 'p4'); wall('x', 34, -15, -5, 'br', 'p4');
  // vitrin duvarı: gerçek açıklıklı pencereler
  addCol(12, 20, 24, .36, H); for (const [a, b] of [[0, 2.2], [7.8, 16.2], [21.8, 24]]) wall('z', 20, a, b, 'br', 'p0', 0, H, false);
  const glass = [], pane = (x, y, z, w, h, ry, rx = 0) => { const g = new THREE.PlaneGeometry(w, h); g.rotateX(rx); g.rotateY(ry); g.translate(x, y, z); glass.push(g); };
  for (const x of [5, 19]) { wall('z', 20, x - 2.8, x + 2.8, 'br', 'p0', 0, .8, false); wall('z', 20, x - 2.8, x + 2.8, 'br', 'p0', 3.3, H, false); pane(x, 2.05, 20, 5.6, 2.5, 0); box('planks', CREAM, x, .82, 19.86, 5.8, .07, .5); box('planks', CREAM, x, 3.3, 19.95, 5.8, .1, .4); for (let i = 0; i <= 4; i++) box('planks', CREAM, x - 2.8 + i * 1.4, 2.05, 20, i % 4 ? .06 : .12, 2.5, i % 4 ? .1 : .4); box('planks', CREAM, x, 2.6, 20, 5.6, .05, .1); }
  box('planks', '#93a78f', 12, 1.25, 19.8, 1.3, 2.5, .08); for (const s of [-1, 1]) box('planks', CREAM, 12 + s * .75, 1.3, 19.8, .18, 2.6, .16); box('planks', CREAM, 12, 2.62, 19.8, 1.7, .18, .16); for (const y of [.65, 1.75]) box('planks', '#a9bba4', 12, y, 19.75, .95, y > 1 ? 1.1 : .75, .03);
  // tavanlar ve kirişler
  for (const [x, z, w, d] of [[12, 10, 24, 20], [12, -10, 24, 20], [29, -10, 10, 10]]) { box('planks', '#fffaf0', x, H + .05, z, w, .1, d); for (let i = 1; i < w / 4; i++) box('oak', '#b79c80', x - w / 2 + i * 4, H - .1, z, .2, .22, d); }
  // sera
  const FR = '#e3e6da'; for (let i = 0; i <= 12; i++) { box('planks', FR, -24 + i * 2, 2.1, 20, .07, H, .1); if (i <= 10) box('planks', FR, -24, 2.1, i * 2, .1, H, .07); }
  for (const y of [.86, 2.5, H]) { box('planks', FR, -12, y, 20, 24, .07, .12); box('planks', FR, -24, y, 10, .12, .07, 20); } box('brick', '#d9c4b4', -12, .42, 20, 24, .84, .26); box('brick', '#d9c4b4', -24, .42, 10, .26, .84, 20); addCol(-12, 20, 24, .36, H); addCol(-24, 10, .36, 20, H);
  pane(-12, 2.5, 20, 24, 3.4, 0); pane(-24, 2.5, 10, 20, 3.4, Math.PI / 2); for (let i = 0; i <= 12; i++) for (const s of [-1, 1]) box('planks', FR, -24 + i * 2, H + .95, 10 + s * 5, .07, .08, 10.2, 0, s * .19); box('planks', FR, -12, H + 1.9, 10, 24, .12, .12); for (const s of [-1, 1]) { pane(-12, H + .95, 10 + s * 5, 24, 10.2, 0, Math.PI / 2 + s * .19); for (const q of [2.5, 7.5]) box('planks', FR, -12, H + 1.9 - q * .19, 10 + s * q, 24, .05, .06); }
  const gm = new THREE.Mesh(mergeGeometries(glass), new THREE.MeshPhysicalMaterial({ color: '#e8f3f1', transparent: true, opacity: .1, roughness: .06, metalness: 0, envMapIntensity: 1.5, side: THREE.DoubleSide, depthWrite: false })); scene.add(gm);
  // bahçe duvarı
  box('stone', 1.5, -12, .6, -20, 24, 1.2, .5); box('stone', 1.5, -24, .6, -10, .5, 1.2, 20); box('path', 1.7, -12, 1.24, -20, 24.2, .09, .62); box('path', 1.7, -24, 1.24, -10, .62, .09, 20.2); addCol(-12, -20, 24.4, .9, 1.2); addCol(-24, -10, .9, 20.4, 1.2);

  /* tezgâhlar, vazolar, etiketler */
  const boards = [], font = '"Palatino Linotype",Palatino,Georgia,serif';
  const paperG = (g, x, y, w, h) => { g.fillStyle = '#f3ead8'; g.fillRect(x, y, w, h); for (let i = 0; i < w * h / 900; i++) { g.fillStyle = `rgba(120,90,50,${Math.random() * .05})`; g.fillRect(x + Math.random() * w, y + Math.random() * h, 1 + Math.random() * 14, 1); } };
  // raflarda yalnızca harita kodu yazar; hangi çiçeğin nereye ait olduğu haritadan bulunur
  const signTex = canvasTex(2048, 1536, (g) => { g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 0; i < STANDS_N; i++) { const x = i % 4 * 512, y = Math.floor(i / 4) * 256; paperG(g, x, y, 512, 128); g.strokeStyle = '#a88f6d'; g.lineWidth = 3; g.strokeRect(x + 10, y + 10, 492, 108); g.fillStyle = '#4d3b2b'; g.font = `bold 84px ${font}`; g.fillText(standCode(i), x + 110, y + 68); g.fillRect(x + 196, y + 30, 2, 68); g.font = `italic 42px ${font}`; g.fillText(ROOMS[Math.floor(i / 6)].n, x + 350, y + 67, 280); } });
  const card = (list, w, h, u0, v0, u1, v1, x, y, z, ry) => { const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv; for (let q = 0; q < 4; q++) uv.setXY(q, u0 + (u1 - u0) * uv.getX(q), v0 + (v1 - v0) * uv.getY(q)); g.rotateY(ry); g.translate(x, y, z); list.push(g); };
  ROOMS.slice(0, 4).forEach((rm, room) => [0, 1, 2, 3, 4, 5].forEach((k) => {
    const s = room * 6 + k, x = rm.cx + [-7.5, 0, 7.5][k % 3], z = rm.cz + (k < 3 ? -6 : 6), f = k < 3 ? 1 : -1, [wk, wt, lt] = [['oak', '#cdb08e', '#b3936f'], ['planks', '#b9c9b2', '#9db096'], ['planks', '#b8c4cb', '#9aa8b0'], ['oak', '#c2a582', '#a48863']][room], ry = f > 0 ? 0 : Math.PI;
    stands[s] = { s, x, z, face: f, room }; addCol(x, z, 5.1, 1.6, 1.2);
    box(wk, wt, x, .44, z + f * .42, 5.1, .06, .8); box(wk, wt, x, .9, z - f * .37, 5.1, .06, .82); box(wk, lt, x, .66, z + f * .04, 5.1, .42, .04); box(wk, lt, x, .345, z + f * .79, 5.1, .14, .035); box(wk, lt, x, .8, z - f * .0, 5.1, .14, .035); box(wk, lt, x, .12, z + f * .42, 5, .04, .7);
    for (const sx of [-2.48, 0, 2.48]) { box(wk, lt, x + sx, .21, z + f * .74, .09, .42, .09); box(wk, lt, x + sx, .44, z - f * .72, .09, .88, .09); } for (const sx of [-2.48, 2.48]) box(wk, lt, x + sx, 1.55, z - f * .74, .08, 3.1, .08); box(wk, lt, x, 3.06, z - f * .74, 5.2, .09, .12); box('oak', '#a98d70', x, 2.68, z - f * .74, 2.6, .66, .05);
    camBlocks.push({ x0: x - 2.6, x1: x + 2.6, z0: z - f * .74 - .1, z1: z - f * .74 + .1, y0: 2.2, h: 3.2 });
    const su = s % 4 / 4, sv = 1 - Math.floor(s / 4) * 256 / 1536; for (const d of [1, -1]) card(boards, 2.44, .56, su, sv - 128 / 1536, su + .25, sv, x, 2.68, z - f * .74 + d * .03, d > 0 ? 0 : Math.PI);
    for (let c = 0; c < PER_STAND; c++) { const front = c >= 3, i = s * PER_STAND + c, vx = x + f * (c % 3 - 1) * 1.62, vz = z + f * (front ? .42 : -.36); vases[i] = { i, x: vx, y: front ? .47 : .93, z: vz, face: f, room }; }
  }));
  for (const [l, t] of [[boards, signTex]]) { const m = new THREE.Mesh(mergeGeometries(l), new THREE.MeshStandardMaterial({ map: t, roughness: .9 })); m.receiveShadow = true; scene.add(m); }
  // saksılar: sırlı seramik, mavi-beyaz antika ve kil. Renkleri çiçeğe göre değil karışık dağılır.
  const mm = new THREE.Matrix4(), VK = { ceramic: ['ceramic_vase_02', 1.6, .47], antique: ['antique_ceramic_vase_01', 1.15, .49], pot: ['planter_pot_clay', 1.75, .37] }, WIDE = 1.28, GLAZE = ['#f1e7d8', '#cfdccb', '#e9c9c2', '#c9d6e2', '#eadba9', '#d9cbe0'];
  const potMatrix = (i, o = new THREE.Matrix4()) => { const v = vases[i], s = VK[kind(v)][1]; return o.makeRotationY(i * 1.7).scale(new THREE.Vector3(s * WIDE, s, s * WIDE)).setPosition(v.x, v.y, v.z); };
  const potGeo = {}; for (const [k, [n]] of Object.entries(VK)) potGeo[k] = mergeGeometries(A.props[n].map((pr) => { const g = new THREE.BufferGeometry(), src = pr.geo.attributes.position, P = new Float32Array(src.count * 3); for (let i = 0; i < src.count; i++) { P[i * 3] = src.getX(i); P[i * 3 + 1] = src.getY(i); P[i * 3 + 2] = src.getZ(i); } g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(pr.geo.index ? Array.from(pr.geo.index.array) : [...Array(src.count).keys()]); return g.applyMatrix4(pr.mx); }));
  for (const [k, [n]] of Object.entries(VK)) { for (let room = 0; room < 4; room++) { const l = vases.filter((v) => kind(v) === k && v.room === room); if (l.length) for (const pr of A.props[n]) { const mat = pr.mat.clone(); if (k === 'ceramic') { mat.roughness = .55; } const im = new THREE.InstancedMesh(pr.geo, mat, l.length); l.forEach((v, j) => { im.setMatrixAt(j, potMatrix(v.i, mm).multiply(pr.mx)); col.set('#ffffff'); if (k === 'ceramic') col.set(GLAZE[v.i * 7 % 6]); if (k === 'pot') col.setRGB(1.35, 1.3, 1.25); im.setColorAt(j, col); }); im.castShadow = im.receiveShadow = true; im.computeBoundingSphere(); scene.add(im); } } }
  for (const v of vases) v.top = VK[kind(v)][2];
  const ribbon = new THREE.InstancedMesh(new THREE.TorusGeometry(.115, .014, 8, 28).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#d9b25c', roughness: .3, metalness: .85 }), vases.length); ribbon.frustumCulled = false; ribbon.castShadow = true; scene.add(ribbon);
  const setVaseDone = (i, on) => { const v = vases[i], r = (kind(v) === 'pot' ? 1.95 : kind(v) === 'antique' ? 1.02 : 1.08) * WIDE; ribbon.setMatrixAt(i, on ? mm.makeScale(r, 1.2, r).setPosition(v.x, v.y + v.top - .015, v.z) : mm.makeScale(0, 0, 0)); ribbon.instanceMatrix.needsUpdate = true; };

  /* süs çiçekleri: toplanan 16 türün dışındakiler; kovalarda, vitrinde ve asılı durur */
  const decoL = {}, dq = new THREE.Quaternion(), dq2 = new THREE.Quaternion(), YA = new THREE.Vector3(0, 1, 0), deco = (n, x, y, z, yaw, tilt, dir, s) => { dq.setFromAxisAngle(new THREE.Vector3(Math.sin(dir), 0, -Math.cos(dir)), -tilt); dq2.setFromAxisAngle(YA, yaw); (decoL[n] ||= []).push(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), dq.clone().multiply(dq2), new THREE.Vector3(s, s, s))); };
  const bunch = (names, x, y, z, n, s = .8, r = .07, open = .42) => { for (let k = 0; k < n; k++) { const u = Math.sqrt((k + .4) / n), a = k * 2.39996 + x; deco(names[k % names.length], x + Math.cos(a) * r * u, y, z + Math.sin(a) * r * u, k * 1.9, u * open, a, s * (.88 + R() * .24)); } };
  const MIX = [['Kozmos', 'Yıldız Çiçeği'], ['Hezaren', 'Lisyantus'], ['Krizantem', 'Tavşan Kuyruğu'], ['Aynısefa', 'Kozmos'], ['Kamelya', 'Frezya'], ['Şebboy', 'Lisyantus'], ['Yıldız Çiçeği', 'Küre Amarant'], ['Frezya', 'Düğün Çiçeği']]; let mx = 0; const mix = () => MIX[mx++ % MIX.length];

  /* mobilyalar */
  const HP = Math.PI / 2, rug = (x, z, w, d, a, b) => { box('fabric', b, x, .006, z, w, .012, d); box('fabric', a, x, .011, z, w - .3, .012, d - .3); box('fabric', b, x, .0145, z, w - .75, .012, d - .75); box('fabric', a, x, .017, z, w - .85, .012, d - .85); };
  const pic = (n, axis, c, m, y, d, s) => put(n, axis === 'x' ? c + d * .18 : m, y, axis === 'x' ? m : c + d * .18, axis === 'x' ? d * HP : d > 0 ? 0 : Math.PI, s);
  // Çiçekçi köşeleri: vitrin saksıları, basamaklı sergiler, paket kâğıtları, kara tahta, kuru çiçek askıları
  function shopFront() {
    const cyl = new THREE.CylinderGeometry(1, 1, 1, 20), pot = (x, y, z, s = .9) => put('planter_pot_clay', x, y, z, x * 3, s);
    for (const wx of [5, 19]) for (let i = 0; i < 7; i++) { const x = wx - 2.4 + i * .8; i % 2 ? (put('ceramic_vase_02', x, .86, 19.78, i, .85), bunch(mix(), x, 1, 19.78, 8, .8, .04, .5)) : (pot(x, .86, 19.78, 1), bunch(['Petunya', 'Sardunya', 'Begonya'].slice(i / 2 % 3, i / 2 % 3 + 1), x, .98, 19.78, 8, 1, .08, .6)); }
    for (const sx of [9.3, 14.7]) { addCol(sx, 19.3, 1.8, 1.1, 1.3); for (let t = 0; t < 3; t++) { const y = .3 + t * .38, z = 18.98 + t * .32; box('planks', '#b9c9b2', sx, y, z, 1.8, .045, .32); for (const e of [-.84, .84]) box('planks', '#9db096', sx + e, y / 2, z, .05, y, .05); for (let i = 0; i < 4; i++) { const x = sx - .66 + i * .44; put(i % 2 ? 'wooden_bucket_02' : 'planter_pot_clay', x, y + .02, z, i, i % 2 ? .75 : .95); bunch(mix(), x, y + .1, z, 9, .8, .07, .45); } } }
    // paket masası arkası: tahta, kâğıt ruloları, kurdeleler
    box('oak', '#9b7f62', 23.8, 2.3, 11.6, .06, 1.35, 2.7); const bt = canvasTex(1024, 512, (g) => { g.fillStyle = '#3d4a42'; g.fillRect(0, 0, 1024, 512); for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * .03})`; g.fillRect(Math.random() * 1024, Math.random() * 512, 90, 3); } g.textAlign = 'center'; g.fillStyle = '#f3ecdc'; g.font = `italic bold 84px ${font}`; g.fillText('Papatya Sokağı', 512, 112); g.font = `italic 46px ${font}`; g.fillText('Çiçekçisi', 512, 172); g.font = `38px ${font}`; g.fillStyle = '#ecd9b4'; g.fillText('Buket · Düğün · Saksı · Gönülden hediye', 512, 268); g.fillStyle = '#e7c3bd'; g.fillText('Her pazartesi taze çiçek', 512, 338); g.fillStyle = '#cbdcc4'; g.fillText('Kapıdan bir tebessümle girilir', 512, 408); g.strokeStyle = '#f3ecdc'; g.lineWidth = 3; g.strokeRect(26, 26, 972, 460); });
    const bm = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 1.2).rotateY(-HP), new THREE.MeshStandardMaterial({ map: bt, roughness: .95 })); bm.position.set(23.765, 2.3, 11.6); scene.add(bm);
    for (const y of [1.0, 1.32]) for (const e of [-1.25, 1.25]) box('oak', '#9b7f62', 23.72, y + .04, 11.6 + e, .22, .2, .05);
    ['#e3b9b4', '#cbd8c2', '#e8dcb8', '#c5d0df'].forEach((c, i) => { const y = i < 2 ? 1.34 : 1.02, z = 11.6 + (i % 2 ? .62 : -.62); S('fabric', c, cyl, 23.7, y, z, HP, 0, 0, .075, 1.1, .075); });
    [['#d9a0a0', 9.3], ['#a9bf98', 9.45], ['#e6c48f', 9.6], ['#b9a3c9', 9.75]].forEach(([c, z]) => S('fabric', c, cyl, 20.72, 1.23, z, 0, 0, 0, .055, .09, .055)); box('fabric', '#dcc6a4', 20.95, 1.19, 9.62, .4, .012, .55, .2);
    // asılı saksılar
    for (const [x, z] of [[2.1, 18.4], [8.1, 18.2], [15.9, 18.2], [22, 18.4], [-3, 17.6], [-8.4, 17.6], [-15.6, 17.6], [-21, 17.6], [-8.4, 2.4], [-15.6, 2.4]]) { pot(x, 2.62, z, 1.15); for (const e of [-1, 1]) box('dark', 1.2, x + e * .1, 3.5, z, .008, 1.45, .008, 0, 0, e * .13); bunch(x > 0 ? ['Petunya', 'Sardunya'] : ['Begonya', 'Petunya'], x, 2.76, z, 14, 1.05, .1, 1.05); }
    // atölyede tavandan sarkan kuru çiçekler ve paket tezgâhı
    for (const z of [-7.9, -12.1]) { box('oak', '#a98d70', 12, 3.5, z, 15, .035, .035); for (let i = 0; i < 11; i++) { const x = 5 + i * 1.4, l = [['Saman Çiçeği'], ['Tavşan Kuyruğu'], ['Küre Amarant'], ['Pampas Otu'], ['Hezaren']][i % 5]; for (let k = 0; k < 6; k++) { const a = k * 2.4; deco(l[0], x + Math.cos(a) * .02, 3.5, z + Math.sin(a) * .02, k, Math.PI - .2 * Math.sqrt(k / 6), a, .95); } } }
    [['#e3b9b4', 11.3], ['#cbd8c2', 11.55]].forEach(([c, x]) => S('fabric', c, cyl, x, .97, -9.72, 0, .3, HP, .05, .7, .05)); bunch(['Kozmos', 'Lisyantus', 'Aynısefa'], 13, .95, -9.8, 10, .6, .08, .7);
    // salondaki kovalar
    for (const [x, z] of [[10.75, 8.6], [13.25, 8.6], [19.7, 13.4], [20.4, 13.9], [19.6, 14.2]]) { put('wooden_bucket_02', x, 0, z, x, 1.25, [.5, .5, .5]); bunch(mix(), x, .36, z, 16, 1.2, .18, .5); }
  }
  // Vitrin salonu
  rug(12, 10, 5.4, 3.8, '#c9a29b', '#e4d8c4'); put('round_wooden_table_01', 12, 0, 10, 0, .78, [.9, .9, .8]); put('tea_set_01', 12.22, .78, 10.2, .4, .7); put('ceramic_vase_02', 11.8, .78, 9.85, 0, 1.1); bunch(['Kamelya', 'Frezya', 'Yıldız Çiçeği'], 11.8, .98, 9.85, 14, .7, .05, .6); put('ArmChair_01', 10.3, 0, 10.9, 2.2, 1.05, [.9, .85, 1]); put('ArmChair_01', 13.7, 0, 10.9, -2.2, 1.05, [.9, .85, 1]);
  for (const z of [8.7, 9.9, 11.1]) put('painted_wooden_cabinet', 20.9, 0, z, -HP, 1, null); addCol(20.9, 9.9, .75, 3.7, 1.2); put('CashRegister_01', 20.9, 1.18, 9, -HP, .85); put('mantel_clock_01', 20.95, 1.18, 11.3, -HP, 1.2); put('brass_vase_03', 20.8, 1.18, 10.5, 0, 1.4); bunch(['Lisyantus', 'Kozmos', 'Tavşan Kuyruğu'], 20.8, 1.32, 10.5, 9, .62, .03, .5); put('book_encyclopedia_set_01', 21.05, 1.18, 10.3, -HP, .7);
  put('vintage_grandfather_clock_01', 23.55, 0, 6.6, -HP, 1.05, [.7, .5, 2.3]); put('vintage_cabinet_01', 23.42, 0, 14.6, -HP, 1.1, [2.25, .75, 2.4]); pic('vintage_telephone_wall_clock', 'x', 24, 8.1, 1.5, -1, 1.1); put('Sofa_01', .75, 0, 6.5, HP, 1.15, [1.85, .8, 1]); put('painted_wooden_cabinet_02', .62, 0, 14, HP, .95, [1, .72, 2.4]);
  shopFront();
  // Atölye
  put('WoodenTable_01', 12, 0, -10, 0, 1.65, [3, 1.1, .95]); put('jug_01', 11, .91, -10.1, .5, 1.2); put('book_encyclopedia_set_01', 12.6, .91, -10.25, 0, .9); put('wicker_basket_01', 13, .91, -9.8, .3, 1); put('metal_jug', 11.8, .91, -9.8, 0, .9);
  put('spinning_wheel_01', 21.8, 0, -4.4, 2.4, 1.35, [.8, .9, 1.3]); put('Rockingchair_01', 21.6, 0, -15.4, -1, 1.15, [.85, .85, 1]); put('wooden_bookshelf_worn', .55, 0, -5.4, HP, 1.05, [1.5, .65, 2.2]); put('vintage_cabinet_01', .62, 0, -14.6, HP, 1.1, [2.25, .75, 2.4]); put('wooden_ladder', 18, 0, -.75, .1, 1.5, [1.45, .8, 1.9]); put('painted_wooden_cabinet_02', 23.4, 0, -14.6, -HP, .95, [1, .72, 2.4]);
  // Sera
  put('planter_box_01', -12, 0, 10, 0, 2.1, [1.95, .9, .9]); put('potted_plant_02', -12, .5, 10, .4, 1.5); put('potted_plant_01', -11.35, .55, 10, 2, .8); put('potted_plant_01', -12.7, .55, 10, 4, .8);
  for (const [x, z, r] of [[-4, 8.7, 0], [-4, 11.3, 2], [-20, 8.8, 4], [-20, 11.3, 1]]) put('potted_plant_01', x, 0, z, r, 1.45, [.55, .55, 1.6]); put('painted_wooden_bench', -.62, 0, 15, -HP, 1.3, [1.5, .65, 1.1]); put('WoodenTable_01', -.72, 0, 5, HP, 1.4, [2.5, .95, .8]); put('potted_plant_04', -.72, .77, 4.4, 0, 1.6); put('potted_plant_04', -.72, .77, 5.6, 2, 1.3); put('watering_can_metal_01', -.72, .77, 5, .5, 1.3);
  // Bahçe: taş havuz, banklar, sokak lambaları, eğrelti ve çalılar
  const lathe = (p, n = 48) => new THREE.LatheGeometry(p.map(([a, b]) => new THREE.Vector2(a, b)), n); S('path', 1.75, lathe([[1.7, 0], [1.72, .42], [1.8, .46], [1.8, .54], [1.5, .54], [1.48, .1]]), -12, 0, -10); S('path', 1.75, lathe([[.32, 0], [.34, .12], [.16, .25], [.13, .85], [.2, .98], [.62, 1.16], [.74, 1.27], [.7, 1.29], [.12, 1.2], [.09, 1.5], [.14, 1.58], [.07, 1.68], [.001, 1.7]]), -12, 0, -10); addCol(-12, -10, 3.2, 3.2, .6);
  const water = new THREE.Mesh(new THREE.CircleGeometry(1.49, 40).rotateX(-HP), new THREE.MeshPhysicalMaterial({ color: '#7fa6a4', transparent: true, opacity: .72, roughness: .08, envMapIntensity: 1.6 })); water.position.set(-12, .4, -10); scene.add(water);
  const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(.016, 6, 5), new THREE.MeshStandardMaterial({ color: '#eef6f6', transparent: true, opacity: .7, roughness: .1 }), 150); drops.frustumCulled = false; scene.add(drops);
  put('painted_wooden_sofa', -17.4, 0, -10, HP, .95, [2.3, .8, 1.2]); put('painted_wooden_sofa', -6.6, 0, -10, -HP, .95, [2.3, .8, 1.2]); for (const [x, z] of [[-22, -6.4], [-22, -14.2], [-2, -6.4], [-2, -14.2]]) put('street_lamp_01', x, 0, z, HP, .85, [.35, .35, 3.4]);
  for (let i = 0; i < 9; i++) put(['fern_02', 'periwinkle_plant', 'calathea_orbifolia_01'][i % 3], -23.1 + i * 2.55, 0, -19.45, i * 3.14, .85); for (let i = 0; i < 7; i++) put(['periwinkle_plant', 'fern_02', 'calathea_orbifolia_01'][i % 3], -23.5, 0, -17.6 + i * 2.5, HP, .85);
  // Gizli oda
  rug(29, -10, 5, 3.6, '#b9a0c0', '#e6d8c3'); put('CoffeeTable_01', 29, 0, -10, 0, .9, [1.4, .9, .5]); put('tea_set_01', 29, .48, -10, 0, .7); put('Sofa_01', 29, 0, -5.75, Math.PI, 1.2, [1.9, .8, 1]); put('treasure_chest', 32.9, 0, -10, -HP, 1.2, [1.15, .65, .8]); put('ArmChair_01', 31.9, 0, -7.2, -2.3, 1.05, [.9, .9, 1]); put('wooden_bookshelf_worn', 29, 0, -14.5, 0, 1.05, [1.5, .65, 2.2]); put('vintage_grandfather_clock_01', 26.2, 0, -14.6, 0, 1, [.65, .5, 2.2]); put('Rockingchair_01', 25.6, 0, -6.4, 2.5, 1.1, [.8, .8, 1]);
  pic('ornate_mirror_01', 'x', 34, -10, 2.2, -1, 1.9); pic('fancy_picture_frame_02', 'z', -15, 31.6, 2.3, 1, 1.5); pic('fancy_picture_frame_01', 'z', -5, 26.4, 2.3, -1, 1.6);
  // Tablolar, aynalar, avizeler
  for (const [m, n, s] of [[3.2, 'fancy_picture_frame_01', 1.7], [7.2, 'hanging_picture_frame_03', 1.5], [16.8, 'ornate_mirror_01', 1.4], [20.8, 'fancy_picture_frame_02', 1.4]]) { pic(n, 'z', 0, m, 2.35, 1, s); pic(n, 'z', 0, 24 - m, 2.35, -1, s); }
  pic('fancy_picture_frame_02', 'x', 0, 6.5, 2.4, 1, 1.4); pic('fancy_picture_frame_01', 'x', 24, 3.2, 2.35, -1, 1.7); pic('hanging_picture_frame_03', 'x', 24, 17.6, 2.35, -1, 1.5); pic('fancy_picture_frame_01', 'x', 24, -4.5, 2.35, -1, 1.7); pic('fancy_picture_frame_02', 'z', -20, 5, 2.4, 1, 1.4); pic('fancy_picture_frame_01', 'z', -20, 18.6, 2.4, 1, 1.7);
  for (const [x, z] of [[4.5, 10], [12, 10], [19.5, 10], [4.5, -10], [12, -10], [19.5, -10], [29, -10]]) { put('Chandelier_02', x, H - 1.25, z, x, 1.25); }

  // Gizli kapı
  const door = new THREE.Group(); door.position.set(24, 0, -11); const dk = (t) => { const g = A.tex.planks, m = new THREE.MeshStandardMaterial({ map: g.map, normalMap: g.normalMap, roughness: .75 }); setTint('planks', t); m.color.copy(col); return m; }, brass = new THREE.MeshStandardMaterial({ color: '#c9a35a', metalness: .9, roughness: .3 });
  const slab = new THREE.Mesh(new THREE.BoxGeometry(.1, 2.95, 1.9), dk('#b7a0c0')); slab.position.set(0, 1.48, 1); door.add(slab); for (const s of [-1, 1]) { for (const [y, h] of [[.75, 1], [2.05, 1.3]]) { const p = new THREE.Mesh(new THREE.BoxGeometry(.03, h, 1.4), dk('#c6b2ce')); p.position.set(s * .06, y, 1); door.add(p); } const kn = new THREE.Mesh(new THREE.SphereGeometry(.045, 16, 12), brass); kn.position.set(s * .12, 1.25, 1.8); const pl = new THREE.Mesh(new THREE.BoxGeometry(.02, .24, .07), brass); pl.position.set(s * .06, 1.2, 1.8); door.add(kn, pl); } door.traverse((o) => { o.castShadow = o.receiveShadow = true; }); scene.add(door);
  const doorCol = addCol(24, -10, .4, 2, H);

  // Duvar dibi eşyaları: gizli eşyaların ve kapıların önünü kapatmaz
  const hid = [...KEYS, ...STICKERS], doors = [[12, 0], [-12, 0], [0, 10], [0, -10], [24, -10]], stackH = {};
  const free = (x, z, r) => !hid.some((h) => Math.hypot(h[0] - x, h[2] - z) < r + .55) && !doors.some((d) => Math.hypot(d[0] - x, d[1] - z) < 3.2) && !colliders.some((c) => c.h < H && x > c.x0 - r - .1 && x < c.x1 + r + .1 && z > c.z0 - r - .1 && z < c.z1 + r + .1);
  const CL = [() => ['wine_barrel_01', 1.05, .8, .8, .9], () => ['wooden_crate_01', 1.05, .9, .5, .4], () => ['potted_plant_01', 1.15, .5, .5, 1.3], () => ['wooden_bucket_02', 1.2, .8, .8, .4], () => ['wooden_bucket_02', 1.2, .8, .8, .4], () => ['planter_box_01', 1.05, 1, .5, .45], () => ['planter_pot_clay', 1.9, .52, .52, .4], () => ['potted_plant_02', 1.15, .72, .72, .9], () => ['planter_box_01', 1.05, 1, .5, .45], () => ['wooden_bucket_01', 1.15, .45, .45, .6], () => ['painted_wooden_nightstand', 1.05, .55, .55, .65], () => ['concrete_cat_statue', 1.7, .4, .5, .5], () => ['wooden_crate_01', 1.05, .9, .5, .4]];
  for (const rm of ROOMS.slice(0, 4)) for (let i = 0; i < 80; i++) {
    const side = i % 4, u = R() * 2 - 1, x = side < 2 ? rm.cx + u * 11 : rm.cx + (side === 2 ? 11.25 : -11.25), z = side < 2 ? rm.cz + (side ? 9.25 : -9.25) : rm.cz + u * 9, [n, s, w, d, h] = CL[Math.floor(R() * CL.length)]();
    if (!free(x, z, Math.max(w, d) / 2 + .05)) continue; const ry = [0, Math.PI, -HP, HP][side] + (/barrel|pot|bucket/.test(n) ? R() * 6 : (R() - .5) * .15); put(n, x, 0, z, ry, s, [w, d, h]);
    if (n === 'painted_wooden_nightstand') put(['jug_01', 'mantel_clock_01', 'potted_plant_04'][i % 3], x, .65, z, ry, 1.1); if (n === 'wine_barrel_01') put(['watering_can_metal_01', 'potted_plant_04', 'metal_jug'][i % 3], x, .92, z, R() * 6, 1.3); if (n === 'planter_box_01') for (const e of [-.28, 0, .28]) bunch(mix(), x + e * Math.cos(ry), .22, z - e * Math.sin(ry), 8, 1.1, .11, .45); if (/bucket|pot_clay/.test(n)) bunch(mix(), x, n === 'planter_pot_clay' ? .16 : .32, z, 14, 1.15, n === 'planter_pot_clay' ? .12 : .17, .48); if (n === 'wooden_crate_01') for (const e of [-.22, .22]) bunch(mix(), x + e * Math.cos(ry), .1, z - e * Math.sin(ry), 9, 1.15, .13, .4);
  }

  for (const [k, l] of Object.entries(bins)) { const t = A.tex[k], m = new THREE.Mesh(mergeGeometries(l), new THREE.MeshStandardMaterial({ map: t.map, normalMap: t.normalMap, roughnessMap: t.roughnessMap, vertexColors: true, roughness: k === 'parquet' ? 1.1 : 1, normalScale: new THREE.Vector2(.8, .8) })); m.receiveShadow = true; m.castShadow = false; scene.add(m); }
  // tezgâhlar gölge düşürsün diye basit gölge gövdeleri
  const sh = new THREE.InstancedMesh(new THREE.BoxGeometry(5.1, .06, 1.6), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), stands.length); stands.forEach((s, i) => sh.setMatrixAt(i, mm.makeTranslation(s.x, .42, s.z))); sh.castShadow = true; sh.frustumCulled = false; scene.add(sh);
  for (const [n, l] of Object.entries(inst)) { if (!A.props[n]) throw new Error('model yok: ' + n); for (const p of A.props[n]) for (let room = 0; room < 5; room++) { const q = l.filter((m) => roomAt(m.elements[12], m.elements[14]) === room); if (!q.length) continue; const im = new THREE.InstancedMesh(p.geo, p.mat, q.length); q.forEach((m, i) => im.setMatrixAt(i, mm.multiplyMatrices(m, p.mx))); im.castShadow = !/frame|mirror|Chandelier|telephone/.test(n); im.receiveShadow = true; im.computeBoundingSphere(); scene.add(im); } }

  const fm = flowerMaterial(); for (const [n, l] of Object.entries(decoL)) for (let room = 0; room < 5; room++) { const q = l.filter((m) => roomAt(m.elements[12], m.elements[14]) === room); if (!q.length) continue; const im = new THREE.InstancedMesh(libGeometry(n), fm, q.length); q.forEach((m, i) => im.setMatrixAt(i, m)); im.castShadow = im.receiveShadow = true; im.computeBoundingSphere(); scene.add(im); }

  // temas gölgeleri: duvar dipleri ve eşya altları yumuşakça koyulaşır
  const aoT = canvasTex(128, 128, (g) => { const d = g.createImageData(128, 128); for (let i = 0; i < 16384; i++) { const f = (v) => { const e = Math.min(1, Math.min(v, 127 - v) / 42); return e * e * (3 - 2 * e); }; d.data[i * 4 + 3] = 255 * f(i % 128) * f(i >> 7); } g.putImageData(d, 0, 0); }), aoL = [];
  for (const c of colliders) { const e = c.h > 2.4 && Math.max(c.x1 - c.x0, c.z1 - c.z0) > 2.4 ? .55 : .3, w = c.x1 - c.x0 + e * 2, d = c.z1 - c.z0 + e * 2; const g = new THREE.PlaneGeometry(w, d, 3, 3), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < 16; i++) { const a = i % 4, b = i >> 2, X = [0, e * 1.3, w - e * 1.3, w][a], Y = [0, e * 1.3, d - e * 1.3, d][b]; p.setXY(i, X - w / 2, d / 2 - Y); u.setXY(i, [0, .4, .6, 1][a], [1, .6, .4, 0][b]); } g.rotateX(-HP); g.translate((c.x0 + c.x1) / 2, .021, (c.z0 + c.z1) / 2); aoL.push(g); }
  const aoM = new THREE.Mesh(mergeGeometries(aoL), new THREE.MeshBasicMaterial({ map: aoT, color: '#1c120a', transparent: true, opacity: .5, depthWrite: false })); aoM.renderOrder = 1; scene.add(aoM);

  /* gizli eşyalar */
  const keyG = mergeGeometries([new THREE.TorusGeometry(.075, .014, 10, 28).translate(0, .13, 0), new THREE.TorusGeometry(.03, .01, 8, 18).translate(0, .04, 0), new THREE.CylinderGeometry(.012, .012, .25, 12).translate(0, -.07, 0), new THREE.BoxGeometry(.055, .02, .014).translate(.034, -.175, 0), new THREE.BoxGeometry(.04, .02, .014).translate(.027, -.135, 0)].map((g) => { const q = g.toNonIndexed(); q.deleteAttribute('uv'); return q; })), keyM = new THREE.MeshStandardMaterial({ color: '#c9a35a', metalness: .85, roughness: .32, emissive: '#5a4010', emissiveIntensity: .5 });
  const items = [...KEYS.map((k, i) => ({ type: 'key', i, x: k[0], y: k[1], z: k[2], n: k[3], mesh: new THREE.Mesh(keyG, keyM) })), ...STICKERS.map((k, i) => ({ type: 'sticker', i, x: k[0], y: k[1], z: k[2], n: k[3], icon: k[4], mesh: new THREE.Mesh(new THREE.CircleGeometry(.14, 40), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .6, map: canvasTex(128, 128, (g) => { g.fillStyle = '#fbf8f0'; g.fillRect(0, 0, 128, 128); g.fillStyle = `hsl(${i * 47} 38% 86%)`; g.beginPath(); g.arc(64, 64, 56, 0, 7); g.fill(); g.font = '62px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#333'; g.fillText(k[4], 64, 70); }) })) }))];
  for (const it of items) { it.mesh.position.set(it.x, it.y, it.z); it.mesh.castShadow = true; scene.add(it.mesh); }

  /* ışık + gökyüzü */
  scene.background = A.sky; scene.backgroundIntensity = 1; scene.backgroundRotation.y = 2.2; scene.environment = A.env; scene.environmentIntensity = .75; scene.environmentRotation.y = 2.2;
  scene.add(new THREE.HemisphereLight('#fff6e8', '#fff0de', 1.05)); const sun = new THREE.DirectionalLight('#ffecd0', 2.9); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0012; sun.shadow.normalBias = .035; sun.shadow.radius = 5; const sc = sun.shadow.camera; sc.left = sc.bottom = -10; sc.right = sc.top = 10; sc.near = 1; sc.far = 40; scene.add(sun, sun.target);

  return {
    items, setVaseDone, potGeo, potMatrix, doorCol, sun,
    setDoor(open) { door.rotation.y = open ? -1.7 : 0; const i = colliders.indexOf(doorCol); if (open && i >= 0) colliders.splice(i, 1); if (!open && i < 0) colliders.push(doorCol); },
    focus(x, z) { const q = 20 / 2048 * 4; x = Math.round(x / q) * q; z = Math.round(z / q) * q; sun.target.position.set(x, 0, z); sun.position.set(x + 5, 18, z + 7); sun.target.updateMatrixWorld(); },
    update(t) {
      for (const it of items) { it.mesh.rotation.y = t * .9 + it.x; it.mesh.position.y = it.y + Math.sin(t * 1.6 + it.z) * .025; }
      for (let i = 0; i < 150; i++) { const a = i * 2.39996, u = (t * .75 + i * .0721) % 1, up = i % 3 === 0, r = up ? u * .5 : .74 + u * .22; drops.setMatrixAt(i, mm.makeTranslation(-12 + Math.cos(a) * r, up ? 1.7 + u * .75 - u * u * 1.2 : 1.27 - u * u * .85, -10 + Math.sin(a) * r)); } drops.instanceMatrix.needsUpdate = true;
    },
  };
}
