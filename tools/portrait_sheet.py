#!/usr/bin/env python3
"""Contact sheet of every card portrait: python3 tools/portrait_sheet.py [out.png] [--only slug,slug]"""
import json, os, sys
from PIL import Image, ImageDraw, ImageFont
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
args = sys.argv[1:]
only = args[args.index('--only') + 1].split(',') if '--only' in args else None
out = next((a for a in args if a.endswith('.png')), os.path.join(ROOT, 'shots/portraits-sheet.png'))
R = [p for p in json.load(open(os.path.join(ROOT, 'tools/portraits.json')))['people']
     if not only or (p.get('slug') or p['src'].rsplit('.', 1)[0]) in only]
T, COLS, LAB = 200, 10, 34
font = next((ImageFont.truetype(f, 13) for f in ['/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'] if os.path.exists(f)), ImageFont.load_default())
rows = (len(R) + COLS - 1) // COLS
sheet = Image.new('RGB', (COLS * T, rows * (T + LAB)), (16, 18, 24)); d = ImageDraw.Draw(sheet)
for n, p in enumerate(R):
    slug = p.get('slug') or p['src'].rsplit('.', 1)[0]; x, y = n % COLS * T, n // COLS * (T + LAB)
    path = os.path.join(ROOT, 'src/img/cartoon', slug + '.webp')
    if os.path.exists(path): sheet.paste(Image.open(path).convert('RGB').resize((T - 6, T - 6)), (x + 3, y + 3))
    tag = ' (parody)' if p['status'] == 'living' else ''
    d.text((x + 4, y + T), p['name'][:24], fill=(235, 235, 240), font=font)
    d.text((x + 4, y + T + 16), (p['status'] + tag)[:28], fill=(150, 160, 180), font=font)
sheet.save(out); print(out, len(R))
