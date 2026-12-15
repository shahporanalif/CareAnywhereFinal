# Progress

## 2026-12-14 — PDF care and outcomes

The local answer endpoint checks topic-specific passage anchors in indexed editions. The UI maps matching IDs to bilingual educational summaries with page citations for eczema, acne, scabies, psoriasis, glaucoma, cataract, diabetic retinopathy, headache and migraine. Missing sections disclose insufficient evidence. Acne has care only. No personal medication or dosage generation. Historical Gale entries remain background only. Generic ranking excludes the eye guide bibliography and annexes and the skin handbook treatment tables.

## 2026-12-14 — Desktop chat, photo routing and dictation

From frontEnd/react run `npm.cmd run build:desktop` for experimental localhost photo analysis. Restart preview and apply any pending app update. Normal release builds keep experimental analysis disabled.

Photo routing loads before skin inference. Independent questions survive rejected photos. External eye photos cannot establish a diagnosis. Confirmed retinal images support opt-in research comparison only. Updated bilingual symptom follow-ups and restricted Qwen evidence selection to valid citation combinations.

Choose the spoken language and press Speak, then Stop. Review the draft before sending. Chrome QA with a synthetic English recording passed. Skin, router and five retina ONNX models returned finite outputs on synthetic inputs. These checks do not measure clinical accuracy or verify a physical microphone. Frontend (72), backend (6), live Qwen tests and lint passed.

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

## Automatic photo routing (local research)

The composer accepts a camera or gallery image, checks quality, then runs a separate quantized CLIP ViT-B/32 router in the local ONNX worker. The opt-in setup button loads only checksum-verified graphs from the loopback development server. Both are cached under the vision cache for offline inference and shared removal. The original clinical skin classifier only receives accepted skin images. No eye disease model is installed. Photo routing is a fallible zero-shot comparison. The 0.20 cosine floor and 0.015 margin are engineering heuristics without clinical validation. They must not be interpreted as diagnostic thresholds. Eye, other and ambiguous images never trigger skin RAG. Skin results use the highest accepted label and a matching PDF symptom sentence with original citations. Optional text informs Qwen selection. Clinical claims remain extractive.

Reproduction: use Xenova/clip-vit-base-patch32 (MIT), revision 6b7c523703ae26e39be4b03774966f8571c7f523. Save onnx/vision_model_quantized.onnx as tools/modelConversion/work/clip/vision-verified.onnx. SHA-256 in src/utils/vision/routerCache.js. For regenerating checked-in text vectors, put tokenizer.json and onnx/text_model_quantized.onnx (renamed text-verified.onnx) in the same directory. In frontEnd/react run ../../tools/modelConversion/.venv/Scripts/python.exe scripts/clip-prompts.py and node scripts/clip-prototypes.js. Only the vision encoder and verified skin graph are required at runtime. No patient images leave the device. The loopback installer is dev-only. Release builds keep the research gate off.

Isolated Chrome with a 390px iframe successfully installed both local graphs and rejected a generated checkerboard. Prompt-vector unit cases test score handling, not real image accuracy. No clinical image evaluation or live end-to-end patient PDF/Qwen test performed.

## Mixed image and question submission

Allow mixed messages through to the local photo handler even when the image is unsupported or the book is unavailable. Preserve structured emergency overrides and explicitly offer text-only submission when retrieval is ready. Never silently substitute unrelated excerpts. Chrome isolated-profile check verified a synthetic photo with text submitted and returned the setup notice. Lint, 44 tests and PWA build passed. Real clinical input and live PDF/Qwen were not tested.

## Blank development page

Reproduced an empty Vite transform for Assistant.jsx despite the complete source on disk. Enabled awaitWriteFinish to avoid serving partial editor writes. Verified that the live server returns the default export again and Chrome renders /resources#skin-model.

## Conversational clarification and Send

