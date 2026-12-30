# 🌼 Papatya Sokağı Çiçekçisi

Büyükannenden kalan vintage çiçekçi dükkanını toparladığın cozy bir 3D oyun. Lodosun yere saçtığı **5184 çiçeği** (16 tür, her birinden 324 tane) dükkan haritasına bakarak doğru raflardaki saksılara yerleştir. Güller, laleler, ayçiçekleri, orkideler... Her tür kendi biçimi, rengi ve boyutuyla modellendi; aynı türün çiçekleri de boy, açılma ve ton olarak birbirinden ayrılır.

![Vitrin Salonu](docs/ekran.jpg)
![Arka Bahçe](docs/bahce.jpg)

## Özellikler
- Dört bölüm: Vitrin Salonu, Sera, Atölye, Arka Bahçe. Bir de kilitli gizli oda.
- 24 raf, 144 saksı (saksı başına 36 çiçek), raf bilgilerini gösteren dükkan haritası
- Baktığın çiçeğin kenarı parlar, istersen yalnızca seçtiğin türü toplarsın
- 6 süreli yetenek (kullan, dinlensin) ve 3 kalıcı yetenek, hepsi 5 seviye
- Oyun içi güncelleme bildirimi
- 10 gizli anahtar, 20 gizli sticker, 17 başarım
- Kişiselleştirilebilir karakter
- Klavye + fare ve oyun kolu desteği (menüler ve yazı girişi dahil)
- Aynı cihazda birden fazla şifreli hesap, her hamlede otomatik kayıt

## Kontroller
| | Klavye ve fare | Oyun kolu |
|---|---|---|
| Yürü / bak | WASD · fare | Sol / sağ çubuk |
| Topla, eşya al | Sol tık / E | A / RT |
| Yerleştir | Sağ tık / F | X / LT |
| Yalnızca bir türü seç | T / orta tık | R3 |
| Sepette tür değiştir | Tekerlek / Q R | LB / RB |
| Yetenek kullan | 1 – 6 | D-pad sol/sağ, Y |
| Koş · zıpla | Shift · Boşluk | L3 · B |
| Yere bırak | X | D-pad aşağı |
| Harita · yetenek al | M · K | Back · D-pad yukarı |
| Katalog · başarım | C · B | Duraklat menüsü |
| Kamera | V | Ayarlar |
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
`main` dalına her gönderim oyunu GitHub Pages'te yayınlar (Settings → Pages → Source: **GitHub Actions**). 

### Yeni sürüm çıkarmak
1. `package.json` içindeki `version` değerini artır, `src/news.json` içine yenilikleri yaz ve `main` dalına gönder. Linkten oynayanlar güncellemeyi hemen görür.
2. Actions → **Masaüstü sürümü** → **Run workflow**. Windows'a kurulmuş oyunlar yeni sürümü bu adımdan sonra görür.

## Teşekkür
Mobilya, doku, insan gövdesi ve ışık kaynakları [CREDITS.md](CREDITS.md) dosyasında. Hepsi CC0 (kamu malı).
