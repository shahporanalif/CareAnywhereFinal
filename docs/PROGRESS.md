# Progress

## Prompt 01

- Created the root project rules, documentation, and requested frontend structure.
- Implemented the responsive assistant and navigation, route pages, light/dark/system preferences, and centralized English/Bangla localization.
- Added a keyboard-accessible composer, attachment preview and removal, model availability and retry states, and reusable assistant response blocks.
- Added local text conversation history and search. Assistant output requires a real model, and the account forms are previews.
- `npm run lint` and `npm run build` passed. Vite ran on port 5175. Browser checks covered the assistant and retry state, saved history after reload, search, image preview and removal, all additional pages, Bangla, dark mode, and the mobile drawer at 390 px.

## Prompt 02

- Added the installable production PWA, revisioned service-worker app shell, offline navigation and fallback, application update handling, and app-cache health/recovery.
- Added a versioned Dexie database, automatic prior-history migration, local image storage, conversation CRUD, exports and medical-data deletion. Added the future signed offline-session boundary.
- Verified the five requested model repositories and added opt-in browser downloads for pinned E5 and Qwen artifacts. Downloads show transfer progress, support cancellation and retry, check device/storage, and verify artifacts before marking them cached.
- Ran lint, eight automated tests and the production build. Tests cover migration, IndexedDB persistence, attachments, export, rollback, deletion and isolation, download failure and retry, insufficient storage, unsupported devices, integrity failures, and cache recovery.
- Browser verification confirmed first-load service-worker setup and offline reload of the resources and chat routes with the preview server stopped. Text, renamed chat and image were persisted across reload. The browser also detected and applied a newer service worker, preserving chat history. Native OS-level installation was not exercised in the in-app browser.



## Prompt 03

- Added local PDF import, PDF.js extraction and page preservation, token-based chunking, resumable E5 indexing, IndexedDB vector search, and source-backed answers. Integrated cache-only WebLLM streaming, cancellation and retrieval-only fallback. Added a native Node preprocessing script.
- Lint, 16 automated tests and production build passed. Tests use real PDF.js for extraction and fixtures for worker streaming, cancellation, citation rejection, storage and memory failure.
- Completed both full model downloads and real browser inference. The verified 135.4 MB E5 host download took 16.6 s. The browser produced normalized 384-dimensional vectors for English and Bangla in 1,667 ms including initialization. Qwen's verified download was 881.9 MB. Qwen initialized in 2,760 ms and generated the correct arithmetic answer in 32,268 ms for two output tokens.
- Medical_book.pdf was absent. A synthetic, non-medical two-page PDF indexed with real E5. The English question retrieved page 1 in about 2.0 s, the Bangla question retrieved page 2, and an unrelated question returned insufficient evidence.
- With the preview server stopped, the PWA reloaded its shell and index. One synthetic query entered Qwen generation after 1.82 s, then persisted the verified page 1 excerpt through fallback. A second live request was stopped. The first response and its cited page survived reload. The inference workers block external network access. After the final build update the browser stopped exposing a compatible WebGPU adapter. The final build returned validated excerpts, so a completed Qwen answer through the combined RAG path was not verified.

## Remaining

- Import the authorized book and evaluate retrieval relevance, answer quality and clinical safety on it. Medical accuracy was not validated.
- Native ONNX initialization did not complete on the test Windows host. The optional Node preprocessor needs a compatible host for an end-to-end run. The browser WASM runtime completed inference.
- Physical low-memory and unsupported-device testing remains pending. Tests use fixtures for these error paths. Scanned PDFs require a searchable text layer.
- The skin ViT ONNX blocker and alternatives are unchanged. Signed offline sessions and encryption remain public-release requirements.
## Prompt 04 — initial model verification before approval

- Verified the original ViT revision, label order, image processor, declared license and source weight hash. No provenance-verified browser artifact was found. Prepared a one-time conversion plan and compared alternatives. See [model resources](MODEL_RESOURCES.md) and [image analysis](IMAGE_ANALYSIS.md).
- Re-ran lint, the 16 existing automated tests, and the production build. In a browser the existing app reloaded with its cache and conversation history after stopping the preview server.
- The browser exposed shader-f16 during the retest. The cache-only Qwen diagnostic measured 2.898 s reload and 2.954 s for two tokens. The separate local probe measured 3.053 s reload, 2.825 s first visible token, 2.822 s prefill, 4.75 decoded tokens/s, and 7.674 s total for 24 tokens. Four asynchronous pipeline calls spanned 48 ms. The earlier adapter loss and peak GPU memory remain unmeasured. See [known limitations](KNOWN_LIMITATIONS.md).
- The named medical book and authorized reference images remain unavailable. Other local PDFs were left unmodified and unindexed. The standalone Qwen benchmark does not verify an end-to-end generated RAG answer.
- Stopped at model verification. No skin weights were downloaded, converted or integrated. Image inference, label tests on real photos, multimodal retrieval and its memory impact remain pending. Prompt 05 has not started.



