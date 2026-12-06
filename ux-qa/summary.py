import json, sys
r = json.load(open(sys.argv[1]))
real = [e for e in r['errors'] if '/e' not in e]
print('errors', len(r['errors']), real[:4])
for x in r['runs']:
    if 'offline' in x:
        print('OFFLINE', x['offline']); continue
    f = x['fps']
    print(x['vp'], x['theme'], 'fb', x['feedback'], 'era', x['eraShown'], 'toast', x['toastBurst'], 'fps', f['fps'], 'p50', f['p50'], 'p95', f['p95'], 'max', f['max'], 'o33', f['over33'], 'snd', x['soundDefaultOff'], x['soundToggled'], x['switched'], 'ovf', x['hOverflow'])
for x in r['runs']:
    if 'offline' not in x: print('IDLE', x['vp'], x['theme'], x['fpsIdle'])
print('baseline idle', r.get('baselineIdle'), 'spam', r.get('baselineSpam'))
print('reduced', r['reducedMotion'])
