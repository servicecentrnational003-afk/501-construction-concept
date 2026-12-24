"""501 Construction Company: the mark as supplied, plus lettering drawn from the same parts (a circle, a straight line, one thin weight).
Writes logo/*.svg as filled outlines with true arcs, ready for print."""
import os
from math import cos, sin, atan2, degrees, radians, hypot, tan
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
# a stroke is a list of parts: ('L', x0, y0, x1, y1) or ('A', cx, cy, r, from, to) in degrees, y down
def L(*p): return [('L', *p[i], *p[i + 1]) for i in range(len(p) - 1)]
def A(cx, cy, r, a0, a1): return [('A', cx, cy, r, a0, a1)]
R, D, S = .02, .0, .11                               # room beside a round, a slanted, a straight side
G = {                                                # height 1: width, room left, room right, strokes
 'C': (.86, R, .0, [A(.5, .5, .5, -46, -314)]),
 'O': (1.0, R, R, [A(.5, .5, .5, 0, 360)]),
 'N': (.72, S, S, [L((0, 1), (0, 0)), L((0, -.06), (.72, 1.06)), L((.72, 1), (.72, 0))]),
 'S': (.55, .05, .05, [A(.28, .235, .235, -32, -270) + A(.28, .735, .265, -90, 152)]),
 'T': (.62, D, D, [L((0, 0), (.62, 0)), L((.31, 0), (.31, 1))]),
 'R': (.54, S, .02, [L((0, 1), (0, 0), (.26, 0)) + A(.26, .265, .265, -90, 90) + L((.26, .53), (0, .53)), L((.25, .53), (.54, 1))]),
 'U': (.68, S, S, [L((0, 0), (0, .66)) + A(.34, .66, .34, 180, 0) + L((.68, .66), (.68, 0))]),
 'I': (0, S, S, [L((0, 0), (0, 1))]),
 'M': (.86, S, S, [L((0, 1), (0, 0)), L((0, -.06), (.43, .7), (.86, -.06)), L((.86, 0), (.86, 1))]),
 'P': (.53, S, .03, [L((0, 1), (0, 0), (.26, 0)) + A(.26, .275, .275, -90, 90) + L((.26, .55), (0, .55))]),
 'A': (.8, D, D, [L((0, 1), (.4, 0)), L((.4, 0), (.8, 1)), L((.128, .68), (.672, .68))]),
 'Y': (.72, D, D, [L((0, 0), (.36, .52), (.72, 0)), L((.36, .5), (.36, 1))]),
}
n = lambda v: f'{v:.3f}'.rstrip('0').rstrip('.') if '.' in f'{v:.3f}' else f'{v}'
def turn(p):                                         # all outlines run the same way round, so overlaps stay solid
    return p if sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(p, p[1:] + p[:1])) > 0 else p[::-1]
def cut(p, box):                                     # clip a polygon to x0, y0, x1, y1
    for ax, lim, side in ((0, box[0], 1), (1, box[1], 1), (0, box[2], -1), (1, box[3], -1)):
        out = []
        for a, b in zip(p, p[1:] + p[:1]):
            ia, ib = (a[ax] - lim) * side >= -1e-9, (b[ax] - lim) * side >= -1e-9
            if ia: out.append(a)
            if ia != ib: t = (lim - a[ax]) / (b[ax] - a[ax]); out.append((a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])))
        p = out
    return p
def poly(p): return 'M' + 'L'.join(f'{n(x)} {n(y)}' for x, y in turn(p)) + 'Z'
ends = lambda p: ((p[1], p[2]), (p[3], p[4])) if p[0] == 'L' else tuple((p[1] + p[3] * cos(radians(a)), p[2] + p[3] * sin(radians(a))) for a in p[4:6])
def heading(p, last):
    if p[0] == 'L': return atan2(p[4] - p[2], p[3] - p[1])
    a = radians(p[5] if last else p[4]); s = 1 if p[5] > p[4] else -1; return atan2(s * cos(a), -s * sin(a))
