"""Reproduce CPU exports from the pinned local Hugging Face snapshot, without network."""
from pathlib import Path
import sys
import json
import hashlib

root = Path(__file__).resolve().parent / 'work/rag/tri'
out = root / 'onnx'
out.mkdir(exist_ok=True)
fp = out / 'model.onnx'
int8 = out / 'model_quantized.onnx'

if sys.argv[1] == 'export':
    import torch
    from transformers import AutoModel
    torch.set_num_threads(2)
    model, info = AutoModel.from_pretrained(root, local_files_only=True, use_safetensors=True,
        attn_implementation='eager', output_loading_info=True)
    print(info, flush=True)
    assert not [k for k in info['missing_keys'] if 'pooler' not in k]
    assert model.config.hidden_size == 384
    class Encoder(torch.nn.Module):
        def __init__(self):
            super().__init__()
            self.encoder = model
        def forward(self, input_ids, attention_mask):
            return self.encoder(input_ids=input_ids, attention_mask=attention_mask, return_dict=False)[0]
    with torch.inference_mode():
        inputs = torch.ones((1, 8), dtype=torch.int64)
        names = ['input_ids', 'attention_mask', 'last_hidden_state']
        torch.onnx.export(Encoder().eval(), (inputs, inputs.clone()), fp, input_names=names[:2],
            output_names=names[2:], opset_version=17, dynamo=False, external_data=False,
            dynamic_axes={k: {0:'batch', 1:'sequence'} for k in names})
elif sys.argv[1] == 'quantize':
    from onnxruntime.quantization import quantize_dynamic, QuantType
    quantize_dynamic(fp, int8, weight_type=QuantType.QInt8, op_types_to_quantize=['MatMul','Gather'])
    files = []
    for name in ['config.json','tokenizer_config.json','tokenizer.json','onnx/model_quantized.onnx']:
        p = root / name
        with p.open('rb') as handle:
            files.append(dict(path=name, bytes=p.stat().st_size, hash=hashlib.file_digest(handle,'sha256').hexdigest()))
    (root / 'manifest.json').write_text(json.dumps(files,indent=4))
    print(files)
else:
    raise SystemExit('Use export or quantize')
