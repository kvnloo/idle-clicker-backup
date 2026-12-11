#!/usr/bin/env python3
"""Generate card portraits (painted caricature, Hearthstone-card-art style) with Gemini.

Usage: python3 tools/gen_portraits.py [slug ...] [--force] [--jobs N]
  no slugs  -> every roster entry without an existing src/img/cartoon/<slug>.webp
  --force   -> regenerate the named slugs even if they exist

Deceased/mythological: the original photo (src/img/<src>) is sent and redrawn as a caricature.
Living: the photo is NEVER sent; a parody archetype is drawn from the `design` text only.
Output: 512x512 webp in src/img/cartoon/. Key: GEMINI_API_KEY in ~/.hermes/.env (or env).
"""
import base64, io, json, os, sys, time, urllib.request, urllib.error, concurrent.futures as cf
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'src/img/cartoon')
MODEL = 'gemini-2.5-flash-image'
STYLE = ('a playful hand-painted caricature portrait (slightly exaggerated features, big head, painterly comic style, '
         'rich warm lighting, like Hearthstone card art)')
RULES = ('Head and shoulders, centered, square composition, softly glowing painted gradient background. '
         'Absolutely no text, letters, numbers, logos, badges, name tags, artist signatures, watermarks, borders or frames anywhere. '
         'The painting fills the entire square edge to edge (full-bleed: no white margin, no rounded card shape, no vignette circle).')


def key():
    if os.environ.get('GEMINI_API_KEY'): return os.environ['GEMINI_API_KEY']
    for line in open(os.path.expanduser('~/.hermes/.env')):
        if line.startswith('GEMINI_API_KEY='): return line.split('=', 1)[1].strip()
    sys.exit('GEMINI_API_KEY not found')


def slug(p): return p.get('slug') or p['src'].rsplit('.', 1)[0]


def parts_for(p):
    if p['status'] == 'living':
        return [{'text': f"Paint an original fictional character as {STYLE}: {p['design']}. "
                         f"This is a satirical parody archetype, not a portrait of any real person. {RULES}"}]
    path = os.path.join(ROOT, 'src/img', p['src'])
    mime = 'image/png' if path.endswith('.png') else 'image/jpeg'
    data = base64.b64encode(open(path, 'rb').read()).decode()
    extra = p.get('hint', '')
    return [{'text': f"Redraw this person as {STYLE}. Keep the person recognizable: same face shape, hairline, hair colour, "
                     f"clothing and era as in the image. Do NOT add a beard, moustache, glasses or accessories that are not "
                     f"in the image. Push the caricature: oversized head on a small body, exaggerated signature features, cartoon proportions, a close head-and-shoulders crop - not a realistic painting. {extra} {RULES}"},
            {'inline_data': {'mime_type': mime, 'data': data}}]


def call(p, k):
    body = {'contents': [{'parts': parts_for(p)}], 'generationConfig': {'responseModalities': ['IMAGE']}}
    req = urllib.request.Request(f'https://generativelanguage.googleapis.com/v1beta/models/{MODEL}:generateContent?key={k}',
                                 json.dumps(body).encode(), {'Content-Type': 'application/json'})
    out = json.load(urllib.request.urlopen(req, timeout=180))
    for part in out['candidates'][0]['content'].get('parts', []):
        if 'inlineData' in part: return base64.b64decode(part['inlineData']['data'])
    raise RuntimeError('no image in response: ' + json.dumps(out)[:300])


def save(raw, path):
    im = Image.open(io.BytesIO(raw)).convert('RGB')
    # the model sometimes adds a white card margin despite the prompt: crop to the painted area
    mask = im.convert('L').point(lambda v: 0 if v > 232 else 255).getbbox()
    if mask and (mask[2] - mask[0]) * (mask[3] - mask[1]) < 0.95 * im.width * im.height:
        inset = 6; im = im.crop((mask[0] + inset, mask[1] + inset, mask[2] - inset, mask[3] - inset))
    w, h = im.size; s = min(w, h)
    # drop a 7% rim: the model likes to add a corner signature or rounded-card corners there
    s = int(s * 0.86)
    im = im.crop(((w - s) // 2, (h - s) // 2, (w - s) // 2 + s, (h - s) // 2 + s)).resize((512, 512), Image.LANCZOS)
    im.save(path, 'WEBP', quality=82, method=6)


def run(p, k, tries=4):
    path = os.path.join(OUT, slug(p) + '.webp')
    for n in range(tries):
        try:
            save(call(p, k), path); return f'ok   {slug(p)}'
        except (urllib.error.URLError, RuntimeError, KeyError, OSError) as e:
            err = e.read().decode()[:200] if isinstance(e, urllib.error.HTTPError) else str(e)[:200]
            if n == tries - 1: return f'FAIL {slug(p)}: {err}'
            time.sleep(5 * 2 ** n)


def main():
    args = sys.argv[1:]; force = '--force' in args; jobs = 6
    if '--jobs' in args: jobs = int(args[args.index('--jobs') + 1])
    want = [a for a in args if not a.startswith('--') and not a.isdigit()]
    roster = json.load(open(os.path.join(ROOT, 'tools/portraits.json')))['people']
    todo = [p for p in roster if slug(p) in want] if want else roster
    if not force: todo = [p for p in todo if not os.path.exists(os.path.join(OUT, slug(p) + '.webp'))]
    os.makedirs(OUT, exist_ok=True); k = key()
    print(f'{len(todo)} to generate', flush=True)
    fails = 0
    with cf.ThreadPoolExecutor(jobs) as ex:
        for r in ex.map(lambda p: run(p, k), todo):
            print(r, flush=True); fails += r.startswith('FAIL')
    sys.exit(1 if fails else 0)


if __name__ == '__main__':
    main()
