# CareAnywhere on this PC

Open http://localhost:5173 while the local preview runs. Start-CareAnywhere.cmd launches it after shutdown. It requires Node and the prepared workspace. The client does not need a model download, GPU or PDF import. Closing the server stops full search and Qwen. The PWA retains cached browser resources, built-in lookups and statistics. An older installed PWA may need Apply app update once. Saved messages are not regenerated.

## Local data flow

The loopback-only Node API is mounted by frontEnd/react/scripts/local-backend.js on both Vite dev and preview. Requests use same-origin JSON, no redirects and no credentials. The app sends only the question (or the selected skin label) and output language. No patient files, MIMIC records, chat history or images go to the endpoint. The endpoint serializes model calls and rejects remote clients and other origins. It is a single-computer service, not a public or multi-user deployment. Do not expose it through a tunnel or reverse proxy.

Startup checks triBne, uses the manifest-specific index in data/local-search or rebuilds from the two pinned WHO PDFs, then uses cosine retrieval, topic aliases and evidence checks. The two works and noncommercial license are listed in REFERENCE_RESEARCH.md. No Merck document was supplied. Quick definitions and population statistics can bypass the generator. Other answers use Qwen to select approved evidence. The client shows the first selected exact quotation with its original page. Source language is preserved. No unsupported diagnosis or personalized prescribing. If Qwen cannot load, a labeled retrieval fallback remains. Empty results abstain. This is experimental and does not provide clinical validation.

The local research build loads CLIP and the verified skin model on first attachment. Retina comparison still requires confirmation that the file is a suitable authorized fundus image. Weights transfer from local disk to the browser cache automatically. No vision model runs until an image is supplied. Release builds keep the experimental flag off by default.

## Maintainer reprovisioning

This workstation is provisioned. A fresh checkout or plain static dist does not contain model weights or the source PDFs. Restore verified WHO and vision artifacts as described in REFERENCE_RESEARCH.md, and the staged triBne assets in MULTILINGUAL_RAG.md. Use Node 24 and npm ci in frontEnd/react and npm ci --ignore-scripts in backEnd/node (prebuilt Windows binaries). Backend dependencies are locked in backEnd/node/package-lock.json. Run python tools/modelConversion/fetchQwen.py from the repository root only for provisioning. This fetches Qwen/Qwen2.5-1.5B-Instruct-GGUF revision 91cad51170dc346986eccefdc2dd33a9da36ead9, Q4_K_M, 1117320736 bytes. SHA-256 is checked after download and before native CPU loading. Model path is tools/modelConversion/work/qwen/qwen.gguf.

Run node backEnd/node/prepare.mjs to precompute the index, or let startup do it. Run npm run build in frontEnd/react, then launch Start-CareAnywhere.cmd. For the local opt-in research build set $env:VITE_ENABLE_EXPERIMENTAL_SKIN='true' in the build shell only.

Tests from the root are node --test backEnd/node/search.test.mjs and node backEnd/node/test-live.mjs --require-qwen with the preview running. Frontend tests and lint use npm test and npm run lint under frontEnd/react. GET /api/local/status reports chunk count and model load state. The live test checks real inference separately from status. Never present that result as clinical accuracy.
