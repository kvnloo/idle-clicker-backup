"""Original vector plates for the era atlas and logistics cards; no dependencies."""
from pathlib import Path
import random

OUT = Path(__file__).resolve().parents[1] / 'src/img'

def save(folder, name, size, body):
    dest = OUT / folder
    dest.mkdir(exist_ok=True)
    (dest / f'{name}.svg').write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {size}">{body}</svg>\n')

def rect(x,y,w,h,c): return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{c}"/>'
def circle(x,y,r,c): return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{c}"/>'
def path(d,c): return f'<path d="{d}" fill="{c}"/>'
def line(d,c,w: float=1): return f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{w}"/>'
def sky(a,b): return f'<defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="{a}"/><stop offset="1" stop-color="{b}"/></linearGradient></defs>'

# Plates are composed from left to right; the focal object sits right of the UI caption.
e = circle(552,84,56,'#efb56e') + path('M0 194L125 115 181 163 269 109 361 176 457 99 535 165 622 115 768 186V320H0Z','#8d5146') + path('M0 204L152 170 281 220 420 173 585 226 768 164V320H0Z','#473039') + path('M0 259L167 219 319 260 472 214 655 255 768 218V320H0Z','#231f28')
e += line('M508 270l101-17m-21 23-73-31','#986352',9) + path('M544 261Q515 225 546 201q-5 20 12 23-1-39 27-64-10 33 13 58 13 29-16 45Z','#f47947') + path('M554 262q-10-21 10-33 0 9 7 11 2-20 14-28 17 31-5 51Z','#ffda83')
d = circle(590,58,42,'#ecbc86')
for n,c in enumerate(['#a57256','#87543e','#ae7350','#754533','#58382f','#36282c']):
    y=87+n*34; d+=path(f'M0 {y+27}L128 {y+12} 241 {y+32} 408 {y+39} 538 {y-17} 646 {y-6} 768 {y-24}V320H0Z',c)
d += line('M510 102l39-17 81 9 120-30m-286 88 93-35 102 13 71-21m-218 83 80-32 71 13 83-16','#e1a779',2) + path('M635 103v44l-24 16h-82v-26h77v-28Z','#422f2c')
o = path('M0 179l220-28 163 10 112-53 273 41V320H0Z','#34353b') + rect(0,240,768,80,'#25262c')
for x,h in [(392,124),(550,171),(643,109)]:
    o += path(f'M{x-25} 256l14-{h}h32l18 {h}Z','#4f4648')+rect(x-14,248-h,39,10,'#92675b')+line(f'M{x-17} 230h48m-44-16h38','#2a282d',4)
o += path('M470 244v-70h57v-28h48v98Z','#272b33') + path('M543 222h21l14 12 87 21-5 12-103-20h-14Z','#ef9358') + line('M405 264h324m-281 15h242','#b37d68',2)
s = path('M0 209Q157 147 351 208T768 158V320H0Z','#5a7675') + path('M0 256Q223 203 416 252T768 211V320H0Z','#b08c69') + path('M0 288Q294 232 485 280T768 257V320H0Z','#756d63')
for x,y,h,w in [(493,243,105,43),(566,265,198,72),(625,265,132,53),(680,277,82,37)]:
    s += path(f'M{x-w} {y-10}l12-{h-22} {w-10}-22 {w+9} 37v{h-22}l-{w+26} 12Z','#74b3b5')+path(f'M{x+2} {y-h}l{w+9} 37v{h-22}l-{w+9} -16Z','#437779')+line(f'M{x-w} {y-10}l{w+2}-11v-{h-21}','#c6e8dc',2)
