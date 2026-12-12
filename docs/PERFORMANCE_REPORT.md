# Offline performance report

These are single-device development measurements and do not establish clinical quality or device compatibility elsewhere. Source assets are unchanged.

## Prompt 05 offline browser measurements

| Measurement | Observed |
| --- | --- |
| Synthetic PDF indexing | 1,646 ms for three pages, with E5 reused across pages |
| English E5 initialization / embedding | 1,200 ms / 59 ms |
| English vector scoring and ranking | 2.8 ms |
| English Qwen initialization | 3,569 ms |
| English Qwen first visible generated token in worker | 7,311 ms after request start |
| English Qwen decode / request | 4.65 tokens/s / 7,742 ms |
| English complete technical RAG | 12,955 ms |
| Bangla with source term E5 initialization / embedding | 1,283 ms / 60 ms |
| Bangla with source term complete technical RAG | 17,079 ms |
| Bangla with source term Qwen request / decode | 12,017 ms / 4.45 tokens/s |

The Qwen time-to-first-token above includes prompt processing and grammar setup. No independent shader compilation measurement was taken in this phase. Qwen timings refer to generated source IDs. The UI waits for final validation rather than rendering streamed guesses. The Bangla fixture with no shared lexical term failed the retrieval threshold; its abstention was persisted, and no generated answer was shown.

## Phase 04 baselines retained

The pinned Qwen baseline was 3.05 s initialization, 2.83 s to first token, 7.67 s for 24 tokens and 4.75 decode tokens/s. The skin baseline on one image measured 879 ms setup and 1,561 ms WASM inference, or 1,323 ms setup and 979 ms WebGPU inference. FP32 remains the only enabled vision artifact.

## Lifecycle

Controlled Web Locks serialize large-model work across participating tabs. Without Web Locks, the queue is per tab. E5 stays warm across indexing pages and batches during one import. The app terminates per-request workers after release or cancellation. In a separate nonmedical probe, a single resident E5 worker took 1,281.3 ms to initialize and 51.8 ms for its first embedding, then 27.7 ms for its second. A single resident Qwen engine took 2,932.3 ms to initialize. Its first identical 29-token prompt took 2,620.5 ms to first token and 4,776.0 ms total at 5.11 tokens/s. The second took 2,418.3 ms to first token and 4,443.7 ms total at 5.44 tokens/s. Each generated 12 tokens. These timings measure engine reuse in the probe. Repeated same-origin requests reuse verified disk cache, while model sessions themselves start cold. Long image-plus-text retrieval uses separate text and image-hint queries. The app bounds source context and avoids React updates for grammar tokens awaiting validation.

Peak GPU memory was not available from standard browser APIs. Earlier adapter disappearance was observed but a cause has not been isolated. The app checks current adapter eligibility and preserves the appropriate fallback. Quantized vision variants were not installed or proposed. Native ONNX tooling failure is documented in the verification report.

The cache-only image-only QA run used WebGPU (1,220 ms initialization, 494 ms inference), returned a page 3 excerpt, and finished in **18,504 ms**. The image-plus-text run used WebGPU (1,068 ms initialization, 490 ms inference), returned the page 1 lantern excerpt and finished in **20,286 ms**. The combined run measured 1,464 ms E5 initialization, 146 ms embedding, 1.9 ms retrieval, 3,614 ms Qwen initialization and 14,669 ms Qwen selection at 4.70 decode tokens/s.
