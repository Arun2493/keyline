"""Says how sure a small model is that a news text says what one sentence says. It reads questions line by line, each a list of pairs
[text, sentence], and answers every line with a list of numbers from 0 to 1. The model is ModernBERT-base-nli by tasksource, free for
everybody, and runs right here. Nothing is sent anywhere.

    python agrees.py MODEL_FOLDER
"""
import json
import sys

import numpy as np
import onnxruntime as ort
from tokenizers import Tokenizer

MOST = 512


def main(folder):
    words = Tokenizer.from_file(f'{folder}/tokenizer.json')
    words.no_padding()
    words.enable_truncation(MOST, strategy='only_first')
    fill = words.token_to_id('[PAD]')
    model = ort.InferenceSession(f'{folder}/model.onnx', providers=['CPUExecutionProvider'])
    print('ready', flush=True)
    for line in sys.stdin:
        pairs = json.loads(line)
        ids = [words.encode(a, b).ids for a, b in pairs]
        wide = max(map(len, ids), default=1)
        x = np.array([r + [fill] * (wide - len(r)) for r in ids], np.int64).reshape(len(ids), wide)
        mask = np.array([[1] * len(r) + [0] * (wide - len(r)) for r in ids], np.int64).reshape(len(ids), wide)
        y = model.run(None, {'input_ids': x, 'attention_mask': mask})[0].astype(np.float64) if pairs else np.zeros((0, 3))
        p = np.exp(y - y.max(1, keepdims=True)) if pairs else y
        # The first of the three answers is "the text says so", then "it does not say", then "it says the opposite".
        print(json.dumps([round(float(v), 4) for v in (p[:, 0] / p.sum(1) if pairs else [])]), flush=True)


if __name__ == '__main__':
    main(sys.argv[1])
