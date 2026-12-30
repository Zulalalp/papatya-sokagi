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
const create = async (n, pw) => { await p.fill('input[type=text] >> nth=0', n); await p.fill('input[type=password]', pw); await p.click('text=Hesabı aç ve başla'); await p.click('text=Mektubu katla'); await p.click('text=Dükkana gir'); await p.click('text=Anladım'); };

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
  const f = []; for (let i = 0; i < 5184; i++) if (!can(A, FX[i], FZ[i], 2.2)) f.push(i);
  return { closed, leak, f: f.length, v: vases.filter((v) => !can(A, v.x, v.z, 2.5)).length, it: world.items.filter((i) => !can(i.x > 24 ? B : A, i.x, i.z, 1.6)).map((i) => i.n) };
});
ok(!reach.closed, 'gizli oda anahtarsız kapalı'); ok(!reach.leak, 'dükkandan dışarı çıkılamıyor'); ok(reach.f === 0, '5184 çiçeğin hepsine ulaşılıyor', reach.f); ok(reach.v === 0, '144 saksının hepsine ulaşılıyor', reach.v); ok(!reach.it.length, '30 gizli eşyanın hepsine ulaşılıyor', reach.it.join());

/* klavye ile oynanış */
const z0 = await ev(() => __g.P.z); await p.keyboard.down('KeyW'); ok(await until((z) => __g.P.z < z - .4, z0), 'WASD ile yürüme'); await p.keyboard.up('KeyW');
/* imleç: hedeflenen çiçek gerçekten bakılan çiçek mi, tür kilidi çalışıyor mu */
const look = (sp) => ev((sp) => { const g = __g, V = g.camera.position.constructor, t = new V(); for (let i = sp * 324; i < sp * 324 + 324; i++) { if (g.game.state[i]) continue; g.along(i, .85, t); g.game.s.settings.first = 1; g.P.first = true; const q = { x: t.x, z: t.z + 1.5 }; g.collide(q, .34); if (Math.hypot(q.x - t.x, q.z - t.z) > 2.2) continue; g.P.x = q.x; g.P.z = q.z; const dx = t.x - q.x, dz = t.z - q.z; g.P.yaw = Math.atan2(-dx, -dz); g.P.pitch = Math.atan2(t.y - 1.55, Math.hypot(dx, dz)); g.tick(.001, 0); if (g.target() === i) return i; } return -1; }, sp);
const i1 = await look(3); ok(i1 >= 0, 'imlecin üzerindeki çiçek seçiliyor'); await p.keyboard.press('KeyT', { delay: 200 }); ok(await until(() => __g.game.s.focus === 3), 'T ile tür seçme');
await p.keyboard.down('KeyE'); const only3 = await until(() => __g.game.s.basket.length >= 1); for (let k = 0; k < 6; k++) { await look(3); await w(250); } await p.keyboard.up('KeyE'); ok(only3 && await ev(() => __g.game.s.basket.length > 2 && __g.game.s.basket.every((i) => __g.speciesOf(i) === 3)), 'yalnızca seçilen tür toplanıyor');
await p.keyboard.press('KeyT', { delay: 200 }); await until(() => __g.game.s.focus === -1);
/* saksı: yanlış saksı reddeder, kendiliğinden yerleşmez, doğru saksı kabul eder */
const face = (v) => ev((v) => { const g = __g, p = g.vases[v]; g.P.first = true; g.P.x = p.x; g.P.z = p.z + p.face * 1.7; g.P.yaw = p.face > 0 ? 0 : Math.PI; const d = Math.abs(g.P.z - p.z); g.P.pitch = Math.atan2(p.y + .25 - 1.55, d); }, v);
const wrong = await ev(() => __g.speciesVases[0][4]), right = await ev(() => __g.speciesVases[3][4]), n0 = await ev(() => __g.game.s.basket.length);
await face(wrong); await w(300); await p.keyboard.press('KeyF', { delay: 200 }); await w(200); ok(await ev((n) => __g.game.placed === 0 && __g.game.s.basket.length === n, n0), 'yanlış saksı çiçeği kabul etmiyor');
await face(right); await w(900); ok(await ev(() => __g.game.placed) === 0, 'rafın önünde kendiliğinden yerleşmiyor'); const info = await ev(() => document.querySelector('#info').textContent); ok(/rafı/.test(info), 'saksı bilgisi raf kodunu gösteriyor', info);
await p.keyboard.press('KeyF', { delay: 200 }); ok(await until((v) => __g.game.vaseCount[v] >= 1, right), 'F ile doğru saksıya yerleştirme'); await ev(() => { __g.P.first = false; __g.game.s.settings.first = 0; });
await ev(() => { const it = __g.world.items[0]; __g.P.x = it.x - .8; __g.P.z = it.z - .3; }); await w(300); await p.keyboard.press('KeyE', { delay: 200 }); ok(await until(() => __g.game.s.keys.length === 1), 'gizli anahtar alma');
await ev(() => { __g.game.s.points += 50; }); await p.keyboard.press('KeyK', { delay: 150 }); await p.click('.skill:has-text("Büyük Sepet") >> button'); ok(await ev(() => __g.game.cap()) === 24, 'puanla yetenek açma'); await p.click('.skill:has-text("Kucaklama") >> button'); await p.click('text=Kapat');
await p.keyboard.press('Digit1', { delay: 200 }); ok(await until(() => __g.game.on('multi') === 1), '1 tuşuyla yetenek kullanma'); await ev(() => __g.game.tickSkills(11)); ok(await ev(() => __g.game.on('multi') === 0 && __g.game.s.act.multi[1] > 30), 'yetenek süresi bitince dinleniyor'); await p.keyboard.press('Digit1', { delay: 200 }); ok(await ev(() => __g.game.on('multi')) === 0, 'dinlenirken kullanılamıyor'); await ev(() => { __g.game.tickSkills(41); __g.game.use('multi'); }); ok(await ev(() => __g.game.on('multi')) === 1, 'dinlendikten sonra yine kullanılıyor');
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
const end = await ev(() => { const g = __g.game, V = __g.camera.position; g.s.points = 1e4; for (const k of __g.SKILLS) for (const _ of k.cost) g.buy(k); for (let i = 0; i < 5184; i++) if (g.state[i] === 0) { g.pick(i, true); if (g.state[i] !== 1) return 'pick ' + i; if (g.placeAt(g.room(__g.speciesOf(i))) !== 'oldu') return 'koy ' + i; } for (const it of __g.world.items) if (it.mesh.visible) g.take(it); g.openDoor(); g.awards(); return [g.placed, g.standsDone, g.s.door, g.s.finale, g.s.awards.length].join(); });
ok(/^5184,24,true,true,1[56]$/.test(end), 'oyun sonuna kadar oynanabiliyor', end); ok(await until(() => document.querySelector('.screen')?.textContent.includes('pırıl pırıl')), 'bitiş ekranı');
await go(); await ev(() => { const k = Object.keys(localStorage).find((x) => x.includes(':save:')); for (const n of Object.keys(localStorage).filter((x) => x.includes(':save:'))) { const s = JSON.parse(localStorage[n]); if (s.finale) { localStorage[n.replace(':save:', ':bak:')] = localStorage[n]; localStorage[n] = '{bozuk'; } } });
await p.click('.acc:has-text("Son")'); await p.fill('input[type=password]', 'gizli123'); await p.click('text=Kaldığım yerden'); await until(() => !document.querySelector('.screen')); ok(await ev(() => __g.game.placed) === 5184, 'kayıt bozulursa yedekten dönüyor');
/* ilk sürümün (v1) kaydı yeni sürümde açılıyor */
await ev(() => { __g.game.save(); const k = Object.keys(localStorage).find((x) => x.includes(':save:') && JSON.parse(localStorage[x]).finale), s = { v: 1, seed: 5, state: '2'.repeat(1000) + '1'.repeat(6) + '0'.repeat(2450), basket: [], sel: 0, drops: {}, pos: [12, 13, 0, -.32], points: 7, skills: { basket: 2, auto: 1 }, keys: [1, 2], stickers: [3], door: false, visited: [0], jumps: 3, awards: ['first'], custom: { hair: 3, shirtC: 2 }, settings: { quality: 1 }, magnet: true, time: 100, finale: false }; __g.game.logout(); localStorage[k] = JSON.stringify(s); localStorage.removeItem('papatya:surum'); });
await go(); await p.click('.acc:has-text("Son")'); await p.fill('input[type=password]', 'gizli123'); await p.click('text=Kaldığım yerden'); ok(await until(() => document.querySelector('.screen')?.textContent.includes('Kaydın korundu')), 'eski kayıtta yenilik ekranı');
const up = await ev(() => { const g = __g.game, s = g.serialize(); return [g.placed, s.v, s.points >= 7 + 11 + 45, s.keys.length, s.stickers.length, s.custom.hair, s.state.length, Object.keys(localStorage).some((x) => x.includes(':v1:'))].join(); }); ok(up === '1500,2,true,2,1,3,5184,true', 'eski kayıt ilerlemesiyle taşındı', up);
await p.click('text=Harika'); await p.click('text=Mektubu katla'); await p.click('text=Anladım'); await until(() => !document.querySelector('.screen')); await go(); await p.click('.acc:has-text("Son")'); await p.fill('input[type=password]', 'gizli123'); await p.click('text=Kaldığım yerden'); await until(() => __g.game.placed > 0); ok(await ev(() => __g.game.placed) === 1500 && await p.locator('.screen').count() === 0, 'taşınan kayıt ikinci açılışta aynı');

}
if (run('kol')) {
/* oyun kolu (sahte): ekran klavyesiyle hesap açma + oynanış */
const c2 = await b.newContext({ viewport: { width: 640, height: 400 } }), g = await c2.newPage(); g.on('pageerror', (e) => ok(false, 'oyun kolu sayfa hatası', e.message));
await g.addInitScript(() => { window.__pad = { connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }; navigator.getGamepads = () => [window.__pad]; });
await g.goto(url); await g.waitForFunction(() => window.__g); await thin(g);
const tap = async (i) => { for (const on of [true, false]) { await g.evaluate(([i, on]) => { __pad.buttons[i].pressed = on; const n = __g.renderer.info.render.frame; window.__n = n; }, [i, on]); await g.waitForFunction(() => __g.renderer.info.render.frame > __n + 1); } };
const foc = async (sel) => g.locator(sel).first().evaluate((e) => e.focus());
await foc('input >> nth=0'); await tap(0); ok(await g.locator('.osk').count() === 1, 'ekran klavyesi açılıyor'); await tap(0); await tap(15); await tap(0); await foc('.osk .go'); await tap(0); const typed = await g.inputValue('input >> nth=0'); ok(typed === 'qw', 'kolla isim yazma', typed);
await g.fill('input >> nth=1', 'abcd'); await foc('button[type=submit]'); await tap(0); await g.waitForSelector('text=Mektubu katla'); await tap(0); await g.waitForSelector('text=Çiçekçini tasarla'); await foc('text=Dükkana gir'); await tap(0); await g.waitForSelector('text=Anladım'); await tap(0);
await g.waitForFunction(() => !document.querySelector('.screen')); const gz = await g.evaluate(() => { __pad.axes[1] = -1; __pad.axes[2] = .6; return [__g.P.z, __g.P.yaw]; }); ok(await g.waitForFunction(([z, y]) => __g.P.z < z - .3 && __g.P.yaw < y - .05, gz, { timeout: 15000 }).then(() => true, () => false), 'çubuklarla yürüme ve bakma');
await g.evaluate(() => { __pad.axes.fill(0); __g.P.pitch = -.6; __pad.buttons[7].pressed = true; __pad.axes[2] = .25; }); ok(await g.waitForFunction(() => __g.game.s.basket.length > 1, null, { timeout: 15000 }).then(() => true, () => false), 'RT ile toplama'); await g.evaluate(() => { __pad.axes.fill(0); __pad.buttons[7].pressed = false; }); await w(200);
await tap(8); ok(await g.locator('text=Harita').count() > 0, 'Back ile harita'); await tap(1); ok(await g.locator('.screen').count() === 0, 'B ile kapatma'); await tap(9); ok(await g.locator('text=Çay molası').count() === 1, 'Start ile duraklatma');
}
if (run('yedek')) {
/* kayıt dosyası: boş tarayıcıya, aynı adlı hesaba ve oyun içinden yükleme */
const fs = await import('fs'), os = await import('os'), F = `${os.tmpdir()}/papatya-yedek-${process.pid}.json`, save = { v: 2, seed: 9, state: 'a'.repeat(36) + '0'.repeat(5148), basket: [], sel: 0, drops: {}, pos: [12, 13, 0, -.3], points: 42, skills: { basket: 2 }, act: {}, slot: 0, focus: -1, letter: true, keys: [1, 2, 3], stickers: [4], door: false, visited: [0], jumps: 1, awards: ['first', 'v1'], custom: { hair: 4 }, settings: { quality: 1 }, time: 2900, finale: false }; fs.writeFileSync(F, JSON.stringify({ game: 'papatya-sokagi', name: 'Moon', save }));
const pickF = async () => { const [c] = await Promise.all([p.waitForEvent('filechooser'), p.locator('text=/^Kayıt dosyası yükle$/').locator('visible=true').click()]); await c.setFiles(F); }, good = () => until(() => __g.game.placed === 36 && __g.game.s.points === 42 && __g.game.s.keys.length === 3 && __g.game.acc?.name === 'Moon' && !document.querySelector('.err'));
await go(); await create('Moon', 'abcd'); await go(); await pickF(); ok(await until(() => document.querySelector('.screen:not([hidden])')?.textContent.includes('Moon hesabına yükle')), 'aynı adlı hesap tanınıyor');
await p.fill('input[type=password]', 'yanlis'); await p.click('text=Yükle ve devam et'); ok(await until(() => document.querySelector('.screen:not([hidden]) .err')?.textContent.includes('yanlış')), 'yükleme şifre istiyor'); await p.fill('input[type=password]', 'abcd'); await p.click('text=Yükle ve devam et'); ok(await good(), 'dosya aynı adlı hesaba yüklendi');
await go(); await p.click('.acc'); await p.fill('input[type=password]', 'abcd'); await p.click('text=Kaldığım yerden'); ok(await good(), 'yüklenen kayıt yeniden girişte duruyor');
await ev(() => __g.game.restart()); await until(() => __g.game.placed === 0); await ev(() => { __g.game.settle(0, __g.speciesVases[0][0], new __g.camera.position.constructor()); __g.ui.open('pause'); }); const dl = p.waitForEvent('download'); await pickF(); await p.click('text=Yükle ve devam et'); ok(await good(), 'oyun içinden yükleme'); ok((await dl).suggestedFilename() === 'papatya-sokagi-Moon-onceki.json', 'önceki kayıt yedek olarak indiriliyor');
await ev(() => { __g.game.logout(); localStorage.clear(); }); await go(); await pickF(); ok(await until(() => document.querySelector('input')?.value === 'Moon'), 'boş tarayıcıda ad dolu geliyor'); await p.fill('input[type=password]', 'abcd'); await p.click('text=Kaldığım yerden devam et'); ok(await good(), 'boş tarayıcıya yükleme'); fs.unlinkSync(F);
}
if (run('surum')) {
/* güncelleme bildirimi: yayındaki surum.json daha yeniyse haber verir, aynıysa susar */
const http = await import('http'), fs = await import('fs'); let ver = JSON.parse(fs.readFileSync(new URL('../dist/surum.json', import.meta.url))).version; const cur = ver, srv = http.createServer((q, r) => { const f = q.url.split('?')[0]; if (f === '/surum.json') { r.end(JSON.stringify({ version: ver, notes: ['Deneme yeniliği'] })); return; } if (f !== '/') { r.statusCode = 404; r.end(); return; } r.setHeader('content-type', 'text/html'); r.end(fs.readFileSync(new URL('../dist/index.html', import.meta.url))); }); await new Promise((r) => srv.listen(0, r)); const U = `http://localhost:${srv.address().port}/?debug`;
await p.goto(U); await p.waitForFunction(() => window.__g); await w(800); ok(await p.locator('text=Güncelleme geldi').count() === 0, 'aynı sürümde bildirim yok');
ver = '9.0.0'; await p.goto(U); await p.waitForFunction(() => window.__g); ok(await until(() => document.querySelector('.screen:not([hidden])')?.textContent.includes('Güncelleme geldi! Sürüm 9.0.0')), 'yeni sürümde "Güncelleme geldi"'); ok(await p.locator('text=Deneme yeniliği').count() === 1, 'yenilikler listeleniyor');
ver = cur; await p.click('.btn:text-is("Güncelle")'); await p.waitForURL(/s=9/); await p.waitForFunction(() => window.__g); ok(true, 'Güncelle düğmesi sayfayı yeniliyor'); srv.close();
}
await b.close(); console.log(bad ? `${bad} HATA` : 'Tüm testler geçti'); process.exit(bad ? 1 : 0);
