"""Build a self-contained campus viewer from the local web assets (Python 3.9+)."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
from base64 import b64encode
import re
import json

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / "docs"
OUT = ROOT / "build"


def encode(path):
    return b64encode(path.read_bytes()).decode("ascii")


def inline_script(match):
    name = match.group(1)
    script = (SITE / name).read_text(encoding="utf-8")
    if name == "scene.js":
        data = {p.name: encode(p) for p in sorted(SITE.glob("*.bin"))}
        start = script.index(" const revision=", script.index("async function uncompress(file)"))
        end = script.index(" const stream=", start)
        script = (
            "const offlineFiles=" + json.dumps(data) + ";\n" + script[:start]
            + " const response=new Response(Uint8Array.from(atob(offlineFiles[file]),c=>c.charCodeAt(0)));\n"
            + script[end:]
        )
    if name == "gallery.js":
        data = {p.stem[:-3]: encode(p) for p in sorted(SITE.glob("*-4k.webp"))}
        script, count = re.subn(
            r"'\./'\+file\+'-4k\.webp(?:\?v=[^']+)?'",
            "(offlineURLs[file]??=URL.createObjectURL(new Blob([Uint8Array.from("
            "atob(stillFiles[file]),v=>v.charCodeAt(0))],{type:'image/webp'})))",
            script,
        )
        if count != 1:
            raise ValueError("Unexpected gallery URL")
        script = "const offlineURLs={};\nconst stillFiles=" + json.dumps(data) + ";\n" + script
    return "<script>" + script.replace("</script", r"<\/script") + "</script>"


def main():
    html = (SITE / "index.html").read_text(encoding="utf-8")
    # Keep the Three.js license with the HTML even when shared without the ZIP.
    license_text = (SITE / "Three-LICENSE.txt").read_text(encoding="utf-8")
    html = html.replace("</head>", "<!--\n" + license_text + "\n-->\n</head>", 1)
    html = re.sub(r"\?v=[A-Za-z0-9_-]+", "", html)
    html = html.replace('<link rel="preload" as="image" href="./cover.jpg">', "")
    html = html.replace('<link rel="stylesheet" href="./play.css">',
                        "<style>" + (SITE / "play.css").read_text(encoding="utf-8") + "</style>")
    html = re.sub(r'<script defer src="\./([^"]+)"></script>', inline_script, html)
    for name, mime in [("classroom.jpg", "image/jpeg"), ("cover.jpg", "image/jpeg"), ("icon.svg", "image/svg+xml")]:
        html = html.replace("./" + name, "data:" + mime + ";base64," + encode(SITE / name))
    if any(token in html for token in ['src="./', 'href="./', "await fetch(", "url(./"]):
        raise ValueError("Unresolved local resource in offline viewer")
    OUT.mkdir(exist_ok=True)
    (OUT / "index.html").write_text(html, encoding="utf-8")
    with ZipFile(OUT / "senior3-campus-offline.zip", "w", ZIP_DEFLATED) as z:
        z.write(OUT / "index.html", "index.html")
        z.write(SITE / "Three-LICENSE.txt", "Three-LICENSE.txt")
    print("Created build/index.html and build/senior3-campus-offline.zip")


if __name__ == "__main__":
    main()
