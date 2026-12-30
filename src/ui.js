// DOM arayüzü: menüler, HUD, harita ve oyun kolu ile menü gezintisi
import * as THREE from 'three';
import { TOTAL, PER_SPECIES, SPECIES_N, VASES_PER, speciesOf, speciesGeometry, flowerMaterial, nameOf, standCode, shelvesOf } from './flowers.js';
import { SKILLS, ACTIVE, ROOMS, AWARDS, STICKERS, KEYS, KEYS_NEEDED, LETTER, LETTER_END, NEWS } from './data.js';
import { VERSION, applyUpdate } from './update.js';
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
  const g = speciesGeometry(i); g.computeBoundingBox(); const m = new THREE.Mesh(g, TR.mat), top = g.boundingBox.max.y, f = Math.min(top, Math.max(.36, (g.boundingBox.max.x - g.boundingBox.min.x) * 1.05)); TR.sc.add(m);
  TR.cam.position.set(.3, top + .3, f * 3.3 + .3); TR.cam.lookAt(0, top - f * .46, 0); TR.r.render(TR.sc, TR.cam); const u = TR.r.domElement.toDataURL(); TR.sc.remove(m); thumbs.set(i, u); return u;
}
const lazy = []; const lazyImg = (i) => { const im = h('img', { alt: '' }); if (thumbs.has(i)) im.src = thumbs.get(i); else lazy.push([im, i]); return im; };
export function pumpThumbs() { for (let n = 0; n < 4 && lazy.length; n++) { const [im, i] = lazy.shift(); if (im.isConnected) im.src = thumb(i); } }

