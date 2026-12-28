# Tvizle sürüm arşivi

[Galeriyi aç](https://mergrad.github.io/tvizle/preview/)

Her kart ayrı bir sürüme gider. Örneğin `preview/v28/` adresi v28 kopyasını açar. Ana sitedeki kayıtlarla karışmaması için her önizleme kendi yolunu tarayıcı kayıtlarına ekler. Önizlemeler kendi servis çalışanlarını kurmaz. Geçmiş yayın adresleri çalışmayabilir.

## Güncelleme

1. `git fetch origin --tags` ile geçmişi güncelle.
2. `python tools/build-previews.py` komutunu çalıştır. Araç ana daldaki `v29: ...` biçimli kayıtları bulur. Diğer dalları eklemeden önce kodlarını incele ve betikteki dal listesine ekle.
3. Yeni görseli `preview/shots/v29.webp` gibi sürümle aynı adla kaydet. Önerilen boyut 640 × 360. İstersen galeri başlığını `preview/index.html` içindeki titles listesine ekle.
4. Depo kökünden `python -m http.server 4183 --bind 127.0.0.1` ile çalıştırıp /preview/ altında dene. Güncellenen dosyaları birlikte yayımla.

v15, v16, v19 ve 7ebb62b sürümlerinde yalnızca önizlemeyi açmak için gereken uyumluluk düzeltmeleri uygulanır. Kartlardaki kısa Git kimlikleri özgün kayıtları açar.

