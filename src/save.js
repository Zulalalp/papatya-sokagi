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
export function deleteAccount(id) { write(ACC, accounts().filter((a) => a.id !== id)); localStorage.removeItem(saveKey(id)); localStorage.removeItem(bakKey(id)); }

const valid = (s) => s && s.v === 1 && typeof s.state === 'string' && /^[012]{3456}$/.test(s.state);
export function loadSave(id) {
  const s = read(saveKey(id));
  if (valid(s)) { try { write(bakKey(id), s); } catch { /* yedek yazılamadı, ana kayıt sağlam */ } return s; }
  const b = read(bakKey(id));
  return valid(b) ? b : null;
}
export const peek = (id) => { const s = read(saveKey(id)); return valid(s) ? s : null; };
export function storeSave(id, s) { s.at = Date.now(); write(saveKey(id), s); }
export function clearSave(id) { localStorage.removeItem(saveKey(id)); localStorage.removeItem(bakKey(id)); }

// Aynı hesabın iki sekmede açılıp birbirinin kaydını ezmesini önler
let release = null;
export function lockAccount(id) {
  if (!navigator.locks) return Promise.resolve(true);
  return new Promise((res) => {
    navigator.locks.request(P + id, { ifAvailable: true }, (l) => { if (!l) { res(false); return; } res(true); return new Promise((r) => { release = r; }); }).catch(() => res(true));
  });
}
export function unlockAccount() { release?.(); release = null; }

export function exportSave(name, s) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify({ game: 'papatya-sokagi', name, save: s })], { type: 'application/json' }));
  a.download = `papatya-sokagi-${name.replace(/[^\p{L}\p{N}_-]/gu, '_')}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
export async function parseImport(file) {
  let d; try { d = JSON.parse(await file.text()); } catch { d = null; }
  if (d?.game !== 'papatya-sokagi' || !valid(d.save)) throw new Error('Bu dosya geçerli bir oyun kaydı değil.');
  return d.save;
}
