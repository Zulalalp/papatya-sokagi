// DOM arayüzü: menüler, HUD, harita ve oyun kolu ile menü gezintisi
import * as THREE from 'three';
import { STAND_NAMES, TOTAL, PER_VASE, PER_STAND, vaseName, speciesOf, speciesGeometry, flowerMaterial } from './flowers.js';
import { SKILLS, ROOMS, AWARDS, STICKERS, KEYS, KEYS_NEEDED } from './data.js';
import { CUSTOM } from './player.js';
import { stands, vases } from './world.js';
import * as db from './save.js';
import { input, nav } from './input.js';
import { play } from './audio.js';

export function h(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) { if (v == null || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'class') e.className = v; else if (k === 'style') e.style.cssText = v; else if (k in e && k !== 'list') e[k] = v; else e.setAttribute(k, v); }
  e.append(...kids.flat(Infinity).filter((k) => k != null && k !== false)); return e;
}
const btn = (t, fn, cls = '', p = {}) => h('button', { class: 'btn ' + cls, type: 'button', onclick: () => { play.ui(); fn(); }, ...p }, t);
const root = document.getElementById('ui');
let game; const stack = []; let osk = null;

/* ---------- çiçek küçük resimleri ---------- */
const thumbs = new Map(); let TR = null;
export function thumb(i) { // i: tür
  if (thumbs.has(i)) return thumbs.get(i);
  if (!TR) { const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(160, 160, false); r.toneMapping = THREE.AgXToneMapping; r.toneMappingExposure = 1.35; const sc = new THREE.Scene(), l = new THREE.DirectionalLight('#fff4e2', 2.8); l.position.set(1, 2, 1.6); sc.add(l, new THREE.HemisphereLight('#fff', '#d8cdb8', 1.9)); TR = { r, sc, cam: new THREE.PerspectiveCamera(20, 1, .1, 10), mat: flowerMaterial() }; }
  const g = speciesGeometry(i); g.computeBoundingBox(); const m = new THREE.Mesh(g, TR.mat), top = g.boundingBox.max.y, f = Math.min(top, .42); TR.sc.add(m);
  TR.cam.position.set(.25, top + .2, f * 3.3 + .25); TR.cam.lookAt(0, top - f * .48, 0); TR.r.render(TR.sc, TR.cam); const u = TR.r.domElement.toDataURL(); TR.sc.remove(m); thumbs.set(i, u); return u;
}
const lazy = []; const lazyImg = (i) => { const im = h('img', { alt: '' }); if (thumbs.has(i)) im.src = thumbs.get(i); else lazy.push([im, i]); return im; };
export function pumpThumbs() { for (let n = 0; n < 4 && lazy.length; n++) { const [im, i] = lazy.shift(); if (im.isConnected) im.src = thumb(i); } }

/* ---------- ekran yığını ---------- */
export const isOpen = () => stack.length > 0;
export const topName = () => stack.at(-1)?.name;
export function open(name, ...args) { const el = screens[name](...args); el.classList.add('screen'); stack.at(-1)?.el.setAttribute('hidden', ''); stack.push({ name, el, args }); root.append(el); closeOsk(); if (input.device === 'pad' || el.querySelector('[data-auto]')) (el.querySelector('[data-auto]') || focusables()[0])?.focus(); game.onMenu(true); }
export function close() { const s = stack.pop(); if (!s) return; s.el.remove(); closeOsk(); const p = stack.at(-1); if (p) { p.el.removeAttribute('hidden'); refresh(); } else game.onMenu(false); }
export function closeAll() { while (stack.length) stack.pop().el.remove(); closeOsk(); lazy.length = 0; }
export function refresh() { const s = stack.at(-1); if (!s) return; const i = focusables().indexOf(document.activeElement), sc = s.el.querySelector('.card')?.scrollTop, n = screens[s.name](...s.args); n.classList.add('screen'); s.el.replaceWith(n); s.el = n; const c = n.querySelector('.card'); if (c) c.scrollTop = sc; if (i >= 0) focusables()[i]?.focus({ preventScroll: true }); }
export function back() { if (osk) { closeOsk(); return; } const s = stack.at(-1); if (!s || s.name === 'login') return; if (s.name === 'custom' && s.args[0]?.first) return; close(); }

