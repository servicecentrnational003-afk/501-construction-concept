"""Cuts the taken-apart house into its layers. Input: src/apart-4k.png, src/whole-4k.png, src/empty.png (all share one landscape).
Output: src/cut/N.png (RGBA, 4000 x 2250) and src/cut/land.png, src/cut/pit.png."""
import cv2, numpy as np, os
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src')); os.makedirs('cut', exist_ok=True)
a = cv2.imread('apart-4k.png').astype(np.float32); w = cv2.imread('whole-4k.png').astype(np.float32)
H, W = a.shape[:2]
land = cv2.resize(cv2.imread('empty.png'), (W, H), interpolation=cv2.INTER_LANCZOS4)
# the landscape of the pair may sit a hair off the original plate: line it up on the parts without a house
g = [cv2.cvtColor(np.clip(i, 0, 255).astype(np.uint8), cv2.COLOR_BGR2GRAY)[::2, ::2] for i in (w, land.astype(np.float32))]
m = np.zeros_like(g[0]); m[:, :540] = 255; m[:, 1460:] = 255
_, M = cv2.findTransformECC(g[0], g[1], np.eye(2, 3, dtype=np.float32), cv2.MOTION_AFFINE, (3, 80, 1e-6), m, 5); M[:, 2] *= 2
land = cv2.warpAffine(land, M, (W, H), flags=cv2.INTER_LANCZOS4 | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REFLECT).astype(np.float32)
out = np.r_[0:1080, 2920:W]; print('land differs outside the house by', np.abs(land[:, out] - w[:, out]).mean().round(2))
# outside the house take the pair itself, so nothing jumps; behind it the clean plate, with a soft seam
f = np.zeros((H, W), np.float32); f[820:2140, 1370:2650] = 1; f = cv2.GaussianBlur(f, (0, 0), 25)[..., None]
glow = np.zeros((H, W), np.float32); glow[1960:2140, 1040:2960] = 1; glow = cv2.GaussianBlur(glow, (0, 0), 40)[..., None]
f = np.maximum(f, glow); clean = w * (1 - f) + land * f
cv2.imwrite('cut/land.png', np.clip(clean, 0, 255).astype(np.uint8)); np.save('cut/clean.npy', clean)
print('ok')

# ---- layers: rows each one lives in, and how its edge is found
from collections import OrderedDict
d = np.abs(a - clean).max(2)
soft = lambda lo, hi: np.clip((d - lo) / (hi - lo), 0, 1)
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
def poly(pts):
    k = 4; x0, y0 = np.min(pts, 0).astype(int) - 4; x1, y1 = np.max(pts, 0).astype(int) + 4
    t = np.zeros(((y1 - y0) * k, (x1 - x0) * k), np.uint8); cv2.fillPoly(t, [np.round((np.array(pts, float) - [x0, y0]) * k).astype(np.int32)], 255)
    r = np.zeros((H, W), np.float32); r[y0:y1, x0:x1] = cv2.resize(t, (x1 - x0, y1 - y0), interpolation=cv2.INTER_AREA) / 255.; return r
def keep(alpha, least=4000):
    """drop loose flakes and chips"""
    n, lab, st, _ = cv2.connectedComponentsWithStats((alpha > .3).astype(np.uint8), connectivity=8)
    big = np.isin(lab, [i for i in range(1, n) if st[i, 4] > least]).astype(np.uint8); return alpha * cv2.dilate(big, np.ones((5, 5), np.uint8))
def fill(alpha):
    """close pin holes, not real openings"""
    n, lab, st, _ = cv2.connectedComponentsWithStats((alpha < .7).astype(np.uint8), connectivity=4)
    small = np.isin(lab, [i for i in range(1, n) if st[i, 4] < 1500]); return np.where(small, 1, alpha)
