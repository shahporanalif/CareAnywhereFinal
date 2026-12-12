"""Export the approved original checkpoint without modifying its parameters."""

import argparse
import hashlib
import json
import shutil
from importlib.metadata import version
from pathlib import Path

import onnx
import torch
from huggingface_hub import hf_hub_download
from transformers import ViTForImageClassification

REPO = "LaurianeMD/vit-skin-disease"
REVISION = "1b4fccab2c8b83bf6964e394c40f0dcdd21b1d1c"
WEIGHTS_HASH = "3d85c0ef41fc65937401ae1fa5cc37a8ec139754ef5e1e21539603417c6ae29c"
OPSET = 17
WORK = Path(__file__).resolve().parent / "work"
SOURCE = WORK / "source"
EXPORT = WORK / "export"
GRAPH = EXPORT / "skin-vit-fp32.onnx"


def digest(path):
    with path.open("rb") as handle:
        return hashlib.file_digest(handle, "sha256").hexdigest()


def original_model():
    if digest(SOURCE / "model.safetensors") != WEIGHTS_HASH:
        raise ValueError("The source weight checksum does not match")
    return ViTForImageClassification.from_pretrained(
        SOURCE, local_files_only=True, use_safetensors=True, attn_implementation="eager"
    ).eval()


class Logits(torch.nn.Module):
    def __init__(self, model):
        super().__init__()
        self.model = model

    def forward(self, pixel_values):
        return self.model(pixel_values=pixel_values, return_dict=False)[0]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--inspect-existing', action='store_true')
    args = parser.parse_args()
    SOURCE.mkdir(parents=True, exist_ok=True)
    EXPORT.mkdir(parents=True, exist_ok=True)
    for name in ("config.json", "preprocessor_config.json", "model.safetensors"):
        if not (SOURCE / name).is_file():
            hf_hub_download(REPO, name, revision=REVISION, local_dir=SOURCE)
    torch.set_num_threads(4)
    model = original_model()
    if model.config.image_size != 224 or model.config.num_labels != 22:
        raise ValueError("Unexpected preprocessing dimensions or label count")
    inputs = torch.zeros((1, 3, 224, 224), dtype=torch.float32)
    if not args.inspect_existing:
        with torch.inference_mode():
            torch.onnx.export(
                Logits(model).eval(), (inputs,), GRAPH, input_names=["pixel_values"],
                output_names=["logits"], opset_version=OPSET, dynamo=False, external_data=False,
            )
    graph = onnx.load(GRAPH, load_external_data=False)
    domains = {entry.domain: entry.version for entry in graph.opset_import}
    if domains != {"": OPSET}:
        raise ValueError(f"Unexpected operator domains: {domains}")
    if any(weight.data_location == onnx.TensorProto.EXTERNAL for weight in graph.graph.initializer):
        raise ValueError("The browser graph must be self-contained")
    for name in ("config.json", "preprocessor_config.json"):
        shutil.copyfile(SOURCE / name, EXPORT / name)
    metadata = {
        "repo": REPO, "revision": REVISION, "opset": OPSET,
        "weightsSha256": WEIGHTS_HASH,
        "labels": [model.config.id2label[i] for i in range(22)],
        "operators": sorted({node.op_type for node in graph.graph.node}),
        "dependencies": {name: version(name) for name in (
            "torch", "transformers", "huggingface_hub", "onnx", "pillow", "numpy"
        )},
        "files": {
            path.name: {"bytes": path.stat().st_size, "sha256": digest(path)}
            for path in (GRAPH, EXPORT / "config.json", EXPORT / "preprocessor_config.json")
        },
    }
    (EXPORT / "manifest.json").write_text(json.dumps(metadata, indent=4) + "\n", encoding="utf-8")
    print(json.dumps(metadata, indent=4))


if __name__ == "__main__":
    main()



