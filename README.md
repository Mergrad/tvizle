# 📺📻 Tvizle v7 — Canlı TV & Radyo (PWA + tek dosya)

Telefon, tablet, bilgisayar ve Smart TV tarayıcısından **kurulabilir (PWA)** canlı TV + radyo uygulaması.
Sunucu kodu yok: statik dosyaları HTTPS bir hosta koymanız yeterli.

## v7 yenilikleri

- ◀ **Son İzlenen / Favoriler / Silinen** artık grup çiplerinde değil, çoklu ekran satırının **en solunda** (sayaçlı düğmeler).
- ▦ **Gruplar tek satır** kompakt şeritte (‹ › oklarıyla kayar).
- 📐 **Stabil ekran boyutları:** Tek/2'li/4'lü/1+3 ekranları 16:9 oranını koruyup kullanılabilir alana tam sığıyor; rehber açıkken de taşmadan yeniden boyutlanıyor.
- ⏱️ Canlı istatistik çubuğu (toplam süre, aktif kanal süresi, en çok izlenen) ve kanal başına toplam izleme süreleri.

## v5 yenilikleri

- ◀ **Sol dikey panel kaldırıldı:** logo aramanın solunda; orta alan (arama + filtreler + sahne) uçtan uca genişliyor.
- ▦ **Gruplar 2 satır sütunlu** şeritte (‹ › okları/tekerlekle kaydırılır).
- ⏸ **Geçici Alan:** karttaki ⏸ düğmesi kanalı/radyoyu geçici kaldırır; “Geçici Alan” çipinde toplanır, ↩ ile tek tek veya toplu geri yüklenir. Alan **🔒 kilitlenebilir/açılabilir**.
- 🏷️ **Grup taşıma / özel grup:** ℹ bilgi penceresindeki Grup seçimiyle kanalı istediğiniz gruba alın veya yeni grup oluşturun (cihazda saklanır).
- 📄 **Tek dosya:** `Tvizle-tek-dosya.html` (logolu, her şey gömülü) — dosyayı açmak yeterli. Uygulama içinden de: ⚙️ Ayarlar → “📥 Tek dosya (.html) indir”; `python tools/build-single.py` ile de üretilebilir.
- 📅 Rehber satırları sıkışık (geniş ekranda iki sütun).

## v4 düzeni

```
┌──────────────────────────────────┬──────────────┐
│ ORTA (geniş): Tek / 2'li / 4'lü  │ SAĞ LİSTE    │
│ / 1+3 ekranlar                   │ gruplu kanal │
│ + altında yayın rehberi          │ kartları     │
└──────────────────────────────────┴──────────────┘
```

- 🖥️ **Aynı anda 4 TV ekranı:** Tek, 2'li, 4'lü (2×2), 1 büyük + 3 küçük.
  Her ekranın kendi oynat/duraklat, **kendi ses simgesi + çubuğu**, favori, tam ekranı var.
  🚚 **Sürükle-bırak:** ekran üstündeki ⊕ simgesini tutup başka ekrana sürükleyin — kanallar yer değiştirir (1+3'ün büyüğüyle de).
  🫥 **Otomatik gizlenme:** ekran adları ve kontroller fare gidince veya **1 saniye** hareketsizlikte gizlenir; dokununca/fareyi oynatınca geri gelir.
- 📺 **157 TV kanalı** (iptv-org, HTTPS doğrulanmış) + **189 radyo** (Radio Browser, HTTPS doğrulanmış).
  Sağ liste gruplu (renkli başlıklar, tek tek veya toplu aç/kapa), karta tıklayınca aktif ekrana yüklenir.
- 📻 **Arka plan radyosu:** alttaki çubuktan yönetilir, TV'ye geçince de çalmaya devam eder.
- 🔀 **Sıralama:** Varsayılan, A→Z, Z→A, **Favoriler önce**, **Son izlenenler önce**, **Gruba göre**, **Ekrandakiler önce**.
- 🕘 **Son İzlenenler:** her öğenin × düğmesiyle tek tek, “🗑️ Geçmişi temizle” ile toplu çıkarma.
- 📅 **Rehber ekran altında:** orta alanda kanalın gün gün programı (Bugün/Yarın/+2) açılır; ayrı pencere yok.
- ⚙️ **Ayarlar sağ üstte:** dişli simgesi, sağa bağlı açılır paneli açar (dışına tıklayınca kapanır).
- 🧭 **Gruplar şeridi:** kompakt çipler ‹ › oklarıyla (ve tekerlekle) kaydırılır; tüm gruplara stabil şekilde erişilir.
- ⭐ TV/radyo ayrı favoriler ve geçmiş, 🌙 uyku zamanlayıcı, ℹ bilgi penceresi (adres kopyala/paylaş), kendi M3U listeniz, PWA kurulumu.

> ⚖️ Kanallar/radyolar üçüncü taraflara aittir; adresler zamanla değişebilir veya bölge kısıtlı olabilir. Çoklu ekranda bant genişliği ekran sayısıyla artar.

## Dosyalar (kompakt yapı)

| Dosya | Açıklama |
|---|---|
| `index.html` | Arayüz, ikonlar, açılır ayarlar paneli, ekran altı rehber |
| `style.css` | Responsive düzen: geniş orta sahne + sağ liste, 4 yerleşim, sürükle-bırak, otomatik gizlenen kontroller |
| `app.js` | 4 ekran motoru, sürükle-bırak değiştirme, arka plan radyosu, EPG/rehber, sıralama, geçmiş yönetimi |
| `channels.json` / `radios.json` | **Kaynak veriler** |
| `channels-data.js` / `radios-data.js` | Gömülü kopyalar — `python tools/build-data.py` ile üretilir |
| `tools/build-data.py` | Veri üretim + yinelenen/HTTP kontrolü |
| `tools/build-single.py` + `Tvizle-tek-dosya.html` | Tek dosyalık uygulama sürümü (üretici + çıktı) |
| `manifest.webmanifest`, `sw.js`, `epg-worker.js`, `vendor/hls.min.js`, `icons/` | PWA + EPG + oynatıcı |

Kanal/radyo eklemek için `channels.json` (veya `radios.json`) içine
`{"name","logo","group","url","urls":[...],"id"}` biçiminde kayıt ekleyip
`python tools/build-data.py` çalıştırın; `index.html` içindeki `?v=` ve `sw.js` içindeki `CACHE` sürümünü artırın.

## Yayınlama

Statik hosting + **HTTPS** yeterlidir.

- **GitHub Pages / Netlify / Vercel:** bu klasörü yayınlayın (`netlify.toml`/`vercel.json` hazır). **Apache/cPanel:** dosyaları `public_html` altına kopyalayın (`.htaccess` hazır).
- Yerel deneme: `python -m http.server 8087 --bind 127.0.0.1` → http://127.0.0.1:8087/

## Kısayollar

`Space` aktif ekran • `M` aktif ekran sesi • `F` aktif ekran tam ekran • `←/→` kanal değiştir • `/` arama • `Esc` kapat

## Teşekkürler

[hls.js](https://github.com/video-dev/hls.js) • [iptv-org](https://github.com/iptv-org/iptv) • [Radio Browser](https://www.radio-browser.info/) • EPG: mammadow/az-tr-iptv
