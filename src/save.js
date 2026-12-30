// Yerel hesaplar + kalıcı kayıt. Her şey bu cihazda (localStorage) tutulur, sunucu yoktur.
const P = 'papatya:';
const ACC = P + 'accounts', saveKey = (id) => `${P}save:${id}`, bakKey = (id) => `${P}bak:${id}`;
const read = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const write = (k, v) => localStorage.setItem(k, JSON.stringify(v));
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');

async function hash(pw, salt) {
  if (!crypto.subtle) throw new Error('Tarayıcı güvenli parola saklamayı desteklemiyor. Oyunu https adresinden veya dosyadan açın.');
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: 150000 }, key, 256));
}
export const accounts = () => { const l = read(ACC); return Array.isArray(l) ? l : []; };
const norm = (n) => n.trim().toLocaleLowerCase('tr');

export const findByName = (n) => accounts().find((a) => norm(a.name) === norm(n));

export async function createAccount(name, pw, hint = '') {
  name = name.trim();
  if (name.length < 2) throw new Error('Kullanıcı adı en az 2 harf olmalı.');
  if (pw.length < 4) throw new Error('Şifre en az 4 karakter olmalı.');
  if (hint && hint.toLocaleLowerCase('tr').includes(pw.toLocaleLowerCase('tr'))) throw new Error('İpucu şifrenin kendisini içermemeli.');
  const salt = hex(crypto.getRandomValues(new Uint8Array(16))), h = await hash(pw, salt), list = accounts();
  if (list.some((a) => norm(a.name) === norm(name))) throw new Error('Bu isimde bir hesap zaten var.');
  const acc = { id: hex(crypto.getRandomValues(new Uint8Array(8))), name, salt, hash: h, hint: hint.trim(), created: Date.now() };
  write(ACC, [...list, acc]);
  navigator.storage?.persist?.().catch(() => {});
  return acc;
}
export async function login(id, pw) {
  const a = accounts().find((x) => x.id === id);
  if (!a || await hash(pw, a.salt) !== a.hash) throw new Error('Şifre yanlış.' + (a?.hint ? ` İpucu: ${a.hint}` : ''));
  return a;
}
export function deleteAccount(id) { write(ACC, accounts().filter((a) => a.id !== id)); for (const k of [saveKey(id), bakKey(id), `${P}v1:${id}`]) localStorage.removeItem(k); }

// v1: ilk sürüm (3456 çiçek). v2: 5184 çiçek; '0' yerde, '1' sepette, 'a'-'i' kendi türünün kaçıncı saksısında.
const valid = (s) => s && typeof s.state === 'string' && (s.v === 1 ? /^[012]{3456}$/ : s.v === 2 ? /^[01a-i]{5184}$/ : /$^/).test(s.state);
export const progress = (s) => (s.v === 1 ? s.state.split('2').length - 1 : s.state.replace(/[01]/g, '').length) / s.state.length;
const OLD = { basket: [3, 8, 20, 40, 70], speed: [4, 12, 30], reach: [4, 12, 25], bunch: [6], guide: [8], multi: [10, 25, 50], cat: [12, 35, 80], magnet: [15, 35, 70], eye: [18], sense: [20], auto: [45] };
// İlk sürümün kaydını yeni dükkana taşır: ilerleme oranı, anahtarlar, stickerlar ve başarımlar korunur, yetenek puanları iade edilir.
export function upgrade(s, id) {
  if (s.v !== 1) return s; try { if (id) write(`${P}v1:${id}`, s); } catch { /* yer yoksa ana yedek yine durur */ }
  const n = Math.round(progress(s) * 5184), st = new Array(5184).fill('0'); for (let k = 0; k < n; k++) { const pot = Math.floor(k / 36), sp = pot % 16, loc = Math.floor(pot / 16); st[sp * 324 + loc * 36 + k % 36] = 'abcdefghi'[loc]; }
  let back = 0; for (const [k, l] of Object.entries(s.skills || {})) for (let j = 0; j < l; j++) back += OLD[k]?.[j] || 0;
  return { ...s, v: 2, state: st.join(''), basket: [], sel: 0, drops: {}, skills: {}, points: (s.points || 0) + back, upgraded: true };
}
export function loadSave(id) {
  const s = read(saveKey(id));
  if (valid(s)) { try { write(bakKey(id), s); } catch { /* yedek yazılamadı, ana kayıt sağlam */ } return s; }
  const b = read(bakKey(id));
  return valid(b) ? b : null;
}
export const peek = (id) => { const s = read(saveKey(id)); return valid(s) ? s : null; };
export function storeSave(id, s) { s.at = Date.now(); write(saveKey(id), s); }
export function clearSave(id) { for (const k of [saveKey(id), bakKey(id), `${P}v1:${id}`]) localStorage.removeItem(k); }

// Aynı hesabın iki sekmede açılıp birbirinin kaydını ezmesini önler
let release = null;
export function lockAccount(id) {
  if (!navigator.locks) return Promise.resolve(true);
  return new Promise((res) => {
    navigator.locks.request(P + id, { ifAvailable: true }, (l) => { if (!l) { res(false); return; } res(true); return new Promise((r) => { release = r; }); }).catch(() => res(true));
  });
}
export function unlockAccount() { release?.(); release = null; }

export function exportSave(name, s, tag = '') {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify({ game: 'papatya-sokagi', name, save: s })], { type: 'application/json' }));
  a.download = `papatya-sokagi-${name.replace(/[^\p{L}\p{N}_-]/gu, '_')}${tag}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
export async function parseImport(file) {
  let d; try { d = JSON.parse(await file.text()); } catch { d = null; }
  if (d?.game !== 'papatya-sokagi' || !valid(d.save)) throw new Error('Bu dosya geçerli bir oyun kaydı değil.');
  return { name: String(d.name || '').slice(0, 24), save: d.save };
}
