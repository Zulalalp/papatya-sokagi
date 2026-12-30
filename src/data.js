// Kalıcı yetenekler hep çalışır. Kullanmalı yetenekler bir süre açık kalır, sonra dinlenir; seviye arttıkça açık kalma süresi uzar.
const C5 = [4, 9, 16, 26, 40];
export const BASKET = [16, 24, 34, 46, 58, 72], REACH = [3.2, 3.6, 4, 4.5, 5, 5.6], MULTI = [1, 2, 3, 4, 6, 8], MAGNET = [0, 1.6, 2, 2.5, 3, 3.6], EYE = [0, 6, 9, 12, 16, 48], BUNCH = [1, 5, 8, 12, 20, 36], CAT = [0, 5, 4, 3, 2.2, 1.5];
export const SKILLS = [
  { id: 'multi', act: 1, icon: '🌾', n: 'Kucaklama', d: 'Topladığın çiçeğin yakınındaki aynı türleri de birlikte alırsın.', cost: C5, dur: [0, 10, 14, 18, 23, 30], cd: 40, fx: (l) => `toplayışta ${MULTI[l]} çiçek` },
  { id: 'bunch', act: 1, icon: '💐', n: 'Demet Ustası', d: 'Doğru saksıya tek hamlede bir demet bırakırsın.', cost: C5, dur: [0, 8, 12, 17, 23, 30], cd: 40, fx: (l) => `hamlede ${BUNCH[l]} çiçek` },
  { id: 'eye', act: 1, icon: '👁️', n: 'Keskin Göz', d: 'Seçtiğin türün yerdeki çiçekleri parlar.', cost: C5, dur: [0, 12, 18, 25, 33, 45], cd: 45, fx: (l) => l === 5 ? 'bütün dükkan' : `${EYE[l]} m çevre` },
  { id: 'magnet', act: 1, icon: '🧲', n: 'Çiçek Mıknatısı', d: 'Yürürken seçtiğin tür sepete uçar. Tür seçmediysen hepsi gelir.', cost: C5, dur: [0, 8, 12, 16, 21, 28], cd: 60, fx: (l) => `${MAGNET[l]} m çevre` },
  { id: 'cat', act: 1, icon: '🐈', n: 'Yardımcı Kedi', d: 'Kedin Tarçın yerdeki çiçekleri kendi başına saksılarına taşır.', cost: C5, dur: [0, 20, 30, 40, 55, 75], cd: 90, fx: (l) => `${CAT[l].toLocaleString('tr')} saniyede bir çiçek` },
  { id: 'sense', act: 1, icon: '🗝️', n: 'Altıncı His', d: 'Gizli anahtar ve stickerlar ışık saçar, haritada soru işareti olur.', cost: C5, dur: [0, 10, 15, 20, 28, 40], cd: 75, fx: () => 'bütün dükkan' },
  { id: 'basket', icon: '🧺', n: 'Büyük Sepet', d: 'Sırt sepetine daha çok çiçek sığar.', cost: [4, 10, 22, 40, 60], fx: (l) => `${BASKET[l]} çiçek` },
  { id: 'speed', icon: '👟', n: 'Rahat Ayakkabı', d: 'Daha hızlı yürü ve koş.', cost: [4, 9, 16, 26, 38], fx: (l) => `+%${l * 12} hız` },
  { id: 'reach', icon: '🤲', n: 'Uzun Kollar', d: 'Çiçeklere ve saksılara daha uzaktan yetiş.', cost: [4, 9, 16, 26, 38], fx: (l) => `${REACH[l].toLocaleString('tr')} m` },
];
export const ACTIVE = SKILLS.filter((k) => k.act);
export const LETTER = ['Canım torunum,', 'Bu mektubu okuyorsan anahtarı saksının altında bulmuşsun demektir. Hep orada saklardım, bilirsin.', 'Papatya Sokağı’ndaki bu dükkanı kırk iki yıl önce dedenle açtık. Bütün mahallenin düğünü, bayramı, özrü bu tezgâhlardan geçti. Artık dizlerim izin vermiyor; dükkan senin.', 'Yalnız kusura bakma, biraz dağınık bırakıyorum. Kapıyı kapattığım gece büyük bir lodos çıktı. Pencereler açılmış, raflardaki bütün çiçekler dört bir yana savrulmuş. Ne isim etiketi kalmış ne düzen. Tarçın da fırtınada epey korkmuş, ona iyi bak.', 'Hangi rafın hangi çiçeğe ait olduğunu eski dükkan haritama yazdım, onu cebine koydum. Acele etme. Bir çay demle, bir gül kaldır, sonra bir tane daha.', 'Bir de… mor kapının anahtarlarını saklamıştım ama nereye koyduğumu ben de unuttum. Bulursan içeride sana bir sürprizim var.'];
export const LETTER_END = 'Seni çok seven büyükannen, Nergis';
export const KEYS_NEEDED = 8;

export const ROOMS = [
  { id: 0, l: 'A', n: 'Vitrin Salonu', cx: 12, cz: 10, map: '#ecdcc6' }, { id: 1, l: 'B', n: 'Sera', cx: -12, cz: 10, map: '#d3e0cd' },
  { id: 2, l: 'C', n: 'Atölye', cx: 12, cz: -10, map: '#e6d3c9' }, { id: 3, l: 'D', n: 'Arka Bahçe', cx: -12, cz: -10, map: '#c9d6b4' },
  { id: 4, l: '?', n: 'Gizli Oda', cx: 29, cz: -10, map: '#dccfe2' },
];

