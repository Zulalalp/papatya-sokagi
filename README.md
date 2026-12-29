# 🌼 Papatya Sokağı Çiçekçisi

Büyükannenden kalan vintage çiçekçi dükkanını toparladığın cozy bir 3D oyun. Yere saçılmış **3456 çiçeği** adlarının yazdığı vazo ve saksılara yerleştir. Dükkanda **144 farklı çiçek türü** var: lale, gül, orkide, ayçiçeği, şakayık, ortanca... Aynı çiçeğin başka renkli kopyası yok; her tür kendi biçimi, doğal rengi ve boyutuyla modellendi. Her türden 24 çiçek bulunur ve bunlar da boy, açılma ve ton olarak birbirinden ayrılır.

![Vitrin Salonu](docs/ekran.jpg)
![Arka Bahçe](docs/bahce.jpg)

## Özellikler
- Dört bölüm: Vitrin Salonu, Sera, Atölye, Arka Bahçe. Bir de kilitli gizli oda.
- 24 tezgâh, 144 vazo ve saksı, mini harita ve büyük harita
- 11 yetenek: büyük sepet, mıknatıs, yol gösteren, yardımcı kedi...
- 10 gizli anahtar, 20 gizli sticker, 16 başarım
- Kişiselleştirilebilir karakter
- Klavye + fare ve oyun kolu desteği (menüler ve yazı girişi dahil)
- Aynı cihazda birden fazla şifreli hesap, her hamlede otomatik kayıt

## Kontroller
| | Klavye ve fare | Oyun kolu |
|---|---|---|
| Yürü / bak | WASD · fare | Sol / sağ çubuk |
| Topla, eşya al | Sol tık / E | A / RT |
| Yerleştir | Sağ tık / F | X / LT |
| Çiçek seç | Tekerlek / Q R | LB / RB |
| Koş · zıpla | Shift · Boşluk | L3 · B |
| Yere bırak | X | D-pad sol |
| Harita · yetenek | M · K | Back · D-pad yukarı |
| Katalog · başarım | C · B | D-pad aşağı · sağ |
| Kamera · mıknatıs | V · G | R3 · Y |
| Duraklat | Esc / P | Start |

## Kayıtlar
Hesaplar ve kayıtlar yalnızca oynadığın cihazda durur, bir sunucuya gönderilmez. Tarayıcıda oynuyorsan **site verilerini temizlemek kayıtları siler**. Duraklat menüsündeki "Kaydı dosyaya yedekle" ile yedek alabilir, giriş ekranındaki "Kayıt dosyası yükle" ile geri yükleyebilir veya başka cihaza taşıyabilirsin. Yedek dosyası şifreli değildir. Hesap şifresi aynı cihazı paylaşanları ayırmak içindir ve kurtarılamaz.

## Takılırsa
Oyun yavaş bilgisayarda görüntü kalitesini kendiliğinden düşürür. Ayarlar → Görüntü kalitesi → **Hızlı** gölgeleri de kapatır.

## Geliştirme
```bash
npm install
npm run dev       # tarayıcıda geliştirme
npm run build     # dist/index.html (tek dosya, çift tıklayınca çalışır)
npm run desktop   # masaüstü penceresinde aç
npm run dist      # kurulum dosyası üret
npm test          # uçtan uca test (Playwright gerekir)
```
`main` dalına her gönderim oyunu GitHub Pages'te yayınlar (Settings → Pages → Source: **GitHub Actions**). `v1.0.0` gibi bir etiket, Windows, macOS ve Linux paketlerini Releases sayfasına ekler.

## Teşekkür
Mobilya, doku, insan gövdesi ve ışık kaynakları [CREDITS.md](CREDITS.md) dosyasında. Hepsi CC0 (kamu malı).
