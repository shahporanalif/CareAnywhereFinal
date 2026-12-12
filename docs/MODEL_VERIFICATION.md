# Model verification

Repository metadata was checked using Hugging Face's published model files and API. MB uses decimal bytes. Model downloads are opt-in from Offline resources.

## Skin image model

[LaurianeMD/vit-skin-disease](https://huggingface.co/LaurianeMD/vit-skin-disease/tree/1b4fccab2c8b83bf6964e394c40f0dcdd21b1d1c) declares Apache-2.0 and provides about 343.3 MB of Safetensors weights, a ViT configuration, and image preprocessing configuration. This revision contains no ONNX export. It targets PyTorch Transformers and the publisher reports training on an Nvidia T4. Browser or production hardware has not been validated. The model card restricts intended use to research and education with no real medical diagnosis.

Options requiring owner approval:

- Export the requested ViT checkpoint to ONNX as an offline packaging step using [Optimum ONNX ViT support](https://huggingface.co/docs/optimum-onnx/main/onnxruntime/package_reference/modeling), then verify predictions against the original weights and review licensing, dataset rights, and suitability. The application remains JavaScript-only.
- Evaluate [sazio/skin-mole-vit-onnx](https://huggingface.co/sazio/skin-mole-vit-onnx) as a browser-research candidate. The packaged model has a different, seven-class lesion scope and is not validated for clinical use. Review upstream training-data, rights and accuracy before considering adoption.

## Text embedding model

[intfloat/multilingual-e5-small](https://huggingface.co/intfloat/multilingual-e5-small/tree/614241f622f53c4eeff9890bdc4f31cfecc418b3) declares MIT. It publishes 470.6 MB Safetensors and about 470.3 MB full-precision ONNX weights, with additional server/CPU variants. The requested [Xenova/multilingual-e5-small](https://huggingface.co/Xenova/multilingual-e5-small/tree/761b726dd34fb83930e26aab4e9ac3899aa1fa78) port identifies the upstream E5 model. The port has no separate license declaration in Hub metadata. Keep upstream attribution and confirm redistribution terms before public release.

CareAnywhere caches the pinned port's `onnx/model_quantized.onnx` (118,308,185 bytes) and its configuration, tokenizer and tokenizer configuration (about 135.4 MB in all). The model and tokenizer have official SHA-256 hashes. Other files use the published byte counts at the pinned revision. The ONNX package targets Transformers.js and the CPU/WebAssembly path does not require WebGPU. Prompt 02 detects browser prerequisites and caches the files. Runtime initialization, production memory sizing, and inference tests are deferred.

## Language model

[Qwen/Qwen2.5-1.5B-Instruct](https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct/tree/989aa7980e4cf806f80c7fef2b1adb7bc71aa306) declares Apache-2.0. Its 3.09 GB Safetensors checkpoint targets Python Transformers.

The requested [mlc-ai/Qwen2.5-1.5B-Instruct-q4f16_1-MLC](https://huggingface.co/mlc-ai/Qwen2.5-1.5B-Instruct-q4f16_1-MLC/tree/9bd564b064631febf14deadcac492efb761d60c3) port has no separate license declaration in Hub metadata and relies on the upstream license and attribution. The model is listed in [WebLLM's built-in registry](https://webllm.mlc.ai/models/). The installed WebLLM 0.2.89 registry supplies the `Qwen2-1.5B-Instruct-q4f16_1_cs1k-webgpu.wasm` library, a context window of 4096, and an estimated 1,629.75 MB VRAM requirement. The device check requires a WebGPU adapter with `shader-f16`. Driver support, browser limits and actual available memory are confirmed when the runtime loads.

The setup requires about 881.9 MB of model files including 30 tensor shards, tensor manifest, chat configuration, tokenizer JSON and the runtime WASM library. The registered worker loads the requested model and lets WebLLM manage its cache. It verifies config, tokenizer and WASM via WebLLM's SRI configuration, then validates the manifest and all tensor shard hashes. The browser was checked for compatibility and the download workflow was tested with fixtures. A full Qwen download and GPU initialization were not run during this phase.

## Prompt 03 runtime results

- E5 completed its full verified 135.4 MB download through the existing manager (16.6 s in the host download run). The browser WebAssembly worker generated two normalized 384-dimensional vectors from English and Bangla in 1,667 ms including initialization, using cached model assets and local runtime files.
- Qwen completed its full verified 881.9 MB download. With an inference worker that rejects network fetches, WebLLM reloaded the cache in 2,760 ms and returned the expected arithmetic result (two completion tokens in 32,268 ms) on the test WebGPU device. These timings describe this device and test input.
- A synthetic PDF was indexed and queried in both languages. The approved medical PDF was absent, so these runs do not validate the actual book or medical answers.

## Prompt 04 gate

The exact-checkpoint search found no browser export with verified provenance. The original config, label order, preprocessor and source weight hash were reverified. See [model resources](MODEL_RESOURCES.md) for the recommendation to approve a one-time original-weight conversion and the comparison with narrower alternatives. No image artifact was downloaded, converted, substituted or integrated.

## Approved conversion

The owner approved the isolated conversion of the pinned original checkpoint. The export is a 343,400,446-byte FP32 ONNX graph, standard opset 17, SHA-256 `7954ba4728725b3633e268b32728165c705169fced9233632d7fc4d4b8430c6c`. It preserves the 22-class output head and original label order. Input is `pixel_values` float32 NCHW `[1,3,224,224]`. Output is `logits` float32 `[1,22]`.

Export ran with Python 3.12.10, PyTorch 2.7.1+cpu, Transformers 4.52.4, huggingface_hub 0.33.4, ONNX 1.18.0, Pillow 11.3.0 and NumPy 2.2.6. The original checkpoint SHA-256 was checked. The export ran with cached inputs and Hub networking disabled. The original config and image processor were preserved and hashed. The graph has 540 nodes and uses standard ONNX ops including convolution, normalization, matrix multiplication and softmax. The native checker exited with an access violation on this host, and ONNX Runtime 1.22.1's native DLL did not initialize. Actual execution and shape validation succeeded through ONNX Runtime Web `1.31.0-dev.20260914-8d85527a0` WASM.

The initial five non-clinical fixtures produced the same ordered top five and repeatable WASM results at `atol=0.00015` and `rtol=0.00005`. Maximum absolute logit delta was 0.00000763. One-thread WASM ran in 1.45–1.48 s per fixture after an 851 ms load. This evaluates output parity on identical preprocessed tensors. See [conversion commands](../tools/modelConversion/README.md).

Only the verified FP32 model is enabled. Quantization remains an optional experiment. The native quantization package requires the same failed Windows ONNX Runtime import, and quantized operator compatibility, score drift and clinical-subgroup effects have not been evaluated. No quantized asset is distributed.

### Extended parity on published test photographs

The same PyTorch-versus-WASM checks passed on two additional non-identifying images from CDC's Public Health Image Library. The seven-case maximum absolute logit delta was 0.00001622. All seven matched the original model's ordered top five and had repeatable WASM output. The one-thread WASM run loaded in 1,007 ms and used approximately 1.48–1.83 s per inference. The graph was checked in WASM with networking blocked.

The pinned checkpoint's top result was `Infestations Bites` for both CDC tinea cases. `Tinea` was outside the top five for 24379 and fourth for 4811. The converted runtime preserved that error. The images were used for local technical testing and are not shipped as app reference images. [CDC PHIL 24379](https://wwwn.cdc.gov/phil/Details.aspx?pid=24379) · [CDC PHIL 4811](https://wwwn.cdc.gov/phil/Details.aspx?pid=4811)

Prompt 05 preserved the exact weight inventory. Real cache-only Qwen and E5 produced validated synthetic excerpt selections in English and Bangla queries, and image-assisted browser verification used the same FP32 skin graph. Medical verification and clinical readiness remain blocked. [Test report](TEST_REPORT.md)
