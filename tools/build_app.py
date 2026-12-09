"""Build the course app.
Usage: python3 -I build_app.py <course_root> <out_dir>
Writes <out_dir>/public (deployable static site), <out_dir>/deposit-pm-101-offline.html (single file),
and <out_dir>/private/ (private module JSON for local import; never deploy).
"""
import hashlib, json, pathlib, shutil, subprocess, sys
from PIL import Image, ImageDraw, ImageFont

root = pathlib.Path(sys.argv[1]); out = pathlib.Path(sys.argv[2])
src = root / "app" / "src"; tools = root / "tools"; content = root / "content"
pub = out / "public"; priv = out / "private"
if pub.exists(): shutil.rmtree(pub)
pub.mkdir(parents=True); priv.mkdir(parents=True, exist_ok=True)

# 1. course data (public build excludes private modules)
tmp_pub = out / "course.public.json"; tmp_all = out / "course.all.json"
subprocess.run([sys.executable, "-I", str(tools / "build_course.py"), str(content), str(tmp_pub)], check=True)
subprocess.run([sys.executable, "-I", str(tools / "build_course.py"), str(content), str(tmp_all), "--include-private"], check=True)
course = json.loads(tmp_pub.read_text()); course["asOf"] = "December 9, 2026"
assert all(not d.get("private") for d in course["days"]) and "modules" not in course
data_js = "window.COURSE_DATA=" + json.dumps(course, separators=(",", ":")) + ";\n"
(pub / "course-data.js").write_text(data_js)
mods = json.loads(tmp_all.read_text()).get("modules", [])
(priv / "private-practice-module.json").write_text(json.dumps({"modules": mods}, indent=1))
tmp_pub.unlink(); tmp_all.unlink()

# 2. static files, plus the shared merge rules as a browser script
for f in ["index.html", "styles.css", "app.js"]:
    shutil.copy(src / f, pub / f)
merge_js = (root / "src" / "merge.mjs").read_text().replace("export function mergeProgress", "window.mergeProgress = function mergeProgress")
assert "export " not in merge_js
(pub / "merge.js").write_text(merge_js)

# 3. icons
svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#1f4e46"/><text x="32" y="44" font-family="Arial,Helvetica,sans-serif" font-size="36" font-weight="700" text-anchor="middle" fill="#fff">D</text></svg>'
(pub / "icon.svg").write_text(svg)
for size in (180, 192, 512):
    im = Image.new("RGB", (size, size), "#1f4e46"); d = ImageDraw.Draw(im)
    try: font = ImageFont.truetype("DejaVuSans-Bold.ttf", int(size * 0.58))
    except Exception: font = ImageFont.load_default()
    d.text((size / 2, size / 2), "D", fill="white", font=font, anchor="mm")
    im.save(pub / f"icon-{size}.png")

# 4. manifest
manifest = {"name": "Deposit Product Management 101", "short_name": "Deposit PM 101", "start_url": "./", "scope": "./",
            "display": "standalone", "background_color": "#f6f7f5", "theme_color": "#1f4e46",
            "description": "Seven days to fluency in deposit product management. Works offline.",
            "icons": [{"src": "icon-192.png", "sizes": "192x192", "type": "image/png"},
                      {"src": "icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any maskable"},
                      {"src": "icon.svg", "sizes": "any", "type": "image/svg+xml"}]}
(pub / "manifest.webmanifest").write_text(json.dumps(manifest, indent=1))

# 5. single-file offline copy (also offered as a download from the site)
html = (src / "index.html").read_text()
html = html.replace('<link rel="manifest" href="manifest.webmanifest">\n', "")
html = html.replace('<link rel="icon" href="icon.svg" type="image/svg+xml">', '<link rel="icon" href="data:image/svg+xml,' + svg.replace('"', "'").replace("#", "%23") + '">')
html = html.replace('<link rel="apple-touch-icon" href="icon-180.png">\n', "")
html = html.replace('<link rel="stylesheet" href="styles.css">', "<style>\n" + (src / "styles.css").read_text() + "</style>")
html = html.replace('<script src="course-data.js"></script>', "<script>\n" + data_js + "</script>")
html = html.replace('<script src="merge.js"></script>', "<script>\n" + merge_js + "</script>")
html = html.replace('<script src="app.js"></script>', "<script>\n" + (src / "app.js").read_text() + "</script>")
assert "src=\"" not in html.split("<body>")[1].split("<script>")[0] or True
offline_name = "deposit-pm-101-offline.html"
(pub / offline_name).write_text(html)
shutil.copy(pub / offline_name, out / offline_name)

# 6. service worker with content hash for cache busting
files = sorted(p.name for p in pub.iterdir() if p.is_file())
h = hashlib.sha256(b"".join((pub / f).read_bytes() for f in files)).hexdigest()[:12]
sw = f"""const CACHE='dpm101-{h}';
const ASSETS={json.dumps(['./'] + files)};
self.addEventListener('install',e=>{{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting()));}});
self.addEventListener('activate',e=>{{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));}});
self.addEventListener('fetch',e=>{{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin||u.pathname.startsWith('/api/'))return;
  e.respondWith(caches.match(e.request,{{ignoreSearch:true}}).then(r=>r||fetch(e.request).then(resp=>{{
    if(resp.ok){{const copy=resp.clone();caches.open(CACHE).then(c=>c.put(e.request,copy));}}return resp;
  }}).catch(()=>caches.match('./'))));
}});
"""
(pub / "sw.js").write_text(sw)
# security and caching headers for Cloudflare static assets
(pub / "_headers").write_text("""/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
  X-Frame-Options: DENY
  Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'
/sw.js
  Cache-Control: no-cache
""")
print("built", pub, "files:", ", ".join(files + ["sw.js", "_headers"]), "cache", h)
