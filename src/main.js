import * as THREE from 'three';
import './style.css';
import { TOTAL, PER_VASE, PER_SPECIES, PER_STAND, SPECIES_N, VASES_N, speciesOf, speciesGeometry, nameOf, mainColor, vaseSpecies, speciesVases, standCode, shelvesOf } from './flowers.js';
import { loadAssets } from './assets.js';
import { buildField, sizeOf } from './field.js';
import { buildWorld, kind, rng, colliders, camBlocks, vases, stands, roomAt, H } from './world.js';
import { buildPlayer, animatePlayer, buildCat, DEFAULT_CUSTOM } from './player.js';
import { Outline } from './outline.js';
import { checkUpdates } from './update.js';
import { SKILLS, ACTIVE, BASKET, REACH, MULTI, CAT, MAGNET, EYE, BUNCH, ROOMS, AWARDS, KEYS_NEEDED } from './data.js';
import { input, initInput, pollInput, lockPointer } from './input.js';
import { initAudio, setVolumes, vol, play } from './audio.js';
import * as db from './save.js';
import * as ui from './ui.js';

const canvas = document.getElementById('c');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, stencil: true, powerPreference: 'high-performance' }); } catch { document.getElementById('ui').textContent = 'Bu cihazda WebGL açılamadı. Tarayıcı ayarlarından donanım hızlandırmayı aç.'; throw new Error('WebGL yok'); }
// pastel renk derecelendirme: doygunluk ve koyuluk hafifçe yumuşatılır
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', 'vec3 CustomToneMapping( vec3 color ) { color = NeutralToneMapping( color ); float l = dot( color, vec3( .2126, .7152, .0722 ) ); return mix( vec3( l ), color, .88 ) * .96 + vec3( .016, .014, .012 ); }');
renderer.toneMapping = THREE.CustomToneMapping; renderer.toneMappingExposure = 1.05; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const step = (t) => { ui.loading(t); return new Promise((r) => setTimeout(r, 0)); };
await step('Dükkanın kepenkleri açılıyor…'); const assets = await loadAssets(renderer);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(58, 1, .08, 160), world = buildWorld(scene, assets);
const field = await buildField(scene, (k) => step(`Çiçekler getiriliyor… %${Math.round(k * 100)}`)); await step('Son rötuşlar…');
const V3 = THREE.Vector3, UP = new V3(0, 1, 0), mat = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), v = new V3(), v2 = new V3(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0), WHITE = new THREE.Color('#fff'), SL = new Uint8Array(TOTAL);
function resize() { const ql = game.s?.settings.quality ?? 1; renderer.setPixelRatio(Math.min(devicePixelRatio, [.8, 1.25, 2][ql])); field.near = [1.4, 2.6, 4.5][ql]; field.far = [3.4, 6, 11][ql]; if (world.sun.castShadow !== ql > 0) world.sun.castShadow = ql > 0; renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
addEventListener('resize', resize);

/* ---------- çiçekler ---------- */
const setM = (i, m) => field.set(i, m === ZERO ? null : m);
const FX = new Float32Array(TOTAL), FZ = new Float32Array(TOTAL), FY = new Float32Array(TOTAL), FT = new Float32Array(TOTAL);
const CELL = 2, grid = new Map(), ck = (x, z) => Math.floor((x + 40) / CELL) * 100 + Math.floor((z + 40) / CELL);
const gAdd = (i) => { const k = ck(FX[i], FZ[i]); if (!grid.has(k)) grid.set(k, new Set()); grid.get(k).add(i); }, gDel = (i) => grid.get(ck(FX[i], FZ[i]))?.delete(i);
function near(x, z, r, fn) { for (let a = x - r; a < x + r + CELL; a += CELL) for (let b = z - r; b < z + r + CELL; b += CELL) { const s = grid.get(ck(Math.min(a, x + r), Math.min(b, z + r))); if (s) for (const i of s) { const d = Math.hypot(FX[i] - x, FZ[i] - z); if (d <= r) fn(i, d); } } }
const blocked = (x, z, r) => colliders.some((c) => x > c.x0 - r && x < c.x1 + r && z > c.z0 - r && z < c.z1 + r);
function scatter(seed) { const r = rng(seed); for (let i = 0; i < TOTAL; i++) { const rm = ROOMS[Math.floor(r() * 4)]; let x, z, n = 0; do { x = rm.cx + (r() * 2 - 1) * 11.5; z = rm.cz + (r() * 2 - 1) * 9.4; } while (blocked(x, z, .22) && ++n < 200); FX[i] = x; FZ[i] = z; FY[i] = r() * 6.283; FT[i] = r() * .06; } }
// yerde yatış: baş kısmı ve sap ucu zemine değecek eğim her tür için bir kez hesaplanır
const LIE = Array.from({ length: SPECIES_N }, (_, s) => { const a = speciesGeometry(s, 0, true).attributes.position, pts = []; let hh = 0; for (let i = 0; i < a.count; i++) hh = Math.max(hh, a.getY(i)); for (let i = 0; i < a.count; i += 2) if (a.getY(i) > hh * .45) pts.push([a.getY(i), a.getZ(i)]); const f = (t) => Math.min(...pts.map(([y, z]) => y * Math.cos(t) - z * Math.sin(t))); let lo = .5, hi = 1.57; for (let n = 0; n < 12; n++) { const m = (lo + hi) / 2; f(m) > .004 ? lo = m : hi = m; } return lo; });
const floorM = (i, out = mat) => { q.setFromAxisAngle(UP, FY[i]); q2.setFromAxisAngle(v.set(1, 0, 0), LIE[speciesOf(i)] - FT[i]); return out.compose(v2.set(FX[i], .012, FZ[i]), q.multiply(q2), v.setScalar(sizeOf(i))); };
const TALL = Array.from({ length: SPECIES_N }, (_, s) => { const g = speciesGeometry(s, 0, true); g.computeBoundingBox(); return g.boundingBox.max.y; });
const potOf = (i) => speciesVases[speciesOf(i)][game.state[i] - 2];
function vaseM(i, out = mat) { // 36 çiçeklik demet: ortadan dışa doğru açılan sarmal
  const p = vases[potOf(i)], k = SL[i], pot = kind(p) === 'pot', u = Math.sqrt((k + .3) / PER_VASE), a = k * 2.39996, tl = u * .52 + (k % 3) * .02, r = u * (pot ? .15 : .085), s = sizeOf(i);
  q.setFromAxisAngle(v.set(Math.sin(a), 0, -Math.cos(a)), -tl); q2.setFromAxisAngle(UP, k * 2.4 + (p.face > 0 ? 0 : Math.PI)); const sink = Math.max(.1, Math.min(p.top - .06, TALL[speciesOf(i)] * s - .74 + u * .1)); return out.compose(v2.set(p.x + Math.cos(a) * r, p.y + p.top - sink - (k % 4) * .012, p.z + Math.sin(a) * r), q.multiply(q2), v.setScalar(s));
}
// yerdeki çiçeğin gövdesi boyunca bir nokta (nişan almak için)
const along = (i, f, o) => { const t = LIE[speciesOf(i)] - FT[i], h = TALL[speciesOf(i)] * sizeOf(i) * f; return o.set(FX[i] + Math.sin(FY[i]) * Math.sin(t) * h, .05 + Math.cos(t) * h, FZ[i] + Math.cos(FY[i]) * Math.sin(t) * h); };

/* ---------- efektler ---------- */
const hiFlower = new Outline(scene, 1, '#fff2b8', .3), hiPot = new Outline(scene, 2, '#d8f0c8', .1);
const beamG = new THREE.CylinderGeometry(.5, .5, 1, 14, 1, true).translate(0, .5, 0), beams = (n, o) => { const m = new THREE.InstancedMesh(beamG, new THREE.MeshBasicMaterial({ transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }), n); m.count = 0; m.frustumCulled = false; scene.add(m); return m; };
const eyes = beams(PER_SPECIES, .1), secrets = beams(world.items.length, .32), tint = new THREE.Color();
const conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(.06, .06), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), 300), cp = Array.from({ length: 300 }, () => ({ l: 0, p: new V3(), v: new V3(), r: 0 })); conf.frustumCulled = false; for (let i = 0; i < 300; i++) { conf.setColorAt(i, new THREE.Color(['#ecc9c9', '#f1dfb8', '#cfdcc2', '#d6cae4', '#f2e8dc', '#e6b9a8'][i % 6])); conf.setMatrixAt(i, ZERO); } scene.add(conf); let ci = 0;
function burst(x, y, z, n) { for (let k = 0; k < n; k++) { const c = cp[ci = (ci + 1) % 300]; c.l = 1.6; c.p.set(x, y, z); c.v.set((Math.random() - .5) * 3, 1.5 + Math.random() * 2.5, (Math.random() - .5) * 3); c.r = Math.random() * 6; } }
const flights = new Map(); // i -> {a:V3, b:V3|null, t, d}
function fly(i, from, to, d = .4) { flights.set(i, { a: from.clone(), b: to?.clone(), t: 0, d }); }

