"""Render the Delta Browser icon set from the SVG sources.

Usage: python render_icons.py [--preview <png path>] [--edge <msedge.exe>]

Rendering uses headless Microsoft Edge (Chromium's own Skia renderer) with a
throwaway profile: every icon is laid out at its exact pixel size on one
transparent page, screenshotted once, and cropped. Writes png/full-<N>.png,
png/mono-<N>.png and delta-browser.ico next to this script.
Sizes up to 16 use the tiny SVG, 20-32 the pixel-grid small SVG, larger ones
the full SVG.
"""
import argparse
import io
import os
import pathlib
import shutil
import struct
import subprocess
import tempfile

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
SIZES = [16, 20, 24, 32, 40, 48, 64, 96, 128, 150, 192, 256, 512, 1024]
ICO_SIZES = [16, 20, 24, 32, 40, 48, 64, 96, 128, 256]
EDGE_CANDIDATES = [
    r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
    r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
]


def full_source(size):
    if size <= 16:
        return "delta-browser-tiny.svg"
    if size <= 32:
        return "delta-browser-small.svg"
    return "delta-browser.svg"


def layout():
    """(key, svg, size, x, y) for every icon, packed left to right in two bands."""
    items, gap = [], 8
    for band, (prefix, pick) in enumerate([("full", full_source),
                                           ("mono", lambda s: "delta-browser-mono.svg")]):
        x, y0 = gap, gap + band * (1024 + 2 * gap)
        for s in sorted(SIZES, reverse=True):
            items.append(("%s-%d" % (prefix, s), pick(s), s, x, y0))
            x += s + gap
    width = max(i[3] + i[2] for i in items) + gap
    height = max(i[4] + i[2] for i in items) + gap
    return items, width, height


def render_all(edge):
    items, width, height = layout()
    work = tempfile.mkdtemp(prefix="delta-icons-")
    try:
        imgs = "".join(
            '<img src="%s" style="position:absolute;left:%dpx;top:%dpx;width:%dpx;height:%dpx">'
            % (pathlib.Path(HERE, svg).as_uri(), x, y, s, s)
            for _, svg, s, x, y in items)
        page = os.path.join(work, "sheet.html")
        with open(page, "w", encoding="utf-8") as f:
            f.write("<!doctype html><html><head><style>html,body{margin:0;background:transparent}"
                    "</style></head><body>%s</body></html>" % imgs)
        shot = os.path.join(work, "sheet.png")
        subprocess.run([
            edge, "--headless=new", "--disable-gpu", "--hide-scrollbars",
            "--force-device-scale-factor=1", "--default-background-color=00000000",
            "--user-data-dir=" + os.path.join(work, "profile"), "--no-first-run",
            "--window-size=%d,%d" % (width, height), "--screenshot=" + shot,
            pathlib.Path(page).as_uri(),
        ], check=True, timeout=120, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        sheet = Image.open(shot).convert("RGBA")
        if sheet.size != (width, height):
            raise SystemExit("screenshot is %s, expected %s" % (sheet.size, (width, height)))
        return {key: sheet.crop((x, y, x + s, y + s)) for key, _, s, x, y in items}
    finally:
        shutil.rmtree(work, ignore_errors=True)


def write_ico(path, images):
    """ICO with one PNG-compressed frame per size (Windows Vista and later)."""
    blobs = []
    for img in images:
        buf = io.BytesIO()
        img.save(buf, "PNG", optimize=True)
        blobs.append((img.size[0], buf.getvalue()))
    header = struct.pack("<HHH", 0, 1, len(blobs))
    offset = 6 + 16 * len(blobs)
    entries, data = b"", b""
    for size, blob in blobs:
        dim = 0 if size >= 256 else size
        entries += struct.pack("<BBBBHHII", dim, dim, 0, 0, 1, 32, len(blob), offset)
        offset += len(blob)
        data += blob
    with open(path, "wb") as f:
        f.write(header + entries + data)


def preview(path, out):
    """Contact sheet: sizes up to 256 on dark and light, 8x zooms of 16/24/32, the 512, mono row."""
    pad = 24
    small = [s for s in SIZES if s <= 256]
    width = sum(small) + pad * (len(small) + 1)
    sheet = Image.new("RGBA", (max(width, 1500), 1560), (255, 255, 255, 255))
    for row, bg in enumerate([(32, 32, 36, 255), (243, 243, 243, 255)]):
        sheet.paste(Image.new("RGBA", (sheet.width, 300), bg), (0, row * 300))
        x = pad
        for s in small:
            sheet.alpha_composite(out["full-%d" % s], (x, row * 300 + (300 - s) // 2))
            x += s + pad
    x = pad
    for s in (16, 24, 32):
        sheet.alpha_composite(out["full-%d" % s].resize((s * 8, s * 8), Image.NEAREST), (x, 640))
        x += s * 8 + pad
    sheet.alpha_composite(out["full-512"], (x, 640))
    band = Image.new("RGBA", (sheet.width, 260), (40, 90, 160, 255))
    sheet.paste(band, (0, 1290))
    x = pad
    for s in small:
        sheet.alpha_composite(out["mono-%d" % s], (x, 1290 + (260 - s) // 2))
        x += s + pad
    sheet.convert("RGB").save(path)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--preview")
    ap.add_argument("--edge", default=next((p for p in EDGE_CANDIDATES if os.path.exists(p)), None))
    args = ap.parse_args()
    if not args.edge:
        raise SystemExit("Microsoft Edge not found; pass --edge")
    out = render_all(args.edge)
    os.makedirs(os.path.join(HERE, "png"), exist_ok=True)
    for key, img in out.items():
        img.save(os.path.join(HERE, "png", key + ".png"), optimize=True)
    write_ico(os.path.join(HERE, "delta-browser.ico"), [out["full-%d" % s] for s in ICO_SIZES])
    if args.preview:
        preview(args.preview, out)
    print("rendered %d images + ico" % len(out))


if __name__ == "__main__":
    main()
