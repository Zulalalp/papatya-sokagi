// Uçtan uca test: npm run build && npm test   (Playwright gerekir)
import { createRequire } from 'module';
import { fileURLToPath } from 'url';
const { chromium } = createRequire(import.meta.url)('playwright');
const url = new URL('../dist/index.html?debug', import.meta.url).href;
let bad = 0; const ok = (c, n, x = '') => { console.log(c ? '  ok ' : 'HATA ', n, c ? '' : x); if (!c) bad++; };
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await b.newContext({ viewport: { width: 640, height: 400 } }), p = await ctx.newPage(); p.setDefaultTimeout(25000);
p.on('pageerror', (e) => ok(false, 'sayfa hatası', e.message));
const w = (ms) => p.waitForTimeout(ms), ev = (f, a) => p.evaluate(f, a), go = async () => { await p.goto(url); await p.waitForFunction(() => window.__g); await thin(p); };
// yazılımsal çizim çok yavaş: oynanış testlerinde sahne 20 karede bir gerçekten çizilir
const thin = (pg) => pg.evaluate(() => { const r = __g.renderer, real = r.render.bind(r); let n = 0; r.render = (a, b) => { if (n++ % 20 === 19) real(a, b); else r.info.render.frame++; }; });
const until = (f, a) => p.waitForFunction(f, a, { timeout: 15000 }).then(() => true, () => false);
const create = async (n, pw) => { await p.fill('input[type=text] >> nth=0', n); await p.fill('input[type=password]', pw); await p.click('text=Hesabı aç ve başla'); await p.click('text=Dükkana gir'); await p.click('text=Anladım'); };

const only = process.argv[2]; // 'klavye' | 'son' | 'kol' | boş = hepsi
const run = (n) => !only || only === n;
if (run('klavye')) {
await go(); await create('Zeynep', 'gizli123');
/* erişilebilirlik: her çiçek, vazo ve gizli eşya yürünerek ulaşılabilir mi? (flood fill) */
const reach = await ev(() => {
  const { colliders, FX, FZ, vases, world, game } = __g, S = .2, free = (x, z) => !colliders.some((c) => { const nx = Math.max(c.x0, Math.min(x, c.x1)), nz = Math.max(c.z0, Math.min(z, c.z1)); return Math.hypot(x - nx, z - nz) < .34; });
  const fill = () => { const seen = new Set(), pts = [], q = [[60, 65]]; while (q.length) { const [a, b] = q.pop(), k = a * 1000 + b; if (seen.has(k) || Math.abs(a * S) > 40 || Math.abs(b * S) > 25) continue; seen.add(k); if (!free(a * S, b * S)) continue; pts.push([a * S, b * S]); q.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]); } return pts; };
  const can = (P, x, z, r) => P.some((p) => Math.hypot(p[0] - x, p[1] - z) < r); const A = fill(), closed = A.some((p) => p[0] > 24.6), leak = A.some((p) => Math.abs(p[1]) > 20.2 || p[0] < -24.2);
  world.setDoor(true); const B = fill(); world.setDoor(game.s.door);
  const f = []; for (let i = 0; i < 3456; i++) if (!can(A, FX[i], FZ[i], 2.2)) f.push(i);
  return { closed, leak, f: f.length, v: vases.filter((v) => !can(A, v.x, v.z, 2.5)).length, it: world.items.filter((i) => !can(i.x > 24 ? B : A, i.x, i.z, 1.6)).map((i) => i.n) };
});
ok(!reach.closed, 'gizli oda anahtarsız kapalı'); ok(!reach.leak, 'dükkandan dışarı çıkılamıyor'); ok(reach.f === 0, '3456 çiçeğin hepsine ulaşılıyor', reach.f); ok(reach.v === 0, '144 vazonun hepsine ulaşılıyor', reach.v); ok(!reach.it.length, '30 gizli eşyanın hepsine ulaşılıyor', reach.it.join());

