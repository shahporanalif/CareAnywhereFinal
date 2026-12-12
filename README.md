# CareAnywhere

CareAnywhere is an offline-first dermatology assistant in development. Prompts 01 through 04 add the offline workspace, on-device storage, local skin-image inference, and a question-answering pipeline grounded in an authorized medical PDF.

## Run locally

```powershell
cd frontEnd/react
npm ci
npm run dev
```

See [Offline setup](docs/OFFLINE_SETUP.md) for model installation, offline usage, and browser requirements. Use the production preview to try service-worker installation and offline reload.

```powershell
npm run lint
npm test
npm run build
npm run preview
```

Open the preview URL once while its server is running, then check **Offline resources** for cache readiness and model downloads. For deployment use HTTPS and rewrite application routes to `index.html`.

In **Offline resources**, install the verified text models and use **Import a PDF** to select the authorized copy of Medical_book.pdf. The release does not ship it, and no authorized book was available for medical verification.

Experimental image analysis is disabled for ordinary production builds. Controlled research builds require explicit build configuration and local opt-in. The [verified skin artifact](docs/MODEL_VERIFICATION.md) is never bundled automatically.

An optional Node preprocessing script exports versioned vectors and page metadata. It requires a native ONNX-compatible host and the already verified local E5 model files. The browser builds its index from the source PDF.

```powershell
node scripts/preprocess-knowledge.js <approved.pdf> <local-e5-folder> <new-index.json>
```

- [Project overview and roadmap](docs/PROJECT_OVERVIEW.md)
- [Architecture and package versions](docs/ARCHITECTURE.md)
- [Model verification and alternatives](docs/MODEL_VERIFICATION.md)
- [Development rules](docs/DEVELOPMENT_RULES.md)
- [Progress](docs/PROGRESS.md)



- [Final delivery](docs/FINAL_DELIVERY.md)
- [Test report](docs/TEST_REPORT.md)
- [Privacy and security](docs/PRIVACY_AND_SECURITY.md)
