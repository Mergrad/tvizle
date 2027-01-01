#!/usr/bin/env python3
"""Tvizle'yi tek HTML dosyasına (CSS/JS/veriler/logolar gömülü) çevirir.

Kullanım (proje kökünde):  python tools/build-single.py
Çıktı: Tvizle-tek-dosya.html — tarayıcıda açmak yeterli (yayınlar için internet gerekir).
"""
import base64, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def read(name):
    with open(os.path.join(ROOT, name), encoding="utf-8") as f:
        return f.read()

def inline_script(html, src_pat, content):
    content = content.replace("</script", "<\\/script")
    return re.sub(r'<script[^>]*src="[^"]*' + src_pat + r'[^"]*"[^>]*></script>',
                  lambda m: "<script>\n" + content + "\n</script>", html, count=1)

def data_uri(rel):
    with open(os.path.join(ROOT, rel), "rb") as f:
        return "data:image/png;base64," + base64.b64encode(f.read()).decode("ascii")

def main():
    html = read("index.html")
    css = read("style.css").replace("</style", "<\\/style")
    html = re.sub(r'<link[^>]*rel="stylesheet"[^>]*>',
                  lambda m: "<style>\n" + css + "\n</style>", html, count=1)
    design_css = read("design.css").replace("</style", "<\\/style")
    html = re.sub(r'<link[^>]*href="design\.css[^"]*"[^>]*>',
                  lambda m: "<style>\n" + design_css + "\n</style>", html, count=1)
    html = inline_script(html, r"hls\.min\.js", read("vendor/hls.min.js"))
    # Preserve the spaces in the encoder's multiline diagnostic strings.
    lame = read("vendor/lamejs.iife.js").replace(" \n", "\\x20\n")
    html = inline_script(html, r"lamejs\.iife\.js", lame)
    html = inline_script(html, r"channels-data\.js", read("channels-data.js"))
    html = inline_script(html, r"radios-data\.js", read("radios-data.js"))
    html = inline_script(html, r"app\.js", read("app.js"))
    html = inline_script(html, r"design\.js", read("design.js"))
    html = inline_script(html, r"v3\.js", read("v3.js"))
    html = html.replace('<link rel="stylesheet" href="v3.css">', '<style>'+read("v3.css")+'</style>')
    html = re.sub(r'<link[^>]*rel="manifest"[^>]*>\s*', "", html, count=1)
    try:
        uri192 = data_uri("icons/icon-192.png")
        html = html.replace('href="icons/icon-192.png"', 'href="' + uri192 + '"')
    except OSError:
        pass
    try:
        uriApple = data_uri("icons/apple-touch-icon.png")
        html = html.replace('href="icons/apple-touch-icon.png"', 'href="' + uriApple + '"')
    except OSError:
        pass
    html = ("<!-- Tvizle tek dosya surumu: bu dosyayi tarayicida acmaniz yeterli "
            "(yayinlar icin internet baglantisi gerekir). -->\n" + html)
    out = os.path.join(ROOT, "Tvizle-tek-dosya.html")
    with open(out, "w", encoding="utf-8") as f:
        f.write(html)
    print("yazıldı:", out, os.path.getsize(out), "bayt")
    leftovers = re.findall(r'(?:src|href)="(?:style\.css|app\.js|vendor/|channels-data|radios-data)', html)
    print("kalan harici referans:", leftovers if leftovers else "yok")

if __name__ == "__main__":
    main()
