# Prompt 05 delivery

## Structure

- `frontEnd/react/src/components`, `pages`, `layouts`, `routes` and `contexts` contain the existing React UI, setup screen and settings.
- `frontEnd/react/src/utils/ai`, `database`, `offline`, `workers` and `authentication` contain model and local data logic.
- `frontEnd/react/test` contains the automated fixture suite. `tools/modelConversion` contains isolated conversion and parity tools with ignored graph outputs.
- `backEnd/node` remains reserved. `docs` contains the model, performance, safety, privacy and operating reports.

## Changes

The phase changed RAG selection and validation, book fixture gates/rebuild, worker lifecycle/timing, model readiness, experimental settings, composer/image workflow, Markdown rendering and production Vite packaging. The main changes are in `utils/ai/answerQuestion.js`, `grounding.js`, `localLifecycle.js`, `answerWithImage.js`, `utils/offline/readiness.js`, `utils/database/knowledgeData.js`, worker files, `Workspace.jsx`, `modelContext.jsx`, `OfflineReadiness.jsx`, `KnowledgeSetup.jsx`, `Assistant.jsx`, `Resources.jsx`, `WorkspacePages.jsx`, `Composer.jsx`, `Response.jsx`, locale files and `vite.config.js`. The tests extend the existing Node harness. No new dependency was added; the Vite PWA build tool was classified as a development dependency.

## Inventory

- E5 multilingual ONNX, 135.4 MB, normalized 384-dimensional embeddings.
- Qwen 2.5 1.5B WebLLM, 881.9 MB, pinned cached WebGPU runtime.
- Original skin ViT ONNX FP32, 343.4 MB, local installation only, original 22 labels intact.
- Combined asset budget 1.36 GB decimal before the shell, index and local records. See [model verification](MODEL_VERIFICATION.md) for sources, versions and licenses.

## Review

The browser verified offline technical text and image-assisted workflows against synthetic data. The system can select and cite a verbatim excerpt; it does not generate clinical prose. Medical acceptance remains blocked. See the [test report](TEST_REPORT.md), [performance report](PERFORMANCE_REPORT.md), [privacy and security](PRIVACY_AND_SECURITY.md), and [known limitations](KNOWN_LIMITATIONS.md).

For owner acceptance, supply an authorized searchable copy of Medical_book.pdf, approve its rights and usage, and complete the clinical review checklist before deploying. Run `npm ci`, `npm run build` and `npm run preview` in `frontEnd/react`, then import the PDF through Offline resources. Keep experimental mode disabled for ordinary users. Plan real identity, data protection, and authorized sync separately. [Offline setup](OFFLINE_SETUP.md) · [Future integration](FUTURE_ONLINE_INTEGRATION.md)
