# 📺 Tvizle — Canlı TV İzleme PWA Uygulaması

Telefon, tablet, bilgisayar ve Smart TV tarayıcısından **kurulabilir (PWA)** canlı TV uygulaması.
Play Store'a koymadan, bir web sitesinde yayınlayıp kullanıcıların **“Ana ekrana ekle / Uygulamayı Kur”** demesi yeterli.

![Tvizle mobil görünüm](screenshot.png)

**Canlı demo:** https://mergrad.github.io/tvizle/ · **Kaynak:** https://github.com/Mergrad/tvizle

## Öne çıkanlar

- ▶️ **HLS (.m3u8) oynatma:** gömülü HLS.js + Safari'de native destek (CDN bağımlılığı yok)
- 📺 **95 doğrulanmış Türkiye kanalı + 48 radyo istasyonu:** ulusal, haber, spor, çocuk, müzik, belgesel, film ve yerel kanallar; Kral FM, Power FM, TRT FM gibi radyolar. Liste tarayıcıda tek tek test edilerek hazırlandı; yalnızca gerçekten oynayan HTTPS kaynaklar alındı.
- 🖥️ **Çoklu ekran (1/2/4):** her ekrana kanaldaki **E1–E4** etiketiyle yayın verilir; her ekranın kendi tam ekranı, hızı (1x–2x), sesi (%40 başlangıç), kapatma düğmesi ve kenardan kenara zaman şeridi vardır. Kontroller tüm ekranlarda senkron çalışır, 3 saniye hareketsizlikte birlikte gizlenir.
- 🏷️ **Grup etiketleri (G1–G8):** kanaldaki **G** etiketleriyle kendi gruplarınızı oluşturun; TV/Radyo Gruplar sekmeleri varsayılan kapalıdır. Kayıtlı sahneler ekran düzenini ve kanalları tek dokunuşla geri getirir.
- 📅 **Canlı program rehberi (EPG):** kanal satırlarında “şimdi / sonraki” program, ilerleme çubuğu, oynatıcı üstünde program adı; bilgi penceresinde şimdi/sonraki; gün sekmeli (**Bugün / Yarın / +2**) tam rehber.
- 🎛️ **Video üstü oynatıcı kontrolleri:** oynat/duraklat, ses + ses çubuğu, kalite seçimi (Otomatik/1080p/720p…), tam ekran, PiP, önceki/sonraki kanal, favori, canlı yayın göstergesi
- 🖤 **Mağaza tarzı arayüz:** siyah zemin + kırmızı **TV İZLE** logosu, sol ikon menüsü, beyaz kanal logolu satırlar, sarı vurgu çizgileri, mobil alt menü
- 🔎 Kanal arama, kategori filtreleri (Haber, Spor, Genel, Eğlence, Çocuk, Müzik, Belgesel, Dizi, Ekonomi, Dini, Kültür, Yaşam, Film, Yerel), liste/ızgara görünümü
- ⭐ Favoriler + 🕘 Son İzlenenler (cihazda saklanır)
- 🔁 **Yedek kaynak:** bir yayın açılmazsa aynı kanalın doğrulanmış alternatif HTTPS adresleri otomatik denenir (Ayarlar'dan kapatılabilir)
- 📲 **PWA:** `manifest.webmanifest` + Service Worker (`sw.js`) — Android/iPhone'da ana ekrana kurulur, uygulama kabuğu internetsiz açılır
- ⚙️ **Kendi M3U listenizi ekleme:** Ayarlar'dan istediğiniz .m3u/.m3u8 URL'sini yazın; o liste kullanılır. Boş bırakırsanız varsayılan liste geri gelir.

> ⚖️ Not: Kanallar üçüncü taraflara aittir. Yayınlar halka açık kaynaklardan/kanalların web oynatıcılarından alınır; bazıları bölge kısıtlı olabilir veya zamanla adres değiştirebilir. Yayın haklarına uymak kullanıcının sorumluluğundadır.

## Kanal listesi hakkında

- Varsayılan liste `channels.json` içinde; `channels-data.js` aynı listenin gömülü kopyasıdır (çevrimdışı/ilk açılış için).
- Her kanal için `url` (birincil) ve `urls` (yedekler) alanları vardır. Radyo listesi Radio Browser verilerinden derlenir (`radios.json`).
- Kanallar logosuz/ölü kaynaktan gelse bile satırda renkli baş harf karosuyla her zaman görünür; logolar sayfa açılışında gecikmesiz yüklenir. Uygulama yalnızca **HTTPS** adresleri kullanır; HTTP karışık içerik nedeniyle HTTPS sitelerde çalışmaz.
- Kanal kimlikleri iptv-org kimlikleriyle uyumludur (`TRT1.tr`, `ATV.tr`, `CNNTurk.tr` gibi). EPG eşleşmesi bu kimlikler ve kanal adı üzerinden yapılır.
- Yayın adresleri halka açık kaynaklardan ve kanalların kendi web oynatıcılarından alınır. Bir adres zamanla ölürse uygulama aynı kanalın `urls` listesindeki yedekleri dener; hiçbiri açılmazsa hata ekranındaki **Sonraki kanal** ile devam edebilirsiniz.
- Yayınlar Chromium/Edge + hls.js ile test edilir. Tarayıcıda donanım hızlandırma kapalıysa 1080p yayınlarda takılma görülebilir; bu bir yayın hatası değildir.

## EPG (program rehberi)

- Kaynak: [mammadow/az-tr-iptv EPG](https://raw.githubusercontent.com/mammadow/az-tr-iptv/main/dist/epg.xml.gz) (TR + AZ + RU kanalları, gzip XMLTV).
- Uygulama EPG'yi açılışta indirir, gzip'i `DecompressionStream` ile açar, yalnızca **son 2 saat + sonraki 72 saat** dilimini tarayıcıda saklar.
- Önbellek anahtarı: `tv_epg_v2`; 6 saatte bir arka planda yenilenir.
- EPG alınamazsa uygulama normal çalışmaya devam eder; kanal satırlarında “● Canlı yayın” görünür.

## Dosyalar

| Dosya | Açıklama |
|---|---|
| `index.html` | Uygulama arayüzü, SVG ikonlar, oynatıcı ve paneller |
| `style.css` | Mobil öncelikli siyah/kırmızı Limex tarzı tema |
| `app.js` | Oynatıcı, HLS yedek kaynak mantığı, EPG, arama, favoriler, PWA kurulumu |
| `vendor/hls.min.js` | Gömülü HLS oynatıcı kütüphanesi |
| `channels.json` | Doğrulanmış varsayılan kanal listesi |
| `channels-data.js` | Kanal listesinin gömülü kopyası |
| `radios.json` / `radios-data.js` | Varsayılan radyo istasyonları (liste + gömülü kopya) |
| `manifest.webmanifest` | PWA kurulum bilgisi (isim, ikon, renk) |
| `sw.js` | Service Worker (uygulama kabuğu önbelleği) |
| `icons/` | 192 / 512 / maskable / Apple ikonları |

## 🚀 Yayınlama

Statik hosting yeterlidir; sunucu tarafı yoktur. **HTTPS zorunludur** (PWA kurulumu ve karışık içerik engeli için).

### 1) GitHub Pages (bu depo hazır)
- Depo: https://github.com/Mergrad/tvizle
- Yayın adresi: **https://mergrad.github.io/tvizle/**
- Güncelleme: `main` dalına push edin; Pages kök dizini otomatik yayınlar.

### 2) Netlify
1. [netlify.com](https://netlify.com) → *Add new site → Deploy manually*
2. Bu klasörü zip'leyip sürükleyin (veya GitHub reposunu bağlayın)
3. Site adresiniz hazır: `https://…netlify.app`

### 3) Vercel
```bash
npm i -g vercel
vercel
```

### 4) Kendi sunucunuz (Apache/cPanel)
Dosyaları `public_html` altına kopyalayın. `.htaccess` Service Worker, manifest ve SPA yönlendirmesi için hazırdır.

## 🧑‍💻 Yerel geliştirme

```bash
# Proje kökünde basit bir statik sunucu
python -m http.server 8087 --bind 127.0.0.1
# Tarayıcı: http://127.0.0.1:8087/
```

- Service Worker ve PWA kurulumu için `localhost` veya HTTPS gerekir.
- Yayın testleri Chromium/Edge üzerinde yapılır; Safari'de native HLS yedek olarak devrededir.

## 📱 Telefona kurdurma

- **Android:** Sitede **“📲 Uygulamayı Kur”** butonu görünür → dokunun.
- **iPhone (Safari):** Paylaş ⤴︎ → **Ana Ekrana Ekle**.
- Kurulunca ana ekranda Tvizle ikonu olur, dokununca tam ekran uygulama gibi açılır (adres çubuğu yok).

## 🎮 Oynatıcı kullanımı

- Kanal satırına dokunun → yayın üstteki oynatıcıda açılır.
- Video üzerine dokunun → kontroller görünür: oynat/duraklat, ses, kalite, PiP, tam ekran, önceki/sonraki kanal, favori, kapat.
- Kanal satırındaki **ℹ** bilgi düğmesi → şimdi/sonraki program + rehber.
- Sol menüdeki **Rehber** veya mobil alt menüdeki **Rehber** → gün gün program listesi.
- Ayarlar → **Yedek kaynak** kapatılabilir; **M3U URL** ile kendi listeniz kullanılabilir.

## 🔄 Güncelleme

- Kanal listesini değiştirdiyseniz `channels.json` ve `channels-data.js` dosyalarını birlikte güncelleyin.
- `index.html` içindeki `?v=` sürümlerini ve `sw.js` içindeki `CACHE` adını artırın; eski Service Worker önbelleği böylece temizlenir.
- Uygulama içinden **Ayarlar → 🔄 Kanal listesini yenile** sunucudaki güncel listeyi çeker.

## Teşekkürler

- [hls.js](https://github.com/video-dev/hls.js)
- [iptv-org](https://github.com/iptv-org/iptv) kanal kimlikleri ve başlangıç listeleri
- [mammadow/az-tr-iptv](https://github.com/mammadow/az-tr-iptv) EPG verisi
