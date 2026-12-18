import os, sys, subprocess, zipfile, re, json, hashlib
from pathlib import Path
from studio_config import build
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
    if full or channel == 'itch':
        src = Path('src/ads.js').read_text()
        if channel == 'itch':
            provider = 'adsense'
            mode = 'live' if os.environ.get('ITCH_H5_ADS') == 'live' else 'test'
            ads = f"export const provider = 'adsense';\nconst h5Mode = '{mode}';\n"
        ads += src[src.index('let tracker'):src.index("// ---- 'sim'")]
        end = '// ---- STUB: Poki' if full else 'const PROVIDERS'
        ads += src[src.index(f'const {provider} ='):src.index(end)]
        ads += f'const P = {provider};\n' + src[src.index('if (P && P.init'):]
    else:
        ads += 'export const setTracker=()=>{}, setGameplay=()=>{}, isAvailable=()=>false, isLoading=()=>false, isBusy=()=>false, showRewarded=async()=>({rewarded:false});'
    subprocess.run(['node','--input-type=module'],input=ads+f'\nif(provider!=="{provider}" || isAvailable()) throw Error();',text=True,check=True)
    path = out/f'{channel}-{version}.zip'
    with zipfile.ZipFile(path,'w') as z:
        for name in files:
            if name == 'src/keyart.html': continue
            data = ads.encode() if name=='src/ads.js' else Path(name).read_bytes()
            # Zip hosts mount games in subdirectories and manage their own offline policy.
            if name == 'index.html':
                start, rest = data.split(b'<!-- standalone -->')
                data = start + rest.split(b'<!-- /standalone -->')[1]
            if name == 'src/studio-config.js':
                data = build(channel, version.lstrip('v')).encode()
            if channel.startswith('crazy') and name.startswith('src/vendor/GameAnalytics'): continue
            z.writestr(zipfile.ZipInfo(name),data,zipfile.ZIP_DEFLATED)
        z.writestr(zipfile.ZipInfo('release.json'), json.dumps(dict(channel=channel,version=version,provider=provider)))
    manifest[channel] = dict(file=path.name,sha256=hashlib.sha256(path.read_bytes()).hexdigest(),provider=provider)
    print(channel,version,provider)
(out/'manifest.json').write_text(json.dumps(manifest,indent=2))
