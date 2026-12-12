# Prompt 05 verification report

## Automated and build checks

All 20 prior tests were preserved. Five new tests cover app-owned citations, rejection of directives and missing provenance, explicit image opt-in, readiness rules, and serialized cancellation. The tests use fixtures/fake IndexedDB or mock workers where appropriate. PDF.js extraction is real in the existing PDF test. The deployed browser inference below uses the actual cached artifacts, without replacing model weights.

## Requested end-to-end checks

| # | Test | Outcome | Evidence and scope |
| --- | --- | --- | --- |
| 1 | Install application resources | Passed | Activated the versioned QA service worker and verified the shell cache. Native OS install was not exercised. |
| 2 | Download or install models | Passed | All three exact artifacts were installed and verified in prior phases; this run checked and reused the complete caches. |
| 3 | Import the authorized medical PDF | Blocked | The named Medical_book.pdf is absent. Other PDFs in the checkout were not imported as substitutes. |
| 4 | Index a document | Passed | Indexed a clearly marked three-page synthetic QA PDF in 1,646 ms. |
| 5 | Disable internet access | Not Executed | The host network adapter was left unchanged. Model inference independently denies external fetches and the loopback preview was shut down. |
| 6 | Stop the preview server | Passed | Vite was stopped before offline browser inference. |
| 7 | Reload offline | Passed | QA shell and routes loaded from cache with Vite stopped. |
| 8 | English question | Passed | The lantern question matched the exact page 1 sentence in the synthetic document. |
| 9 | Bangla question | Passed | A Bangla query containing the original term lantern selected the page 1 excerpt with localized UI. A separate Bangla bicycle query did not meet the retrieval threshold and correctly abstained; general cross-language recall is not established. |
| 10 | Actual E5 embeddings | Passed | Both language requests generated live embeddings from cached ONNX. |
| 11 | Relevant passages | Passed | The English and mixed-term Bangla QA runs recovered the expected source. No real medical retrieval relevance was evaluated. |
| 12 | Qwen RAG answer | Passed | Real cached Qwen generated the grammar-constrained source choice, and the app rendered its exact synthetic excerpt. |
| 13 | Citations and grounding | Passed | The returned citation was mapped to actual indexed title, page and passage. The displayed quote matched the source. Unsupported output and directive cases have automated coverage and the injected-source fixture reached fallback. |
| 14 | Submit permitted skin image | Passed | Used CDC PHIL 4811, a public-domain QA fixture, with experimental opt-in and photo confirmation. |
| 15 | Actual ONNX inference | Passed | The QA browser ran the verified FP32 image model on WebGPU with the server stopped. |
| 16 | Image-only and image-plus-text | Passed | Both reached Qwen-assisted synthetic excerpt selection. The combined question retained the text answer even when model-ranked labels were unrelated. |
| 17 | Experimental safeguards | Passed | Default unchecked, explicit opt-in, and disabling it preserved photo attachments without classification. The known wrong top label remains documented. |
| 18 | Retrieval-only fallback | Passed | A synthetic source containing an injected instruction was excluded from Qwen selection; the app returned the cited passage in retrieval-only mode. |
| 19 | Cancel active generation | Passed | Stopped an actual Qwen request after entry to generation; completed-answer count stayed at five. |
| 20 | Restart application | Passed | Reloaded the app document and recreated runtime workers. A separate OS/browser process restart was not exercised. |
| 21 | Conversation and attachment persistence | Passed | Reload restored five completed answers and both photo attachments from the browser workspace. |
| 22 | No external inference requests | Passed | Application guards denied external inference fetches, and the complete tests ran with no preview server. Network packets were not captured independently. |
| 23 | Unload and reinitialize | Passed | Sequential requests and cancellation exercised new workers; measured subsequent initializations completed. The release routine is invoked and workers terminate. Heap and VRAM reclamation were not independently profiled. |

Medical end-to-end and clinical performance are **Blocked** by the missing authorized book and required clinical review. The table's technical passes refer to synthetic tests. Offline database deletion/resource-cache recovery have regression fixture coverage; browser OS installation, globally disabling network, memory-pressure hardware tests, and native restart were not independently tested. Preview verification also covered 390 and 768 px without horizontal overflow, navigation drawer, dark theme and Bangla settings.

## Native tooling

Python native ORT import failed with a DLL initialization error (exit 1). ONNX's checker exited with Windows access violation code -1073741819 on the verified artifact. Node native ORT imported, but the optional preprocessor exited with the same access violation while running on the verified E5 assets and a synthetic source. No system dependencies were altered. Browser WASM and WebGPU inference and the previous WASM parity remain verified.

The rebuilt default production app rejected a renamed synthetic PDF by its content marker, while showing Setup needed for the existing QA index. The final lint, 25 automated tests, and production build exited successfully. The distribution contained no PDFs, ONNX graphs, or temporary benchmark files.
