# Offline CPU language benchmark

## Artifact and setup

Qwen2.5-0.5B-Instruct INT8 export from `onnx-community`, revision `22942cb7d7ba4cc81bb4673549ca4d4614469b5e`. The authorized download completed. The ONNX graph was **512,096,557 bytes**, with SHA-256 `41834041ab1b29eff9fc592f1a29a1844133aea35832ea9fa91682be13016100`. The graph plus tokenizer and configuration totaled **519,136,999 bytes**, about 519.1 MB decimal. The upstream checkpoint is Apache 2.0. [ONNX export](https://huggingface.co/onnx-community/Qwen2.5-0.5B-Instruct/tree/22942cb7d7ba4cc81bb4673549ca4d4614469b5e) · [Upstream checkpoint](https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct)

Windows desktop, Chromium-based in-app browser, 12 logical cores and 16 GB device-memory bucket reported by the browser. The existing Transformers.js and ONNX Runtime Web versions ran a single-threaded WASM session in a dedicated worker. Browser Cache Storage provided all model files, and the worker's fetch policy permitted only the local WASM runtime assets. With WebGPU hidden inside the worker, the same WASM inference completed. This tested provider independence on the same desktop. No physical CPU-only hardware or mobile browser was measured.

| Run | Cold model init | First token | Query duration | English | Bangla | Mixed | Abstention |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Exact free output | 3.59 s | 3.47–4.62 s | 3.94–6.09 s | 0/3 | 1/3 | 0/3 | 0/3 |
| Three constrained labels, WebGPU hidden | 3.02 s | 3.75–4.39 s | 3.75–4.39 s | 2/3 | 0/3 | 2/3 | 0/3 |

The unrestricted run generated 2–10 tokens per case. The constrained run generated one token per case and mapped the allowed labels to the two source IDs and abstention. Both runs reused one session for nine cases. The longest main-thread timer intervals were 64.3 and 63.8 ms on a 50 ms timer. Main-thread JavaScript heap readings at completion were about 6.2 MB and 5.6 MB. Those readings exclude worker/WASM memory, so peak model memory was unavailable. The benchmark did not measure pressured memory or mobile responsiveness.

## Decision

The constrained run chose an unrelated source in each of the three unavailable-information cases and abstained on both answerable Bangla questions. A valid choice token does not establish relevance. This artifact stays out of the production model catalog. A different large candidate requires separate approval. The synthetic tests measured technical behavior and provide no clinical validation. The authorized `Medical_book.pdf` remains absent.

## Application verification

- GPU mode passed the cached WebLLM smoke test in the desktop browser. After stopping the preview server, the QA PWA reloaded, verified GPU inference again, and selected the exact synthetic excerpt on page 1 for an English question in **11.55 s** and a mixed Bangla-English question in **14.24 s**. The fully Bangla lantern question abstained in **1.25 s**.
- A prior verification run that failed to verify Qwen stayed in retrieval-only mode. The app returned the indexed excerpt with a page citation in English and after reloading with the server stopped for a mixed Bangla-English question.
- The browser worker denied inference-time model fetches. The desktop's network adapter remained enabled. Host-wide internet disconnection, physical memory pressure, physical CPU-only hardware and mobile-device inference were not verified. Automated fixtures exercise adapter errors, storage limits, interrupted transfers, worker cancellation and malformed data.

## Reproduction

The local Vite benchmark is at `frontEnd/react/test/cpu-benchmark/index.html`. Put the five downloaded files under `frontEnd/react/node_modules/.cache/careanywhere-cpu` while retaining the `onnx/` subpath. Run Vite bound to loopback, open `/test/cpu-benchmark/`, and cache the local assets before running. This retained harness runs the constrained selection check. It is excluded from the Vite production entry point.

Production checks passed lint, all 26 automated tests, and the PWA build. On an empty production origin, a transfer was cancelled before installation completed. The final release uses an in-page confirmation. The browser showed the 1.02 GB upper bound, required a separate confirmation action, and closed the prompt without transferring files when cancelled.