/* ---------- oyun kolu ile gezinti ---------- */
const focusables = () => [...(osk || stack.at(-1)?.el || root).querySelectorAll('button:not(:disabled),input:not([type=file])')].filter((e) => e.offsetParent !== null);
nav.active = isOpen;
nav.handler = (d, v) => {
  document.body.classList.add('pad');
  const list = focusables(), cur = document.activeElement, on = list.includes(cur);
  if (d === 'scroll') { const c = stack.at(-1)?.el.querySelector('.card'); if (c) c.scrollTop += v; return; }
  if (d === 'back') { back(); return; }
  if (d === 'ok') { if (!on) { list[0]?.focus(); return; } if (cur.tagName === 'INPUT' && cur.type !== 'range') openOsk(cur); else cur.click(); return; }
  if (d === 'tabL' || d === 'tabR') { list[(list.indexOf(cur) + (d === 'tabR' ? 1 : list.length - 1)) % list.length]?.focus(); return; }
  if (!on) { list[0]?.focus(); return; }
  if (cur.type === 'range' && (d === 'left' || d === 'right')) { d === 'left' ? cur.stepDown() : cur.stepUp(); cur.dispatchEvent(new Event('input')); return; }
  const a = cur.getBoundingClientRect(), ax = a.x + a.width / 2, ay = a.y + a.height / 2; let best = null, bs = 1e9;
  for (const e of list) { if (e === cur) continue; const b = e.getBoundingClientRect(), dx = b.x + b.width / 2 - ax, dy = b.y + b.height / 2 - ay, [f, s] = { up: [-dy, dx], down: [dy, dx], left: [-dx, dy], right: [dx, dy] }[d]; if (f < 6) continue; const q = f + Math.abs(s) * 2.2; if (q < bs) { bs = q; best = e; } }
  best?.focus(); best?.scrollIntoView({ block: 'nearest' });
};
addEventListener('mousemove', (e) => { if (e.movementX || e.movementY) document.body.classList.remove('pad'); });
function closeOsk() { if (!osk) return; const t = osk.target; osk.remove(); osk = null; t.focus?.(); }
function openOsk(target) {
  let up = false; const draw = () => {
    osk?.remove(); const put = (s) => { target.value = s; out.textContent = target.type === 'password' ? '•'.repeat(s.length) : s; }, out = h('output'); const K = (c) => btn(up ? c.toLocaleUpperCase('tr') : c, () => put(target.value + (up ? c.toLocaleUpperCase('tr') : c)));
    osk = h('div', { class: 'osk' }, out, ['1234567890', 'qwertyuıopğü', 'asdfghjklşi', 'zxcvbnmöç_-'].map((r) => h('div', { class: 'r' }, [...r].map(K))), h('div', { class: 'r' }, btn('⇧ Büyük', () => { up = !up; draw(); }, up ? 'on' : ''), btn('Boşluk', () => put(target.value + ' ')), btn('⌫ Sil', () => put(target.value.slice(0, -1))), btn('Tamam', closeOsk, 'go')));
    osk.target = target; put(target.value); root.append(osk); osk.querySelectorAll('button')[10].focus();
  }; draw();
}

