"""Shows what small checking models think of every sentence that a writer made, next to each other. Only the workflow "Try a writer" uses this."""
import json
import sys
import time

import torch
from transformers import AutoModelForSequenceClassification, AutoModelForTokenClassification, AutoTokenizer

stories = json.load(open(sys.argv[1], encoding='utf-8'))
torch.set_num_threads(4)
rows = [(s, ' '.join(f"{r['title']}. {r['text']}" for r in s['reports']), c) for s in stories for c in [s['headline'] + '.', *s['sentences']]]
marks = [{} for _ in rows]


def pairs(name, short, pick):
    began = time.time()
    try:
        tok, model = AutoTokenizer.from_pretrained(name), AutoModelForSequenceClassification.from_pretrained(name).eval()
        labels = {v.lower(): k for k, v in model.config.id2label.items()}
        with torch.no_grad():
            for (s, doc, claim), m in zip(rows, marks):
                # Every report alone, and all of them together: a sentence may rest on one or on several.
                best = 0
                for text in [doc, *(f"{r['title']}. {r['text']}" for r in s['reports'])]:
                    x = tok(text, claim, truncation='only_first', max_length=512, return_tensors='pt')
                    best = max(best, pick(torch.softmax(model(**x).logits[0], -1), labels))
                m[short] = best
        print(f'{short} = {name}, {(time.time() - began) / max(1, len(stories)):.1f} s a story, labels {labels}')
    except Exception as e:
        print(f'{short} = {name}: {type(e).__name__} {str(e)[:200]}')


pairs('cross-encoder/nli-deberta-v3-base', 'nli', lambda p, l: float(p[l['entailment']]))
pairs('tasksource/ModernBERT-base-nli', 'mbert', lambda p, l: float(p[l['entailment']]))

for name, short in (('KRLabsOrg/lettucedect-large-modernbert-en-v1', 'lettuceL'),):
    began = time.time()
    try:
        tok, model = AutoTokenizer.from_pretrained(name), AutoModelForTokenClassification.from_pretrained(name).eval()
        with torch.no_grad():
            at = 0
            for s in stories:
                parts = [s['headline'] + '.', *s['sentences']]
                doc = '\n'.join(f"{r['title']}. {r['text']}" for r in s['reports'])
                prompt = f'Summarize the following text:\n{doc}\noutput:\n'
                answer = ' '.join(parts)
                x = tok(prompt, answer, truncation=True, max_length=4096, return_offsets_mapping=True, return_tensors='pt')
                offsets, which = x.pop('offset_mapping')[0].tolist(), x.sequence_ids(0) if hasattr(x, 'sequence_ids') else None
                p = torch.softmax(model(**x).logits[0], -1)[:, 1].tolist()
                edge = 0
                for part in parts:
                    a = answer.index(part, edge); b = a + len(part); edge = b
                    marks[at][short] = 1 - max([q for q, (i, j), w in zip(p, offsets, which) if w == 1 and i < b and j > a] or [0])
                    at += 1
        print(f'{short} = {name}, {(time.time() - began) / max(1, len(stories)):.1f} s a story')
    except Exception as e:
        print(f'{short} = {name}: {type(e).__name__} {str(e)[:200]}')

print('\n1 means: this stands in the reports. 0 means: it does not.')
last, n = None, 0
for (s, _, claim), m in zip(rows, marks):
    if s is not last:
        print('\n#', s['headline'], '\n  PAPER |', ' | '.join(f"{r['title']} | {r['text']}" for r in s['reports'][:1]))
        last, n = s, 0
    for k in ('sure', 'fresh'):
        if n < len(s.get(k, [])) and s[k][n] is not None:
            m[k] = s[k][n]
    n += 1
    print('  ', ' '.join(f'{k} {v:.2f}' for k, v in m.items()), '|', claim)
