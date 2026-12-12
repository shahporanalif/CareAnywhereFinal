# Architecture

- `frontEnd/react/src/routes` maps the assistant, saved conversations, resources, settings, account previews, About, and not-found screens.
- `layouts` owns the navigation shell. `components` contains the header, sidebar, account previews, composer, and typed response views. `pages` composes those views.
- `contexts/Workspace.jsx` manages UI preferences and observes local conversation history. `offlineContext.jsx` tracks browser network signals and service-worker readiness and updates. A browser's network signal can remain online while a specific server is unreachable, so downloads handle actual request failures separately.
- `modelContext.jsx` coordinates downloads, estimates available quota and checks device/cache status. `utils/ai` contains pinned model metadata and cache operations. Downloads and integrity checks run in a dedicated Web Worker. Web Locks prevent concurrent cache mutations across supported tabs.
- `utils/locale.js` contains English and Bangla strings. `index.css` maps six semantic theme tokens into Tailwind CSS v4.
- `backEnd/node` is reserved for a later prompt.

## Offline application

Vite PWA injects a versioned, integrity-checked list of public app assets into the Workbox service worker. The production build controls navigation after the first successful visit over HTTPS or localhost. Offline routes serve the cached static app shell. The worker excludes API and authentication paths from navigation handling and has no generic network response cache. Offline resources can check and repair missing precache entries while a matching build is reachable. Deploy new builds atomically. Use the in-app update prompt to activate a waiting worker. PWA install availability is controlled by the browser.

Model files are outside the app build. WebLLM manages its own model cache and the E5 port uses a dedicated Cache Storage namespace. Browser estimates cover the origin, including model files and IndexedDB. The browser may evict an origin's cache or data. The app does not promise persistence after storage eviction or browser-data clearing.

## Data boundaries

IndexedDB schemas v1 and v2 define local profiles, conversations, messages, attachments, medical chunks, embeddings, model metadata, sync queue and settings. The app migrates the previous UI's saved conversation text, then removes its legacy localStorage copy. Conversation and medical deletes cascade within an IndexedDB transaction. Scope fields and compound indexes prevent operations from crossing workspace partitions. The current workspace belongs to the browser profile, without an authenticated user identity. Sync status is local and no uploader runs.

Images remain on the device as blobs and are displayed through revoked-on-unmount object URLs. The app accepts PNG, JPEG, WebP and GIF up to 5 MB. Deletion applies to local chat/image/medical records. It retains model caches, UI preferences, and copies already exported by the user. Export files include readable text and attachment data and should be stored privately.

IndexedDB has no application-managed encryption by default. Before public release, implement authenticated per-subject isolation, encryption at rest with an explicit key-management and lock/wipe design, signed short-lived offline grants, a revocation and clock policy, secure transport, and retention review. Online authentication is outside this roadmap. See the [offline session boundary](../frontEnd/react/src/utils/authentication/README.md).

## Installed frontend versions

- React and React DOM 19.3.1
- Vite 8.4.2 and Vite React plugin 6.3.1
- Tailwind CSS and its Vite plugin 4.3.5
- React Router 7.18.7, React Icons 5.7.0, React Toastify 11.2.0 and React Markdown 10.1.0
- Dexie 4.4.7, Vite Plugin PWA 2.0.0, Workbox Precaching and Routing 7.4.1, and WebLLM 0.2.89
- Transformers.js 4.3.2 and PDF.js 6.5.438
- Oxlint 1.97.0 and fake-indexeddb 6.2.9 for tests

## Local retrieval and generation

The Offline resources page opens the owner-provided PDF or a locally selected authorized copy. PDF.js extracts searchable text and physical PDF page numbers in its worker. The indexer hashes input bytes, preserves page and reliable heading metadata, and uses the pinned E5 tokenizer to target 400 tokens with up to 64 overlap. It writes normalized mean-pooled passage vectors in batches of up to eight. The draft saves each completed page. Selecting the same PDF again resumes the index. An active index is replaced only when the new index completes. The document hash, model revision, index format revision and chunk settings key the index.

Questions use E5's query prefix, cosine search, a small keyword reranking bonus, a score floor of 0.79, and a four-passage cap. Scores indicate retrieval similarity. English and Bangla question embeddings use the same pinned model. The local Qwen worker streams output. Qwen streams a grammar-constrained source ID or abstention. The app validates the entire output, then renders only the selected stored excerpt with its IndexedDB page metadata. The model receives bounded source and conversation context. The app saves only completed responses and verified source metadata. It can show source excerpts when Qwen cannot run or the generated answer cannot be displayed.

The inference workers use cached model artifacts. Qwen blocks network fetches. E5 allows only its exact same-origin, precached ONNX Runtime assets, and Transformers model fetches remain disabled. The application has no online inference provider. A worker is terminated at the end of a request or on cancellation to free memory. PDF files need a usable text layer, and the import currently accepts up to 80 MB and 2,500 pages. Imported index text, vectors and any cited excerpts saved to chats are sensitive local data.

The deterministic emergency rule covers reported breathing trouble and sudden swelling of the lips, tongue or throat, based on [NHS guidance on anaphylaxis](https://www.nhs.uk/conditions/anaphylaxis/). The limited phrase list does not detect every urgent condition. The app provides a clinician reminder and screens generated text for common diagnosis, prescription, dosage and fabricated-reference patterns. Reference validation checks IDs and page provenance. It does not establish clinical correctness or prove that every generated statement follows from the cited passage. Clinical review and retrieval evaluation against the actual book are required before public release.

## Local skin classification

Install the exact FP32 graph through the existing model manager's local ONNX
input. The installer verifies the published model checksum in a worker and
writes the file to a dedicated Cache Storage namespace. Model downloads,
account flows and IndexedDB table schemas from prior prompts are preserved.
The production service worker caches the shared ORT Web runtime but excludes
the graph itself.

For a confirmed, locally re-encoded attachment, a dedicated worker checks
quality and maps the normalized 224 × 224 RGB tensor to the original ViT
head. The image model's top class hints supplement optional symptom text
during E5 retrieval. The app blends text-only and image-hinted retrieval
ranks, releases the image worker before embedding, and releases E5 before
generation. The existing citation validator controls which generated
statements are displayed. Cited excerpts provide the fallback when
generation is unavailable or its citations fail validation.

Prompt 05 adds an origin-wide inference lock where Web Locks are supported, an explicit experimental build plus opt-in gate, and release asset allowlisting. See [RAG architecture](RAG_ARCHITECTURE.md) and [privacy and security](PRIVACY_AND_SECURITY.md).
