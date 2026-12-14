"""Standalone offline CPU benchmark. Run each variant in a fresh process."""
import os
import sys
from pathlib import Path
import json
import time
import psutil
import numpy as np
import onnxruntime as ort
from tokenizers import Tokenizer

variant = sys.argv[1]
root = Path(__file__).resolve().parent / 'work/rag'
base = variant == 'base'
folder = root / ('base' if base else 'tri')
path = folder / 'onnx' / ('model.onnx' if variant == 'fp32' else 'model_quantized.onnx')
data = json.loads((root.parents[3] / 'frontEnd/react/test/multilingual.json').read_text(encoding='utf8'))
config = ort.SessionOptions()
config.intra_op_num_threads = 1
config.graph_optimization_level = ort.GraphOptimizationLevel.ORT_ENABLE_BASIC
start = time.perf_counter()
tok = Tokenizer.from_file(str(folder/'tokenizer.json'))
tok.enable_truncation(max_length=512 if base else 128)
session = ort.InferenceSession(str(path), config, providers=['CPUExecutionProvider'])
init = time.perf_counter()-start
times = []
def embed(text, kind):
    before = time.perf_counter()
    ids = np.array([tok.encode((kind + ': ' if base else '') + text).ids],dtype=np.int64)
    args = {'input_ids':ids, 'attention_mask':np.ones_like(ids), 'token_type_ids':np.zeros_like(ids)}
    vec = session.run(None, {i.name:args[i.name] for i in session.get_inputs()})[0][0].mean(axis=0)
    assert vec.shape == (384,) and np.isfinite(vec).all()
    times.append((time.perf_counter()-before)*1000)
    return vec / np.linalg.norm(vec)

docs = np.stack([embed(row[0],'passage') for row in data])
ranks = {}
vectors = []
for i,row in enumerate(data):
    for index,q in enumerate(row[1:]):
        v = embed(q,'query')
        vectors.append(v)
        scores = docs @ v
        rank = int(np.where(np.argsort(-scores)==i)[0][0])+1
        ranks.setdefault(['bn','banglish','en','variants'][min(index,3)],[]).append(rank)
        if i == 0: print(q,rank,round(float(scores[i]),4),flush=True)

def metrics(values):
    return [round(sum(r<=5 for r in values)/len(values),4),round(sum(1/r for r in values if r<=10)/len(values),4)]

np.save(root / variant,np.vstack([docs,vectors]))
result = {k:metrics(v) for k,v in ranks.items()}
result.update(overall=metrics(sum(ranks.values(),[])),init_s=round(init,3),median_ms=round(float(np.median(times)),2),
              p95_ms=round(float(np.percentile(times,95)),2),peak_MiB=round(psutil.Process(os.getpid()).memory_info().peak_wset/2**20,1))
print(variant,result)
(root / (variant+'.json')).write_text(json.dumps(result))