/* ---------- ekranlar ---------- */
const card = (size, ...k) => h('div', { class: 'card ' + size }, ...k);
const dur = (s) => s >= 3600 ? `${Math.floor(s / 3600)} sa ${Math.floor(s % 3600 / 60)} dk` : `${Math.floor(s / 60)} dk`;
const busy = (err, fn) => async () => { err.textContent = ''; try { await fn(); } catch (e) { err.textContent = e.message; play.no(); } };
const field = (label, p) => { const i = h('input', { type: 'text', maxLength: 24, autocomplete: 'off', spellcheck: false, ...p }); return [i, h('label', {}, label, i)]; };
const pct = (n) => (n / TOTAL * 100).toLocaleString('tr', { maximumFractionDigits: 1 });
const PAGES = [['map', 'Harita'], ['skills', 'Yetenekler'], ['album', 'Çiçek Kataloğu'], ['awards', 'Başarımlar']];
const tabs = (cur) => h('div', { class: 'row', style: 'margin-bottom:14px' }, PAGES.map(([k, n]) => btn(n, () => { if (k !== cur) { const s = stack.pop(); s.el.remove(); open(k); } }, k === cur ? 'on' : '')), h('span', { class: 'sp' }), btn('Kapat', close, 'go'));
let importing = null;