// Gizli eşyalar: [x, y, z, ad, emoji]; y yerden yükseklik
export const KEYS = [
  [23.3, .25, 19.3, 'Pirinç Anahtar'], [.8, .25, 19.3, 'Gümüş Anahtar'], [-23.2, .25, 19.2, 'Yosunlu Anahtar'], [-.8, .25, .9, 'Cam Anahtar'],
  [23.3, .25, -.8, 'Paslı Anahtar'], [.8, .25, -19.2, 'Bakır Anahtar'], [-23.1, .25, -19.1, 'Bahçıvan Anahtarı'], [-.9, .25, -19.2, 'Kelebek Anahtar'],
  [-12, .5, -8.9, 'Fıskiye Anahtarı'], [16.4, .25, -18.9, 'Minik Anahtar'],
];
export const STICKERS = [
  [7.6, .3, 19.2, 'Kahve Molası', '☕'], [17, .3, 19.3, 'Uğurböceği', '🐞'], [22.8, .35, 10.6, 'Eski Radyo', '📻'], [23.2, .3, 1.1, 'Kiraz', '🍒'], [1, .3, 1.1, 'Kruvasan', '🥐'],
  [-7.4, .3, 19.2, 'Kurbağa', '🐸'], [-16.6, .3, 19.3, 'Kaktüs', '🌵'], [-23.2, .3, 1, 'Salyangoz', '🐌'], [-12.6, .3, 1.1, 'Limonata', '🍋'], [-22.6, .3, 10, 'Şemsiye', '☂️'],
  [7.4, .3, -19.2, 'Yün Yumağı', '🧶'], [23.2, .3, -19.2, 'Mektup', '💌'], [19.6, .3, -.9, 'Fırça', '🎨'], [.9, .3, -.9, 'Makara', '🧵'], [11.2, .3, -11.3, 'Çaydanlık', '🫖'],
  [-7.6, .3, -19.2, 'Arı', '🐝'], [-16.4, .3, -19.2, 'Gökkuşağı', '🌈'], [-23.2, .3, -.9, 'Kirpi', '🦔'], [-5, .3, -.9, 'Kelebek', '🦋'], [31.5, .5, -12.8, 'Altın Papatya', '🌼'],
];

const placed = (n) => (g) => g.placed >= n;
export const AWARDS = [
  { id: 'first', icon: '🌱', n: 'İlk Tomurcuk', d: 'İlk çiçeği yerleştir', p: 1, t: placed(1) },
  { id: 'p100', icon: '🌷', n: 'Çırak', d: '100 çiçek yerleştir', p: 3, t: placed(100) },
  { id: 'p500', icon: '🌹', n: 'Kalfa', d: '500 çiçek yerleştir', p: 8, t: placed(500) },
  { id: 'p1500', icon: '🌺', n: 'Usta', d: '1500 çiçek yerleştir', p: 15, t: placed(1500) },
  { id: 'p3000', icon: '👑', n: 'Çiçek Efsanesi', d: '3000 çiçek yerleştir', p: 25, t: placed(3000) },
  { id: 'v1', icon: '🏺', n: 'İlk Saksı', d: 'Bir saksıyı tamamla', p: 2, t: (g) => g.vasesDone >= 1 },
  { id: 'v30', icon: '⚱️', n: 'Saksı Koleksiyoncusu', d: '30 saksı tamamla', p: 10, t: (g) => g.vasesDone >= 30 },
  { id: 's1', icon: '🪧', n: 'Düzenli Raf', d: 'Bir rafı tamamla', p: 5, t: (g) => g.standsDone >= 1 },
  { id: 's12', icon: '🏡', n: 'Dükkanın Yarısı', d: '12 rafı tamamla', p: 15, t: (g) => g.standsDone >= 12 },
  { id: 'all', icon: '🎉', n: 'Pırıl Pırıl Dükkan', d: '5184 çiçeğin hepsini yerleştir', p: 50, t: placed(5184) },
  { id: 'sp1', icon: '🌸', n: 'Tür Uzmanı', d: 'Bir türün bütün çiçeklerini yerleştir', p: 12, t: (g) => g.speciesDone >= 1 },
  { id: 'k1', icon: '🔑', n: 'Meraklı', d: 'İlk gizli anahtarı bul', p: 2, hidden: 1, t: (g) => g.keys >= 1 },
  { id: 'door', icon: '🚪', n: 'Büyükannenin Sırrı', d: 'Gizli odayı aç', p: 20, hidden: 1, t: (g) => g.s.door },
  { id: 'st10', icon: '📔', n: 'Sticker Defteri', d: '10 sticker bul', p: 8, hidden: 1, t: (g) => g.stickers >= 10 },
  { id: 'st20', icon: '🏆', n: 'Hazine Avcısı', d: 'Bütün sticker ve anahtarları bul', p: 30, hidden: 1, t: (g) => g.stickers >= 20 && g.keys >= 10 },
  { id: 'rain', icon: '🌍', n: 'Gezgin', d: 'Dört bölümün hepsini ziyaret et', p: 2, t: (g) => [0, 1, 2, 3].every((r) => g.s.visited.includes(r)) },
  { id: 'jump', icon: '🐇', n: 'Neşeli Zıpzıp', d: '50 kez zıpla', p: 2, hidden: 1, t: (g) => g.s.jumps >= 50 },
];

// Güncelleme ekranında görünen yenilikler (public/surum.json ile aynı metin; vite.config.js üretir)
export { default as NEWS } from './news.json';