## Prompt 04 — approved conversion and app integration

- Exported the pinned checkpoint to local, self-contained FP32 ONNX opset 17 (343,400,446 bytes). Validated the shape and executed parity tests with WASM after the Windows native checker and ORT DLL failed. Seven fixtures matched the ordered top five, with maximum absolute logit difference 0.00001622. The clinical fixtures revealed original-model classification errors. See [model verification](MODEL_VERIFICATION.md).
- Added integrity-checked local installation using the existing model manager, local re-encoded attachments, photo confirmation, quality checks, and sequential image, E5 and Qwen workers. Image label hints supplement the text query. Existing citation validation, retrieval-only fallback and IndexedDB remain in place.
- Measured real deployed WASM and WebGPU inference on the same skin photo. WASM loaded in 879 ms and inferred in 1,561 ms. WebGPU loaded in 1,323 ms and inferred in 979 ms. Both returned the same ordered model suggestions. Invalid JPEG, low-detail input and unrelated project icon cases were exercised.
- Verified an actual image-only synthetic RAG run with saved page-cited fallback after Qwen output failed the citation check. The final PWA reloaded without the preview server and completed a combined input using cached WebGPU vision, E5 retrieval and page-cited fallback. Reload restored the saved image and cites, and offline text-only retrieval still rejected an unrelated question. The subsequent E5 diagnostic took 1,305 ms. Qwen then completed its local arithmetic check with 2,746 ms reload and 2,775 ms for two tokens. These sequential timings do not measure peak memory or concurrent contention. The authorized medical book, reference figures, and clinical validation are still unavailable.
- All 20 automated tests, lint and the production build passed. Prompt 05 has not started.



## Prompt 05

- Replaced free-form citation generation with verified source-ID selection and full provenance. Real offline Qwen selected exact synthetic excerpts for English, mixed-term Bangla, image-only and image-plus-text inputs. A source containing an injected instruction fell back to attributed excerpts. One Bangla query abstained.
- Added readiness modes, verified book rebuilding, stable experimental vision controls, persistent storage requests, and serialized worker lifecycle.
- Isolated release assets, added production CSP and blocked embedded Markdown content from loading externally. The advisory check found no production dependency advisories after separating the build-only plugin. Build-chain advisories remain documented.
- Validated the cached QA build with the preview server stopped. Cancellation, reload, saved attachments, responsive breakpoints, localization and experimental controls were checked. All 25 automated tests passed.
- The authorized medical book, validated clinical performance, protected medical storage, and real authentication remain release blockers. [Final delivery](FINAL_DELIVERY.md) · [Test report](TEST_REPORT.md)

## Offline setup and navigation follow-up

- Pinned Offline Resources above chat history, linked the header status, and added first-time setup with local PDF import and confirmation-gated model controls.
- Unified chat, indexing and resource readiness checks around the existing model manager and live IndexedDB index state. Unsupported questions stay unsent and urgent text can still receive the local safety notice.
- Added origin troubleshooting, offline re-verification of complete Qwen caches with missing metadata, and actual progress in setup. Browser checks found cached models on the previous origin and missing models on a clean port.

## Offline provider compatibility

- Added real inference checks before E5 and GPU Qwen readiness, bounded diagnostics, cache-preserving failure handling, and retrieval fallback when language inference fails.
- Added a compatibility-based, confirmation-gated install plan, expandable technical information, and per-resource controls and progress.
- Downloaded and ran the approved INT8 CPU model with browser WASM, including with WebGPU hidden. The constrained benchmark got 4/9 exact results and 0/3 abstention cases. The candidate remains outside production. [CPU benchmark](CPU_BENCHMARK.md)
- Reloaded the QA PWA with the server stopped and verified cached GPU inference and cited answers for English and mixed Bangla-English. A fully Bangla query abstained. A separate failed GPU verification run still returned cited retrieval-only excerpts.