const screens = {
  login() {
    const list = db.accounts();
    if (!list.length) return this.create({ root: true });
    return h('div', { class: 'side' }, card('s', h('h1', {}, 'Papatya Sokağı Çiçekçisi'), h('p', { class: 'dim' }, 'Bugün dükkanı kim toparlıyor?'), h('div', { class: 'col' },
      list.map((a) => { const s = db.peek(a.id), n = s ? s.state.split('2').length - 1 : 0; return btn([h('span', { style: 'font-size:28px' }, '🌼'), h('span', {}, h('b', {}, a.name), h('span', { class: 'dim' }, s ? `%${pct(n)} tamamlandı · ${dur(s.time)} oynandı` : 'Yeni oyun'))], () => open('password', a), 'acc'); }),
      btn('+ Yeni hesap aç', () => open('create', {}), 'go'), btn('Kayıt dosyası yükle', () => importFile()))));
  },
  create({ root: first } = {}) {
    const [n, nl] = field('Kullanıcı adı', { 'data-auto': 1 }), [p, pl] = field('Şifre (en az 4 karakter)', { type: 'password', maxLength: 64 }), [k, kl] = field('Şifre ipucu (isteğe bağlı)', { maxLength: 60 }), err = h('div', { class: 'err' });
    const go = busy(err, async () => { const a = await db.createAccount(n.value, p.value, k.value); const s = importing; importing = null; if (!await db.lockAccount(a.id)) throw new Error('Hesap kilitlenemedi.'); if (s) db.storeSave(a.id, s); game.start(a, !s); });
    return h('div', { class: 'side' }, card('s', h('h1', {}, first ? 'Papatya Sokağı Çiçekçisi' : 'Yeni hesap'), h('p', { class: 'dim' }, importing ? 'Yüklenen kayıt bu yeni hesaba bağlanacak.' : first ? 'Büyükannenin eski çiçekçi dükkanı sana kaldı ama içerisi biraz dağınık. Hoş geldin!' : 'Her hesabın kendi dükkanı ve kaydı olur.'),
      h('form', { class: 'col', onsubmit: (e) => { e.preventDefault(); go(); } }, nl, pl, kl, err, h('button', { class: 'btn go', type: 'submit' }, 'Hesabı aç ve başla'), !first && btn('Geri', () => { importing = null; close(); }), first && !importing && btn('Kayıt dosyası yükle', () => importFile())),
      h('p', { class: 'dim', style: 'margin-top:12px' }, 'Hesap yalnızca bu cihazda saklanır ve şifre kurtarılamaz. Başka yerde kullandığın bir şifreyi yazma.')));
  },
  password(a) {
    const [p, pl] = field('Şifre', { type: 'password', maxLength: 64, 'data-auto': 1 }), err = h('div', { class: 'err' });
    const auth = async () => db.login(a.id, p.value);
    return h('div', { class: 'side' }, card('s', h('h1', {}, a.name), h('form', { class: 'col', onsubmit: (e) => { e.preventDefault(); busy(err, async () => { await auth(); if (!await db.lockAccount(a.id)) throw new Error('Bu hesap başka bir sekmede açık. Önce orayı kapat.'); game.start(a, false); })(); } }, pl, err, h('button', { class: 'btn go', type: 'submit' }, 'Kaldığım yerden devam et'), btn('Geri', close),
      h('div', { class: 'row' }, btn('Oyunu sıfırla', busy(err, async () => { await auth(); open('confirm', 'Oyun baştan başlasın mı?', `${a.name} hesabındaki tüm ilerleme silinir ve geri alınamaz.`, 'Sıfırla', busy(err, async () => { await freeOrThrow(a.id); db.clearSave(a.id); close(); })); }), 'bad'),
        btn('Hesabı sil', busy(err, async () => { await auth(); open('confirm', 'Hesap silinsin mi?', `${a.name} hesabı ve oyun kaydı bu cihazdan silinir, geri alınamaz.`, 'Hesabı sil', busy(err, async () => { await freeOrThrow(a.id); db.deleteAccount(a.id); close(); close(); })); }), 'bad')))));
  },
  confirm(title, text, yes, fn) { return h('div', {}, card('s', h('h2', {}, title), h('p', {}, text), h('div', { class: 'row' }, btn('Vazgeç', close, '', { 'data-auto': 1 }), btn(yes, () => { close(); fn(); }, 'bad')))); },
  custom({ first } = {}) {
    const c = game.s.custom, set = (k, i) => { c[k] = i; game.rebuildPlayer(); refresh(); };
    return h('div', { class: 'side' }, card('m', h('h2', {}, 'Çiçekçini tasarla'), Object.entries(CUSTOM).map(([k, d]) => h('div', { class: 'crow' }, h('span', {}, d.n), h('div', { class: 'row', style: 'gap:7px' }, d.colors ? d.colors.map((x, i) => h('button', { type: 'button', class: 'sw' + (c[k] === i ? ' on' : ''), style: `background:${x}`, 'aria-label': `${d.n} ${i + 1}`, onclick: () => set(k, i) })) : d.opts.map((x, i) => { const lock = k === 'hat' && i === 4 && !game.s.door; return btn(lock ? x : x.replace(' 🔒', ''), () => set(k, i), c[k] === i ? 'on' : '', { disabled: lock, title: lock ? 'Gizli odayı açınca kazanılır' : '' }); })))),
      h('div', { class: 'row', style: 'margin-top:14px' }, btn('Rastgele', () => { for (const [k, d] of Object.entries(CUSTOM)) c[k] = Math.floor(Math.random() * (d.colors || d.opts).length); if (c.hat === 4 && !game.s.door) c.hat = 1; game.rebuildPlayer(); refresh(); }), h('span', { class: 'sp' }), btn(first ? 'Dükkana gir' : 'Tamam', () => { close(); if (first) open('help'); }, 'go'))));
  },
  pause() {
    return h('div', {}, card('s', h('h2', {}, 'Çay molası'), h('p', { class: 'dim' }, `${game.acc.name} · oyun her hamlede otomatik kaydedilir.`), h('div', { class: 'col' }, btn('Devam et', close, 'go', { 'data-auto': 1 }), PAGES.map(([k, n]) => btn(n, () => open(k))), btn('Karakteri düzenle', () => open('custom', {})), btn('Ayarlar', () => open('settings')), btn('Nasıl oynanır?', () => open('help')), btn('Kaydı dosyaya yedekle', () => db.exportSave(game.acc.name, game.serialize())), btn('Baştan başla', () => open('confirm', 'Oyun baştan başlasın mı?', 'Tüm ilerleme, yetenek ve başarımlar silinir. Karakterin aynı kalır.', 'Baştan başla', () => game.restart()), 'bad'), btn('Kaydet ve hesaptan çık', () => game.logout()))));
  },
  settings() {
    const t = game.s.settings, r = (n, k, min, max, step) => h('div', { class: 'crow', style: 'grid-template-columns:190px 1fr' }, h('span', {}, n), h('input', { type: 'range', min, max, step, value: t[k], 'aria-label': n, oninput: (e) => { t[k] = +e.target.value; game.applySettings(); } }));
    const o = (n, k, l) => h('div', { class: 'crow', style: 'grid-template-columns:190px 1fr' }, h('span', {}, n), h('div', { class: 'row' }, l.map((x, i) => btn(x, () => { t[k] = i; if (k === 'quality') t.auto = false; game.applySettings(); refresh(); }, t[k] === i ? 'on' : ''))));
    return h('div', {}, card('m', h('h2', {}, 'Ayarlar'), r('Müzik', 'music', 0, 1, .05), r('Efektler', 'sfx', 0, 1, .05), r('Fare hassasiyeti', 'sens', .2, 3, .1), r('Oyun kolu hassasiyeti', 'padSens', .2, 3, .1), o('Dikey bakış', 'invert', ['Normal', 'Ters']), o('Görüntü kalitesi', 'quality', ['Hızlı', 'Dengeli', 'En iyi']), h('div', { class: 'row', style: 'margin-top:12px' }, btn('Tam ekran', () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {})), h('span', { class: 'sp' }), btn('Tamam', close, 'go'))));
  },
  help() {
    const R = [['Yürü / bak', 'WASD · fare', 'Sol / sağ çubuk'], ['Çiçek topla, eşya al, kapı aç', 'Sol tık veya E (basılı tutulabilir)', 'A veya RT'], ['Vazoya yerleştir', 'Sağ tık veya F (basılı tutulabilir)', 'X veya LT'], ['Sepette çiçek seç', 'Tekerlek veya Q / R', 'LB / RB'], ['Koş · zıpla', 'Shift · Boşluk', 'Sol çubuğa bas · B'], ['Seçili çiçeği yere bırak', 'X', 'D-pad sol'], ['Harita', 'M', 'View / Back'], ['Yetenekler', 'K', 'D-pad yukarı'], ['Katalog · başarımlar', 'C · B', 'D-pad aşağı · sağ'], ['Kamera değiştir', 'V', 'Sağ çubuğa bas'], ['Mıknatıs aç/kapat', 'G', 'Y'], ['Duraklat', 'Esc veya P', 'Start']];
    return h('div', {}, card('m', h('h2', {}, 'Nasıl oynanır?'), h('p', {}, 'Yerdeki çiçekleri sepetine topla ve üstünde kendi adı yazan vazoya yerleştir. Her 6 çiçek, her dolan vazo ve her biten tezgâh yetenek puanı kazandırır.'), h('table', { class: 'keys' }, h('tr', {}, h('th', {}, ''), h('th', {}, 'Klavye ve fare'), h('th', {}, 'Oyun kolu')), R.map((r) => h('tr', {}, r.map((x) => h('td', {}, x))))), h('p', { class: 'dim', style: 'margin-top:12px' }, 'Dükkanda 10 anahtar ve 20 sticker saklı. Kilitli mor kapının ardında ne var acaba?'), btn('Anladım', close, 'go', { 'data-auto': 1 })));
  },
  map() {
    const c = h('canvas', { width: 1300, height: 910, style: 'width:100%;max-height:68vh;object-fit:contain;display:block' }); game.drawMap(c, true); const i = game.selected();
    return h('div', {}, card('l', tabs('map'), c, h('p', { class: 'dim', style: 'margin:10px 0 0' }, i == null ? 'Sepetinde çiçek yok. Renkli noktalar yerde duran çiçekler.' : `Seçili çiçek: ${vaseName(speciesOf(i))} → ${game.where(i)}. Vazosu haritada işaretli.`)));
  },
  skills() {
    const s = game.s;
    return h('div', {}, card('l', tabs('skills'), h('h2', {}, `Yetenek puanın: ${s.points}`), h('div', { class: 'skills' }, SKILLS.map((k) => { const l = s.skills[k.id] || 0, max = l >= k.cost.length; return h('div', { class: 'skill' }, h('div', { class: 'ic' }, k.icon), h('div', {}, h('b', {}, k.n), h('small', {}, k.d), h('small', {}, max ? k.fx(l) : `${k.fx(l)} → ${k.fx(l + 1)}`), h('div', { class: 'pips' }, k.cost.map((_, i) => h('i', { class: i < l ? 'f' : '' })))), btn(max ? 'Tamam' : `${k.cost[l]} puan`, () => { game.buy(k); refresh(); }, 'go', { disabled: max || s.points < k.cost[l] })); }))));
  },
  album() {
    const n = game.vaseCount;
    return h('div', {}, card('l', tabs('album'), h('p', { class: 'dim' }, '144 farklı çiçek, 24 tezgâh. Bir çiçeğe basınca yerini görürsün; tamamlanan vazolar altın çerçeve alır.'), h('div', { class: 'album' }, STAND_NAMES.map((t, k) => h('section', {}, h('h3', {}, t), h('div', { class: 'six' }, Array.from({ length: PER_STAND }, (_, j) => { const v = k * PER_STAND + j; return h('button', { type: 'button', class: 'cell' + (n[v] === PER_VASE ? ' done' : ''), onclick: () => open('variety', v) }, lazyImg(v), h('b', {}, vaseName(v)), h('small', {}, `${n[v]}/${PER_VASE}`)); })))))));
  },
  variety(v) {
    const c = [0, 0, 0]; for (let k = 0; k < PER_VASE; k++) c[game.state[v * PER_VASE + k]]++;
    return h('div', {}, card('s', h('h2', {}, vaseName(v)), h('div', { class: 'big' }, lazyImg(v)), h('p', {}, `Yeri: ${game.where(v * PER_VASE)}`), h('p', { class: 'dim' }, `${c[2]} vazoda · ${c[1]} sepette · ${c[0]} yerde`), btn('Geri', close, 'go', { 'data-auto': 1 })));
  },
  awards() {
    const s = game.s;
    return h('div', {}, card('l', tabs('awards'), h('div', { class: 'aw' }, AWARDS.map((a) => { const got = s.awards.includes(a.id); return h('div', { class: got ? '' : 'no' }, h('b', {}, `${got || !a.hidden ? a.icon : '❔'} ${got || !a.hidden ? a.n : 'Gizli başarım'}`), got || !a.hidden ? a.d : 'Keşfedince açılır', ` · ${a.p} puan`); })),
      h('h3', {}, `Sticker defteri ${s.stickers.length}/${STICKERS.length}`), h('div', { class: 'book' }, STICKERS.map((k, i) => { const g = s.stickers.includes(i); return h('span', { class: g ? 'got' : '' }, h('i', {}, g ? k[4] : '?'), g ? k[3] : '???'); })),
      h('h3', {}, `Anahtarlık ${s.keys.length}/${KEYS.length} (gizli kapı için ${KEYS_NEEDED} gerekir)`), h('div', { class: 'book' }, KEYS.map((k, i) => { const g = s.keys.includes(i); return h('span', { class: g ? 'got' : '' }, h('i', {}, g ? '🗝️' : '?'), g ? k[3] : '???'); }))));
  },
  finale() { return h('div', {}, card('m', h('h1', {}, 'Dükkan pırıl pırıl!'), h('p', {}, `${game.acc.name}, 3456 çiçeğin hepsi vazosunda. Büyükannen seninle gurur duyardı.`), h('p', {}, `Toplam süre: ${dur(game.s.time)} · Sticker: ${game.s.stickers.length}/20 · Anahtar: ${game.s.keys.length}/10`), btn('Dükkanda gezinmeye devam et', close, 'go', { 'data-auto': 1 }))); },
};
async function freeOrThrow(id) { if (!await db.lockAccount(id)) throw new Error('Bu hesap başka bir sekmede açık. Önce orayı kapat.'); db.unlockAccount(); }
function importFile() { const f = h('input', { type: 'file', accept: '.json,application/json' }); f.onchange = async () => { try { importing = await db.parseImport(f.files[0]); if (db.accounts().length) open('create', {}); else refresh(); } catch (e) { toast(e.message); } }; f.click(); }

