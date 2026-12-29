"""Paints the raster (bitmap) artwork: a wooden table top and a watercolour-paper grain.
  python make_textures.py   needs: pip install numpy pillow"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter
OUT = Path(__file__).resolve().parent.parent / "assets/img"; OUT.mkdir(parents=True, exist_ok=True)
rng = np.random.default_rng(3)
def noise(w, h, cx, cy, octaves=4):
    out = np.zeros((h, w)); amp = 1
    for _ in range(octaves):
        g = Image.fromarray(rng.random((max(2, cy), max(2, cx))).astype(np.float32)).resize((w, h), Image.BICUBIC)
        out += amp * np.asarray(g); amp *= .5; cx *= 2; cy *= 2
    return (out - out.min()) / (out.max() - out.min())
# wooden table, 2560 x 1440 (2x the game stage, so it stays sharp on large screens)
W, H, n = 2560, 1440, 6
img = np.zeros((H, W, 3)); ph = H // n
for i in range(n):
    y = np.arange(ph)[:, None] / ph
    warp = noise(W, ph, 5, 2, 3)
    rings = .5 + .5 * np.sin((y * 7 + warp * 9 + rng.random() * 6) * 2 * np.pi)
    fibre = noise(W, ph, 14, 170, 2)
    v = .55 * rings * .5 + .45 * fibre + .25 * noise(W, ph, 6, 2, 2)
    c = np.array([236, 190, 135]) * (1 + rng.uniform(-.045, .045))
    d = np.array([197, 138, 84])
    plank = c * (1 - v[..., None] * .62) + d * (v[..., None] * .62)
    edge = np.clip(np.minimum(np.arange(ph), np.arange(ph)[::-1]) / 7, 0, 1)[:, None, None]
    img[i*ph:(i+1)*ph] = plank * (.62 + .38 * edge)
yy, xx = np.mgrid[0:H, 0:W]
vig = 1.06 - .26 * (((xx - W*.45)/W)**2 + ((yy - H*.45)/H)**2) * 2
Image.fromarray(np.clip(img * vig[..., None], 0, 255).astype(np.uint8)).save(OUT / "table-wood.webp", quality=82)
# seamless-ish paper grain used as a soft overlay on every painted background
g = rng.normal(0, 1, (512, 512)); f = np.fft.fftfreq(512)
r = np.hypot(*np.meshgrid(f, f)); spec = np.fft.fft2(g) * np.exp(-(r/.16)**2) + .6*np.fft.fft2(rng.normal(0,1,(512,512)))*np.exp(-(r/.02)**2)*4
g = np.real(np.fft.ifft2(spec)); g = (g - g.mean()) / g.std()
Image.fromarray(np.clip(236 + g * 9, 0, 255).astype(np.uint8)).save(OUT / "paper-grain.webp", quality=80)
for p in OUT.iterdir(): print(p.name, Image.open(p).size, p.stat().st_size // 1024, "KB")
