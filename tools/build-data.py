#!/usr/bin/env python3
"""channels.json / radios.json -> channels-data.js / radios-data.js üretir.

Kullanım (proje kökünde):  python tools/build-data.py
Ayrıca yinelenen URL ve HTTP (HTTPS olmayan) kayıtları uyarır.
"""
import json, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def load(name):
    with open(os.path.join(ROOT, name), encoding="utf-8") as f:
        return json.load(f)

def check(items, label):
    seen, dup, http = set(), 0, 0
    for c in items:
        u = c.get("url", "")
        if u in seen: dup += 1
        seen.add(u)
        if u.startswith("http://"): http += 1
    print(f"{label}: {len(items)} kayıt, {dup} yinelenen URL, {http} HTTP kaydı")
    return dup == 0

def write_data(var, items, fname):
    txt = "window.%s = %s;\n" % (var, json.dumps(items, ensure_ascii=False, separators=(",", ":")))
    with open(os.path.join(ROOT, fname), "w", encoding="utf-8") as f:
        f.write(txt)
    print("yazıldı:", fname)

def main():
    channels = [c for c in load("channels.json") if c.get("name") and c.get("url")]
    radios = [c for c in load("radios.json") if c.get("name") and c.get("url")]
    ok = check(channels, "TV") & check(radios, "Radyo")
    write_data("TV_CHANNELS_DATA", channels, "channels-data.js")
    write_data("TV_RADIOS_DATA", radios, "radios-data.js")
    if not ok:
        print("UYARI: yinelenen/HTTP kayıtları gözden geçirin.", file=sys.stderr)

if __name__ == "__main__":
    main()
