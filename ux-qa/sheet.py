# python3 ux-qa/sheet.py <outdir>  -> sheet-desktop.jpg, sheet-phone.jpg, strip-<theme>.jpg, pair diffs
import sys, itertools
from PIL import Image, ImageChops
import numpy as np
o = sys.argv[1]
def im(n): return Image.open(f'{o}/{n}.png').convert('RGB')
def row(names, h):
    ims = [im(n) for n in names]; ims = [i.resize((int(i.width * h / i.height), h)) for i in ims]
    w = sum(i.width for i in ims) + 8 * (len(ims) - 1); s = Image.new('RGB', (w, h), (20, 20, 20)); x = 0
    for i in ims: s.paste(i, (x, 0)); x += i.width + 8
    return s
def stack(rows):
    w = max(r.width for r in rows); s = Image.new('RGB', (w, sum(r.height for r in rows) + 8 * (len(rows) - 1)), (20, 20, 20)); y = 0
    for r in rows: s.paste(r, (0, y)); y += r.height + 8
    return s
for vp, h in (('desktop', 420), ('phone', 640)):
    stack([row([f'{vp}-{t}-{k}' for t in 'ABC'], h) for k in ('01-rich', '04-tier-unlock')]).save(f'{o}/sheet-{vp}.jpg', quality=88)
for t in 'ABC':
    row([f'desktop-{t}-02-click-f{i}' for i in range(4)], 300).save(f'{o}/strip-click-{t}.jpg', quality=88)
# pairwise mean abs RGB diff of the 01-rich frames, per viewport, and candidate-vs-control (same theme twice should be ~0)
for vp in ('desktop', 'phone'):
    for a, b in itertools.combinations('ABC', 2):
        d = np.abs(np.asarray(im(f'{vp}-{a}-01-rich'), float) - np.asarray(im(f'{vp}-{b}-01-rich'), float)).mean()
        print(vp, a, b, 'mean abs RGB diff /255 =', round(d, 2))
    d0 = np.abs(np.asarray(im(f'{vp}-A-01-rich'), float) - np.asarray(im(f'{vp}-A-01-rich'), float)).mean()
    print(vp, 'no-change control (A vs A) =', round(d0, 2), '(must be < 3)')
