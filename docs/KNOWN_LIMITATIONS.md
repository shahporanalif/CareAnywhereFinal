# Known limitations

- Skin inference is available for research and education with the verified local FP32 export. Both clinical fixtures exposed the original model's classification error. Medical use, general non-skin detection and deployment-specific validation remain open. Authorized reference images are unavailable.
- The named `Medical_book.pdf` remains absent. Other PDFs are present in `public/knowledge`; they were not imported or evaluated. Vite copies files in that public directory to the build output, although the PWA does not precache them. Verify rights and intended access before deploying these assets. Existing synthetic fixture evidence does not establish medical accuracy.
- Prompt 03 measured the Qwen load at 2.76 seconds and the streamed request at 32.27 seconds for two completion tokens before a later adapter check failed. The 32.27-second figure measures the entire request and cannot be interpreted as steady-state decode throughput. A completed Qwen-generated answer through combined medical RAG remains unverified.
- Unsupported hardware and low-memory branches have fixture coverage. Observed WebGPU availability can change across sessions. Shader compile time, isolated prefill time, first-token latency, decode rate and peak GPU memory require separate measurements.
- IndexedDB lacks application-managed encryption. Signed offline grants, authenticated workspace isolation, versioned retention and clinical evaluation remain required before release.

## Prompt 04 performance observations

- Windows reported Intel UHD Graphics 630 with driver 31.0.101.2140 and status OK. Chromium exposed a WebGPU adapter with shader-f16 during this check. The host driver report does not identify which adapter Chromium selected. The previous adapter loss was not reproduced or diagnosed.
- The existing cache-only Qwen diagnostic reported 2.898 s to load and 2.954 s for the two-token request. Prompt 03 had reported 2.76 s and 32.27 s respectively. The wall time varies across runs and does not isolate the reason for the earlier result.
- A temporary cache-only browser probe used the same pinned Qwen model and runtime, a non-medical 32-token prompt, and a 24-token output cap. It measured 3.053 s reload, 2.825 s to first visible text, about 2.822 s WebLLM prefill, 11.34 prompt tokens/s, 4.75 decode tokens/s, and 7.674 s total request time. The four asynchronous compute pipeline calls observed during reload spanned 48 ms. That window is not an exhaustive shader compile measurement. Physical GPU usage and peak memory were unavailable. The probe was removed.
- The model registry's approximately 1.63 GB Qwen VRAM estimate is a planning number. Peak memory and concurrent effects were not measured. The app runs the models sequentially. Prefer releasing vision resources before embedding and generation, then compare cold and warm runs on supported and constrained devices. [WebLLM model registry](https://webllm.mlc.ai/models/) · [WebLLM timing implementation](https://github.com/mlc-ai/web-llm/blob/main/src/engine.ts)

## Prompt 04 conversion follow-up

The FP32 browser model requires about 343.4 MB of persistent origin storage,
plus transient model/runtime memory. Hardware support and memory availability
can change. Both WebGPU and WASM succeeded on the verification browser. WASM
served as a real fallback while the WebGPU runtime asset mismatch was being
resolved. Quality rejection and the Unknown Normal abstention path cannot
establish suitability for arbitrary uploaded images.

The owner-provided `Medical_book.pdf` remains missing. Only a labeled synthetic
PDF was used for retrieval verification. The two CDC photos were used as
rights-cleared test fixtures. The approved book, clinical reference images and model binary are not bundled. Existing unrelated files in public/knowledge still follow the default Vite copy behavior.


## Prompt 05 limitations

The bounded extractive Qwen workflow passed synthetic English and mixed-term Bangla checks. It does not translate the quote, produce clinical prose, or establish medical RAG accuracy. One fully Bangla synthetic query abstained. The native preprocessing access violation, missing authorized book, unvalidated vision model, unavailable peak memory metrics, and pending encryption/authentication/clinical review are release gates. [Test report](TEST_REPORT.md)