## Bangla retrieval investigation

- Ran 86 synthetic cases with the existing cached E5 worker, isolated source ranking from language model selection, and measured the threshold and excerpt truncation failure modes. Added a QA-only benchmark harness and an implementation plan for approval. Production architecture is unchanged. [Synthetic retrieval report](RETRIEVAL_BENCHMARK.md)

## Vision screening research increment

Reviewed the [pre-change audit](computer-vision-audit.md) and implemented the [vision workflow](vision-architecture.md). Added quality preflight, optional photo retention, experimental warnings, score gates, explicit eye refusal, evaluation scripts and optional research contracts. No new medical model or dataset installed. Existing release build gates remain.

Verification on this checkout: npm run lint passed, npm test passed 35/35, npm run build passed with 18 precache entries and a Vite inlineDynamicImports deprecation warning. An isolated local Chrome smoke check in a 375 px iframe used a generated checkerboard. First virtual-time run stopped before the photo control appeared. Real-time run verified the live emergency override, image preview, both unsupported eye warnings, unchecked skin photo persistence and removal. No new real clinical inference, camera, disconnected reload or physical phone verification.

### Change inventory relative to frontEnd/react

Modified files
- package.json and package-lock.json (declare already locked sharp 0.35.6 as a direct development dependency)
- src/components/chatBot/inputs/Composer.jsx, src/pages/Assistant.jsx, src/index.css
- src/utils/ai/answerWithImage.js, skinClient.js, skinImageInput.js and skinRanking.js
- src/utils/workers/skin.worker.js
- ../../docs/PROGRESS.md

New files
- src/utils/vision/copy.js, maps.js, quality.js, runtime.js, scores.js and urgency/index.js
- src/components/common/VisionOverlay.jsx
- scripts/vision-data.js, scripts/vision-evaluate.js and test/vision.test.js
- ../../docs/computer-vision-audit.md, vision-architecture.md, skin-models.md, eye-models.md, dataset-preparation.md, image-quality-assessment.md, explainable-ai.md, clinical-urgency-engine.md, vision-model-evaluation.md and offline-vision-inference.md

Next gate: independent review of the emergency prompts and matched licensed cohorts with patient-level holdouts. Retain clinical release restrictions.

## Windows WebGPU adapter compatibility

WebLLM's bundled TVM request now omits powerPreference on Windows via a scoped Vite transform in development and worker builds. The embedding worker also clears the Transformers.js default on Windows. No console filter or GPU disablement. Recheck the transform when updating WebLLM. Verified dev transform and production worker output, lint, 36 tests and PWA build. Live console during cached inference remains unverified.

## Offline answer and Qwen diagnostics

Header and chat distinguish Qwen availability from E5 cache state. Verify and infer with 90-second limits, recheck language readiness after embedding, and surface missing, incompatible, unverified, failed or pending states. Qwen composes a constrained plan for one or two independently cited source sentences and an optional localized follow-up. Retrieval-only responses can highlight a matching sentence. Full excerpts remain expandable. No free-form clinical generation. New brief tests cover citation integrity, rejection and readiness. Lint, 38 tests and PWA build passed. Live profile unavailable (browser connection error). New grammar and timing still need a real cached Qwen offline test.

## Skin prediction before symptom lookup

Image turns now stop when the attachment is missing, disabled, unconfirmed, uncertain or failed. The accepted top label drives E5 symptom retrieval. A cited answer sentence requires the explicit label and a symptom marker. Lexical matching can miss synonyms or translations and cannot prove clinical relevance. Text-only turns remain independent. The composer links to Settings and the skin resource. Local .env.development.local permits research opt-in, production remains off.

Reproduced the pinned FP32 ONNX graph from matching local weights in tools/modelConversion/work/export/skin-vit-fp32.onnx. SHA-256, all 22 labels and top-five ordering matched. Real ONNX Runtime Web WASM parity passed on three synthetic fixtures (4.58 s initialization, 3.05–4.46 s inference). See work/export/parity.json. No patient image was evaluated. Browser import and clinical validation remain outstanding. Lint, 40 tests and PWA build passed.

## Discoverable skin opt-in

Shared SkinSwitch now appears first in Settings and beside the local ONNX installer. Both use the same workspace preference. Release gates remain unchanged. Verified both switches rendered enabled for interaction in isolated Chrome on localhost port 5173. Lint, tests and production PWA build passed.