Text no longer depends on E5 or PDF readiness. A compact setup link replaces the setup panel. Duration, discomfort and history can be entered in chat. A pending clarification joins the next message to the original query, including for retrieval. Ask at most two clarification questions before abstaining on unresolved input. Qwen chooses among bounded prompts when available. Otherwise use a localized question. Existing emergency checks run first. Isolated Chrome verified Send and Enter without installed models. Lint, 46 tests and PWA build passed. Live Qwen with a real book remains unverified.


## Multilingual RAG experiment

Added opt-in triBne INT8, separate resumable indexing, language-aware evidence selection and offline Chrome coverage. Original E5 retained after raw benchmark regression. See [setup, measurements and limitations](MULTILINGUAL_RAG.md). 53 tests passed. Live Qwen generation and clinical validation remain unverified.

## Web statistics
Offline resources #statistics and text chat use a bundled Bangladesh GHO snapshot and six processed MIMIC-IV Demo 2.2 counts (PhysioNet, ODbL 1.0). Source links are optional. No patient data or SQLite is served. Try "WHO Bangladesh life expectancy 2023" or "MIMIC demo patient count". This deterministic lookup runs after emergency checks and before model setup. A missing year selects the latest available year. All matching strata are shown. No model training or clinical use of demo records.

After a BGD sync or demo refresh run node tools/data/export_web.mjs from the repository root, then npm run build in frontEnd/react and apply the PWA update. The exporter verifies the local manifests first. The bundled snapshot is static between builds. 55 tests passed. Confirmed both sections in headless Chrome on localhost.

## Reference retrieval and isolated experiments
See [reference and research setup](REFERENCE_RESEARCH.md). Added WHO PDF choices, multilingual topic queries, citation checks, local retinal comparison and a retrospective ICU experiment. No remote patient requests. Retained the E5 profiles, Qwen and skin ViT. No authorized Merck files present.

## Empty index handling
When the active profile has no book, text chat supports five basic definition lookups from a small attributed local WHO excerpt index. Rebuild with node tools/data/quickIndex.mjs from the two hash-checked source PDFs. This fallback uses no LLM. Detailed questions link to the full indexing workflow. Added screenshot regression coverage for Ekzima ki? after the mole question.

## Automatic on-device backend
The localhost app now starts triBne and the 1.5B Qwen Q4_K_M runtime automatically. No model or PDF setup is needed in a new profile. Both local WHO volumes are indexed together. See docs/LOCAL_AI.md. Web UI controls for selecting, installing and importing resources were retired. Existing browser data is retained. Checked live responses, frontend tests and separate backend tests.

## Simplified frontend
Replaced the Resources list with a localized Health library split into Guides, Statistics and Research. Demo and retinal experiments open on demand. Removed the research shortcut from the composer, separated photo actions from send, and kept the local AI status in the header. Existing browser conversations are unchanged. Checked home, settings and all three library routes in fresh Chrome at 390px. No model picker, model installation or book setup controls rendered. 60 frontend and 4 backend tests passed. Verified the ONNX graphs with technical inputs.
Launcher checks the local CareAnywhere title and status endpoint before starting preview. Repeated launches reuse the same server. Verified with --no-open on port 5173.

## 2026-12-14 — Local WHO library expansion

Added WHO–ICRC Basic Emergency Care (2018), PEN (2020) and mhGAP (2023). The five pinned PDFs produced 4,453 local triBne vectors of dimension 384. Updated library labels, topic aliases, ranking and extraction filters. See backEnd/node/README.md for restoration and offline verification.

Verified five file hashes and page counts, 60 frontend tests, four backend tests, lint, production preview, 10 offline retrieval cases and live Qwen selection. The live API selected PEN page 26 for Diabetes, emergency care page 133 for উচ্চ রক্তচাপ and mhGAP page 117 for mrigi. It abstained on mrigi ki? where a definition was sought. Source quotes remain English. Retrieval tests check provenance and are not clinical validation. No greeting or clarification changes.