let loadEl = null; export function loading(t) { if (!t) { loadEl?.remove(); loadEl = null; return; } if (!loadEl) root.append(loadEl = h('div', { id: 'load' }, h('h1', {}, 'Papatya Sokağı Çiçekçisi'), h('p', {}))); loadEl.lastChild.textContent = t; }

/* ---------- HUD ---------- */
const hud = {}; const toasts = h('div', { id: 'toasts' });
export function initUI(g) {
  game = g; hud.bar = h('i'); hud.n = h('span'); hud.pt = h('span'); hud.room = h('b'); hud.col = h('span'); hud.map = h('canvas', { width: 360, height: 302, style: 'width:180px;height:151px' }); hud.list = h('div', { class: 'list' }); hud.cnt = h('span', { class: 'cnt' }); hud.info = h('div', { id: 'info', class: 'tag' }); hud.click = h('div', { id: 'click', class: 'tag' }, 'Oynamak için tıkla');
  hud.el = h('div', { id: 'hud', hidden: true }, h('div', { id: 'dot' }), h('div', { id: 'tl', class: 'tag' }, hud.room, h('div', { class: 'bar' }, hud.bar), h('div', { class: 'row' }, hud.n, hud.pt, hud.col)), h('div', { id: 'mini', class: 'tag' }, hud.map), h('div', { id: 'bk', class: 'tag' }, hud.cnt, hud.list), hud.info, hud.click); root.append(hud.el, toasts);
}
export function showHud(on) { hud.el.hidden = !on; }
export function clickHint(on) { hud.click.hidden = !on; }
export function updateHud() {
  const s = game.s, n = game.placed; hud.bar.style.width = n / TOTAL * 100 + '%'; hud.n.textContent = `💐 ${n}/${TOTAL}`; hud.pt.textContent = `⭐ ${s.points}`; hud.col.textContent = `🗝️ ${s.keys.length} 📔 ${s.stickers.length}`; hud.cnt.textContent = `🧺 ${s.basket.length}/${game.cap()}`;
  const groups = new Map(); for (const i of s.basket) { const v = speciesOf(i); groups.set(v, [...(groups.get(v) || []), i]); }
  const sel = game.selected(), sv = sel == null ? -1 : speciesOf(sel), ks = [...groups.keys()], at = Math.max(0, ks.indexOf(sv)), from = Math.max(0, Math.min(at - 4, ks.length - 9));
  hud.list.replaceChildren(...ks.slice(from, from + 9).map((v) => { const l = groups.get(v); return h('div', { class: 'it' + (v === sv ? ' sel' : '') }, h('img', { src: thumb(v), alt: vaseName(v) }), l.length > 1 && h('b', {}, '×' + l.length)); }));
}
export function setRoom(r) { hud.room.textContent = ROOMS[r].n; }
let lastInfo = ''; export function info(lines) { const k = JSON.stringify(lines); if (k === lastInfo) return; lastInfo = k; hud.info.replaceChildren(...lines.map(([key, t]) => h('div', {}, key && h('kbd', {}, key), t))); }
export const miniCanvas = () => hud.map;
export function toast(t, big = false, ms = 2800) { const e = h('div', { class: 'tag toast' + (big ? ' big' : '') }, t); toasts.append(e); while (toasts.children.length > 4) toasts.firstChild.remove(); setTimeout(() => { e.style.opacity = 0; setTimeout(() => e.remove(), 500); }, ms); }
export { stands, vases };
