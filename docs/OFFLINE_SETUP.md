# Offline setup

Use Node.js 22, npm, and a current browser with Service Workers, IndexedDB, Cache Storage, WebAssembly, and Web Crypto. Open the production build over HTTPS or localhost. Qwen additionally needs a reliable WebGPU adapter with shader-f16 and enough device memory. Browser storage, devices and drivers affect actual availability.

```powershell
cd frontEnd/react
npm ci
npm run lint
npm test
npm run build
npm run preview
```

For a normal build, leave both `VITE_CAREANYWHERE_QA` and `VITE_ENABLE_EXPERIMENTAL_SKIN` unset. The preview is for local verification. A static deployment must serve the generated assets and rewrite app routes to `index.html`.

1. Open the app online once. The first-time setup screen shows the missing resources. **Offline resources** is above conversation history in the sidebar, and the model badge opens the same page. Confirm the app shell is available offline and the local database is ready. The browser's own install option may also be available.
2. Select **Install Compatible AI Models** and review the upper-bound download size before confirming. E5 is used for retrieval. The app only proposes the GPU language model when the browser reports a suitable WebGPU adapter. The cards show transfer progress, cancellation, retry and removal. Interrupted installs retain cache entries where possible. Browser storage estimates indicate quota, not free device memory.
3. If running an explicitly authorized image research build, select **Install local ONNX file** and choose the verified graph from [the conversion output](../tools/modelConversion/README.md). That file stays outside the web build. Enable experimental image analysis in Settings only in the controlled test build. Each photo requires separate confirmation.
4. Once E5 is installed, choose **Import Medical Book** in the chat setup or Offline resources. The app indexes the authorized PDF locally and shows extraction and indexing page counts. Re-select the same interrupted import to resume. Use the rebuild checkbox in Offline resources before re-selecting to rebuild the active index. An unsuccessful rebuild leaves the preceding index available. Remove the index through the resource card. The optional same-origin starter PDF path is for an explicitly configured host. The standard release uses local file selection.
5. Request persistent storage if supported. The browser may refuse or later remove data. Confirm the operating mode after models and the index are installed. If the server is unavailable, the cached shell and assets remain usable. Export conversations explicitly if a backup is needed.

E5 requires up to **135.4 MB** and GPU Qwen up to **881.9 MB**. The additional app shell is about 36 MB uncompressed, before the index and conversations. The optional research-only vision model adds 343.4 MB. Allow additional quota and transient memory for hashing and runtime loading. [Model inventory](MODEL_RESOURCES.md)

**Operating modes.** A cached file badge indicates storage. The app runs separate local inference checks before marking E5 or Qwen ready. A verified E5 and valid book index enable retrieval-only mode. A verified Qwen backend upgrades it to GPU mode. If the GPU run fails, the answer can still display verified PDF excerpts. The benchmarked CPU language model ran in WASM but did not meet the source-selection and abstention requirements. CPU language mode remains unavailable while E5 retrieval continues to run on WASM. [CPU benchmark](CPU_BENCHMARK.md)

**Troubleshooting.** Offline resources shows the current origin. Reopen the same protocol, hostname and port in the browser profile you used to install the models. Browser Cache Storage and IndexedDB are scoped to that origin. Earlier files can also become unavailable after storage eviction or a model revision change. E5 checks the pinned cache and file URLs. Qwen checks the pinned Cache Storage entries plus its verification record in IndexedDB. If those entries exist but the record is missing or stale, **Verify cached files** checks the pinned files offline and restores the record on success. Recheck shell status after reconnecting. If Qwen fails or WebGPU is unavailable, E5 and a valid index still provide retrieval-only excerpts. Scanned PDFs need searchable text.
