"""Publish once, then poll the Roblox Assets API for a confirmed revision."""
import json
import os
from pathlib import Path
import re
import secrets
import time
from urllib.request import Request, build_opener, HTTPRedirectHandler


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def request(path, data=None, boundary=None):
    headers = {'x-api-key': os.environ['ROBLOX_API_KEY']}
    if data is not None:
        headers['Content-Type'] = 'multipart/form-data; boundary=' + boundary
    req = Request('https://apis.roblox.com/assets/v1/' + path, data, headers,
                  method='GET' if data is None else 'PATCH')
    with build_opener(NoRedirect).open(req, timeout=120) as response:
        result = json.load(response)
    if not isinstance(result, dict):
        raise ValueError('Invalid Roblox response')
    return result


def upload(place, content, call=request, sleep=time.sleep):
    if not re.fullmatch('[1-9][0-9]{0,18}', place):
        raise ValueError('Invalid place ID')
    boundary = secrets.token_hex(24)
    meta = json.dumps({'assetId': int(place), 'assetType': 'Place', 'published': True})
    body = (f'--{boundary}\r\nContent-Disposition: form-data; name="request"\r\n\r\n{meta}\r\n'
            f'--{boundary}\r\nContent-Disposition: form-data; name="fileContent"; filename="DirtAI.rbxlx"\r\n'
            'Content-Type: application/xml\r\n\r\n').encode() + content + f'\r\n--{boundary}--\r\n'.encode()
    operation = call('assets/' + place, body, boundary).get('path')
    if not isinstance(operation, str) or not re.fullmatch(r'operations/[a-zA-Z0-9_-]+', operation):
        raise ValueError('Missing operation ID')
    print('Roblox operation', operation)
    for _ in range(60):
        result = call(operation)
        if 'error' in result:
            raise ValueError('Roblox rejected the upload')
        if result.get('done') is True:
            asset = result.get('response')
            if (isinstance(asset, dict) and asset.get('path') == 'assets/' + place
                    and asset.get('isPublished') is True and
                    re.fullmatch('[1-9][0-9]*', str(asset.get('revisionId')))):
                return str(asset['revisionId'])
            raise ValueError('Published revision not confirmed')
        sleep(5)
    raise TimeoutError('Check the existing operation before retrying')


if __name__ == '__main__':
    if not os.getenv('ROBLOX_API_KEY'):
        raise SystemExit('Missing Roblox publishing key')
    place = os.environ['ROBLOX_PLACE_ID']
    version = upload(place, Path('DirtAI-09.rbxlx').read_bytes())
    print(f'Published https://www.roblox.com/games/{place} revision {version}')