/* ---------- ekran yığını ---------- */
export const isOpen = () => stack.length > 0;
export const topName = () => stack.at(-1)?.name;
export function open(name, ...args) { const el = screens[name](...args); el.classList.add('screen'); stack.at(-1)?.el.setAttribute('hidden', ''); stack.push({ name, el, args }); root.append(el); closeOsk(); if (input.device === 'pad' || el.querySelector('[data-auto]')) (el.querySelector('[data-auto]') || focusables()[0])?.focus(); game.onMenu(true); }
export function close() { const s = stack.pop(); if (!s) return; if (s.name === 'create') importing = null; s.el.remove(); closeOsk(); const p = stack.at(-1); if (p) { p.el.removeAttribute('hidden'); refresh(); } else if (queue.length) open(...queue.shift()); else game.onMenu(false); }
const queue = []; export function openQueue(l) { queue.push(...l); open(...queue.shift()); }
export function closeAll() { while (stack.length) stack.pop().el.remove(); closeOsk(); lazy.length = queue.length = 0; }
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
    return h('div', { class: 'side' }, card('s', h('h1', {}, 'Papatya Sokağı Çiçekçisi'), updBtn(), h('p', { class: 'dim' }, 'Bugün dükkanı kim toparlıyor?'), h('div', { class: 'col' },
      list.map((a) => { const s = db.peek(a.id), n = s ? db.progress(s) * TOTAL : 0; return btn([h('span', { style: 'font-size:28px' }, '🌼'), h('span', {}, h('b', {}, a.name), h('span', { class: 'dim' }, s ? `%${pct(n)} tamamlandı · ${dur(s.time)} oynandı` : 'Yeni oyun'))], () => open('password', a), 'acc'); }),
      btn('+ Yeni hesap aç', () => open('create', {}), 'go'), btn('Kayıt dosyası yükle', () => importFile())), h('p', { class: 'dim', style: 'margin:12px 0 0' }, `Sürüm ${VERSION}`)));
  },
  create({ root: first } = {}) {
    const [n, nl] = field('Kullanıcı adı', { 'data-auto': 1, value: importing?.name || '' }), [p, pl] = field('Şifre (en az 4 karakter)', { type: 'password', maxLength: 64 }), [k, kl] = field('Şifre ipucu (isteğe bağlı)', { maxLength: 60 }), err = h('div', { class: 'err' });
    const go = busy(err, async () => { const a = await db.createAccount(n.value, p.value, k.value); const s = importing; importing = null; if (!await db.lockAccount(a.id)) throw new Error('Hesap kilitlenemedi.'); if (s) db.storeSave(a.id, s.save); game.start(a, !s); });
    return h('div', { class: 'side' }, card('s', h('h1', {}, first ? 'Papatya Sokağı Çiçekçisi' : 'Yeni hesap'), h('p', { class: 'dim' }, importing ? `Kayıt dosyası okundu: ${sum(importing.save)}. Bu cihaz için bir şifre belirle, kaldığın yerden devam et.` : first ? 'Büyükannenin eski çiçekçi dükkanı sana kaldı ama içerisi biraz dağınık. Hoş geldin!' : 'Her hesabın kendi dükkanı ve kaydı olur.'),
      h('form', { class: 'col', onsubmit: (e) => { e.preventDefault(); go(); } }, nl, pl, kl, err, h('button', { class: 'btn go', type: 'submit' }, importing ? 'Kaldığım yerden devam et' : 'Hesabı aç ve başla'), !first && btn('Geri', () => { importing = null; close(); }), first && !importing && btn('Kayıt dosyası yükle', () => importFile())),
      first && !importing && h('p', { class: 'dim', style: 'margin-top:12px' }, h('b', {}, 'Daha önce oynadın mı? '), 'Hesabın burada görünmüyorsa kaydın bu tarayıcıda değildir. Yedek dosyan varsa "Kayıt dosyası yükle" ile devam edebilirsin.'),
      h('p', { class: 'dim', style: 'margin-top:12px' }, 'Hesap yalnızca bu cihazda saklanır ve şifre kurtarılamaz. Başka yerde kullandığın bir şifreyi yazma.')));
  },
  password(a) {
    const [p, pl] = field('Şifre', { type: 'password', maxLength: 64, 'data-auto': 1 }), err = h('div', { class: 'err' });
    const auth = async () => db.login(a.id, p.value);
    return h('div', { class: 'side' }, card('s', h('h1', {}, a.name), h('form', { class: 'col', onsubmit: (e) => { e.preventDefault(); busy(err, async () => { await auth(); if (!await db.lockAccount(a.id)) throw new Error('Bu hesap başka bir sekmede açık. Önce orayı kapat.'); game.start(a, false); })(); } }, pl, err, h('button', { class: 'btn go', type: 'submit' }, 'Kaldığım yerden devam et'), btn('Geri', close),
      h('div', { class: 'row' }, btn('Oyunu sıfırla', busy(err, async () => { await auth(); open('confirm', 'Oyun baştan başlasın mı?', `${a.name} hesabındaki tüm ilerleme silinir ve geri alınamaz.`, 'Sıfırla', busy(err, async () => { await freeOrThrow(a.id); db.clearSave(a.id); close(); })); }), 'bad'),
        btn('Hesabı sil', busy(err, async () => { await auth(); open('confirm', 'Hesap silinsin mi?', `${a.name} hesabı ve oyun kaydı bu cihazdan silinir, geri alınamaz.`, 'Hesabı sil', busy(err, async () => { await freeOrThrow(a.id); db.deleteAccount(a.id); close(); close(); })); }), 'bad')))));
  },
  // Kayıt dosyasını var olan hesaba yükler (inGame: oyundayken açık hesaba)
  restore(a, imp, inGame) {
    const cur = inGame ? game.serialize() : db.peek(a.id), has = cur && db.progress(cur) > 0, err = h('div', { class: 'err' }), [p, pl] = field(`${a.name} hesabının şifresi`, { type: 'password', maxLength: 64, 'data-auto': 1 });
    const go = busy(err, async () => { if (!inGame) { await db.login(a.id, p.value); if (!await db.lockAccount(a.id)) throw new Error('Bu hesap başka bir sekmede açık. Önce orayı kapat.'); } if (has) db.exportSave(a.name, cur, '-onceki'); db.storeSave(a.id, imp.save); game.start(a, false); });
    return h('div', { class: inGame ? '' : 'side' }, card('s', h('h2', {}, `${a.name} hesabına yükle`), h('p', {}, h('b', {}, 'Dosyadaki kayıt: '), sum(imp.save)), h('p', {}, h('b', {}, 'Bu hesaptaki kayıt: '), has ? sum(cur) : 'henüz çiçek yerleştirilmemiş'), has && h('p', { class: 'dim' }, 'Hesaptaki kaydın yerine dosyadaki geçer. Şimdiki kayıt önce yedek dosyası olarak indirilir.'),
      h('form', { class: 'col', onsubmit: (e) => { e.preventDefault(); go(); } }, !inGame && pl, err, h('button', { class: 'btn go', type: 'submit' }, 'Yükle ve devam et'), !inGame && btn('Farklı adla yeni hesap aç', () => { importing = { ...imp, name: '' }; open('create', {}); }), btn('Vazgeç', close))));
  },
  confirm(title, text, yes, fn) { return h('div', {}, card('s', h('h2', {}, title), h('p', {}, text), h('div', { class: 'row' }, btn('Vazgeç', close, '', { 'data-auto': 1 }), btn(yes, () => { close(); fn(); }, 'bad')))); },
  custom({ first } = {}) {
    const c = game.s.custom, set = (k, i) => { c[k] = i; game.rebuildPlayer(); refresh(); };
    return h('div', { class: 'side' }, card('m', h('h2', {}, 'Çiçekçini tasarla'), Object.entries(CUSTOM).map(([k, d]) => h('div', { class: 'crow' }, h('span', {}, d.n), h('div', { class: 'row', style: 'gap:7px' }, d.colors ? d.colors.map((x, i) => h('button', { type: 'button', class: 'sw' + (c[k] === i ? ' on' : ''), style: `background:${x}`, 'aria-label': `${d.n} ${i + 1}`, onclick: () => set(k, i) })) : d.opts.map((x, i) => { const lock = k === 'hat' && i === 4 && !game.s.door; return btn(lock ? x : x.replace(' 🔒', ''), () => set(k, i), c[k] === i ? 'on' : '', { disabled: lock, title: lock ? 'Gizli odayı açınca kazanılır' : '' }); })))),
      h('div', { class: 'row', style: 'margin-top:14px' }, btn('Rastgele', () => { for (const [k, d] of Object.entries(CUSTOM)) c[k] = Math.floor(Math.random() * (d.colors || d.opts).length); if (c.hat === 4 && !game.s.door) c.hat = 1; game.rebuildPlayer(); refresh(); }), h('span', { class: 'sp' }), btn(first ? 'Dükkana gir' : 'Tamam', () => { close(); }, 'go'))));
  },
  pause() {
    return h('div', {}, card('s', h('h2', {}, 'Çay molası'), h('p', { class: 'dim' }, `${game.acc.name} · oyun her hamlede otomatik kaydedilir.`), h('div', { class: 'col' }, updBtn(), btn('Devam et', close, 'go', { 'data-auto': 1 }), PAGES.map(([k, n]) => btn(n, () => open(k))), btn('Karakteri düzenle', () => open('custom', {})), btn('Ayarlar', () => open('settings')), btn('Nasıl oynanır?', () => open('help')), btn('Büyükannenin mektubu', () => open('letter')), btn('Kaydı dosyaya yedekle', () => db.exportSave(game.acc.name, game.serialize())), btn('Kayıt dosyası yükle', () => importFile(true)), btn('Baştan başla', () => open('confirm', 'Oyun baştan başlasın mı?', 'Tüm ilerleme, yetenek ve başarımlar silinir. Karakterin aynı kalır.', 'Baştan başla', () => game.restart()), 'bad'), btn('Kaydet ve hesaptan çık', () => game.logout()))));
  },
  settings() {
    const t = game.s.settings, r = (n, k, min, max, step) => h('div', { class: 'crow', style: 'grid-template-columns:190px 1fr' }, h('span', {}, n), h('input', { type: 'range', min, max, step, value: t[k], 'aria-label': n, oninput: (e) => { t[k] = +e.target.value; game.applySettings(); } }));
    const o = (n, k, l) => h('div', { class: 'crow', style: 'grid-template-columns:190px 1fr' }, h('span', {}, n), h('div', { class: 'row' }, l.map((x, i) => btn(x, () => { t[k] = i; if (k === 'quality') t.auto = false; game.applySettings(); refresh(); }, t[k] === i ? 'on' : ''))));
    return h('div', {}, card('m', h('h2', {}, 'Ayarlar'), r('Müzik', 'music', 0, 1, .05), r('Efektler', 'sfx', 0, 1, .05), o('Kamera', 'first', ['Arkadan', 'Gözünden']), r('Fare hassasiyeti', 'sens', .2, 3, .1), r('Oyun kolu hassasiyeti', 'padSens', .2, 3, .1), o('Dikey bakış', 'invert', ['Normal', 'Ters']), o('Görüntü kalitesi', 'quality', ['Hızlı', 'Dengeli', 'En iyi']), h('div', { class: 'row', style: 'margin-top:12px' }, btn('Tam ekran', () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {})), h('span', { class: 'sp' }), btn('Tamam', close, 'go'))));
  },
  help() {
    const R = [['Yürü / bak', 'WASD · fare', 'Sol / sağ çubuk'], ['Çiçek topla, eşya al, kapı aç', 'Sol tık veya E', 'A veya RT'], ['Aynı türü toplamaya devam et', 'Basılı tut', 'Basılı tut'], ['Baktığın saksıya bırak', 'Sağ tık veya F', 'X veya LT'], ['Yalnızca bir türü seç / bırak', 'T veya orta tık', 'Sağ çubuğa bas'], ['Sepette tür değiştir', 'Tekerlek veya Q / R', 'LB / RB'], ['Yetenek kullan', '1 – 6', 'D-pad sol/sağ ile seç, Y'], ['Dükkan haritası', 'M', 'View / Back'], ['Yetenek al', 'K', 'D-pad yukarı'], ['Koş · zıpla', 'Shift · Boşluk', 'Sol çubuğa bas · B'], ['Seçili çiçeği yere bırak', 'X', 'D-pad aşağı'], ['Katalog · başarımlar', 'C · B', 'Duraklat menüsü'], ['Kamera değiştir', 'V', 'Ayarlar'], ['Duraklat', 'Esc veya P', 'Start']];
    return h('div', {}, card('m', h('h2', {}, 'Nasıl oynanır?'), h('p', {}, 'Baktığın çiçeğin kenarı parlar; tıklayınca sepetine girer. Raflarda çiçek adı yazmaz, yalnızca A3 gibi bir kod vardır. Hangi çiçeğin hangi rafa gittiğini haritadan öğren, rafı bul, saksıya bak ve çiçeği bırak. Her 7 çiçek, her dolan saksı ve her biten raf yetenek puanı kazandırır.'), h('table', { class: 'keys' }, h('tr', {}, h('th', {}, ''), h('th', {}, 'Klavye ve fare'), h('th', {}, 'Oyun kolu')), R.map((r) => h('tr', {}, r.map((x) => h('td', {}, x))))), h('p', { class: 'dim', style: 'margin-top:12px' }, 'Dükkanda 10 anahtar ve 20 sticker saklı. Kilitli mor kapının ardında ne var acaba?'), btn('Anladım', close, 'go', { 'data-auto': 1 })));
  },
  map(pick) {
    const sel = game.selected(), k = pick ?? (game.s.focus >= 0 ? game.s.focus : sel == null ? null : speciesOf(sel)), c = h('canvas', { width: 1300, height: 910 }); game.drawMap(c, true, k ?? -1);
    const again = (x) => { stack.at(-1).args = [x]; refresh(); };
    return h('div', {}, card('l', tabs('map'), h('div', { class: 'mapg' }, c, h('div', { class: 'leg' }, Array.from({ length: SPECIES_N }, (_, i) => h('button', { type: 'button', class: 'lg' + (i === k ? ' on' : ''), onclick: () => { play.ui(); again(i); } }, lazyImg(i), h('span', {}, h('b', {}, nameOf(i)), h('small', {}, shelvesOf(i).map((x) => `${standCode(x.s)}: ${x.n} saksı`).join(' · '))))))),
      h('p', { class: 'dim', style: 'margin:10px 0 0' }, k == null ? 'Bir çiçeğe basınca rafları haritada işaretlenir. Raf kodları dükkandaki tabelalarda da yazar.' : `${nameOf(k)}: ${game.where(k)}. Renkli noktalar yerdeki ${nameOf(k)} çiçekleri.`)));
  },
  skills() {
    const s = game.s, one = (k) => { const l = s.skills[k.id] || 0, max = l >= k.cost.length; return h('div', { class: 'skill' }, h('div', { class: 'ic' }, k.icon), h('div', {}, h('b', {}, k.n), h('small', {}, k.d), h('small', {}, l === 0 ? `Seviye 1: ${k.fx(1)}` : max ? k.fx(l) : `${k.fx(l)} → ${k.fx(l + 1)}`), k.act && h('small', {}, `⏱ ${l ? k.dur[l] + ' sn' : ''}${max ? '' : `${l ? ' → ' : ''}${k.dur[l + 1]} sn`} açık · ${k.cd} sn dinlenir`), h('div', { class: 'pips' }, k.cost.map((_, i) => h('i', { class: i < l ? 'f' : '' })))), btn(max ? 'Tamam' : `${k.cost[l]} puan`, () => { game.buy(k); refresh(); }, 'go', { disabled: max || s.points < k.cost[l] })); };
    return h('div', {}, card('l', tabs('skills'), h('h2', {}, `Yetenek puanın: ${s.points}`), h('h3', {}, 'Kullanmalı yetenekler (1–6)'), h('p', { class: 'dim' }, 'Bir süre açık kalır, sonra dinlenir. Seviye arttıkça hem güçlenir hem daha uzun açık kalır.'), h('div', { class: 'skills' }, ACTIVE.map(one)), h('h3', {}, 'Kalıcı yetenekler'), h('div', { class: 'skills' }, SKILLS.filter((k) => !k.act).map(one))));
  },
  album() {
    return h('div', {}, card('l', tabs('album'), h('p', { class: 'dim' }, `${SPECIES_N} çiçek türü, her birinden ${PER_SPECIES} tane. Bir çiçeğe basınca raflarını görür, yalnızca onu toplamayı seçebilirsin.`), h('div', { class: 'album' }, Array.from({ length: SPECIES_N }, (_, k) => { const n = game.speciesPlaced(k); return h('button', { type: 'button', class: 'cell' + (n === PER_SPECIES ? ' done' : ''), onclick: () => open('variety', k) }, lazyImg(k), h('b', {}, nameOf(k)), h('small', {}, `${n}/${PER_SPECIES}`)); }))));
  },
  variety(k) {
    let b = 0; const n = game.speciesPlaced(k); for (const i of game.s.basket) b += speciesOf(i) === k; const on = game.s.focus === k;
    return h('div', {}, card('s', h('h2', {}, nameOf(k)), h('div', { class: 'big' }, lazyImg(k)), h('p', {}, game.where(k)), h('p', { class: 'dim' }, `${n} saksıda · ${b} sepette · ${PER_SPECIES - n - b} yerde · toplam ${VASES_PER} saksı`), h('div', { class: 'row' }, btn(on ? 'Bütün türleri topla' : 'Yalnızca bunu topla', () => { game.setFocus(on ? -1 : k); refresh(); }, on ? 'on' : ''), btn('Haritada göster', () => open('map', k)), btn('Geri', close, 'go', { 'data-auto': 1 }))));
  },
  letter() { return h('div', {}, h('div', { class: 'card letter' }, h('div', { class: 'stamp' }, '🌼'), LETTER.map((t, i) => h('p', { class: i ? '' : 'hi' }, t)), h('p', { class: 'sign' }, LETTER_END), btn('Mektubu katla', close, 'go', { 'data-auto': 1 }))); },
  news(old) { return h('div', {}, card('m', h('h2', {}, `Güncelleme geldi! Sürüm ${VERSION}`), old && h('p', {}, h('b', {}, 'Kaydın korundu. '), 'Dükkan yeniden düzenlendi: ilerleme yüzdesi, puanların, anahtarların ve stickerların duruyor. Eski yeteneklere harcadığın puanlar geri verildi, yenilerini seçebilirsin.'), h('ul', {}, NEWS.map((t) => h('li', {}, t))), btn('Harika', close, 'go', { 'data-auto': 1 }))); },
  update() {
    const out = h('p', { class: 'dim' }), u = upd; const go = btn(u.kind === 'link' ? 'İndirme sayfasını aç' : 'Güncelle', async () => { go.disabled = true; try { game.save(); await applyUpdate(u, (t) => { out.textContent = t; }); } catch (e) { out.textContent = e.message; } go.disabled = false; }, 'go', { 'data-auto': 1 });
    return h('div', {}, card('m', h('h2', {}, `Güncelleme geldi! Sürüm ${u.version}`), u.notes?.length ? h('ul', {}, u.notes.map((t) => h('li', {}, t))) : null, h('p', {}, u.kind === 'link' ? 'Bu sürüm kendini güncelleyemiyor. Yeni dosyayı indirip açman yeterli.' : u.kind === 'web' ? 'Sayfa yenilenir ve kaldığın yerden devam edersin.' : 'Yeni sürüm iner, oyun kapanıp güncel hâliyle açılır.'), h('p', { class: 'dim' }, 'Hesapların ve kayıtların silinmez.'), out, h('div', { class: 'row' }, go, btn('Daha sonra', close))));
  },
  awards() {
    const s = game.s;
    return h('div', {}, card('l', tabs('awards'), h('div', { class: 'aw' }, AWARDS.map((a) => { const got = s.awards.includes(a.id); return h('div', { class: got ? '' : 'no' }, h('b', {}, `${got || !a.hidden ? a.icon : '❔'} ${got || !a.hidden ? a.n : 'Gizli başarım'}`), got || !a.hidden ? a.d : 'Keşfedince açılır', ` · ${a.p} puan`); })),
      h('h3', {}, `Sticker defteri ${s.stickers.length}/${STICKERS.length}`), h('div', { class: 'book' }, STICKERS.map((k, i) => { const g = s.stickers.includes(i); return h('span', { class: g ? 'got' : '' }, h('i', {}, g ? k[4] : '?'), g ? k[3] : '???'); })),
      h('h3', {}, `Anahtarlık ${s.keys.length}/${KEYS.length} (gizli kapı için ${KEYS_NEEDED} gerekir)`), h('div', { class: 'book' }, KEYS.map((k, i) => { const g = s.keys.includes(i); return h('span', { class: g ? 'got' : '' }, h('i', {}, g ? '🗝️' : '?'), g ? k[3] : '???'); }))));
  },
  finale() { return h('div', {}, card('m', h('h1', {}, 'Dükkan pırıl pırıl!'), h('p', {}, `${game.acc.name}, ${TOTAL} çiçeğin hepsi saksısında. Büyükannen seninle gurur duyardı.`), h('p', {}, `Toplam süre: ${dur(game.s.time)} · Sticker: ${game.s.stickers.length}/20 · Anahtar: ${game.s.keys.length}/10`), btn('Dükkanda gezinmeye devam et', close, 'go', { 'data-auto': 1 }))); },
};
async function freeOrThrow(id) { if (!await db.lockAccount(id)) throw new Error('Bu hesap başka bir sekmede açık. Önce orayı kapat.'); db.unlockAccount(); }
const sum = (s) => `${Math.round(db.progress(s) * s.state.length)} çiçek (%${pct(db.progress(s) * TOTAL)}), ${dur(s.time || 0)}, ${s.keys?.length || 0} anahtar`;
function importFile(inGame) { const f = h('input', { type: 'file', accept: '.json,application/json' }); f.onchange = async () => { try { const imp = await db.parseImport(f.files[0]), a = inGame ? game.acc : db.findByName(imp.name); if (a) open('restore', a, imp, inGame); else { importing = imp; if (db.accounts().length) open('create', {}); else refresh(); } } catch (e) { toast(e.message); } }; f.click(); }