/* klavye ile oynanış */
const z0 = await ev(() => __g.P.z); await p.keyboard.down('KeyW'); ok(await until((z) => __g.P.z < z - .4, z0), 'WASD ile yürüme'); await p.keyboard.up('KeyW');
await p.keyboard.down('KeyE'); ok(await until(() => __g.game.s.basket.length >= 5), 'E ile çiçek toplama'); await p.keyboard.up('KeyE');
const i0 = await ev(() => { const i = __g.game.selected(), v = __g.vases[Math.floor(i / 24)]; __g.P.x = v.x; __g.P.z = v.z + v.face * 1.6; __g.P.yaw = v.face > 0 ? 0 : Math.PI; return i; });
await w(300); await p.keyboard.press('KeyF', { delay: 200 }); ok(await until((i) => __g.game.state[i] === 2, i0), 'F ile vazoya yerleştirme');
await ev(() => { const it = __g.world.items[0]; __g.P.x = it.x - .8; __g.P.z = it.z - .3; }); await w(300); await p.keyboard.press('KeyE', { delay: 200 }); ok(await until(() => __g.game.s.keys.length === 1), 'gizli anahtar alma');
await ev(() => { __g.game.s.points += 50; }); await p.keyboard.press('KeyK', { delay: 150 }); await p.click('.skill >> nth=0 >> button'); ok(await ev(() => __g.game.cap()) === 14, 'puanla yetenek açma'); await p.click('text=Kapat');
await ev(() => { __g.P.x = 23; __g.P.z = -10; }); await w(300); await p.keyboard.press('KeyE', { delay: 200 }); await w(300); ok(!await ev(() => __g.game.s.door), 'kapı 1 anahtarla açılmıyor');
const snap = () => ev(() => { const s = __g.game.serialize(); return JSON.stringify([s.state, s.points, s.keys, s.skills, s.custom, [...s.basket].sort(), s.pos.slice(0, 2).map((x) => x.toFixed(1))]); });
await w(500); const before = await snap(); const saved = await ev(() => { const k = Object.keys(localStorage).find((x) => x.includes(':save:')); return localStorage.getItem(k) && !JSON.stringify(localStorage).includes('gizli123'); }); ok(saved, 'kayıt yazıldı, şifre düz metin değil');

