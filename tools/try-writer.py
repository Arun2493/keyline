"""Finds and downloads a small free model and the program that runs it, for a try on GitHub. Only the workflow "Try a writer" uses this.

python tools/try-writer.py "granite-4.2-3b" "ibm-granite/" "Q4_K_M" FOLDER
"""
import hashlib
import json
import re
import subprocess
import sys
import urllib.parse
import urllib.request

search, owner, quant, folder = sys.argv[1:5]


def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers={'user-agent': 'keyline'}), timeout=60) as r:
        return json.load(r)


hub = 'https://huggingface.co'
found = get(f'{hub}/api/models?' + urllib.parse.urlencode({'search': search, 'filter': 'gguf', 'sort': 'downloads', 'limit': 60}))
names = [m['id'] for m in found]
print('Found:', ', '.join(names[:12]))
order = [n for o in owner.split(',') for n in names if n.startswith(o)] + [n for n in names if re.search(r'GGUF$', n, re.I)]
for name in dict.fromkeys(order):
    try:
        about, tree = get(f'{hub}/api/models/{name}'), get(f'{hub}/api/models/{name}/tree/main')
    except OSError as e:
        print(name, e)
        continue
    files = [f for f in tree if re.search(quant, f['path'], re.I) and f['path'].endswith('.gguf') and not re.search(r'mmproj|draft|mtp|-of-', f['path'], re.I)]
    if not files:
        continue
    f = min(files, key=lambda x: x['size'])
    url = f'{hub}/{name}/resolve/{about["sha"]}/{urllib.parse.quote(f["path"])}'
    print(f'MODEL {name} {f["path"]} {f["size"] / 1e9:.2f} GB, licence {[t for t in about.get("tags", []) if t.startswith("license")]}, version {about["sha"]}')
    subprocess.run(['curl', '-fsSL', '--retry', '3', '-o', f'{folder}/model.gguf', url], check=True)
    h = hashlib.sha256()
    with open(f'{folder}/model.gguf', 'rb') as x:
        while b := x.read(1 << 22):
            h.update(b)
    print('SHA256', h.hexdigest(), 'as published' if h.hexdigest() == (f.get('lfs') or {}).get('oid') else f'NOT what the page says: {(f.get("lfs") or {}).get("oid")}')
    break
else:
    sys.exit('No such model')
