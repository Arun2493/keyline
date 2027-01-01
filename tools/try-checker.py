"""Compares the small checker with the scores that the same model gave in an earlier try. Only the workflow "Try a writer" uses this.

python tools/try-checker.py FOLDER_WITH_MODELS LOG...
"""
import json
import re
import subprocess
import sys
import time

folder, logs = sys.argv[1], sys.argv[2:]
rows = []
for name in logs:
    news = None
    for line in open(name, encoding='utf-8', errors='replace'):
        line = re.sub(r'^\ufeff?[0-9T:.-]+Z ', '', line.rstrip('\n'))
        if line.startswith('# '):
            news = None
        m = re.match(r'  PAPER \| (.+?) \| (.+)$', line)
        if m:
            news = f'{m[1]}. {m[2]}'
        m = re.match(r'   nli ([\d.]+) mbert ([\d.]+) .*?\| (.+)$', line)
        if m and news:
            rows.append((news, m[3], float(m[2])))
print(len(rows), 'sentences with a score from before')
for kind in ('model.onnx', 'model_int8.onnx'):
    subprocess.run(['ln', '-sf', f'{folder}/onnx/{kind}', f'{folder}/model.onnx'], check=True)
    t = time.time()
    p = subprocess.Popen([sys.executable, 'newsroom/meaning/agrees.py', folder], stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True)
    p.stdout.readline()
    print(f'\n{kind} is ready after {time.time() - t:.1f} s')
    t, mine = time.time(), []
    for i in range(0, len(rows), 4):
        p.stdin.write(json.dumps([[a, b] for a, b, _ in rows[i:i + 4]]) + '\n')
        p.stdin.flush()
        mine += json.loads(p.stdout.readline())
    p.stdin.close()
    print(f'{(time.time() - t) / max(1, len(rows)) * 1000:.0f} ms a sentence. Other side of one half: {sum((a >= .5) != (r[2] >= .5) for a, r in zip(mine, rows))} of {len(rows)}. Mean difference {sum(abs(a - r[2]) for a, r in zip(mine, rows)) / max(1, len(rows)):.3f}')
    for a, r in sorted(zip(mine, rows), key=lambda x: -abs(x[0] - x[1][2]))[:12]:
        print(f'  before {r[2]:.2f} now {a:.2f} | {r[1]}')