def outline(stroke, w, box=None, free_x=True):
    h = w / 2; out = []
    if box and free_x == 'apex': mid = (box[0] + box[2]) / 2; box = (-1e6, box[1], mid, box[3]) if stroke[0][1] < mid - w and stroke[0][3] < mid + w else (mid, box[1], 1e6, box[3])
    elif box and free_x: box = (-1e6, box[1], 1e6, box[3])
    for i, p in enumerate(stroke):
        if p[0] == 'L':
            x0, y0, x1, y1 = p[1:]; q = hypot(x1 - x0, y1 - y0); ux, uy = (x1 - x0) / q, (y1 - y0) / q; slant = abs(ux) > .01 and abs(uy) > .01
            if box and slant:                        # slanted ends run on and are cut level with the letter
                if min(abs(y0 - h - box[1]), abs(y0 + h - box[3])) < .01: x0 -= ux * 2 * w; y0 -= uy * 2 * w
                if min(abs(y1 - h - box[1]), abs(y1 + h - box[3])) < .01: x1 += ux * 2 * w; y1 += uy * 2 * w
            if box and abs(ux) < .01:                # upright ends reach the top and the foot of the line
                if min(abs(y0 - h - box[1]), abs(y0 + h - box[3])) < .01: y0 -= uy * h
                if min(abs(y1 - h - box[1]), abs(y1 + h - box[3])) < .01: y1 += uy * h
            r = [(x0 - uy * h, y0 + ux * h), (x1 - uy * h, y1 + ux * h), (x1 + uy * h, y1 - ux * h), (x0 + uy * h, y0 - ux * h)]
            out.append(poly(cut(r, box) if box and slant else r))
        else:
            _, cx, cy, r, a0, a1 = p; a0, a1 = min(a0, a1), max(a0, a1); pt = lambda q, a: f'{n(cx + q * cos(radians(a)))} {n(cy + q * sin(radians(a)))}'
            o, k = n(r + h), n(r - h)
            if a1 - a0 >= 359.9: out.append(f'M{pt(r + h, 0)}A{o} {o} 0 1 1 {pt(r + h, 180)}A{o} {o} 0 1 1 {pt(r + h, 0)}ZM{pt(r - h, 0)}A{k} {k} 0 1 0 {pt(r - h, 180)}A{k} {k} 0 1 0 {pt(r - h, 0)}Z')
            else: big = int(a1 - a0 > 180); out.append(f'M{pt(r + h, a0)}A{o} {o} 0 {big} 1 {pt(r + h, a1)}L{pt(r - h, a1)}A{k} {k} 0 {big} 0 {pt(r - h, a0)}Z')
        if i + 1 < len(stroke):                      # sharp corners
            a, b = heading(p, True), heading(stroke[i + 1], False); d = (b - a + 3.14159265) % 6.2831853 - 3.14159265
            if abs(d) > .02:
                x, y = ends(p)[1]; s = -1 if d > 0 else 1; m = h * tan(abs(d) / 2); q1 = (x - s * h * sin(a), y + s * h * cos(a)); q2 = (x - s * h * sin(b), y + s * h * cos(b))
                out.append(poly([(x, y), q1, (q1[0] + m * cos(a), q1[1] + m * sin(a)), q2]))
    return ''.join(out)
def word(text, x0, y0, h, w, track):
    k = h - w; x = w / 2; d = []; lines = []
    for i, ch in enumerate(text):
        gw, l, r, st = G[ch]
        if i: x += (l + track) * k
        put = lambda p: ('L', x0 + x + p[1] * k, y0 + w / 2 + p[2] * k, x0 + x + p[3] * k, y0 + w / 2 + p[4] * k) if p[0] == 'L' else ('A', x0 + x + p[1] * k, y0 + w / 2 + p[2] * k, p[3] * k, p[4], p[5])
        box = (x0 + x - w / 2, y0, x0 + x + gw * k + w / 2, y0 + h)
        for s in st: s = [put(p) for p in s]; d.append(outline(s, w, box, 'apex' if ch == 'A' else ch not in 'NM')); lines.append(s)
        x += (gw + (r if i < len(text) - 1 else 0)) * k
    return ''.join(d), x + w / 2, lines
