# Prompt 04 model resources and approval options

## Option A — an export of the original model

The pinned Hub revision and file manifest list `model.safetensors` (343,285,496 bytes), `config.json` and `preprocessor_config.json`. Searches by exact repository, author and ONNX variants, including Hugging Face Hub metadata, returned no export with verifiable provenance to this checkpoint. A same-name or same-architecture search match alone is insufficient. Source revision `1b4fccab2c8b83bf6964e394c40f0dcdd21b1d1c`. Upstream weights SHA-256 `3d85c0ef41fc65937401ae1fa5cc37a8ec139754ef5e1e21539603417c6ae29c`. [Pinned files](https://huggingface.co/LaurianeMD/vit-skin-disease/tree/1b4fccab2c8b83bf6964e394c40f0dcdd21b1d1c)

- **Architecture and weights** — Apache-2.0 ViT-Base image classifier fine-tuned from Google ViT Base patch-16/224. The checked config declares 12 transformer layers, 12 attention heads, hidden size 768, GELU, and three input channels. [Model card](https://huggingface.co/LaurianeMD/vit-skin-disease) · [Pinned config](https://huggingface.co/LaurianeMD/vit-skin-disease/blob/1b4fccab2c8b83bf6964e394c40f0dcdd21b1d1c/config.json)
- **Preprocessing** — Resize to 224 × 224 using bilinear resampling (Pillow value 2), rescale pixels by 1/255, and normalize each RGB channel with mean 0.5 and standard deviation 0.5. For the proposed ONNX export, verify a float32 NCHW tensor `[1,3,224,224]` and logits `[1,22]` against the native processor and graph. The published artifact has no ONNX tensor contract yet. [Pinned preprocessor](https://huggingface.co/LaurianeMD/vit-skin-disease/blob/1b4fccab2c8b83bf6964e394c40f0dcdd21b1d1c/preprocessor_config.json)
- **Label order** — 0 Acne, 1 Actinic Keratosis, 2 Benign Tumors, 3 Bullous, 4 Candidiasis, 5 Drug Eruption, 6 Eczema, 7 Infestations Bites, 8 Lichen, 9 Lupus, 10 Moles, 11 Psoriasis, 12 Rosacea, 13 Seborrh Keratoses, 14 Skin Cancer, 15 Sun Sunlight Damage, 16 Tinea, 17 Unknown Normal, 18 Vascular Tumors, 19 Vasculitis, 20 Vitiligo, 21 Warts. [Pinned label map](https://huggingface.co/LaurianeMD/vit-skin-disease/blob/1b4fccab2c8b83bf6964e394c40f0dcdd21b1d1c/config.json)
- **Evidence and limits** — The publisher reports 98.49% internal validation accuracy and restricts intended use to research and education. It describes possible biases in image sources, skin tone, lighting and acquisition devices. There is no verified real-world smartphone, clinical or out-of-distribution evaluation for CareAnywhere. [Model card](https://huggingface.co/LaurianeMD/vit-skin-disease)

## Option B — one-time conversion of the original weights

**Recommended for approval.** It preserves the requested checkpoint and its labels. Optimum ONNX lists ViT image classification support. The export would be done in a disposable tool environment outside the application, using Python with Hugging Face Hub CLI, PyTorch, Transformers, Optimum ONNX, ONNX and ONNX Runtime. The deployed React app remains JavaScript. Commands below are a proposed procedure and were not run. [Optimum ViT support](https://huggingface.co/docs/optimum-onnx/main/onnxruntime/package_reference/modeling) · [Export CLI](https://huggingface.co/docs/optimum-onnx/en/onnx/usage_guides/export_a_model)

```powershell
py -3.11 -m venv .venv-export
.\.venv-export\Scripts\Activate.ps1
python -m pip install torch transformers huggingface_hub "optimum-onnx[onnxruntime]"
hf download LaurianeMD/vit-skin-disease config.json preprocessor_config.json model.safetensors --revision 1b4fccab2c8b83bf6964e394c40f0dcdd21b1d1c --local-dir .\source
Get-FileHash .\source\model.safetensors -Algorithm SHA256
optimum-cli export onnx --model .\source --task image-classification --opset 17 --device cpu .\exported
```

Record actual package versions and source verification. Expected outputs are `model.onnx`, model config and preprocessor config, with any referenced external-data files. Save a manifest of hashes and sizes. Keep the Apache-2.0 license and attribution with the derivative, identify the conversion changes, and review the publisher's intended-use limits and training-data rights. A full-precision graph is expected to be in the hundreds of megabytes. Actual graph size and memory use are unknown until measured.

Run ONNX checker and inspect the actual opset, graph domain, inputs and outputs. Compare identical preprocessed tensors and logits against PyTorch with agreed numeric tolerances, top-K agreement and explicit tie handling. Then compare browser pixel preprocessing against the native path on the same fixtures. Test WASM first, and WebGPU separately against the installed ORT version and its operator table. ViT often uses convolution, matrix multiplication, attention, normalization and softmax. Graph fusions and quantized operators may change provider support. If FP32 parity passes, evaluate dynamic 8-bit weight quantization as a separate optional artifact and recheck label agreement, group-specific errors, file size, memory and latency. [ORT browser providers](https://onnxruntime.ai/docs/tutorials/web/) · [WebGPU operator support](https://github.com/microsoft/onnxruntime/blob/main/js/web/docs/webgpu-operators.md) · [Optimum quantization](https://huggingface.co/docs/optimum-onnx/en/onnxruntime/usage_guides/quantization)

## Option C — alternative checkpoints

| Candidate | Coverage and input | Size, license and browser fit | Evidence and limitation |
| --- | --- | --- | --- |
| [sazio/skin-mole-vit-onnx](https://huggingface.co/sazio/skin-mole-vit-onnx) | Seven HAM10000 dermoscopic lesion classes. ViT Base 224; review the published processor and label map with the specific graph. | 87.0 MB INT8 or 343.4 MB FP32 ONNX. Port declares MIT, and [upstream](https://huggingface.co/Anwarkh1/Skin_Cancer-Image_Classification) declares Apache-2.0. Transformers.js packaging is available. No local runtime test was run. | The port reports under 1% probability shift compared with FP32 on its held-out dermoscopy images. That is a quantization comparison. It changes the product to a dermoscopy research tool with a narrower label set. Review upstream notices and HAM10000 terms before use. |
| [RevelaCap/clinical-skin-condition-v1](https://huggingface.co/RevelaCap/clinical-skin-condition-v1) | EfficientNet-B0 with five broad groups for clinical/macroscopic skin photos, including smartphone photos. Publishes the preprocessing and class map. | 16.35 MB PyTorch state dict. Declares MIT. No ONNX asset in the checked revision. Candidate only if a separate export and verification are approved. | Publisher reports held-out macro-F1 0.6527 on 1,515 images, about 0.43 on its SCIN smartphone subset, and 70 lesion-routing false negatives. Scope and error profile differ from the selected ViT. |
| [Muzammilmac/dermnet-mobilenetv3-small](https://huggingface.co/Muzammilmac/dermnet-mobilenetv3-small) | Training recipe for 23 broad DermNet groups at 224 × 224, including eczema and acne. | Repository provides training code without trained weights or ONNX and lacks Hub license metadata. | No completed training or reported evaluation. Excluded from integration. |

No candidate above is both a verified browser artifact of the original checkpoint and an equivalent validated smartphone classifier. The owner can approve the original-model conversion, supply a provenance-verified export, or separately approve evaluating a narrower alternative with its own limitations. App integration remains pending.

### Alternative label maps and processors

- Sazio IDs 0–6 are benign keratosis-like lesion, basal cell carcinoma, actinic keratosis, vascular lesion, melanocytic nevus, melanoma, and dermatofibroma. Its pinned processor specifies bilinear resize to 224 × 224, scale by 1/255, and RGB mean/std 0.5. The upstream card reports 96.95% internal validation accuracy. Neither that figure nor the port's quantization comparison establishes home-photo performance. [Pinned config](https://huggingface.co/sazio/skin-mole-vit-onnx/resolve/25be9e61a71125de9502648c1f6adceb7a882637/config.json) · [Pinned processor](https://huggingface.co/sazio/skin-mole-vit-onnx/resolve/25be9e61a71125de9502648c1f6adceb7a882637/preprocessor_config.json) · [Upstream evaluation](https://huggingface.co/Anwarkh1/Skin_Cancer-Image_Classification)
- RevelaCap IDs 0–4 are eczema/dermatitis, urticaria/allergic reaction, folliculitis/acne-like, psoriasis/papulosquamous, and lesion recommended for dermoscopic review. Its card specifies resizing to 224 × 224 and ImageNet channel normalization after conversion to a tensor. [Pinned class map](https://huggingface.co/RevelaCap/clinical-skin-condition-v1/resolve/a614ae0c12e8590f06d4f25b529b6b568a517903/class_to_idx.json) · [Model card](https://huggingface.co/RevelaCap/clinical-skin-condition-v1)

## Existing text models

The pinned [E5 ONNX port](https://huggingface.co/Xenova/multilingual-e5-small/tree/761b726dd34fb83930e26aab4e9ac3899aa1fa78) and [Qwen MLC port](https://huggingface.co/mlc-ai/Qwen2.5-1.5B-Instruct-q4f16_1-MLC/tree/9bd564b064631febf14deadcac492efb761d60c3) remain in use. Their licenses, asset sizes, runtime requirements, and SHA-256 verification decisions are described in [Model verification](MODEL_VERIFICATION.md).

## Approved local artifact

Use the generated `tools/modelConversion/work/export/skin-vit-fp32.onnx` with the app's **Install local ONNX file** control. The expected size and checksum are published in [model verification](MODEL_VERIFICATION.md). The original weights are used. The graph is deliberately outside the web build and the app does not request it from a server. An Apache-2.0 redistribution must preserve license/notices and identify changes. The source model's documented research/educational limitations still apply.

## Prompt 05 release defaults

See [offline setup](OFFLINE_SETUP.md) for the verified 1.36 GB model inventory, local installation and hardware requirements. The FP32 graph, E5 and Qwen files remain pinned. The normal production build neither exposes the local PDF directory nor enables experimental skin analysis.
