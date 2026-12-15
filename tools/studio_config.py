import json, os, re
from pathlib import Path

def build(channel, version):
    config = dict(game='dirt-to-ai', channel=channel, version=version, enabled=False)
    if channel == 'fly' and os.getenv('FLY_H5_ADS') in ('test','live'):
        config['h5Ads'] = os.environ['FLY_H5_ADS']
    pair = os.getenv('GA_WEB_SDK', '')
    if channel in ('itch','fly') and pair:
        if not re.fullmatch(r'[A-Za-z0-9]{32}:[A-Za-z0-9]{40}', pair):
            raise ValueError('Invalid GameAnalytics web SDK configuration')
        key, secret = pair.split(':')
        config.update(enabled=True, gameKey=key, gameSecret=secret)
    return 'export const config = '+json.dumps(config)+';\n'

if __name__ == '__main__':
    if not os.getenv('GA_WEB_SDK'): raise SystemExit('Missing GA_WEB_SDK')
    Path('src/studio-config.js').write_text(build('fly', '1.0.4'))