/* sekme çökmüş gibi kapat, tekrar gir */
await go(); await p.click('.acc'); await p.fill('input[type=password]', 'yanlis'); await p.click('text=Kaldığım yerden'); ok(await until(() => document.querySelector('.err')?.textContent.includes('yanlış')), 'yanlış şifre reddediliyor');
await p.fill('input[type=password]', 'gizli123'); await p.click('text=Kaldığım yerden'); await until(() => !document.querySelector('.screen')); ok(await snap() === before, 'aynı yerden devam ediyor');
/* aynı hesap ikinci sekmede açılamaz */
const p2 = await ctx.newPage(); await p2.goto(url); await p2.waitForFunction(() => window.__g); await thin(p2); await p2.click('.acc'); await p2.fill('input[type=password]', 'gizli123'); await p2.click('text=Kaldığım yerden'); ok(await p2.waitForFunction(() => document.querySelector('.err')?.textContent.includes('başka bir sekmede'), null, { timeout: 15000 }).then(() => true, () => false), 'ikinci sekme kaydı ezemiyor'); await p2.close(); await p.bringToFront();
/* ikinci hesap ayrı */
await p.keyboard.press('KeyP', { delay: 150 }); await p.click('text=Kaydet ve hesaptan çık'); await p.click('text=+ Yeni hesap'); await create('Ali "<b>"', 'baska1'); ok(await ev(() => __g.game.placed) === 0, 'ikinci hesap sıfırdan başlıyor');
await p.keyboard.press('KeyP', { delay: 150 }); await p.click('text=Kaydet ve hesaptan çık'); await w(200); ok(await p.locator('.acc').count() === 2, 'iki hesap listeleniyor');
await p.click('.acc >> nth=0'); await p.fill('input[type=password]', 'gizli123'); await p.click('text=Kaldığım yerden'); await until(() => !document.querySelector('.screen')); ok(await snap() === before, 'ilk hesap etkilenmedi');
/* baştan başla */
await p.keyboard.press('KeyP', { delay: 150 }); await p.click('text=Baştan başla'); await p.locator('.btn.bad:visible').click(); await w(300); ok(await ev(() => __g.game.placed === 0 && __g.game.s.keys.length === 0 && __g.game.s.points === 0), 'oyun sıfırlanıp baştan başlıyor');

}
if (run('son')) {
await go(); if (await p.locator('.acc').count()) await p.click('text=+ Yeni hesap'); await create('Son', 'gizli123');
/* tüm oyun bitirilebiliyor mu + bozuk kayıtta yedek */
const end = await ev(() => { const g = __g.game, V = __g.camera.position; g.s.points = 1e4; for (const k of __g.SKILLS) for (const _ of k.cost) g.buy(k); for (let i = 0; i < 3456; i++) if (g.state[i] === 0) { if (g.s.basket.length >= g.cap()) return 'dolu'; g.pick(i, true); if (g.state[i] !== 1) return 'pick ' + i; g.placeAt(Math.floor(i / 24)); } for (const it of __g.world.items) if (it.mesh.visible) g.take(it); g.openDoor(); g.awards(); return [g.placed, g.standsDone, g.s.door, g.s.finale, g.s.awards.length].join(); });
ok(/^3456,24,true,true,1[45]$/.test(end), 'oyun sonuna kadar oynanabiliyor', end); ok(await until(() => document.querySelector('.screen')?.textContent.includes('pırıl pırıl')), 'bitiş ekranı');
await go(); await ev(() => { const k = Object.keys(localStorage).find((x) => x.includes(':save:')); for (const n of Object.keys(localStorage).filter((x) => x.includes(':save:'))) { const s = JSON.parse(localStorage[n]); if (s.finale) { localStorage[n.replace(':save:', ':bak:')] = localStorage[n]; localStorage[n] = '{bozuk'; } } });
await p.click('.acc:has-text("Son")'); await p.fill('input[type=password]', 'gizli123'); await p.click('text=Kaldığım yerden'); await until(() => !document.querySelector('.screen')); ok(await ev(() => __g.game.placed) === 3456, 'kayıt bozulursa yedekten dönüyor');

}
if (run('kol')) {
/* oyun kolu (sahte): ekran klavyesiyle hesap açma + oynanış */
const c2 = await b.newContext({ viewport: { width: 640, height: 400 } }), g = await c2.newPage(); g.on('pageerror', (e) => ok(false, 'oyun kolu sayfa hatası', e.message));
await g.addInitScript(() => { window.__pad = { connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }; navigator.getGamepads = () => [window.__pad]; });
await g.goto(url); await g.waitForFunction(() => window.__g); await thin(g);
const tap = async (i) => { for (const on of [true, false]) { await g.evaluate(([i, on]) => { __pad.buttons[i].pressed = on; const n = __g.renderer.info.render.frame; window.__n = n; }, [i, on]); await g.waitForFunction(() => __g.renderer.info.render.frame > __n + 1); } };
const foc = async (sel) => g.locator(sel).first().evaluate((e) => e.focus());
await foc('input >> nth=0'); await tap(0); ok(await g.locator('.osk').count() === 1, 'ekran klavyesi açılıyor'); await tap(0); await tap(15); await tap(0); await foc('.osk .go'); await tap(0); const typed = await g.inputValue('input >> nth=0'); ok(typed === 'qw', 'kolla isim yazma', typed);
await g.fill('input >> nth=1', 'abcd'); await foc('button[type=submit]'); await tap(0); await g.waitForSelector('text=Çiçekçini tasarla'); await foc('text=Dükkana gir'); await tap(0); await g.waitForSelector('text=Anladım'); await tap(0);
await g.waitForFunction(() => !document.querySelector('.screen')); const gz = await g.evaluate(() => { __pad.axes[1] = -1; __pad.axes[2] = .6; return [__g.P.z, __g.P.yaw]; }); ok(await g.waitForFunction(([z, y]) => __g.P.z < z - .3 && __g.P.yaw < y - .05, gz, { timeout: 15000 }).then(() => true, () => false), 'çubuklarla yürüme ve bakma');
await g.evaluate(() => { __pad.axes.fill(0); __pad.buttons[7].pressed = true; }); ok(await g.waitForFunction(() => __g.game.s.basket.length > 2, null, { timeout: 15000 }).then(() => true, () => false), 'RT ile toplama'); await g.evaluate(() => { __pad.buttons[7].pressed = false; }); await w(200);
await tap(8); ok(await g.locator('text=Harita').count() > 0, 'Back ile harita'); await tap(1); ok(await g.locator('.screen').count() === 0, 'B ile kapatma'); await tap(9); ok(await g.locator('text=Çay molası').count() === 1, 'Start ile duraklatma');
}
await b.close(); console.log(bad ? `${bad} HATA` : 'Tüm testler geçti'); process.exit(bad ? 1 : 0);
