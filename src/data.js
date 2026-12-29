export const SKILLS = [
  { id: 'basket', icon: '🧺', n: 'Büyük Sepet', d: 'Sırt sepetine daha çok çiçek sığar.', cost: [3, 8, 20, 40, 70], fx: (l) => `${BASKET[l]} çiçek` },
  { id: 'speed', icon: '👟', n: 'Rahat Ayakkabı', d: 'Daha hızlı yürü ve koş.', cost: [4, 12, 30], fx: (l) => `+%${l * 18} hız` },
  { id: 'reach', icon: '🤲', n: 'Uzun Kollar', d: 'Çiçeklere ve vazolara daha uzaktan yetiş.', cost: [4, 12, 25], fx: (l) => `${REACH[l]} m` },
  { id: 'bunch', icon: '💐', n: 'Demet Ustası', d: 'Bir vazoya uygun tüm çiçekleri tek seferde yerleştir.', cost: [6], fx: (l) => l ? 'açık' : 'kapalı' },
  { id: 'guide', icon: '✨', n: 'Yol Gösteren', d: 'Seçili çiçeğin vazosunun üstünde ışık sütunu yanar.', cost: [8], fx: (l) => l ? 'açık' : 'kapalı' },
  { id: 'multi', icon: '🌾', n: 'Kucaklama', d: 'Her toplayışta yandaki çiçekleri de al.', cost: [10, 25, 50], fx: (l) => `${MULTI[l]} çiçek/toplama` },
  { id: 'cat', icon: '🐈', n: 'Yardımcı Kedi', d: 'Kedin Tarçın yerdeki çiçekleri kendi kendine vazoya taşır.', cost: [12, 35, 80], fx: (l) => l ? `${CAT[l]} saniyede bir` : 'uyuyor' },
  { id: 'magnet', icon: '🧲', n: 'Çiçek Mıknatısı', d: 'Yürürken yakındaki çiçekler sepete uçar (aç/kapat: G veya Y).', cost: [15, 35, 70], fx: (l) => l ? `${MAGNET[l]} m` : 'kapalı' },
  { id: 'eye', icon: '👁️', n: 'Keskin Göz', d: 'Seçili çiçeğin yerdeki eşleri parlar.', cost: [18], fx: (l) => l ? 'açık' : 'kapalı' },
  { id: 'sense', icon: '🗝️', n: 'Altıncı His', d: 'Gizli anahtar ve stickerlar haritada soru işareti olarak belirir.', cost: [20], fx: (l) => l ? 'açık' : 'kapalı' },
  { id: 'auto', icon: '🪄', n: 'Usta Eli', d: 'Doğru vazonun yanından geçerken çiçekler kendiliğinden yerleşir.', cost: [45], fx: (l) => l ? 'açık' : 'kapalı' },
];
export const BASKET = [8, 14, 22, 32, 45, 60], REACH = [2.4, 3, 3.8, 4.8], MULTI = [1, 2, 4, 6], CAT = [0, 14, 8, 4], MAGNET = [0, 1.6, 2.3, 3.2];
export const KEYS_NEEDED = 8;

export const ROOMS = [
  { id: 0, n: 'Vitrin Salonu', cx: 12, cz: 10, map: '#ecdcc6' }, { id: 1, n: 'Sera', cx: -12, cz: 10, map: '#d3e0cd' },
  { id: 2, n: 'Atölye', cx: 12, cz: -10, map: '#e6d3c9' }, { id: 3, n: 'Arka Bahçe', cx: -12, cz: -10, map: '#c9d6b4' },
  { id: 4, n: 'Gizli Oda', cx: 29, cz: -10, map: '#dccfe2' },
];
// Her odadaki 6 tezgâh (STAND_NAMES sırası)
export const ROOM_STANDS = [[0, 2, 4, 17, 11, 1], [5, 6, 12, 10, 22, 19], [8, 13, 20, 16, 9, 23], [3, 7, 14, 18, 15, 21]];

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
  { id: 'v1', icon: '🏺', n: 'İlk Vazo', d: 'Bir vazoyu tamamla', p: 2, t: (g) => g.vasesDone >= 1 },
  { id: 'v30', icon: '⚱️', n: 'Vazo Koleksiyoncusu', d: '30 vazo tamamla', p: 10, t: (g) => g.vasesDone >= 30 },
  { id: 's1', icon: '🪧', n: 'Düzenli Tezgâh', d: 'Bir tezgâhı tamamla', p: 5, t: (g) => g.standsDone >= 1 },
  { id: 's12', icon: '🏡', n: 'Dükkanın Yarısı', d: '12 tezgâhı tamamla', p: 15, t: (g) => g.standsDone >= 12 },
  { id: 'all', icon: '🎉', n: 'Pırıl Pırıl Dükkan', d: '3456 çiçeğin hepsini yerleştir', p: 50, t: placed(3456) },
  { id: 'k1', icon: '🔑', n: 'Meraklı', d: 'İlk gizli anahtarı bul', p: 2, hidden: 1, t: (g) => g.keys >= 1 },
  { id: 'door', icon: '🚪', n: 'Büyükannenin Sırrı', d: 'Gizli odayı aç', p: 20, hidden: 1, t: (g) => g.s.door },
  { id: 'st10', icon: '📔', n: 'Sticker Defteri', d: '10 sticker bul', p: 8, hidden: 1, t: (g) => g.stickers >= 10 },
  { id: 'st20', icon: '🏆', n: 'Hazine Avcısı', d: 'Bütün sticker ve anahtarları bul', p: 30, hidden: 1, t: (g) => g.stickers >= 20 && g.keys >= 10 },
  { id: 'rain', icon: '🌍', n: 'Gezgin', d: 'Dört bölümün hepsini ziyaret et', p: 2, t: (g) => [0, 1, 2, 3].every((r) => g.s.visited.includes(r)) },
  { id: 'jump', icon: '🐇', n: 'Neşeli Zıpzıp', d: '50 kez zıpla', p: 2, hidden: 1, t: (g) => g.s.jumps >= 50 },
];