/* ---------- oyun ---------- */
const cat = buildCat(); scene.add(cat); let body = null, catV = new V3(12, 0, 12), catT = 0, catS = 0;
const P = { x: 12, z: 13, y: 0, vy: 0, yaw: 0, pitch: -.32, face: 0, speed: 0, first: false, t: 0 };
const newSave = (custom, settings) => ({ v: 2, seed: Math.floor(Math.random() * 2 ** 31), state: '0'.repeat(TOTAL), basket: [], sel: 0, drops: {}, pos: [12, 13, 0, -.32], points: 0, skills: {}, act: {}, slot: 0, focus: -1, letter: false, keys: [], stickers: [], door: false, visited: [], jumps: 0, awards: [], custom: { ...DEFAULT_CUSTOM, ...custom }, settings: { music: .5, sfx: .7, sens: 1, padSens: 1, invert: 0, quality: 1, auto: true, first: 0, ...settings }, time: 0, finale: false });
let dirty = false, playing = false, saveT = 0, miniT = 0, pickT = 0, placeT = 0, magT = 0, eyeT = 0, skT = 0, holdSp = -1, placeSp = -1, target = null, warned = false;

const game = {
  s: null, acc: null, state: new Uint8Array(TOTAL), vaseCount: new Uint8Array(VASES_N), placed: 0,
  get vasesDone() { return this.vaseCount.reduce((a, n) => a + (n === PER_VASE), 0); }, get standsDone() { return stands.filter((_, s) => this.standDone(s)).length; }, get keys() { return this.s.keys.length; }, get stickers() { return this.s.stickers.length; },
  speciesPlaced(k) { return speciesVases[k].reduce((a, v) => a + this.vaseCount[v], 0); }, get speciesDone() { let n = 0; for (let k = 0; k < SPECIES_N; k++) n += this.speciesPlaced(k) === PER_SPECIES; return n; },
  standDone(s) { for (let c = 0; c < PER_STAND; c++) if (this.vaseCount[s * PER_STAND + c] < PER_VASE) return false; return true; },
  lvl(k) { return this.s.skills[k] || 0; }, cap() { return BASKET[this.lvl('basket')]; }, reach() { return REACH[this.lvl('reach')]; },
  selected() { const b = this.s.basket; return b.length ? b[Math.min(this.s.sel, b.length - 1)] : null; },
  where(k) { return shelvesOf(k).map((x) => `${standCode(x.s)} rafında ${x.n} saksı (${ROOMS[Math.floor(x.s / 6)].n})`).join(' · '); },
  // kullanmalı yetenekler: act[id] = [kalan açık süre, kalan dinlenme]
  on(id) { return (this.s.act[id]?.[0] || 0) > 0 ? this.lvl(id) : 0; },
  use(id) {
    const k = SKILLS.find((x) => x.id === id), l = this.lvl(id), a = this.s.act[id]; if (!l) { ui.toast(`${k.n} henüz açılmadı. Yetenekler ekranından (K) açabilirsin.`); play.no(); return; }
    if (a?.[0] > 0) return; if (a?.[1] > 0) { ui.toast(`${k.n} dinleniyor: ${Math.ceil(a[1])} sn`); play.no(); return; }
    this.s.act[id] = [k.dur[l], 0]; eyeT = 0; play.vase(); if (id === 'cat') play.meow(); ui.toast(`${k.icon} ${k.n} açık: ${k.dur[l]} sn`); dirty = true; ui.updateSkills();
  },
  tickSkills(dt) { for (const k of ACTIVE) { const a = this.s.act[k.id]; if (!a) continue; if (a[0] > 0) { a[0] -= dt; if (a[0] <= 0) { a[0] = 0; a[1] = k.cd; eyeT = 0; } } else if (a[1] > 0 && (a[1] -= dt) <= 0) { delete this.s.act[k.id]; play.ui(); } } if ((skT -= dt) < 0) { skT = .1; ui.updateSkills(); } },
  setFocus(k) { this.s.focus = k; dirty = true; eyeT = 0; play.ui(); ui.updateHud(); ui.toast(k < 0 ? 'Bütün çiçekleri toplayabilirsin.' : `Artık yalnızca ${nameOf(k)} topluyorsun.`); },

  load(s) {
    const d = newSave(s?.custom, s?.settings); this.s = s ? { ...d, ...s, custom: { ...d.custom, ...s.custom }, settings: { ...d.settings, ...s.settings } } : d; s = this.s;
    flights.clear(); grid.clear(); world.setDoor(false); scatter(s.seed); this.vaseCount.fill(0); this.placed = 0;
    for (const [i, p] of Object.entries(s.drops)) { FX[i] = p[0]; FZ[i] = p[1]; }
    s.basket = [];
    for (let i = 0; i < TOTAL; i++) {
      const ch = s.state[i]; let c = ch === '0' ? 0 : ch === '1' ? 1 : ch.charCodeAt(0) - 95; if (c > 1 && this.vaseCount[speciesVases[speciesOf(i)][c - 2]] >= PER_VASE) c = 0; this.state[i] = c;
      if (c === 0) { gAdd(i); setM(i, floorM(i)); } else if (c === 1) { s.basket.push(i); setM(i, ZERO); } else { SL[i] = this.vaseCount[potOf(i)]++; this.placed++; setM(i, vaseM(i)); }
    }
    s.sel = Math.max(0, Math.min(s.sel | 0, s.basket.length - 1));
    for (let k = 0; k < VASES_N; k++) world.setVaseDone(k, this.vaseCount[k] === PER_VASE);
    world.setDoor(s.door); for (const it of world.items) it.mesh.visible = !(it.type === 'key' ? s.keys : s.stickers).includes(it.i);
    [P.x, P.z, P.yaw, P.pitch] = s.pos; P.y = P.vy = 0; P.face = P.yaw; catV.set(P.x + .8, 0, P.z + .6); this.rebuildPlayer(); this.applySettings();
  },
  serialize() { const s = this.s; s.state = Array.from(this.state, (c) => c < 2 ? c : String.fromCharCode(95 + c)).join(''); s.pos = [P.x, P.z, P.yaw, P.pitch]; return s; },
  save() { dirty = false; saveT = 0; if (!playing) return; try { db.storeSave(this.acc.id, this.serialize()); warned = false; } catch { if (!warned) ui.toast('Kayıt yazılamadı! Depolama dolu veya kapalı. Menüden kaydı dosyaya yedekle.', true, 9000); warned = true; } },
  start(acc, fresh) {
    ui.closeAll(); initAudio(); this.acc = acc; let s = db.loadSave(acc.id); const old = s?.v === 1; if (s) s = db.upgrade(s, acc.id); this.load(s); playing = true; ui.showHud(true); ui.updateHud(); this.save(); const q = [];
    if (fresh || !s) q.push(['letter'], ['custom', { first: true }], ['help']); else { if (old || ui.newsPending()) q.push(['news', old]); if (!this.s.letter) q.push(['letter']); if (old) q.push(['help']); }
    ui.markNews(); this.s.letter = true; if (q.length) ui.openQueue(q); else { this.onMenu(false); ui.toast(`Tekrar hoş geldin, ${acc.name}! Kaldığın yerden devam.`, true); }
  },
  restart() { const { custom, settings } = this.s; if (custom.hat === 4) custom.hat = 1; this.load(null); this.s.letter = true; Object.assign(this.s.custom, custom); Object.assign(this.s.settings, settings); this.rebuildPlayer(); this.applySettings(); this.save(); ui.closeAll(); ui.updateHud(); this.onMenu(false); ui.toast('Lodos yine esti, dükkan yeniden dağıldı. Kolay gelsin!', true); },
  logout() { this.save(); playing = false; db.unlockAccount(); ui.closeAll(); ui.showHud(false); ui.open('login'); },
  onMenu(on) { input.clear?.(); if (on) document.exitPointerLock?.(); else { if (playing) this.save(); lockPointer(canvas); } },
  applySettings() { const t = this.s.settings; vol.music = t.music; vol.sfx = t.sfx; setVolumes(); P.first = !!t.first; resize(); dirty = true; },
  rebuildPlayer() { if (body) { scene.remove(body.root); body.root.traverse((o) => { o.material?.map?.isCanvasTexture && o.material.dispose(); o.geometry?.dispose(); o.material?.dispose?.(); }); } body = buildPlayer(this.s.custom); scene.add(body.root); dirty = true; },
  buy(k) { const l = this.lvl(k.id), c = k.cost[l]; if (c == null || this.s.points < c) return; this.s.points -= c; this.s.skills[k.id] = l + 1; play.vase(); if (k.act && !l) ui.toast(`${k.icon} ${k.n} açıldı. ${ACTIVE.indexOf(k) + 1} tuşuyla kullanabilirsin.`, true, 4500); ui.updateHud(); ui.updateSkills(); this.save(); },

  pick(i, quiet) {
    if (this.state[i] !== 0) return false;
    if (this.s.basket.length >= this.cap()) { if (!quiet) { ui.toast('Sepet dolu. Önce birkaç çiçeği saksısına götür.'); play.no(); pickT = .8; } return false; }
    const was = this.selected(); gDel(i); this.state[i] = 1; delete this.s.drops[i]; const b = this.s.basket; let at = b.findLastIndex((x) => speciesOf(x) === speciesOf(i)); at < 0 ? b.push(i) : b.splice(at + 1, 0, i); this.s.sel = was == null ? 0 : b.indexOf(was);
    fly(i, v.set(FX[i], .1, FZ[i]), null, .28); play.pick(); dirty = true; ui.updateHud(); return true;
  },
  room(k) { return speciesVases[k].find((p) => this.vaseCount[p] < PER_VASE); }, // türün boş yeri olan ilk saksısı
  settle(i, pi, from) { // çiçeği saksısına koy ve ödülleri ver
    const s = this.s, sp = Math.floor(pi / PER_STAND), k = speciesOf(i), p = vases[pi]; this.state[i] = 2 + speciesVases[k].indexOf(pi); SL[i] = this.vaseCount[pi]++; this.placed++; fly(i, from, v2.set(p.x, p.y + p.top, p.z), .45); play.place(); dirty = true;
    if (this.placed % 7 === 0) s.points++;
    if (this.vaseCount[pi] === PER_VASE) {
      s.points += 2; world.setVaseDone(pi, true); burst(p.x, p.y + .6, p.z, 24); play.vase(); ui.toast(`Bir ${nameOf(k)} saksısı tamam! +2 puan`);
      if (this.standDone(sp)) { s.points += 8; burst(stands[sp].x, 2, stands[sp].z, 90); play.award(); ui.toast(`${standCode(sp)} rafı tamamlandı! +8 puan`, true, 4500); }
      if (this.speciesPlaced(k) === PER_SPECIES) { s.points += 10; play.award(); ui.toast(`Bütün ${nameOf(k)} çiçekleri yerinde! +10 puan`, true, 4500); if (s.focus === k) s.focus = -1; }
    }
    this.awards(); if (this.placed === TOTAL && !s.finale) { s.finale = true; for (let n = 0; n < 6; n++) setTimeout(() => burst(P.x, 2.4, P.z, 50), n * 500); setTimeout(() => playing && !ui.isOpen() && ui.open('finale'), 3200); }
    ui.updateHud();
  },
  placeAt(pi) { // seçili türü pi saksısına bırak; saksı bu türün değilse çiçek geri çevrilir
    const s = this.s, sel = this.selected(); if (sel == null) return 'bos'; const k = speciesOf(sel); if (vaseSpecies[pi] !== k) return 'yanlis'; const free = PER_VASE - this.vaseCount[pi]; if (!free) return 'dolu';
    const go = [sel, ...s.basket.filter((i) => i !== sel && speciesOf(i) === k)].slice(0, Math.min(free, BUNCH[this.on('bunch')])), at = s.basket.findIndex((i) => speciesOf(i) === k); s.basket = s.basket.filter((i) => !go.includes(i)); s.sel = Math.max(0, Math.min(at, s.basket.length - 1));
    for (const i of go) this.settle(i, pi, v.set(P.x, 1.1, P.z)); return 'oldu';
  },
  drop() { const i = this.selected(); if (i == null) return; const s = this.s; let x = P.x - Math.sin(P.yaw) * .8, z = P.z - Math.cos(P.yaw) * .8; if (blocked(x, z, .15)) { x = P.x; z = P.z; } s.basket.splice(s.basket.indexOf(i), 1); s.sel = Math.max(0, Math.min(s.sel, s.basket.length - 1)); FX[i] = x; FZ[i] = z; s.drops[i] = [+x.toFixed(2), +z.toFixed(2)]; this.state[i] = 0; gAdd(i); flights.delete(i); setM(i, floorM(i)); dirty = true; ui.updateHud(); },
  cycle(d) { const b = this.s.basket; if (!b.length) return; const k = speciesOf(this.selected()); let n = this.s.sel; for (let c = 0; c < b.length; c++) { n = (n + d + b.length) % b.length; if (speciesOf(b[n]) !== k) break; } this.s.sel = n; play.ui(); dirty = true; ui.updateHud(); },
  awards() { for (const a of AWARDS) if (!this.s.awards.includes(a.id) && a.t(this)) { this.s.awards.push(a.id); this.s.points += a.p; dirty = true; play.award(); ui.toast(`${a.icon} Başarım: ${a.n}! +${a.p} puan`, true, 4500); ui.updateHud(); } },
  take(it) { const s = this.s; (it.type === 'key' ? s.keys : s.stickers).push(it.i); it.mesh.visible = false; s.points += it.type === 'key' ? 5 : 3; burst(it.x, it.y + .2, it.z, 30); play.secret(); ui.toast(it.type === 'key' ? `🗝️ ${it.n} bulundu! ${s.keys.length}/10 · +5 puan` : `${it.icon} "${it.n}" stickerı defterine eklendi! +3 puan`, true, 4000); this.awards(); ui.updateHud(); this.save(); },
  openDoor() { const s = this.s; if (s.keys.length < KEYS_NEEDED) { ui.toast(`Kapı kilitli. ${KEYS_NEEDED} anahtar gerekiyor, sende ${s.keys.length} var.`); play.no(); return; } s.door = true; world.setDoor(true); burst(23.6, 1.6, -10, 80); ui.toast('Gizli oda açıldı! Altın taç artık karakter ekranında.', true, 5500); this.awards(); this.save(); },

  drawMap(c, full, mark) {
    const g = c.getContext('2d'), W = c.width, Hh = c.height, k = Math.min(W / (full || this.s.door ? 60 : 50), Hh / 42), X = (x) => (x + 25) * k, Z = (z) => (z + 21) * k, s = this.s; g.clearRect(0, 0, W, Hh);
    for (const r of ROOMS) { const w = r.id === 4 ? 10 : 24, d = r.id === 4 ? 10 : 20; if (r.id === 4 && !s.door && !full) continue; g.fillStyle = r.id === 4 && !s.door ? '#cbbfae' : r.map; g.strokeStyle = '#5e3a22'; g.lineWidth = k * .3; g.fillRect(X(r.cx - w / 2), Z(r.cz - d / 2), w * k, d * k); g.strokeRect(X(r.cx - w / 2), Z(r.cz - d / 2), w * k, d * k); }
    for (const [x, z, w, d] of [[12, 0, 4, .6], [-12, 0, 4, .6], [0, 10, .6, 4], [0, -10, .6, 4], ...(s.door ? [[24, -10, .6, 2]] : [])]) { g.fillStyle = '#fbf1da'; g.fillRect(X(x - w / 2), Z(z - d / 2), w * k, d * k); }
    const hi = mark ?? (s.focus >= 0 ? s.focus : -1), ds = full ? 4 : 2.4; for (let i = 0; i < TOTAL; i++) if (this.state[i] === 0 && (hi < 0 ? !full : speciesOf(i) === hi)) { g.fillStyle = mainColor(speciesOf(i)).css; g.fillRect(X(FX[i]) - ds / 2, Z(FZ[i]) - ds / 2, ds, ds); }
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const st of stands) {
      const done = this.standDone(st.s), hh = full ? 2.05 : .8, a = vaseSpecies[st.s * 6], b = vaseSpecies[st.s * 6 + 3], l = a === b ? [a] : [a, b], on = full && l.includes(hi); g.fillStyle = on ? '#f6d98c' : done ? '#dfe8d2' : '#fbf6ea'; g.strokeStyle = on ? '#a8584f' : '#8a5a34'; g.lineWidth = on ? 4 : full ? 2 : 1; const bw = full ? 3.35 : 2.55; g.fillRect(X(st.x - bw), Z(st.z - hh), bw * 2 * k, hh * 2 * k); g.strokeRect(X(st.x - bw), Z(st.z - hh), bw * 2 * k, hh * 2 * k); g.fillStyle = '#3b2415';
      if (!full) continue; g.font = 'bold 21px Georgia,serif'; g.fillText(standCode(st.s) + (done ? ' ✓' : ''), X(st.x), Z(st.z) - (l.length > 1 ? 24 : 14)); l.forEach((sp, j) => { g.font = 'bold 17px Georgia,serif'; g.fillText(nameOf(sp).length > 12 ? `${nameOf(sp)} ×${6 / l.length}` : `${nameOf(sp)} · ${6 / l.length} saksı`, X(st.x), Z(st.z) + (l.length > 1 ? 1 + j * 23 : 13), (bw * 2 - .3) * k); });
    }
    if (full) for (const r of ROOMS) { g.font = 'italic bold 27px Georgia,serif'; g.lineWidth = 6; g.strokeStyle = '#fbf1da'; g.fillStyle = '#3f6b52'; const t = r.id === 4 && !s.door ? '? ? ?' : `${r.l} · ${r.n}`; g.strokeText(t, X(r.cx), Z(r.cz)); g.fillText(t, X(r.cx), Z(r.cz)); }
    if (this.on('sense')) for (const it of world.items) if (it.mesh.visible && (it.x < 24 || s.door)) { g.font = `bold ${full ? 26 : 15}px Georgia,serif`; g.fillStyle = '#7a5f8c'; g.strokeStyle = '#fff'; g.lineWidth = 4; g.strokeText('?', X(it.x), Z(it.z)); g.fillText('?', X(it.x), Z(it.z)); }
    g.save(); g.translate(X(P.x), Z(P.z)); g.rotate(-P.yaw); const z = full ? 15 : 10; g.beginPath(); g.moveTo(0, -z); g.lineTo(z * .7, z * .8); g.lineTo(0, z * .4); g.lineTo(-z * .7, z * .8); g.closePath(); g.fillStyle = '#a8524a'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#fff'; g.stroke(); g.restore();
  },
};