## 2026-12-14 — Chat clarification and cached preview

Added local greeting, missing pain location and bilingual headache onset prompts before search. Follow-ups use pending context and emergency checks precede retrieval. These are deterministic prompts. The urgent headache warning follows https://www.nhs.uk/symptoms/headaches/. Pending PWA updates are also available at the empty composer. Previous releases expose Apply app update in Health library. Existing history is preserved. Verified 63 frontend tests, 4 backend tests, lint and build.

## 2026-12-14 — User PDF and open references

Added the private Gale A–B volume (623 content pages, 7,008 chunks) plus 1,490 chunks from selected pages of two OpenStax books and the Steiner et al. headache guide. The local service reports 9 documents and 12,951 vectors. Added document-aware citation validation, optional file verification, library labels, a historical reference warning, and explicit Medical_book.pdf search. Personal and public PDF caches remain separate. See backEnd/node/README.md.

Verified lint, production build, 63 frontend tests, 4 backend tests, 10 WHO searches and 10 additional retrieval checks including original-page quote matching. Live Qwen selected the personal volume on pages 634 and 103. Technical retrieval verification only. Older reference text may be outdated.

## 2026-12-14 — Local first aid and evidence selection

Added bilingual first-aid prompts for headache and cuts, location clarification for injuries and immediate local alerts for selected chest, bleeding and headache phrases. Fixed guidance links in immediateCare.js point to NHS headache, cut, heart attack and adult paracetamol information. The text is bundled offline. No medication dose is generated. Alerts do not place a call. Keyword matching is incomplete, can over-trigger and is not clinically validated.

The backend now offers up to five distinct eligible chunks to Qwen and displays up to two cited selections. An explicit personal-book prefix still limits retrieval. Verified the 9-document, 12,951-vector service, Albinism on PDF pages 103 and 105, 65 frontend tests, five backend tests, lint and production build. Kept the pinned definition fallback when Qwen returns an invalid selection or misses the verified definition.

## 2026-12-14 — Chest follow-up regression

Chest location replies and sudden onset after a chest symptom now trigger the local alert before retrieval. Tested English, Bangla and Banglish with pending clarification and the last user turn. The test verifies zero fetch calls on these paths. This is limited keyword coverage.

## 2026-12-14 — Access and local review

Added offline multilingual Whisper dictation, Bangladesh directory, local access counters, user-controlled encrypted review handoff and loopback retry queue. Added an offline reference subset, selected MeSH links, opt-in Merck registration, HMD aggregate loader and experimental location-matched weekly trend estimates. Added image warning prompts. See docs/access-features.md for scope, sources, privacy, prerequisites and evaluation gaps.

Verified 71 frontend tests, 6 backend tests, lint, production build and Chrome offline speech model plus directory smoke test. Preview status returned 9 sources, 12,951 vectors and loaded Qwen. Actual regional dialect accuracy, clinical performance, mobile hardware, authenticated provider integration and access expansion remain unverified.

## 2026-12-14 — Embedded nearby map

Added a direct sidebar link, Leaflet 1.9.4, offline district boundaries, zoomable clusters, GPS marker, category filters, result popups and optional online street tiles. Verified lint, 71 frontend tests, production build and isolated Chrome smoke test including the map canvas, clusters, Dhaka search and popup without GPS. Live GPS and third-party tile availability were not tested.

## Photo chat follow-up
The active chat holds the last three unsaved previews in memory only. Persistent skin photo storage remains opt-in and unencrypted. Short photo questions including "ki eta" use the Skin ViT topic for retrieval. If no suitable passage is found, ask for more context. The indexed mentions of Lichen in differential lists do not establish a subtype or treatment. Desktop build and 73 frontend tests passed. Original user image unavailable for replay.

## Skin ViT uncertainty
The worker now reports when the top two logits are closer than the configured margin. Chat explains the skipped lookup and prompts for context without disclosing unverified labels. CPU reproduction used Sharp resizing, so exact browser results may vary. No threshold change.

