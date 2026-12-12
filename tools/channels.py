import sys, subprocess, zipfile, re, json, hashlib
from pathlib import Path
version, dest = sys.argv[1:]
if not re.fullmatch(r'v[0-9]+[.][0-9]+[.][0-9]+',version): raise ValueError(version)
out = Path(dest)
out.mkdir(parents=True, exist_ok=True)
files = subprocess.check_output(['git','ls-files','index.html','src'],text=True).splitlines()
manifest = {}
for channel in ['itch','fly','crazy-basic','crazy-full']:
    full = channel == 'crazy-full'
    provider = 'crazygames' if full else 'off'
    ads = f'export const provider = "{provider}";\n'
    if channel == 'itch':
        provider = 'adsense'
        src = Path('src/ads.js').read_text()
        ads = '''export const provider = 'adsense';
window.ADSENSE_CLIENT = 'ca-pub-5573004096887368';
'''
        ads += src[src.index('let tracker'):src.index("// ---- 'sim'")]
        ads += src[src.index('const adsense ='):src.index('const PROVIDERS')].replace("if (qs.get('dev') === '1') ", '')
        ads += 'const P = adsense;\n'+src[src.index('if (P && P.init'):]
        ads = ads.replace('window.ADSENSE_CLIENT =', 'if (typeof window !== "undefined") window.ADSENSE_CLIENT =')
    elif not full:
        ads += 'export const setTracker=()=>{}, isAvailable=()=>false, showRewarded=async()=>({rewarded:false});'
    else:
        src = Path('src/ads.js').read_text()
        ads += src[src.index('let tracker'):src.index("// ---- 'sim'")]+src[src.index('// ---- CrazyGames'):src.index('// ---- STUB: Poki')]+ 'const P = crazygames;\n'+src[src.index('if (P && P.init'):]
    subprocess.run(['node','--input-type=module'],input=ads+f'\nif(provider!=="{provider}" || isAvailable()) throw Error();',text=True,check=True)
    path = out/f'{channel}-{version}.zip'
    with zipfile.ZipFile(path,'w') as z:
        for name in files:
            if name == 'src/keyart.html': continue
            data = ads.encode() if name=='src/ads.js' else Path(name).read_bytes()
            if name == 'src/studio-config.js':
                config = dict(game='dirt-to-ai', channel=channel, version=version, enabled=False)
                data = ('export const config = '+json.dumps(config)+';').encode()
            if channel.startswith('crazy') and name.startswith('src/vendor/GameAnalytics'): continue
            z.writestr(zipfile.ZipInfo(name),data,zipfile.ZIP_DEFLATED)
        z.writestr(zipfile.ZipInfo('release.json'), json.dumps(dict(channel=channel,version=version,provider=provider)))
    manifest[channel] = dict(file=path.name,sha256=hashlib.sha256(path.read_bytes()).hexdigest(),provider=provider)
    print(channel,version,provider)
(out/'manifest.json').write_text(json.dumps(manifest,indent=2))
