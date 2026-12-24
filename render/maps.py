# Packs the relief: normals folded into two channels (octahedral), roughness in the third. Also draws the asphalt and paving tiles.
# blender -b --factory-startup -P render/maps.py -- bakedir
import bpy, sys, numpy as np
D = sys.argv[sys.argv.index('--') + 1]
def save(name, a):
    h, w = a.shape[:2]; im = bpy.data.images.new(name, w, h, alpha=False); im.colorspace_settings.name = 'Non-Color'; px = np.ones((h, w, 4), 'f'); px[..., :3] = np.clip(a, 0, 1); im.pixels.foreach_set(px.ravel()); im.filepath_raw = f'{D}/{name}.png'; im.file_format = 'PNG'; im.save()
def octa(n):
    n = n / np.maximum(np.abs(n).sum(-1, keepdims=True), 1e-6); x, y, z = n[..., 0], n[..., 1], n[..., 2]; sx, sy = np.where(x >= 0, 1, -1), np.where(y >= 0, 1, -1)
    return np.stack([np.where(z >= 0, x, (1 - np.abs(y)) * sx), np.where(z >= 0, y, (1 - np.abs(x)) * sy)], -1) * .5 + .5
try:
    n = np.load(f'{D}/front-normal.npy').astype('f') * 2 - 1; r = np.load(f'{D}/front-roughness.npy').astype('f'); empty = np.abs(n).sum(-1) > 2.9; n[empty] = (0, -1, 0)
    n = np.stack([n[..., 0], n[..., 2], -n[..., 1]], -1); save('front-relief', np.concatenate([octa(n), r[..., :1]], -1))
except FileNotFoundError: pass
rng = np.random.default_rng(5); S = 1024
def noise(lo, hi, slope):
    """Noise that repeats without a seam, with detail between two sizes."""
    f = np.fft.fftfreq(S) * S; k = np.hypot(*np.meshgrid(f, f)); a = np.where((k >= lo) & (k <= hi), np.maximum(k, 1) ** -slope, 0); v = np.fft.ifft2(np.fft.fft2(rng.normal(size=(S, S))) * a).real; return (v - v.mean()) / v.std()
def relief(h, k): return np.stack([-(np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k, -(np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k], -1)
stones = np.maximum(noise(60, 200, .3), -.2); crack = np.exp(-(noise(2, 40, 1.2) / .035) ** 2); h = stones * .5 + noise(6, 60, .8) * .45 - crack * 1.2
g = relief(h, .55); save('asphalt', np.concatenate([g * .5 + .5, np.ones((S, S, 1))], -1))
y, x = np.mgrid[0:S, 0:S] / S * 3.6; row = np.floor(y / .6).astype(int); xs = x + (row % 2) * .45; dx = np.minimum(xs % .9, .9 - xs % .9); dy = np.minimum(y % .6, .6 - y % .6); d = np.minimum(dx, dy); joint = np.clip((d - .008) / .02, 0, 1); col = np.floor(xs / .9).astype(int) % 4
tone = rng.uniform(.55, 1, (6, 4))[row % 6, col]; tilt = rng.uniform(-1, 1, (6, 4, 2))[row % 6, col] * .06
h = joint * 3 + noise(20, 200, .7) * .35; g = relief(h, .5) + tilt; save('paving', np.concatenate([g * .5 + .5, (joint * tone * (.85 + .1 * np.clip(noise(3, 60, 1), -1, 1)))[..., None]], -1))
