# Vision audit before modification

Composer → checkedImage (JPEG, PNG, WebP headers, 5 MiB, 96 px short side, 16 MP) → bitmap re-encode → Assistant → Dexie → answerWithImage → skinClient → single-use module worker → rankSkin → answerQuestion. The original path saved each accepted photo with its chat. Workspace requires build enablement and local consent. Readiness, E5 and a matching indexed book gate image-assisted answers. Qwen selects an excerpt ID. Only app-owned references should reach the user.

LaurianeMD/vit-skin-disease FP32, 343400446 bytes. See src/utils/ai/skinArtifact.js for revision, checksum and all 22 ordered labels. skinCache verifies local installs and keys Cache Storage by hash. No local ONNX file found in this checkout. Conversion tools live in tools/modelConversion. Research only per [verification](MODEL_VERIFICATION.md).

Worker white-composites RGB, uses separable antialiased bilinear resize to 224 square, CHW scaling to [-1,1], percentile spread and Laplacian detail gates. Session consumes pixel_values, returns logits. WebGPU adapter → single-thread WASM fallback, tensor disposal and session release. Original ranker suppresses class 17 and gaps below 0.35, otherwise returns three labels regardless of absolute support. No calibration, semantic region/OOD gate, explanation tensors, masks or eye runtime. Two CDC tinea fixtures ranked Infestations Bites even before conversion. Conversion parity cannot fix this.

Costs include full-resolution copies, graph materialization, worker startup and session recreation. Historical timings in [performance](PERFORMANCE_REPORT.md). Baseline test/skin.test.js covers malformed headers, pixels and rank semantics. Existing lifecycle, offline, knowledge and transfer tests cover supporting infrastructure. CPU and retrieval benchmarks do not measure vision validity.

Plan in dependency order: gate quality before caching, strengthen abstention, separate evidence from hints, build optional overlays and independent modality contracts, route symptom warnings before inference, bound memory, test and evaluate with separated cohorts. Keep clinical release blocked.
