"""Turns texts into numbers that say what they are about, so that two articles on the same subject can be found although they
use other words. The model is all-MiniLM-L6-v2, free for everybody, and runs right here. Nothing is sent anywhere.

    python vectors.py MODEL_FOLDER texts.json vectors.bin
"""
import json
import re
import sys
import unicodedata

import numpy as np
import onnxruntime as ort

SIZE, MOST = 384, 96


def reader(folder):
    vocab = json.load(open(f'{folder}/tokenizer.json', encoding='utf-8'))['model']['vocab']
    start, end, unknown = vocab['[CLS]'], vocab['[SEP]'], vocab['[UNK]']

    def ids(text):
        text = ''.join(c for c in unicodedata.normalize('NFD', text.lower()) if unicodedata.category(c) != 'Mn')
        out = [start]
        for word in re.findall(r'\w+|[^\w\s]', text):
            at, pieces = 0, []
            while at < len(word):
                to = len(word)
                while to > at and (('##' if at else '') + word[at:to]) not in vocab:
                    to -= 1
                if to == at:
                    pieces = [unknown]
                    break
                pieces.append(vocab[('##' if at else '') + word[at:to]])
                at = to
            out += pieces
            if len(out) >= MOST:
                break
        return out[:MOST - 1] + [end]

    return ids


def main(folder, source, target):
    texts = json.load(open(source, encoding='utf-8'))
    ids = [r for r in map(reader(folder), texts)]
    model = ort.InferenceSession(f'{folder}/model.onnx', providers=['CPUExecutionProvider'])
    out = np.zeros((len(ids), SIZE), np.float32)
    # Texts of the same length go together, which saves half of the time.
    order = sorted(range(len(ids)), key=lambda i: len(ids[i]))
    for a in range(0, len(order), 64):
        part = order[a:a + 64]
        wide = max(len(ids[i]) for i in part)
        x = np.array([ids[i] + [0] * (wide - len(ids[i])) for i in part], np.int64)
        mask = np.array([[1] * len(ids[i]) + [0] * (wide - len(ids[i])) for i in part], np.int64)
        hidden = model.run(None, {'input_ids': x, 'attention_mask': mask, 'token_type_ids': np.zeros_like(x)})[0]
        v = (hidden * mask[..., None]).sum(1) / mask.sum(1, keepdims=True)
        out[part] = v / np.maximum(np.linalg.norm(v, axis=1, keepdims=True), 1e-9)
    out.astype('<f4').tofile(target)


if __name__ == '__main__':
    main(*sys.argv[1:4])