## Structured medical answers
Local answers group care and outcomes under headings. The PDF footer groups citations by edition and page, retaining individual IDs and expandable evidence. Seasonal allergy symptom summaries use Gale PDF pages 126 and 130. Care and duration are attributed separately to https://www.nhs.uk/conditions/hay-fever/. Both English and Bengali example queries reached the live index. Unverified care is disclosed instead of generating a prescription. 73 frontend and 8 backend tests passed.

## Microphone language selection

Microphone input defaults to detecting Bangla or English locally with Whisper language scores. Both languages can be selected manually. Transcription stays in the editable draft.

Bangla is now the default for microphone dictation. A Bengali-mode transcript without Bengali script is rejected before it enters the draft. English and automatic language modes remain available.

## Whisper Base for local dictation

Local dictation uses the pinned multilingual ONNX Community Whisper Base Q8 release, revision 27a07b4b52b3a4c5886134bb4320e93e1a4bbc7c. The seven verified assets total about 80 MB. A rejected Bangla transcript keeps the prepared microphone state.

## Bangla chat output

Bangla interface and Bangla clarifications keep the reply in Bangla unless English is explicitly requested. Banglish questions use Bangla clinical templates, and known first-aid wording in saved replies is localized without changing stored messages. In Bangla replies, verbatim English PDF evidence is available in an expandable source quote.

Bangla microphone mode loads the pinned Bengali fine-tuned Whisper Small Q8 model (about 292 MB). English uses Whisper Base. Both models transcribe locally. Auto mode detects with Base and then runs the corresponding recognizer.

## Expanded eczema education

The bilingual eczema answer starts with overlapping conditions and their clues, then typical signs, a short explanation, care and medicine classes, and ends with NHS links and any verified PDF references. Urgent responses still take priority.

## Bangladesh emergency call link

Emergency alerts show a Bangladesh-specific tel:999 link for urgent ambulance dispatch, per Bangladesh Police: https://telecom-police.portal.gov.bd/pages/static-pages/695e3b0cc4774958d7b72321 . The user initiates the call. Same-day urgent assessment alone does not activate the link.

Emergency matching now covers reported severe breathing and abdominal pain in Bangla, Banglish and English, including the observed split Bengali transcript. The alert offers the 999 dial link first and a local map prefiltered to hospitals. Location remains opt-in and the directory cannot confirm emergency capability.

Emergency cards use distinct red foreground, border and background tokens in both themes. The call and map links remain available in the alert.

Local photo intake now offers live camera preview with explicit capture, automatic skin/eye/other routing and a retry for local model preparation. Ordinary release builds keep the experimental gate. External eye images use warning-sign questions.

- Added Bengali and English fever intake questions for duration, measured temperature and accompanying symptoms before local retrieval. Existing emergency checks run before intake.

- Fever intake answers now rank PDF excerpts by matching reported symptoms alongside fever, then display localized care guidance above expandable sources.

- Added a bilingual symptom intake catalog and dual-source PDF ranking. Historical Gale excerpts are background; verified care evidence is selected separately.


- Added on-device playback for PDF-backed chat replies using installed browser voices.

- Prioritized symptom intake for supported complaints, preserved emergency handling and added an opt-in English PDF excerpt playback fallback when Bengali offline speech is unavailable.

- Fixed fever-only PDF retrieval to prioritize general fever evidence and exclude unrelated bite, wound, and symptom-only contexts. Added a clinician follow-up after references.

- Registered the tenth local PDF (WHO mhGAP Intervention Guide v2.0), added Bangla musculoskeletal intake terms, and normalized structured Bangla intake details for PDF matching.

- Added conditional causes and NHS self-care for itching, plus retrieval filters for unreported stings and unrelated airway excerpts.

- Added manual external-eye confirmation for uncertain photo routing in experimental builds. It uses symptom checks without retinal inference.