function collide(o, r) { for (let n = 0; n < 2; n++) for (const c of colliders) { const nx = Math.max(c.x0, Math.min(o.x, c.x1)), nz = Math.max(c.z0, Math.min(o.z, c.z1)), dx = o.x - nx, dz = o.z - nz, d = Math.hypot(dx, dz); if (d >= r) continue; if (d > 1e-5) { o.x = nx + dx / d * r; o.z = nz + dz / d * r; } else { const l = [o.x - c.x0, c.x1 - o.x, o.z - c.z0, c.z1 - o.z], m = l.indexOf(Math.min(...l)); if (m === 0) o.x = c.x0 - r; else if (m === 1) o.x = c.x1 + r; else if (m === 2) o.z = c.z0 - r; else o.z = c.z1 + r; } } }

function move(dt) {
  P.yaw -= input.lookX; P.pitch = Math.max(-1.35, Math.min(1.0, P.pitch - input.lookY));
  const sp = 3.4 * (1 + .18 * game.lvl('speed')) * (input.held.sprint ? 1.7 : 1), s = Math.sin(P.yaw), c = Math.cos(P.yaw), dx = (input.mx * c - input.my * s) * sp, dz = (-input.mx * s - input.my * c) * sp;
  const steps = Math.max(1, Math.ceil(sp * dt / .15)), ox = P.x, oz = P.z; for (let i = 0; i < steps; i++) { P.x += dx * dt / steps; P.z += dz * dt / steps; collide(P, .34); }
  P.speed = Math.hypot(P.x - ox, P.z - oz) / Math.max(dt, 1e-4); if (P.speed > .2) P.t += dt * Math.min(1.7, P.speed / 3.4);
  const want = Math.hypot(dx, dz) > .3 ? Math.atan2(-dx, -dz) : P.face; let df = (want - P.face) % 6.2832; if (df > Math.PI) df -= 6.2832; if (df < -Math.PI) df += 6.2832; P.face += df * Math.min(1, dt * 12);
  if (input.pressed.has('jump') && P.y === 0) { P.vy = 4.2; game.s.jumps++; game.awards(); }
  P.vy -= 12 * dt; P.y = Math.max(0, P.y + P.vy * dt); if (P.y === 0) P.vy = 0;
}
function placeCamera(dt) {
  const cp1 = Math.cos(P.pitch), f = v.set(-Math.sin(P.yaw) * cp1, Math.sin(P.pitch), -Math.cos(P.yaw) * cp1), eye = v2.set(P.x, P.y + 1.55, P.z);
  if (P.first) camera.position.copy(eye); else { const rx = Math.cos(P.yaw) * .42, rz = -Math.sin(P.yaw) * .42; let d = .3; const roof = roomAt(P.x, P.z) === 3 ? 9 : H - .25; for (; d < 3; d += .1) { const x = eye.x + rx * d / 3 - f.x * d, y = eye.y + .15 - f.y * d, z = eye.z + rz * d / 3 - f.z * d; if (y < .15 || y > roof || camBlocks.some((c) => y > c.y0 && y < c.h && x > c.x0 && x < c.x1 && z > c.z0 - .1 && z < c.z1 + .1) || colliders.some((c) => c.h > 1.5 && y < c.h && x > c.x0 - .16 && x < c.x1 + .16 && z > c.z0 - .16 && z < c.z1 + .16)) { d -= .1; break; } } P.dist = Math.min(d, (P.dist ?? 3) + dt * 6); d = P.dist; camera.position.set(eye.x + rx * d / 3 - f.x * d, eye.y + .15 - f.y * d, eye.z + rz * d / 3 - f.z * d); }
  camera.lookAt(camera.position.x + f.x, camera.position.y + f.y, camera.position.z + f.z);
}
const pad = (k, p) => input.device === 'pad' ? p : k;
const T1 = new V3(), T2 = new V3(), DIR = new V3();
const aimAt = (o) => T2.copy(o).sub(camera.position).angleTo(DIR);
function interact(dt) {
  const s = game.s, r = game.reach(), pr = input.pressed, foc = s.focus, wide = input.device === 'pad' ? 1.6 : 1; camera.getWorldDirection(DIR); camera.updateMatrixWorld();
  const lines = []; target = null; let best = .11 * wide, item = null, slot = -1, sb = .2 * wide;
  for (const it of world.items) if (it.mesh.visible && Math.hypot(it.x - P.x, it.z - P.z) < 1.7 && !(it.x > 24 && !s.door)) item = it;
  const door = !s.door && Math.hypot(23.6 - P.x, -10 - P.z) < 1.8;
  // imlece en yakın çiçek: yalnızca gerçekten üzerine bakılan çiçek seçilir
  near(P.x, P.z, r + .3, (i, d) => { if (foc >= 0 && speciesOf(i) !== foc) return; const k = Math.min(aimAt(along(i, .4, T1)), aimAt(along(i, .85, T1)) * .8) + d * .004; if (k < best) { best = k; target = i; } });
  for (const p of vases) { if (Math.hypot(p.x - P.x, p.z - P.z) > r + .5) continue; const k = Math.min(aimAt(T1.set(p.x, p.y + .22, p.z)), aimAt(T1.set(p.x, p.y + .65, p.z)) + .02); if (k < sb) { sb = k; slot = p.i; } }
  if (item || door) target = null; const sel = game.selected();
  if (item) lines.push([pad('E', 'A'), item.type === 'key' ? 'Parlayan anahtarı al' : 'Stickerı al']); else if (door) lines.push([pad('E', 'A'), `Mor kapı (${s.keys.length}/${KEYS_NEEDED} anahtar)`]);
  else if (target != null) { lines.push([pad('Sol tık', 'A'), `${nameOf(speciesOf(target))} topla`]); if (foc < 0) lines.push([pad('T', 'R3'), `Yalnızca ${nameOf(speciesOf(target))} seç`]); }
  if (slot >= 0) { const n = game.vaseCount[slot]; lines.push([sel != null && pad('Sağ tık', 'X'), `${standCode(Math.floor(slot / PER_STAND))} rafı · ${n === PER_VASE ? 'dolu saksı' : n ? `saksıda ${n}/${PER_VASE} çiçek` : 'boş saksı'}${sel != null && n < PER_VASE ? ` · ${nameOf(speciesOf(sel))} bırak` : ''}`]); }
  ui.info(lines); ui.aim(target != null || item || door || slot >= 0 && sel != null);
  const wd = 3.2 + Math.sin(performance.now() / 170) * .6; if (target != null) hiFlower.show(field.geo(target), floorM(target), wd); else hiFlower.hide();
  if (slot >= 0 && (target == null || sel != null)) hiPot.show(world.potGeo[kind(vases[slot])], world.potMatrix(slot, mat), wd * .9); else hiPot.hide();

  pickT -= dt; placeT -= dt; if (!input.held.pick) holdSp = -1; if (!input.held.place) placeSp = -1;
  if (pr.has('pick') && item) { game.take(item); pickT = .3; } else if (pr.has('pick') && door) { game.openDoor(); pickT = .4; }
  else if (target != null && (pr.has('pick') || input.held.pick && pickT <= 0 && (holdSp < 0 || holdSp === speciesOf(target)))) { // basılı tutunca aynı türü toplamaya devam eder
    pickT = .17; const k = holdSp = speciesOf(target), x = FX[target], z = FZ[target]; if (game.pick(target)) { const n = MULTI[game.on('multi')] - 1; if (n > 0) { const l = []; near(x, z, 2.6, (i, d) => speciesOf(i) === k && l.push([d, i])); l.sort((a, b) => a[0] - b[0]); for (const [, i] of l.slice(0, n)) game.pick(i, true); } }
  }
  const press = pr.has('place'); if (press || input.held.place && placeT <= 0 && slot >= 0 && sel != null && placeSp === speciesOf(sel)) {
    const k = sel == null ? -1 : speciesOf(sel), res = slot < 0 ? 'uzak' : game.placeAt(slot); placeT = .13; if (res === 'oldu') placeSp = k; else { placeSp = -1; if (press) { play.no(); ui.toast(sel == null ? 'Sepetin boş. Önce yerden çiçek topla.' : res === 'uzak' ? 'Önce bir saksıya yaklaş ve ona bak.' : res === 'dolu' ? 'Bu saksı dolu. Aynı çiçeğin başka saksısını bul.' : `Bu saksı ${nameOf(k)} için değil. Doğru rafı haritada (${pad('M', 'Back')}) bulabilirsin.`); } }
  }
  if (pr.has('next')) game.cycle(1); if (pr.has('prev')) game.cycle(-1); if (pr.has('drop')) game.drop(); if (pr.has('view')) { s.settings.first = P.first ? 0 : 1; P.first = !P.first; dirty = true; }
  if (pr.has('focus')) { if (foc >= 0) game.setFocus(-1); else if (target != null) game.setFocus(speciesOf(target)); else if (sel != null) game.setFocus(speciesOf(sel)); else ui.toast('Tür seçmek için bir çiçeğe bak.'); }
  ACTIVE.forEach((k, i) => pr.has('sk' + i) && game.use(k.id)); if (pr.has('slotL') || pr.has('slotR')) { s.slot = (s.slot + (pr.has('slotR') ? 1 : 5)) % 6; play.ui(); ui.updateSkills(); } if (pr.has('use')) game.use(ACTIVE[s.slot].id);
  const mg = game.on('magnet'); if (mg && (magT -= dt) < 0 && s.basket.length < game.cap()) { magT = .09; let b = null, bd = 9; near(P.x, P.z, MAGNET[mg], (i, d) => { if (d < bd && !s.drops[i] && (s.focus < 0 || speciesOf(i) === s.focus)) { bd = d; b = i; } }); if (b != null) game.pick(b, true); }
  if ((eyeT -= dt) < 0) { // Keskin Göz ve Altıncı His ışıkları
    eyeT = .2; const e = game.on('eye'), k = s.focus >= 0 ? s.focus : sel != null ? speciesOf(sel) : target != null ? speciesOf(target) : -1; let n = 0; if (e && k >= 0) { eyes.material.color.copy(tint.copy(mainColor(k)).lerp(WHITE, .15)); for (let i = k * PER_SPECIES; i < (k + 1) * PER_SPECIES; i++) if (game.state[i] === 0 && Math.hypot(FX[i] - P.x, FZ[i] - P.z) < EYE[e]) { along(i, .5, T1); eyes.setMatrixAt(n++, mat.makeScale(.22, 1.5, .22).setPosition(T1.x, 0, T1.z)); } } eyes.count = n; eyes.instanceMatrix.needsUpdate = true;
    n = 0; if (game.on('sense')) for (const it of world.items) if (it.mesh.visible && (it.x < 24 || s.door)) secrets.setMatrixAt(n++, mat.makeScale(.4, 4, .4).setPosition(it.x, 0, it.z)); secrets.material.color.set('#e9cf86'); secrets.count = n; secrets.instanceMatrix.needsUpdate = true;
  }
}
function updateCat(dt, t) {
  const tx = P.x + Math.sin(P.face) * 1.3 + .5, tz = P.z + Math.cos(P.face) * 1.3, dx = tx - catV.x, dz = tz - catV.z, d = Math.hypot(dx, dz); if (d > 9) catV.set(tx, 0, tz);
  if (d > .7) { const sp = Math.min(6, 1.5 + d * 1.6); catV.x += dx / d * sp * dt; catV.z += dz / d * sp * dt; collide(catV, .16); let a = (Math.atan2(-dx, -dz) - cat.rotation.y) % 6.2832; if (a > Math.PI) a -= 6.2832; if (a < -Math.PI) a += 6.2832; cat.rotation.y += a * Math.min(1, dt * 8); }
  cat.position.set(catV.x, 0, catV.z); catS += ((d > .7 ? 3 : 0) - catS) * Math.min(1, dt * 8); cat.userData.move(t, catS);
  const l = game.on('cat'); if (!l || (catT += dt) < CAT[l]) return; catT = 0; let b = null, bd = 99; for (const r of [3, 8, 60]) { if (r < 60) near(catV.x, catV.z, r, (i, e) => { if (e < bd) { bd = e; b = i; } }); else for (let i = 0; i < TOTAL; i++) if (game.state[i] === 0) { b = i; break; } if (b != null) break; } const room = b == null ? null : game.room(speciesOf(b)); if (room == null) return;
  if (b != null) { gDel(b); delete game.s.drops[b]; if (Math.random() < .25) play.meow(); game.settle(b, room, v.set(FX[b], .2, FZ[b])); }
}
const bm = new THREE.Matrix4(), bp = new V3();
function updateFlowers(dt) {
  const b = game.s?.basket || []; body?.root.updateMatrixWorld(); const vis = !P.first && playing;
  b.forEach((i, n) => { if (flights.has(i)) return; const k = b.length - 1 - n; if (!vis || k >= 16) { setM(i, ZERO); return; } const a = k * 2.4, r = .04 + .11 * Math.sqrt(k / 16); q.setFromEuler(new THREE.Euler(Math.sin(a) * .35, a, -Math.cos(a) * .35)); bm.compose(v.set(Math.cos(a) * r, .1, Math.sin(a) * r), q, v2.setScalar(.5 * sizeOf(i))); setM(i, bm.premultiply(body.basket.matrixWorld)); });
  for (const [i, f] of flights) { f.t += dt / f.d; if (f.t >= 1) { flights.delete(i); if (game.state[i] > 1) setM(i, vaseM(i)); continue; } const e = f.t * f.t * (3 - 2 * f.t); bp.copy(f.b || v.set(P.x, P.y + 1.1, P.z)); bp.lerpVectors(f.a, bp, e); bp.y += Math.sin(e * Math.PI) * .7; q.setFromAxisAngle(UP, f.t * 5); setM(i, mat.compose(bp, q, v2.setScalar(f.b ? .9 : 1 - e * .3))); }
  cp.forEach((c, i) => { if (c.l <= 0) return; c.l -= dt; c.v.y -= 5 * dt; c.p.addScaledVector(c.v, dt); if (c.p.y < .02) { c.p.y = .02; c.v.set(0, 0, 0); } c.r += dt * 7; q.setFromEuler(new THREE.Euler(c.r, c.r * .7, 0)); conf.setMatrixAt(i, c.l > 0 ? mat.compose(c.p, q, v2.setScalar(Math.min(1, c.l * 2))) : ZERO); conf.instanceMatrix.needsUpdate = true; });
}

