"""Run after git fetch origin --tags. Publish reviewed snapshots only."""
import hashlib
import io
import json
import re
import subprocess
import tarfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "preview"
ASSETS = OUT / "assets"
ASSETS.mkdir(parents=True, exist_ok=True)
FILES = "index.html app.js design.js style.css design.css channels-data.js radios-data.js channels.json radios.json epg-worker.js vendor/hls.min.js icons".split()
SPECIAL = {
    "349a7c3": ("v2-ui-preview", "Tam ekran kanal şeridi"),
    "9ff1a49": ("player-overlay-controls", "Dokunarak kontrol"),
    "0b314d4": ("mobile-fix", "Mobil oynatıcı düzeltmeleri"),
    "cf32a09": ("v1.0.0", "İlk sürüm"),
}


def git(*args):
    return subprocess.check_output(["git", *args], cwd=ROOT)


def save(path, data):
    path.parent.mkdir(exist_ok=True, parents=True)
    if isinstance(data, str):
        data = data.encode()
    if not path.exists() or path.read_bytes() != data:
        path.write_bytes(data)


def build(sha, slug):
    names = set(git("ls-tree", "--name-only", sha).decode().splitlines())
    archive = git("archive", "--format=tar", sha, "--",
                  *(p for p in FILES if p.split("/")[0] in names))
    with tarfile.open(fileobj=io.BytesIO(archive)) as tar:
        files = {m.name: tar.extractfile(m).read() for m in tar if m.isfile()}
    html = files.pop("index.html").decode("utf-8-sig")
    html = re.sub(r'<link rel="(?:canonical|manifest)"[^>]*>', "", html)
    html = html.replace("<head>", '<head>\n<meta name="robots" content="noindex">')
    html = html.replace("<title>", f"<title>{slug} · ")
    paths = {}
    for name in sorted(files, key=lambda f: f in ("app.js", "design.js")):
        data = files[name]
        if name in ("app.js", "design.js"):
            js = data.decode()
            # Limit startup repairs to the affected historical snapshots.
            if slug in ("v15", "v16"):
                js = js.replace("slot.playIc.innerHTML =", "if (slot.playIc) slot.playIc.innerHTML =")
            if slug == "v19":
                js = js.replace("$('#gridTitle').textContent =", "if ($('#gridTitle')) $('#gridTitle').textContent =")
            if sha.startswith("7ebb62b") and name == "design.js":
                js = js.replace("const brand = q('#brandHome');",
                                "const move = (n,p,b=null) => {if(n && p) p.insertBefore(n,b)};\n"
                                "  const stage = q('#stage');\n  const brand = q('#brandHome');", 1)
            js = re.sub(r"^.*navigator\.serviceWorker\.register.*$", "", js, flags=re.M)
            js = re.sub(r"localStorage\.(getItem|setItem|removeItem)\(",
                        r"localStorage.\1('tv-preview:' + location.pathname + ':' + ", js)
            for key in ("channels.json", "radios.json", "epg-worker.js"):
                if key in paths:
                    js = js.replace("'" + key + "'", "'" + paths[key] + "'")
            data = js.encode()
        dest = hashlib.sha256(data).hexdigest()[:16] + "-" + Path(name).name
        save(ASSETS / dest, data)
        paths[name] = "../assets/" + dest
        html = html.replace('="' + name, '="' + paths[name])
    save(OUT / slug / "index.html", html)


items = []
for row in git("log", "--no-merges", "--format=%H|%as|%s", "origin/main").decode().splitlines():
    sha, date, subject = row.split("|", 2)
    match = re.match(r"^(v\d+(?:\.\d+)*):\s*(.*)", subject)
    if match:
        slug, title = match.groups()
    elif sha[:7] in SPECIAL:
        slug, title = SPECIAL[sha[:7]]
    else:
        continue
    if any(i["slug"] == slug for i in items):
        raise ValueError("Duplicate version " + slug)
    items.append(dict(slug=slug, sha=sha, date=date, title=title, group="main"))

for slug, title in [("backup-v12-ours", "v1.2.0 · Yedek"),
                    ("mobile-player-controls", "Mobil kontroller")]:
    sha, date = git("log", "-1", "--format=%H|%as", "origin/" + slug).decode().strip().split("|")
    items.append(dict(slug=slug, sha=sha, date=date, title=title, group="branch"))

for item in items:
    build(item["sha"], item["slug"])
save(OUT / "versions.js", "const versions = " + json.dumps(items, ensure_ascii=False, indent=2) + ";\n")
save(OUT / "pre-v2/index.html", '<meta http-equiv="refresh" content="0;url=../v23/">')
print(f"{len(items)} previews")

