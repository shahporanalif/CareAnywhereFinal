# CareAnywhere skin model conversion

This isolated tool exports the original LaurianeMD checkpoint at revision
1b4fccab2c8b83bf6964e394c40f0dcdd21b1d1c. The application itself uses JavaScript.
The scripts use pinned Safetensors weights, disable remote loading for the
model constructor, and do not train or modify model weights.

## Setup and commands

Use 64-bit Python 3.12 and Node.js 22 with the frontend dependencies installed. Run these commands from the repository root.
The environment and artifacts are ignored by Git.

```powershell
python3.12 -m venv tools/modelConversion/.venv
$python = 'tools/modelConversion/.venv/Scripts/python.exe'
& $python -m pip install --index-url https://download.pytorch.org/whl/cpu "torch==2.7.1"
& $python -m pip install -r tools/modelConversion/requirements.txt
& $python tools/modelConversion/convertSkinModel.py
& $python tools/modelConversion/verifySkinModel.py
```

The exporter verifies the original weight SHA-256, exports at ONNX opset 17,
checks parsed graph structure and the standard ONNX operator domain, and records the artifact files, sizes, digests, exact
label order and dependency versions in `work/export/manifest.json`.
The parity check loads the graph in ONNX Runtime Web WASM and verifies FP32 tensor contracts, consistency with the original
PyTorch logits (absolute tolerance 0.00015, relative tolerance 0.00005),
identical ordered top five, and repeated runs. It includes generated PNG, JPEG
and WebP fixtures and accepts optional rights-cleared test paths. The tests
validate technical parity and do not establish diagnostic performance.

The checkpoint declares Apache-2.0. The license permits use, adaptation and
redistribution subject to its conditions, including notices and marking
modifications. The author describes research and education use and excludes
clinical use. Keep any model graph distribution separate from source and
retain the upstream attribution, license, and conversion changes.

[Original model card](https://huggingface.co/LaurianeMD/vit-skin-disease) ·
[Apache-2.0 license](https://www.apache.org/licenses/LICENSE-2.0)

The Windows native ONNX Runtime DLL failed during initialization and the native
ONNX checker process exited with an access violation. The graph was inspected
through its protobuf and loaded and executed by the app's ONNX Runtime Web
WASM version. The result uses this practical validation path.

To use the export, select `work/export/skin-vit-fp32.onnx` with **Offline resources
→ Install local ONNX file**. The app verifies its exact SHA-256 before caching
it. The checkpoint, model binary and fixture files are excluded from source
control and the public app. Keep published medical photos out of the app unless
their reuse, consent and attribution have been separately reviewed.
