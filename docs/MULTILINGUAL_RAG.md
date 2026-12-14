# Direct multilingual retrieval

## Use the local model

In Offline resources choose **triBne-E5 · বাংলা / Banglish / English**. The app reloads. Install the embedding model (about 135 MB), import an authorized text PDF and wait for indexing. Install and verify Qwen 2.5 1.5B separately on a WebGPU-capable browser. Use the same origin and profile when offline. Switching back to Original restores access to the previous index. E5 remains the default because raw triBne performance regressed.

Only the embedding files are staged on this workstation. A fresh checkout needs the following provisioning before deployment. No patient data or API token is needed. From tools/modelConversion with Python 3.12 in an isolated environment, use torch 2.7.1+cpu, transformers 4.52.4, numpy 2.2.6, onnx 1.18.0, onnxruntime 1.22.1 and psutil 7.0.0.

```powershell
python fetchTri.py
python convertTri.py export
python convertTri.py quantize
python benchTri.py base
python benchTri.py fp32
python benchTri.py int8
python stageTri.py
```

Only fetchTri needs internet. It verifies the two public snapshots against pinned Hub revisions. A different graph hash requires review before changing triManifest.json. Build from frontEnd/react with npm run build. When the staged folder exists Vite verifies and emits only the four listed files. Serve dist over HTTPS or localhost. The service worker does not precache weights. The user installs them into revision-specific Cache Storage. Without staging, the original E5 path still works and triBne installation requires a host serving the manifest files at /aiModels/tribne/.

## Data path and constraints

[triBne model card](https://huggingface.co/istiaqfuad/triBne-e5-small/tree/53f0cfdcb02e61fdd581a436450ad5a33564745b). The BERT encoder uses the supplied XLM-R tokenizer, 128-token maximum, masked mean pooling and L2 normalization. The model receives raw queries and passages. Original E5 keeps its prefixes. The ONNX graph exports token states, with pooling in the feature extraction pipeline. INT8 uses dynamic MatMul and Gather quantization. Browser workers check for finite normalized 384-element vectors.

PDF extraction uses the existing text reader. Each page is chunked at 120 tokens with 24 overlap for triBne. IndexedDB keeps separate active and draft keys per profile with document hash, title, chunk ID, page and embedding revision. An interrupted identical import can resume at saved page boundaries. Duplicate PDFs reuse the published index. A changed PDF gets a new index. One active document per profile, no arbitrary multi-book merging or OCR.

Safety checks see the patient text before retrieval normalization. Language detection and emergency phrase matching are heuristic and incomplete. The triBne path combines cosine similarity with a small bilingual topic vocabulary and token overlap. Topics can exclude synonyms or admit irrelevant results. Thresholds are experimental. No validated diagnostic accuracy is claimed.

Qwen receives the original question, language, context and eligible facts with titles and pages. The existing restricted grammar permits selecting evidence and a follow-up, or declining. The app validates IDs, renders local citations and keeps exact quotations in the source language. Bengali and Banglish use Bengali framing, safety notices and clarification. English evidence stays English. Free-form medical translation remains disabled. Missing Qwen produces a labeled retrieval fallback. Insufficient evidence prompts clarification.

## Reproducible technical evaluation

Run npm test and npm run lint in frontEnd/react. Run node scripts/tri-offline.js with Chrome installed (or set CHROME_PATH). The test builds a separate QA entry in node_modules/.tri-qa, uses a fresh temporary profile, blocks external DNS, then refuses asset requests on the local server after installation. A report-only endpoint remains available. Reload tests the service worker, WASM, cached weights, synthetic PDF extraction, duplicate import, IndexedDB and source links. The profile contains synthetic data only. Qwen is unavailable in this test. Validate WebGPU generation separately on a provisioned profile using airplane mode and compare the displayed quotes, pages and titles with the original PDF.

The fixture test/multilingual.json has 12 short synthetic English passages and 50 queries with one expected page each. There are 12 each Bengali, Banglish and English plus 14 variants. Recall@5 is the fraction with the correct page in the first five. MRR@10 counts missing pages as zero. Native measurements use one CPU inference thread per fresh Windows process, single-text calls and peak process working set.

| Raw cosine | Recall@5 | MRR@10 | Bengali / Banglish / English / variants Recall@5 | Median / p95 ms | Peak MiB |
|---|---:|---:|---|---:|---:|
| Original E5 INT8 | .74 | .6062 | .833 / .500 / 1 / .643 | 19.78 / 32.31 | 522.1 |
| triBne FP32 | .72 | .4129 | .833 / .667 / .917 / .500 | 14.92 / 27.16 | 1155.9 |
| triBne INT8 | .66 | .4607 | .750 / .583 / .833 / .500 | 10.94 / 14.65 | 532.3 |

FP32 to INT8 vector cosine averaged .9662 (minimum .9457). Graph bytes decreased from 470268107 to 118122810. For the three headache examples raw INT8 ranks were 1, 3, 1. Browser triBne with topic matching reached .86 Recall@5 and .86 MRR@10, with 12/12 Bengali, 7/12 Banglish, 12/12 English and 12/14 variants. Mean worker inference was 89–119 ms across two runs. All three headache questions returned the correct citation on page 1, with no unexpected asset requests. The vocabulary was developed with this fixture. The hybrid score is not an independent comparison against the raw baseline. Use held-out medical books, confusable topics, native-speaker review and a separately provisioned Qwen test before promotion.