# lines between the three roof layers run parallel to the roof: distance below the ridge line
ridge = np.where(xx < 1953, 52 + (1953 - xx) * (428 - 52) / (1953 - 1412), 52 + (xx - 1953) * (345 - 52) / (2616 - 1953)); below = yy - ridge
sky = soft(14, 60); top = yy < 612
L = OrderedDict()                                   # name -> (alpha, picture, shift down in px when the house is shut)
L['roof'] = (fill(keep(sky * top * ((below > -30) & (below < 66)))), a, 810)
L['wool'] = (fill(keep(sky * top * ((below >= 66) & (below < 159)))), a, 772)
L['truss'] = (keep(sky * top * (below >= 159)), a, 700)
WALL = [(1953, 634), (2542, 883), (2542, 1465), (2520, 1476), (1490, 1476), (1458, 1465), (1458, 968)]
L['wall'] = (poly(WALL), a, 290)
fr = soft(16, 60) * ((yy > 1500) & (yy < 1706) & (xx > 1450) & (xx < 2550))
fr = cv2.morphologyEx(cv2.GaussianBlur(fr, (0, 0), .8), cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8))
L['frame'] = (np.clip(keep(fr, 1500) * 1.15, 0, 1), a, 30)
L['ground'] = (poly([(1463, 1728), (2538, 1728), (2538, 1962), (1463, 1962)]), a, 26)
L['deck'] = (fill(keep(soft(14, 50) * ((yy > 1984) & (yy < 2064) & (xx > 1436) & (xx < 2564)))), a, -62)
bars = soft(16, 60) * ((yy > 2074) & (yy < 2112) & (xx > 1470) & (xx < 2530))
L['slab'] = (np.maximum(poly([(1456, 2117), (1498, 2101), (2502, 2101), (2543, 2117), (2543, 2158), (1456, 2158)]), cv2.morphologyEx(bars, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))), a, -98)
# the shut house: its roof with the soffit, its wall in full light, the concrete under it, the light on the snow
dw = np.abs(w - clean).max(2); shutwall = poly([(x, y + 290) for x, y in WALL])
lid = np.clip((dw - 14) / 46, 0, 1) * (yy > 830) * (yy < 1330) * (xx > 1390) * (xx < 2640)
L['shut-roof'] = (fill(keep(lid)) * (1 - cv2.erode(shutwall, np.ones((5, 5), np.uint8))), w, 0)
L['shut-wall'] = (shutwall, w, 0)
L['plinth'] = (poly([(1457, 1986), (2541, 1986), (2541, 2056), (1457, 2056)]), w, 0)
body = cv2.GaussianBlur(cv2.dilate(poly([(1457, 1950), (2541, 1950), (2541, 2056), (1457, 2056)]), np.ones((9, 9), np.uint8)), (0, 0), 3)[..., None]
box = np.zeros((H, W), np.float32); box[2000:2130, 1120:2880] = 1; L['glow'] = (cv2.GaussianBlur(box, (0, 0), 28), w * (1 - body) + clean * body, 0)
pit = a.copy(); pit[2146:2162, 1440:2560] = a[2162:2178, 1440:2560][::-1]
up = np.clip((2147 - yy) / 6, 0, 1)[..., None] * cv2.GaussianBlur(((xx > 1440) & (xx < 2560)).astype(np.float32), (0, 0), 6)[..., None]
pit = pit * (1 - up) + clean * up
box = np.zeros((H, W), np.float32); box[2090:2330, 1190:2810] = 1; big = cv2.copyMakeBorder(box, 0, 200, 0, 0, cv2.BORDER_REPLICATE); L['pit'] = (cv2.GaussianBlur(big, (0, 0), 14)[:H], pit, 0)

import json
from PIL import Image
info = {}
for tier, width in (('h', 2560), ('l', 1600)):
    k = width / W; os.makedirs(f'../img/cut/{tier}', exist_ok=True)
    Image.fromarray(np.clip(clean, 0, 255).astype(np.uint8)[..., ::-1]).resize((width, round(H * k)), Image.LANCZOS).save(f'../img/cut/{tier}/land.webp', quality=88, method=6)
    for n, (al, im, sh) in L.items():
        ys, xs = np.where(al > .01); x0, x1 = xs.min() // 25 * 25, min(W, -(-(xs.max() + 1) // 25) * 25); y0, y1 = ys.min() // 25 * 25, min(H, -(-(ys.max() + 1) // 25) * 25)
        al8 = al[y0:y1, x0:x1]; col = im[y0:y1, x0:x1]
        size = (round((x1 - x0) * k), round((y1 - y0) * k))
        pm = cv2.resize(np.dstack([col * al8[..., None], al8 * 255]), size, interpolation=cv2.INTER_AREA)
        al2 = pm[..., 3:]; rgb = np.where(al2 > 1, pm[..., :3] * 255 / np.maximum(al2, 1), 0)
        Image.fromarray(np.clip(np.dstack([rgb[..., ::-1], al2]), 0, 255).round().astype(np.uint8), 'RGBA').save(f'../img/cut/{tier}/{n}.webp', quality=90, method=6, alpha_quality=95)
        info[n] = [int(x0), int(y0), int(x1 - x0), int(y1 - y0), sh]
print(json.dumps(info))
# proof: put everything back together and compare with the two photos
def put(base, n, dy=0):
    al, im, _ = L[n]; al = al[..., None]; M = np.float32([[1, 0, 0], [0, 1, dy]])
    if dy: al, im = cv2.warpAffine(al, M, (W, H))[..., None], cv2.warpAffine(im, M, (W, H))
    return base * (1 - al) + im * al
r = clean
for n in ('pit', 'slab', 'deck', 'frame', 'truss', 'wool', 'roof', 'ground', 'wall'): r = put(r, n)
s = put(clean, 'glow')
for n, dy in (('plinth', 0), ('ground', 26), ('shut-wall', 0), ('shut-roof', 0)): s = put(s, n, dy)
for n, p, q in (('apart', r, a), ('shut', s, w)):
    e = np.abs(p - q).mean(2); print(n, 'mean difference', e.mean().round(3), 'over 25:', (e > 25).mean().round(5)); cv2.imwrite(f'cut/proof-{n}.jpg', cv2.resize(np.hstack([p[:, 1000:3000], np.repeat(np.clip(e * 4, 0, 255)[:, 1000:3000, None], 3, 2)]), (1600, 900), interpolation=cv2.INTER_AREA))
