# 이곰플래너 아이콘 (곰 얼굴) 만들기: python3 scripts/make-icons.py
from PIL import Image, ImageDraw
import os

OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'icons')

def bear(size, pad=0.0, bg=(243, 231, 166)):
    S = size * 4
    im = Image.new('RGB', (S, S), bg)
    d = ImageDraw.Draw(im)
    p = S * pad
    w = S - 2 * p
    def c(cx, cy, r, fill):
        d.ellipse([p + (cx - r) * w, p + (cy - r) * w, p + (cx + r) * w, p + (cy + r) * w], fill=fill)
    ink = (22, 22, 22)
    brown = (205, 174, 159)
    c(0.28, 0.30, 0.13, ink); c(0.72, 0.30, 0.13, ink)
    c(0.28, 0.30, 0.10, brown); c(0.72, 0.30, 0.10, brown)
    c(0.5, 0.56, 0.31, ink)
    c(0.5, 0.56, 0.285, brown)
    c(0.5, 0.66, 0.12, (246, 236, 226))
    c(0.40, 0.52, 0.03, ink); c(0.60, 0.52, 0.03, ink)
    c(0.5, 0.62, 0.035, ink)
    return im.resize((size, size), Image.LANCZOS)

for name, size, pad in [('icon-192.png', 192, 0.06), ('icon-512.png', 512, 0.06),
                        ('maskable-512.png', 512, 0.16), ('apple-touch-icon.png', 180, 0.08)]:
    bear(size, pad).save(os.path.join(OUT, name))
bear(48, 0.02).save(os.path.join(OUT, '..', 'favicon.ico'), sizes=[(48, 48)])
print('ok')