c = path('M225 320L473 76l270 52 25 192Z','#24504b')
for y in range(135,330,17): c+=line(f'M345 {y+90}l{160-(y-135)//2} -115h{y-30}l56 -27','#488275',2)
c+=path('M451 195l114-95 135 47-105 105Z','#b99868')+path('M451 195v21l144 57v-21Z','#85624d')+path('M595 252v21l105-108v-18Z','#654b40')+path('M464 194l102-82 119 40-92 86Z','#203a3a')+path('M506 190l66-56 63 23-55 62Z','#73ada2')
for i in range(8): c+=line(f'M{510+i*10} {218+i*4}l-16 15m{26+i*1} -132l14 -10','#e0bd7d',3)
m = path('M0 76l510 68 258-75V320H0Z','#233948')+path('M0 320l510-176 258 176Z','#31495a')
for x in range(330,769,68): m+=line(f'M510 144L{x} 320','#547082',2)
for x,y,w,h in [(363,112,61,128),(425,130,47,91),(570,123,48,104),(625,98,62,158),(697,67,75,222)]:
    m+=path(f'M{x} {y}l{w} -8v{h}l-{w} 19Z','#101f2c')
    for j in range(y+13,y+h-8,12): m+=line(f'M{x+6} {j}l{w-12} -6','#405f75',3)+circle(x+w-10,j-6,1.7,'#93d8cf')
a=''; pts=[(397,189),(436,92),(455,244),(492,151),(515,66),(520,273),(568,175),(576,103),(621,57),(640,126),(661,245),(686,184),(729,98),(737,230)]
for i,(x,y) in enumerate(pts):
    for xx,yy in pts[i+1:]:
        if (x-xx)**2+(y-yy)**2<128**2: a+=line(f'M{x} {y}L{xx} {yy}','#957caf',1.6)
for i,(x,y) in enumerate(pts): a+=circle(x,y,12 if i%3==0 else 6,'#695a91')+circle(x,y,5 if i%3==0 else 3,'#f4cdbb')
p=''; rng=random.Random(41)
for _ in range(105): p+=circle(rng.randrange(768),rng.randrange(320),rng.choice([.5,.7,1.3]),rng.choice(['#677399','#e5e9db','#9cbec7']))
p += '<ellipse cx="576" cy="163" rx="190" ry="32" transform="rotate(-20 576 163)" fill="none" stroke="#c1ac90" stroke-width="3"/>' + circle(576,163,98,'#879fb3') + path('M481 137q92 31 184-15l7 57q-111 44-192 5Z','#aac2c6') + path('M491 207q99 7 183-37a98 98 0 0 1-183 37Z','#597088') + '<path d="M755 97c42 22-60 77-164 111-97 34-183 41-194 19" fill="none" stroke="#ebc99e" stroke-width="7"/>' + circle(721,48,15,'#d8c4ad')
for name,top,bottom,art in zip(('energy','dirt','ore','si','chip','comp','ai','space'),('#32293b','#684942','#292a36','#213c49','#132b2e','#142739','#211e36','#141d36'),('#c57c59','#cf9a6f','#9c6558','#83a19b','#36675b','#527b96','#5b4875','#343f66'),(e,d,o,s,c,m,a,p)):
    save('eras',name,'768 320',sky(top,bottom)+rect(0,0,768,320,'url(#sky)')+art)