/* ---------- güncelleme bildirimi ---------- */
let upd = null; const updBtn = () => upd && btn(`🎁 Güncelleme geldi! Sürüm ${upd.version}`, () => open('update'), 'on');
export function setUpdate(u, playing) { const first = !upd; upd = u; hud.upd.textContent = `🎁 Güncelleme geldi! Esc ile menüyü açıp güncelleyebilirsin.`; hud.upd.hidden = false; if (!first) return; if (playing) toast('🎁 Güncelleme geldi! Menüden güncelleyebilirsin.', true, 7000); else if (['login', 'create'].includes(topName()) && !document.activeElement?.value) open('update'); }
const SEEN = 'papatya:surum'; export const newsPending = () => { try { return localStorage.getItem(SEEN) !== VERSION; } catch { return false; } }; export const markNews = () => { try { localStorage.setItem(SEEN, VERSION); } catch { /* önemsiz */ } };

let loadEl = null; export function loading(t) { if (!t) { loadEl?.remove(); loadEl = null; return; } if (!loadEl) root.append(loadEl = h('div', { id: 'load' }, h('h1', {}, 'Papatya Sokağı Çiçekçisi'), h('p', {}))); loadEl.lastChild.textContent = t; }

/* ---------- HUD ---------- */
const hud = {}; const toasts = h('div', { id: 'toasts' });
export function initUI(g) {
  game = g; hud.bar = h('i'); hud.n = h('span'); hud.pt = h('span'); hud.room = h('b'); hud.col = h('span'); hud.map = h('canvas', { width: 360, height: 302, style: 'width:180px;height:151px' }); hud.list = h('div', { class: 'list' }); hud.cnt = h('span', { class: 'cnt' }); hud.info = h('div', { id: 'info', class: 'tag' }); hud.click = h('div', { id: 'click', class: 'tag' }, 'Oynamak için tıkla');
  hud.dot = h('div', { id: 'dot' }); hud.upd = h('div', { id: 'upd', class: 'tag', hidden: true }); hud.foc = h('div', { class: 'foc', hidden: true }); hud.sk = ACTIVE.map((k, i) => { const cd = h('i'), t = h('span'); return { cd, t, el: h('div', { class: 'sk', title: k.n }, cd, h('em', {}, k.icon), h('kbd', {}, String(i + 1)), t) }; });
  hud.el = h('div', { id: 'hud', hidden: true }, hud.dot, hud.upd, h('div', { id: 'skb' }, hud.sk.map((k) => k.el)), h('div', { id: 'tl', class: 'tag' }, hud.room, h('div', { class: 'bar' }, hud.bar), h('div', { class: 'row' }, hud.n, hud.pt, hud.col)), h('div', { id: 'mini', class: 'tag' }, hud.map), h('div', { id: 'bk', class: 'tag' }, hud.cnt, hud.list, hud.foc), hud.info, hud.click); root.append(hud.el, toasts);
}
export function showHud(on) { hud.el.hidden = !on; }
export function clickHint(on) { hud.click.hidden = !on; }
export function updateHud() {
  const s = game.s, n = game.placed; hud.bar.style.width = n / TOTAL * 100 + '%'; hud.n.textContent = `💐 ${n}/${TOTAL}`; hud.pt.textContent = `⭐ ${s.points}`; hud.col.textContent = `🗝️ ${s.keys.length} 📔 ${s.stickers.length}`; hud.cnt.textContent = `🧺 ${s.basket.length}/${game.cap()}`;
  hud.foc.hidden = s.focus < 0; if (s.focus >= 0) hud.foc.replaceChildren(h('img', { src: thumb(s.focus), alt: '' }), h('small', {}, 'Yalnızca', h('br'), nameOf(s.focus)));
  const groups = new Map(); for (const i of s.basket) { const v = speciesOf(i); groups.set(v, [...(groups.get(v) || []), i]); }
  const sel = game.selected(), sv = sel == null ? -1 : speciesOf(sel), ks = [...groups.keys()], at = Math.max(0, ks.indexOf(sv)), from = Math.max(0, Math.min(at - 4, ks.length - 9));
  hud.list.replaceChildren(...ks.slice(from, from + 9).map((v) => { const l = groups.get(v); return h('div', { class: 'it' + (v === sv ? ' sel' : '') }, h('img', { src: thumb(v), alt: nameOf(v) }), l.length > 1 && h('b', {}, '×' + l.length)); }));
}
export function setRoom(r) { hud.room.textContent = r < 4 ? `${ROOMS[r].l} · ${ROOMS[r].n}` : ROOMS[r].n; }
export function aim(on) { hud.dot.classList.toggle('on', !!on); }
export function updateSkills() {
  const s = game.s; ACTIVE.forEach((k, i) => { const e = hud.sk[i], l = s.skills[k.id] || 0, a = s.act[k.id], on = a?.[0] > 0; e.el.className = 'sk' + (l ? '' : ' lock') + (on ? ' on' : a ? ' cd' : '') + (i === s.slot && input.device === 'pad' ? ' cur' : ''); e.t.textContent = a ? Math.ceil(on ? a[0] : a[1]) : ''; e.cd.style.height = a ? (on ? a[0] / k.dur[l] : a[1] / k.cd) * 100 + '%' : '0'; });
}
let lastInfo = ''; export function info(lines) { const k = JSON.stringify(lines); if (k === lastInfo) return; lastInfo = k; hud.info.replaceChildren(...lines.map(([key, t]) => h('div', {}, key && h('kbd', {}, key), t))); }
export const miniCanvas = () => hud.map;
export function toast(t, big = false, ms = 2800) { const e = h('div', { class: 'tag toast' + (big ? ' big' : '') }, t); toasts.append(e); while (toasts.children.length > 4) toasts.firstChild.remove(); setTimeout(() => { e.style.opacity = 0; setTimeout(() => e.remove(), 500); }, ms); }
export { stands, vases };