/* ---------- ana döngü ---------- */
let last = performance.now(), room = -1;
function frame(now) {
  requestAnimationFrame(frame); const raw = (now - last) / 1000, dt = Math.min(.05, raw), t = now / 1000; last = now; autoQuality(raw); tick(dt, t); field.update(camera.position); world.focus(camera.position.x - Math.sin(P.yaw) * 4, camera.position.z - Math.cos(P.yaw) * 4); renderer.render(scene, camera);
}
let slowT = 0, slowN = 0; // yavaş ekran kartında görüntü kalitesi kendiliğinden düşer (ayarlardan geri alınabilir)
function autoQuality(raw) { const s = game.s?.settings; if (!playing || ui.isOpen() || !s.auto || s.quality === 0 || document.hidden || raw > 1) { slowT = slowN = 0; return; } slowT += raw; slowN++; if (slowT < 4) return; if (slowN / slowT < 28) { s.quality--; game.applySettings(); ui.toast('Oyun akıcı kalsın diye görüntü kalitesi düşürüldü. Ayarlardan değiştirebilirsin.'); } slowT = slowN = 0; }
function tick(dt, t) {
  const st = game.s?.settings; pollInput(dt, st?.sens ?? 1, st?.padSens ?? 1, st?.invert); const pr = input.pressed, menu = ui.isOpen(), top = ui.topName();
  if (playing && !menu) {
    move(dt); placeCamera(dt); interact(dt); updateCat(dt, t); game.tickSkills(dt); game.s.time += dt;
    const r = roomAt(P.x, P.z); if (r !== room) { room = r; ui.setRoom(r); if (!game.s.visited.includes(r)) { game.s.visited.push(r); dirty = true; ui.toast(`Yeni bölüm: ${ROOMS[r].n}`, true); game.awards(); } }
    if (pr.has('pause')) ui.open('pause'); else for (const k of ['map', 'skills', 'album', 'awards', 'help']) if (pr.has(k)) { ui.open(k); break; }
    if ((miniT -= dt) < 0) { miniT = .2; game.drawMap(ui.miniCanvas(), false); }
  } else if (menu) { if (pr.has('pause')) ui.back(); else if (playing && pr.has(top) && ['map', 'skills', 'album', 'awards', 'help'].includes(top)) ui.close(); }
  pr.clear(); ui.clickHint(playing && !ui.isOpen() && input.device === 'kbm' && document.pointerLockElement !== canvas);
  if (body) { const cu = playing && ui.topName() === 'custom'; body.root.visible = playing && (!P.first || cu); body.root.position.set(P.x, P.y, P.z); body.root.rotation.y = P.face; animatePlayer(body, P.t, menu ? 0 : P.speed, P.y > 0);
    if (cu) { const a = P.face + Math.sin(t * .5) * .7; const ox = -Math.sin(a) * 2.5, oz = -Math.cos(a) * 2.5; camera.position.set(P.x + ox, 1.45, P.z + oz); camera.lookAt(P.x - Math.cos(a) * -.75, 1.05, P.z + Math.sin(a) * -.75); } }
  cat.visible = playing; if (!playing || menu) { hiFlower.hide(); hiPot.hide(); } if (!playing) eyes.count = secrets.count = 0;
  if (!playing) { const a = t * .06; camera.position.set(12 + Math.sin(a) * 3, 2.3, 10 + Math.cos(a) * 3); camera.lookAt(12 - Math.sin(a) * 6, .9, 10 - Math.cos(a) * 6); }
  world.update(t); updateFlowers(dt); ui.pumpThumbs(); if (playing) { saveT += dt; if (dirty || saveT > 3) game.save(); }
}

ui.initUI(game); initInput(canvas);
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && playing && !ui.isOpen() && document.hasFocus()) ui.open('pause'); });
for (const e of ['pagehide', 'beforeunload']) addEventListener(e, () => playing && game.save());
document.addEventListener('visibilitychange', () => { if (document.hidden && playing) game.save(); });
addEventListener('pointerdown', () => initAudio(), { once: true });
game.load(null); resize(); await renderer.compileAsync(scene, camera); ui.loading(null); ui.open('login'); checkUpdates((u) => ui.setUpdate(u, playing));
if (new URLSearchParams(location.search).has('debug')) window.__g = { get body() { return body; }, cat, game, P, world, tick, stands, flying: () => flights.size, FX, FZ, vases, colliders, collide, input, along, vaseSpecies, speciesVases, speciesOf, target: () => target, db, renderer, scene, camera, field, ui, SKILLS };
requestAnimationFrame(frame);