# Logistics cards are equipment specimens, not alternate editions of common people.
plates = {
 'ore_haulage': ('#583d39', '#e0a986', 'M33 91h110l-18 44H51Z M48 87l20-31 14 15 15-23 29 39Z', 'M25 156h127m-110-11h95', [(63,142),(111,142)]),
 'silicon_cassette': ('#274950','#a4dacf','M43 49h94v82H43Z M55 59v62h70V59Z','M35 136h110v14H35ZM64 65v50m12-50v50m12-50v50m12-50v50m12-50v50', []),
 'chip_carrier': ('#284537','#c0d194','M89 37l64 37-63 72-65-38Z M90 57l38 23-38 46-39-23Z','M48 124l-8 15m20-8-8 15m20-8-8 15m46-12 14 8m-5-18 14 8m-5-18 14 8',[(90,90)]),
 'compute_switch': ('#33465d','#9dd9e3','M38 43h104v104H38Z M47 53v24h86V53Z M47 84v24h86V84Z M47 115v23h86v-23Z','M57 65h38m-38 31h38m-38 31h38',[(119,65),(119,96),(119,127)]),
 'intelligence_relay': ('#493d60','#e0bcea','M90 28l49 31v65l-49 32-49-32V59Z M90 42l37 24v51l-37 25-37-25V66Z','M90 56L69 109l42-19-21-34v74m-21-21 21 21 21-40',[(90,56),(69,109),(111,90),(90,130)]),
 'orbital_tug': ('#323e61','#f4d3ab','M90 31q32 31 23 81H67q-9-50 23-81ZM65 85l-29 47 27-8Zm50 0 29 47-27-8Z','M48 153h84m-54-32-7 18m31-18 7 18m-19-17v23',[(90,75)]),
}
for name,(bg,ink,shape,wires,dots) in plates.items():
    art=sky(bg,'#151922')+rect(0,0,180,180,'url(#sky)')
    for n in range(20,180,14): art+=line(f'M20 {n}h140M{n} 20v140','#ffffff16')
    art+=line('M14 29V14h15m122 0h15v15m0 122v15h-15m-122 0H14v-15',ink)
    art+=f'<path d="{shape}" fill="{ink}" fill-rule="evenodd" opacity=".88"/>'+line(wires,ink,2)
    for x,y in dots: art+=circle(x,y,5,bg)+circle(x,y,2,'#f4ecd6')
    save('logistics',name,'180 180',art)

# Editorial studies replace similar headshots and repeated costume/prop silhouettes.
studies = {
 'lyman_spitzer': ('#24384d','#a5d5dc', path('M40 109l22 22 74-63-22-23Z','#9cc7ca')+path('M99 46l27-17 24 29-19 24Z','#d1e0d5')+line('M61 122l22 24m0-18h36m-18 0v32','#e1b78c',4)+circle(136,47,9,'#1c2939')),
 'fredo_fabin': ('#594233','#e3c085', rect(47,45,87,92,'#151d25')+rect(62,61,57,58,'#c58855')+rect(74,74,33,33,'#efd492')+''.join(line(f'M{n} 35v13m0 86v13m-44 {n-88}h13m81 0h13','#e3c085',3) for n in range(54,131,12))),
 'geoff_bayzos': ('#3d4d5f','#d4d4bd', path('M89 31Q110 48 106 103H72Q68 48 89 31Z','#dfcb9d')+circle(89,66,9,'#4c6c79')+path('M72 83L50 116h28Zm34 0 22 33h-28ZM80 108l9 49 9-49Z','#c77558')+line('M28 147h44m40 1h39M36 123h13m82 0h15','#b5d1cc',2)),
 'sergei_korolev': ('#673e40','#e5c4a4', circle(90,84,31,'#c2a194')+path('M90 53a31 31 0 0 1 0 62Z','#7e626e')+line('M69 107L36 154m56-40-10 45m31-51 24 42m-57-39-21 44','#e9d6bd',3)+line('M54 76q36-38 73 1M49 83q42-48 82 0','#a87876',1)),
 'hugh_everett_iii': ('#3b354f','#dcbdc7', line('M21 90h40m0 0 43-37h51M61 90l43 37h51M104 53l32-25h22m-22 25 23 21m-55 53 33-22h23m-23 22 22 24','#bda6cc',3)+circle(61,90,10,'#e0b7a1')+circle(104,53,7,'#9cc5cb')+circle(104,127,7,'#b7a7e1')),
}
for name,(bg,ink,art) in studies.items():
    save('studies',name,'180 180',sky(bg,'#1b2029')+rect(0,0,180,180,'url(#sky)')+circle(90,90,66,'#ffffff0d')+line('M13 31V13h18m118 0h18v18m0 118v18h-18m-118 0H13v-18',ink)+art)
