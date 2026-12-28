const versions = [
  {
    "slug": "v28",
    "sha": "419e5bfe72b196d4d27472c2fe6860dfe08fe610",
    "date": "2026-12-26",
    "title": "coklu ekran kontrolleri, G/E etiketleri, senkron 3sn gizleme, kalin zaman seridi",
    "group": "main"
  },
  {
    "slug": "v27",
    "sha": "14717a6a17f06fb9a72557d3fe5c2aa2b145451f",
    "date": "2026-12-25",
    "title": "tek ekranda secili ekran, ust/alt kontrol yerlesimi, pin sekmeleri",
    "group": "main"
  },
  {
    "slug": "v26",
    "sha": "70e5d4eeea76ed38bf4f5f66e27d1d6107ceaae2",
    "date": "2026-12-25",
    "title": "secici acik kalir, radyo gruplari, deck paneli, coklu tam ekran yalniz ekranlar",
    "group": "main"
  },
  {
    "slug": "v25",
    "sha": "e74aa3b846c9f267d6ebf92782b8ca4e2b7e5f63",
    "date": "2026-12-25",
    "title": "grup secici, tek satir alt kontroller, coklu tam ekran",
    "group": "main"
  },
  {
    "slug": "mobile-fix",
    "sha": "0b314d4f6788780cecf9cf8b0938d7262babc3c5",
    "date": "2026-12-24",
    "title": "Mobil oynatıcı düzeltmeleri",
    "group": "main"
  },
  {
    "slug": "player-overlay-controls",
    "sha": "9ff1a49b8d477d12f8aefd0a5c4f02eb38c3f512",
    "date": "2026-12-24",
    "title": "Dokunarak kontrol",
    "group": "main"
  },
  {
    "slug": "v2-ui-preview",
    "sha": "349a7c312101c813d09e99c9afb024a6eab7628e",
    "date": "2026-12-24",
    "title": "Tam ekran kanal şeridi",
    "group": "main"
  },
  {
    "slug": "v23",
    "sha": "7656cdea69f977940765f70c48582fc98a1f3bbb",
    "date": "2026-12-23",
    "title": "dokunmatikte surukle-birak ile sabitleme duzeltildi",
    "group": "main"
  },
  {
    "slug": "v22",
    "sha": "b0b6a361ef8370749d004395c9ea7006a538e05b",
    "date": "2026-12-23",
    "title": "kontroller onceki duzene dondu, ekranlar kenarlara tam sığar",
    "group": "main"
  },
  {
    "slug": "v21",
    "sha": "aa5c84aae31ed845ac71ec135a17d699bfd550ea",
    "date": "2026-12-23",
    "title": "acilista otomatik oynatma, tek satir kontroller",
    "group": "main"
  },
  {
    "slug": "v20",
    "sha": "df23f21e243a56bb1903fa754b202b4c2302d4a1",
    "date": "2026-12-23",
    "title": "acilista yayinsiz tek ekran, yeni kanal/radyo tarama, kanal listesi hatasi duzeltildi",
    "group": "main"
  },
  {
    "slug": "v19",
    "sha": "bbe0b69fd9fa4f515ea67561c8f95512cfbf7434",
    "date": "2026-12-23",
    "title": "arama daraltma, gruplar ust barda, ozel alanlar yerlesim satirinin saginda",
    "group": "main"
  },
  {
    "slug": "v18",
    "sha": "962da3af395ea6565e9ac276e246e66b041b6a27",
    "date": "2026-12-23",
    "title": "acilista yayinsiz tek ekran, 3 grup x 4 ekran sabit alani, grup ici siralama",
    "group": "main"
  },
  {
    "slug": "v17",
    "sha": "5a3655d158a78f937f3382af2b872250a34bc83e",
    "date": "2026-12-23",
    "title": "grup ici manuel siralama, ekran sabitleme, kenar hareketleri",
    "group": "main"
  },
  {
    "slug": "v16.1",
    "sha": "fe9d3099b4d150708fd54700a6e62b4d71daca4b",
    "date": "2026-12-22",
    "title": "kanallar yuklenemiyor hatasi duzeltildi",
    "group": "main"
  },
  {
    "slug": "v16",
    "sha": "501f39445c0250cf9ca46a6d0da8da4ff335e5fc",
    "date": "2026-12-22",
    "title": "v15 geri alindi, istenen ekran duzenlemeleri yeniden uygulandi",
    "group": "main"
  },
  {
    "slug": "v15",
    "sha": "3c57d9f0a997310f7a91e64c109ebeefe17cc903",
    "date": "2026-12-22",
    "title": "ekran kontrolleri sade duzeni ve YouTube tarzi ilerleme cubugu",
    "group": "main"
  },
  {
    "slug": "v14",
    "sha": "46e191d1fa92944ff0209295b72ada0a96c484c6",
    "date": "2026-12-22",
    "title": "ekran kontrolleri yeniden duzeni ve grup siralama",
    "group": "main"
  },
  {
    "slug": "v13",
    "sha": "ac076a61a1454bb7f470ae839f2fcaa6e247fccb",
    "date": "2026-12-22",
    "title": "S23/masaustu modu duzeltmeleri ve tam ekran yedegi",
    "group": "main"
  },
  {
    "slug": "v12",
    "sha": "a5fdcd91dbd5f909a737ae6e4df21b3cb8a14179",
    "date": "2026-12-22",
    "title": "S23/mobil duzeltmeleri ve tek basina index uyarisi",
    "group": "main"
  },
  {
    "slug": "v11",
    "sha": "6efbcd379785e5b8137ee38511bf9fc85ac6d746",
    "date": "2026-12-22",
    "title": "ekran seridi, panel sirasiyla otomatik dolum, gelismis ekran kontrolleri",
    "group": "main"
  },
  {
    "slug": "v10",
    "sha": "69f6acee1418bc9c8ca26ac78b0f93fcdacdefe3",
    "date": "2026-12-22",
    "title": "izleme gecmisi tablosu, otomatik baslangic, sahne onayarlari",
    "group": "main"
  },
  {
    "slug": "v9",
    "sha": "96f9b782710cfe44e41f2caeb2242f07c3d2d0f5",
    "date": "2026-12-22",
    "title": "mobil duzenleme ve cift tiklama tam ekran",
    "group": "main"
  },
  {
    "slug": "v8",
    "sha": "d67a418668304a88a973eae77d7ad7d0bd201176",
    "date": "2026-12-21",
    "title": "responsive coklu ekran, Silinen alani, ozel gruplar, istatistikler ve tek dosya surumu",
    "group": "main"
  },
  {
    "slug": "v1.0.0",
    "sha": "cf32a09ea6798a712c378ab4b8cae910f0e12ca0",
    "date": "2026-12-14",
    "title": "İlk sürüm",
    "group": "main"
  },
  {
    "slug": "backup-v12-ours",
    "sha": "532cfd631118999f75763d033aae4b8e16377114",
    "date": "2026-12-25",
    "title": "v1.2.0 · Yedek",
    "group": "branch"
  },
  {
    "slug": "mobile-player-controls",
    "sha": "7ebb62b170e65fb98e09dd08092529a36d4b8c13",
    "date": "2026-12-26",
    "title": "Mobil kontroller",
    "group": "branch"
  }
];