def fit(text, h, w, width):
    a, b = -.2, 3
    for _ in range(50): m = (a + b) / 2; a, b = (m, b) if word(text, 0, 0, h, w, m)[1] < width else (a, m)
    return a
# the mark, exactly as in the supplied file; only the roof has round ends
def bowl(w):                                         # the round of the 5 is cut upright, flush with its stem, as in the supplied file
    o, k = 105.5, 105.5 - w; y = lambda q: 504 - (q * q - 44.5 ** 2) ** .5
    return f'M457 {n(y(o))}A{n(o)} {n(o)} 0 1 1 {n(501.5 - o)} 504L{n(501.5 - k)} 504A{n(k)} {n(k)} 0 1 0 457 {n(y(k))}Z'
def draw(roof, w, thin):
    r = roof / 2; cap = lambda x, y: f'M{n(x + r)} {y}A{n(r)} {n(r)} 0 1 1 {n(x - r)} {y}A{n(r)} {n(r)} 0 1 1 {n(x + r)} {y}Z'; e = (w - 8) / 2
    return outline(L((349, 362.5), (614.5, 193.5), (931, 331)), roof) + cap(349, 362.5) + cap(931, 331) + outline(L((562, 326 + e), (457 + w / 2, 326 + e), (457 + w / 2, 411)), w) + bowl(w) \
         + outline(L((835, 326 + e), (875 - e, 326 + e), (875 - e, 525)), w) + outline(A(720.7, 423, 101.5 - e, 0, 360), w) + outline(L((720.7, 322), (720.7, 524)), thin) + outline(L((620, 423), (822, 423)), thin)
mark = draw(6.5, 8, 3)
def save(name, d, box, pad=40):
    x0, y0, x1, y1 = box; vb = f'{n(x0 - pad)} {n(y0 - pad)} {n(x1 - x0 + 2 * pad)} {n(y1 - y0 + 2 * pad)}'
    for end, col in (('', '#000'), ('-white', '#fff')):
        open(f'logo/{name}{end}.svg', 'w', newline='\n').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}"><title>501 Construction Company</title><path fill="{col}" d="{d}"/></svg>\n')
# 1. main: the words sit in the free corner under 01, flush with the foot of the 5 and the edge of the 1
H, W, X0, X1, FOOT = 23, 3, 622, 879, 609.5
t = fit('CONSTRUCTION', H, W, X1 - X0); a, wa, la = word('CONSTRUCTION', X0, FOOT - 2 * H - 13, H, W, t); b, wb, lb = word('COMPANY', X0, FOOT - H, H, W, t)
print('tracking', round(t, 3), 'widths', round(wa, 1), round(wb, 1))
BOX = (345.5, 190, 934.5, 609.5); save('501-main', mark + a + b, BOX)
def centre(s):
    o = ''
    for i, p in enumerate(s):
        e = ends(p); o += (f'M{n(e[0][0])} {n(e[0][1])}' if i == 0 else '')
        if p[0] == 'L': o += f'L{n(e[1][0])} {n(e[1][1])}'
        elif abs(p[5] - p[4]) >= 359: o += f'A{n(p[3])} {n(p[3])} 0 1 1 {n(p[1] - p[3])} {n(p[2])}A{n(p[3])} {n(p[3])} 0 1 1 {n(e[0][0])} {n(e[0][1])}'
        else: o += f'A{n(p[3])} {n(p[3])} 0 {int(abs(p[5] - p[4]) > 180)} {int(p[5] > p[4])} {n(e[1][0])} {n(e[1][1])}'
    return o
# 2. wide: for a site header, a truck door, a hoarding. 3. mark alone, for small sizes
H2, W2, X2 = 62, 6.5, 985; c, wc, _ = word('CONSTRUCTION', X2, 609.5 - 2 * H2 - 34, H2, W2, .24); e, _, _ = word('COMPANY', X2, 609.5 - H2, H2, W2, .24)
save('501-wide', mark + c + e, (345.5, 190, X2 + wc, 609.5)); save('501-mark', mark, BOX)
save('501-small', draw(20, 22, 11), (339, 183, 941, 609.5), 14)      # under about 60 px wide the thin lines would vanish
