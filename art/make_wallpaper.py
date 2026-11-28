"""Procedural 3D-style wallpaper for Smog Shield: midnight atmosphere, glass waves, light shafts, leaves, clean-air dust."""
import math, sys
import numpy as np, cv2
from PIL import Image

W, H = 3840, 2160
rng = np.random.default_rng(11)
f32 = np.float32

def blur(a, s):
    return cv2.GaussianBlur(a, (0, 0), s) if s > 0.05 else a

def smooth(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)

def noise(scale):
    small = rng.random((H // scale + 3, W // scale + 3)).astype(f32)
    return cv2.resize(small, (W, H), interpolation=cv2.INTER_CUBIC)

def fbm(scales=(720, 360, 180, 90), weights=(.5, .3, .15, .05)):
    out = sum(w * noise(s) for s, w in zip(scales, weights))
    return (out - out.min()) / (out.max() - out.min())

yy, xx = np.mgrid[0:H, 0:W].astype(f32)
nx, ny = (xx / W - .5) * 2, (yy / H - .5) * 2
edge = np.clip((np.sqrt(nx ** 2 + (ny / .9) ** 2) - .35) / .75, 0, 1).astype(f32)   # 0 in the middle, 1 at the corners
edge_s = smooth(0, 1, edge)
col = lambda r, g, b: np.array([r, g, b], f32) / 255

# ---------- 1. atmosphere ----------
c_mid, c_edge = col(6, 10, 32), col(13, 12, 50)
canvas = c_mid + (c_edge - c_mid) * edge_s[..., None]
def glow(cx, cy, rad, color, strength):
    d = np.sqrt((xx - cx * W) ** 2 + (yy - cy * H) ** 2) / (rad * W)
    return (np.exp(-d ** 2 * 2.2) * strength)[..., None] * color
canvas += glow(.04, 1.02, .50, col(20, 150, 170), .30)    # teal pool, bottom-left
canvas += glow(.98, -.04, .46, col(70, 90, 225), .34)     # violet-blue, top-right
canvas += glow(.02, .02, .34, col(30, 85, 190), .22)      # blue, top-left
canvas += glow(1.0, 1.0, .38, col(70, 45, 150), .20)      # violet, bottom-right
canvas *= (.66 + .34 * smooth(0, 1.0, edge))[..., None]    # keeps the centre calm and deep

# soft atmospheric clouds, strongest toward the edges
cl = smooth(.42, .85, fbm((900, 450, 225, 110), (.45, .3, .17, .08)))
tint = noise(1100)[..., None]
cloud_rgb = col(70, 80, 190) * (1 - tint) + col(50, 150, 175) * tint
canvas += (cl * smooth(.45, .95, edge) * .24)[..., None] * cloud_rgb

# ---------- 2. volumetric light shafts ----------
def shafts(ox, oy, ang0, ang1, n, tint, strength, seed):
    r = np.random.default_rng(seed)
    ang = np.arctan2(yy - oy * H, xx - ox * W)
    dist = np.sqrt((xx - ox * W) ** 2 + (yy - oy * H) ** 2)
    layer = np.zeros((H, W), f32)
    for _ in range(n):
        a = r.uniform(ang0, ang1); wd = r.uniform(.018, .06); inten = r.uniform(.35, 1)
        layer += inten * np.exp(-((ang - a) / wd) ** 2)
    layer *= np.exp(-dist / (1.15 * W))
    layer = blur(layer, 30)
    layer *= (.45 + .8 * fbm((600, 300, 150), (.5, .35, .15)))          # broken up by clouds
    layer *= smooth(.12, .8, edge)
    return layer[..., None] * tint * strength
canvas += shafts(.95, -.10, math.radians(105), math.radians(165), 9, col(150, 210, 255), .85, 3)
canvas += shafts(.02, -.14, math.radians(20), math.radians(75), 6, col(140, 140, 255), .34, 5)
canvas += shafts(-.04, 1.12, math.radians(-75), math.radians(-30), 4, col(80, 220, 210), .22, 8)

# ---------- 3. glass waves ----------
def ribbon(y_frac, th_frac, c_top, c_bot, alpha0, sigma, phase, spec=1.0, fade=1.0, refr=1.0, bias=None):
    global canvas
    y1 = (y_frac * H).astype(f32); th = np.maximum(th_frac * H, 4).astype(f32)
    t = (yy - y1[None, :]) / th[None, :]
    dist_top, dist_bot = t * th[None, :], (1 - t) * th[None, :]
    m = np.clip(dist_top / 2, 0, 1) * np.clip(dist_bot / 2, 0, 1)
    if m.max() <= 0:
        return
    wx = (.30 + .70 * smooth(.25, .9, np.abs(u)))[None, :]                   # strongest toward the corners, faint in the middle
    m = m * wx
    if bias is not None:
        m = m * bias[None, :]
    # refraction: the scene behind the glass is bent and slightly magnified
    inner = np.clip(t, 0, 1)
    shift = (-(2 * inner - 1) * th[None, :] * .55 * refr * (m > 0)).astype(f32)
    bent = cv2.remap(canvas, xx + 0 * shift, np.clip(yy + shift, 0, H - 1).astype(f32), cv2.INTER_LINEAR)
    canvas = canvas * (1 - m[..., None] * .9) + bent * (m[..., None] * .9)
    g = inner
    x = xx / W
    mod = .72 + .28 * np.sin(2 * math.pi * (1.6 * x) + phase)
    base = c_top * (1 - g[..., None] ** .9) + c_bot * (g[..., None] ** .9)
    a = m * (alpha0 * (.55 + .45 * (1 - g))) * fade
    rim = np.exp(-(dist_top / 3.4) ** 2) * (.4 + .6 * mod)
    streak = np.exp(-((t - .27) / .05) ** 2) * (.3 + .7 * np.maximum(0, np.sin(2 * math.pi * (2.0 * x) + phase * 1.7))) * spec
    inner_l = np.exp(-((t - .64) / .035) ** 2) * (.2 + .5 * np.maximum(0, np.sin(2 * math.pi * (3.0 * x) + phase * .6))) * .55
    fres = np.exp(-(dist_bot / 9) ** 2) * .5
    shadow = np.exp(-(np.clip(-dist_bot, 0, None) / 70) ** 2) * (t > 1) * .35 * wx * (bias[None, :] if bias is not None else 1)
    hi = (rim + streak * .75 + inner_l + fres * .6)[..., None] * (col(190, 245, 255) * .7 + c_top * .5) * m[..., None] * fade
    prem = base * a[..., None]
    A, P, Hh = blur(a.astype(f32), sigma), blur(prem.astype(f32), sigma), blur(hi.astype(f32), sigma * .6 + .6)
    sh = blur(shadow.astype(f32), sigma + 14) * fade
    canvas = canvas * (1 - sh[..., None] * .55) * (1 - A[..., None]) + P + Hh * .85

x = np.arange(W, dtype=f32) / W
u = 2 * x - 1
asym = 1 + .16 * u
bias_b = (.30 + .70 * smooth(-.85, .35, -u)).astype(f32)    # bottom waves favour the left
bias_t = (.30 + .70 * smooth(-.35, .85, u)).astype(f32)     # top waves favour the right
cwt = .30 + .70 * smooth(.15, .9, np.abs(u))             # ribbons are thin in the middle and full-bodied at the corners
def bottom(k, th0=.085, dth=.026):
    yf = 1.0 - .046 * k - (.47 - .03 * k) * np.abs(u) ** 2.0 * asym + .017 * np.sin(2 * math.pi * (1.15 * x + .21 * k) + k) + .010 * np.sin(2 * math.pi * 2.9 * x + 2 * k)
    thf = (th0 + dth * k + .02 * np.sin(2 * math.pi * (.8 * x + k * .3))) * cwt
    return yf, thf
def top(k, th0=.075, dth=.022):
    yf = -.02 + .040 * k + (.43 - .03 * k) * np.abs(u) ** 2.0 * (1 + .22 * u) + .015 * np.sin(2 * math.pi * (1.05 * x + .27 * k) + 2 * k) + .009 * np.sin(2 * math.pi * 3.5 * x + k)
    thf = (th0 + dth * k + .018 * np.sin(2 * math.pi * (.9 * x + k * .4))) * cwt
    return yf, thf
# big soft glass bodies far behind for volume
yf, thf = bottom(1, .24, 0); ribbon(yf - .02, thf, col(40, 170, 190), col(25, 35, 120), .20, 26, .4, spec=.4, fade=1, refr=.6, bias=bias_b)
yf, thf = top(1, .26, 0);    ribbon(yf - .01, thf, col(110, 120, 255), col(25, 35, 120), .20, 28, 1.7, spec=.4, fade=1, refr=.6, bias=bias_t)
# far to near: blurred and dim in the back, crisp in front
for k in range(3, -1, -1):
    yf, thf = bottom(k)
    ribbon(yf, thf, col(70, 215, 215) * (1 - .08 * k), col(30, 45, 150), .46 - .05 * k, .9 + 3.0 * k, k * 1.3, fade=1 - .08 * k, bias=bias_b)
for k in range(3, -1, -1):
    yf, thf = top(k)
    ribbon(yf, thf, col(150, 160, 255) * (1 - .06 * k), col(28, 42, 135), .42 - .05 * k, .8 + 3.2 * k, k * 1.1 + 2.0, fade=1 - .09 * k, bias=bias_t)

# ---------- 4. leaves ----------
def make_leaf(L=900, Wd=400, bend=.35, seed=0, mul=(1, 1, 1)):
    r = np.random.default_rng(seed)
    ss = 2
    ys, xs = np.mgrid[0:Wd * ss, 0:L * ss].astype(f32)
    xs /= ss; ys = ys / ss - Wd / 2
    u_ = xs / L
    hw = (Wd / 2) * np.maximum(np.sin(np.pi * np.clip(u_, 0, 1) ** .82), 0) ** .85 * (1 - .12 * u_)
    yc = bend * L * .10 * u_ ** 2
    v = (ys - yc) / np.maximum(hw, 1e-3)
    inside = np.clip((1 - np.abs(v)) * hw / 1.2, 0, 1) * (u_ <= 1)
    a_ = np.clip(np.abs(v), 0, 1)
    dark, mid, lite = col(4, 30, 25), col(14, 88, 55), col(95, 172, 104)
    c = dark + (mid - dark) * (1 - a_[..., None]) ** .8
    rib = np.exp(-(v / .05) ** 2)
    veins = np.maximum(0, np.cos(2 * np.pi * (u_ * 13 - a_ * 1.9))) ** 14 * (1 - a_) ** .7 * .6
    c = c + (lite * .55)[None, None, :] * (rib * (1 - u_ * .4))[..., None] + (lite * .30) * veins[..., None]
    c = c + col(60, 100, 25) * (u_ ** 2 * .35 * (1 - a_))[..., None]                                  # backlit tip
    spec = np.exp(-((v - .38) / .16) ** 2) * (.25 + .75 * np.sin(np.pi * np.clip(u_, 0, 1))) * .34
    c = c + col(150, 235, 215) * spec[..., None]
    rim = np.exp(-((1 - a_) * hw / 3) ** 2) * (v < 0) * .3
    c = c + col(90, 200, 255) * rim[..., None]                                                         # cool rim light
    img = np.dstack([np.clip(c * np.array(mul, f32), 0, 1), inside])
    img = cv2.resize(img, (L, Wd), interpolation=cv2.INTER_AREA)
    return img

def place(img, cx, cy, angle, scale, sigma, strength=1.0):
    global canvas
    h0, w0 = img.shape[:2]
    M = cv2.getRotationMatrix2D((w0 / 2, h0 / 2), angle, scale)
    cosv, sinv = abs(M[0, 0]), abs(M[0, 1])
    nw, nh = int(h0 * sinv + w0 * cosv) + 8, int(h0 * cosv + w0 * sinv) + 8
    M[0, 2] += nw / 2 - w0 / 2; M[1, 2] += nh / 2 - h0 / 2
    rot = cv2.warpAffine(img, M, (nw, nh), flags=cv2.INTER_CUBIC, borderValue=(0, 0, 0, 0))
    pad = int(sigma * 3) + 2
    rot = cv2.copyMakeBorder(rot, pad, pad, pad, pad, cv2.BORDER_CONSTANT, value=(0, 0, 0, 0))
    prem = rot[..., :3] * rot[..., 3:4]
    prem, al = blur(prem, sigma), blur(np.ascontiguousarray(rot[..., 3]), sigma)
    x0, y0 = int(cx - rot.shape[1] / 2), int(cy - rot.shape[0] / 2)
    sx0, sy0 = max(0, -x0), max(0, -y0)
    ex, ey = min(W, x0 + rot.shape[1]), min(H, y0 + rot.shape[0])
    if ex <= x0 + sx0 or ey <= y0 + sy0:
        return
    a = al[sy0:ey - y0, sx0:ex - x0, None] * strength
    p = prem[sy0:ey - y0, sx0:ex - x0] * strength
    reg = canvas[y0 + sy0:ey, x0 + sx0:ex]
    # leaves are slightly lit by the scene: tint the colour toward the surrounding light
    canvas[y0 + sy0:ey, x0 + sx0:ex] = reg * (1 - a) + p * 1.0

leaf = [make_leaf(900, 420, .3, 1, (1, 1, 1.05)), make_leaf(760, 340, -.35, 2, (1.25, 1.03, .75)), make_leaf(640, 300, .4, 3, (.8, 1, 1.2))]
# background depth: small, soft, dim
for (cx, cy, ang, sc, sg, st, i) in [(560, 820, 25, .40, 5, .75, 2), (3300, 1250, -150, .38, 6, .75, 0)]:
    place(leaf[i], cx, cy, ang, sc, sg, st)
# mid ground
for (cx, cy, ang, sc, sg, st, i) in [(440, 1560, 38, .58, 1.6, 1, 0), (3400, 520, -35, .50, 1.5, 1, 1), (1500, 2030, 12, .34, 2.6, .9, 2)]:
    place(leaf[i], cx, cy, ang, sc, sg, st)

# ---------- 5. clean-air dust and soft bokeh ----------
def sample_edge(n, power=1.2, min_edge=.45):
    pts = []
    while len(pts) < n:
        px, py = rng.uniform(0, W), rng.uniform(0, H)
        e = edge[int(py), int(px)]
        if e > min_edge and rng.random() < e ** power:
            pts.append((px, py))
    return pts
dust_small, dust_mid, bokeh = np.zeros((H, W), f32), np.zeros((H, W), f32), np.zeros((H, W), f32)
for px, py in sample_edge(105):
    cv2.circle(dust_small, (int(px), int(py)), int(rng.integers(1, 4)), float(rng.uniform(.3, 1)), -1, cv2.LINE_AA)
for px, py in sample_edge(20, 1.5):
    cv2.circle(dust_mid, (int(px), int(py)), int(rng.integers(5, 11)), float(rng.uniform(.35, .9)), -1, cv2.LINE_AA)
for px, py in sample_edge(5, 1.8, .6):
    r_ = int(rng.integers(34, 78)); v_ = float(rng.uniform(.07, .14))
    cv2.circle(bokeh, (int(px), int(py)), r_, v_, -1, cv2.LINE_AA)
    cv2.circle(bokeh, (int(px), int(py)), r_, v_ * 1.8, 3, cv2.LINE_AA)
dust = blur(dust_small, 1.4) * 1.5 + blur(dust_mid, 5) * 1.6 + blur(bokeh, 3.5)
dust_tint = col(170, 235, 255) * (1 - noise(900)[..., None]) + col(120, 255, 220) * noise(900)[..., None] * .6
canvas += dust[..., None] * dust_tint * .85

# ---------- 6. foreground leaves (large, out of focus) ----------
place(leaf[0], 170, 2000, 32, 1.30, 15, .92)
place(leaf[1], 3700, 150, -142, 1.20, 14, .92)

# ---------- 7. grade ----------
canvas *= (1 - .22 * edge ** 3)[..., None]                       # gentle vignette into the extreme corners
canvas = 1 - np.exp(-canvas * 1.40)                              # filmic roll-off keeps glows from clipping
canvas = np.nan_to_num(np.clip(canvas, 0, 1)) ** .96
grain = (rng.normal(0, .011, (H, W, 1))).astype(f32)
img = np.clip(canvas + grain, 0, 1)
out = (img * 255 + .5).astype(np.uint8)
Image.fromarray(out).save("smog-shield-wallpaper-3840x2160.png", compress_level=6)

lum = (0.2126 * img[..., 0] + 0.7152 * img[..., 1] + 0.0722 * img[..., 2])
cx0, cx1, cy0, cy1 = int(W * .175), int(W * .825), int(H * .175), int(H * .825)
print("centre 65%% mean luminance %.3f, max %.3f; overall mean %.3f" % (lum[cy0:cy1, cx0:cx1].mean(), lum[cy0:cy1, cx0:cx1].max(), lum.mean()))
