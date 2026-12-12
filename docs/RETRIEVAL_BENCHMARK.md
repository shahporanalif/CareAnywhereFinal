# Synthetic retrieval investigation

## What was tested

The benchmark ran the existing cached E5 INT8 browser WASM worker with 25 synthetic passages and 86 queries. Of these, 58 had a known source, 16 were irrelevant or had insufficient evidence, and 12 were emergency phrases tested separately against the existing early bypass. The corpus contains invented catalog codes with near-duplicate topic logs and no medical guidance. Most passages are English. Two source cards are Bangla. The comparison uses warm E5, no language model, and the same desktop Chromium browser used in earlier phases.

| Method | Recall@3 | Correct first source | MRR@3 | Correct abstention |
| --- | ---: | ---: | ---: | ---: |
| Current retrieval | 30/58 | 21/58 | .420 | 8/16 |
| E5 at .79 | 30/58 | 21/58 | .420 | 8/16 |
| E5 at .77 | 30/58 | 21/58 | .420 | 6/16 |
| E5 at .75 | 32/58 | 21/58 | .431 | 2/16 |
| E5 without a cutoff | 32/58 | 21/58 | .431 | 0/16 |
| Normalized query E5 at .79 | 27/58 | 20/58 | .394 | 6/16 |
| BM25, current token rules | 23/58 | 18/58 | .348 | 4/16 |
| BM25, normalized and word segmented | 26/58 | 19/58 | .379 | 7/16 |
| BM25 with concept and spelling aliases | 52/58 | 48/58 | .856 | 7/16 |
| E5 + mapped BM25, unguarded RRF | 37/58 | 29/58 | .560 | 0/16 |
| Mapped BM25 + fixture-specific guard | 49/58 | 49/58 | .845 | 16/16 |
| RRF + same guard | 49/58 | 49/58 | .845 | 16/16 |

The guarded experiments require topic and requested field in the passage and look for the fixture's positive catalog-code sentence pattern. This is deliberately fixture-specific and loses all three lantern controls. Exact tested spelling mistakes and topic aliases appeared in the experimental dictionary, so the score does not estimate generalization to unseen terms or spelling variants. English first-source accuracy rose from 9/12 to 12/12, Bangla from 2/12 to 6/12, mixed from 2/12 to 12/12, spelling cases from 6/12 to 12/12 and synonym cases from 1/7 to 7/7. The identical guarded results give no evidence that fusion improves on guarded BM25 in this fixture.

The final run measured 1.16 s cold initialization, 797 ms for the 25 passage embeddings, and 34.2 ms mean warm worker inference per pair of original and normalized query embeddings. All comparison rankers and both guards together took 9.1 ms median and 11.1 ms p95 per case over 25 passages. Passage vectors occupied 38,400 bytes. The vector total excludes the JS objects, search index, model weights and WASM memory. Peak process memory and mobile or full-book performance were unavailable.

## Failure isolation

- E5 prefixes match the model contract. Indexing uses `passage: `, queries use `query: `, and the model mean-pools and normalizes the embeddings. The prefixes also apply to Bangla. [E5 model card](https://huggingface.co/intfloat/multilingual-e5-small)
- In the synthetic corpus, the English lantern question ranked the correct passage first at .8558. The fully Bangla query scored .7581 on the same passage, ranked it third behind unrelated passages at .7669 and .7645, and returned no results at .79. Lowering the threshold would expose the distractors first. The mixed query scored .7937 on the correct passage and .8057 and .8025 on two distractors. Previous GPU QA selected the right passage from a smaller index. The new results show how the candidate pool changes with distractors.
- The current exact keyword boost runs after the cutoff. Its minimum-length regex does not reconcile Bangla suffixes, spacing and script-boundary forms. The index already normalizes PDF text to NFC. Normalized query embeddings alone did not solve the observed Bangla failure. Use normalization and word segmentation in lexical scoring first and compare the semantic variant separately.
- The 400-token window is tokenizer-bounded, but source text is later cut to the first 650 JavaScript string units. In a page-length probe, the only chunk scored .8320 and the answer began at offset 1064 in a 1092-unit chunk. The current display and language-model input cannot see that answer. This is independent of the model prompt and the .79 cutoff.
- The fully Bangla historical abstention occurred before prompt construction. The rejected CPU language model separately missed Bangla source selection and abstention even with target passages supplied. No new GPU selection benchmark was run for these 86 cases.
- Existing urgent detection recognized 9/12 hand-picked positive phrases. The misses included mixed breathing wording and a Bangla colloquial phrase. No emergency negatives were included, so specificity was not estimated. The existing early emergency branch remains unchanged.

## Proposed architecture after approval

1. Freeze a development and a held-out corpus by topic and source document. Add unlisted aliases, Bangla inflection and orthography variants, realistic distractors, topic-matched missing facts, negation, multi-page and long-chunk cases, and emergency positive and negative paraphrases. Report candidate recall, final source accuracy and abstention separately by language and case type. Evaluate GPU selection on the same frozen candidates as a distinct experiment.
2. Keep current E5 vectors as one candidate channel. Add a versioned lexical index using NFC, documented handling of format characters, and locale-aware segmentation with a Unicode fallback. Preserve original source text for display and citations. Store lexical postings and the normalization version separately in IndexedDB so compatible existing vectors can be reused. Build or refresh the postings in a worker and publish atomically.
3. Review each alias and spelling rule with bilingual provenance and ambiguity notes. Keep exact synonyms separate from related concepts. Prefer bounded, conservative spelling rules over unrestricted fuzzy matching. The synthetic alias list is research data and is not approved as a medical lexicon. Examples of terminology reference sources include [MedlinePlus for itching and pruritus](https://medlineplus.gov/itching.html), [Apollo Hospitals in Bangla for urticaria and আমবাত](https://www.apollohospitals.com/bn/patient-care/health-and-lifestyle/our-doctors-talk/urticaria-and-angioedema), and [Bangla orthography notes](https://r12a.github.io/scripts/beng/bn.html).
4. Benchmark guarded lexical retrieval first, then compare with an E5 candidate union and optional RRF. Preserve the semantic cutoff in production until held-out measurements justify a scoped change. Keep candidate scores and display eligibility separate. Require auditable source provenance and evidence for the requested aspect, and abstain or request clarification when candidates only share the topic. RRF is a ranking comparator and cannot establish evidentiary support. [RRF paper](https://cormack.uwaterloo.ca/cormack/cormacksigir09-rrf.pdf)
5. Choose nearby sentences using matched positions within the indexed page chunk and carry exact source offsets to display. Validate the span against the indexed page, preserve wording and citation metadata, and pass only accepted spans to optional GPU selection. The GPU continues to return a source ID or abstain. Retrieval-only remains fully functional without it. Similarity is never presented as medical confidence.
6. Compare mobile and low-memory browsers using realistic index sizes. Measure cold and warm latency, p50/p95 rank time, local index bytes and browser or worker memory only when obtainable. Validate cancellation, offline reload and safety bypass. Keep the previous index available until migration passes, and keep experimental image analysis disabled. Require separate validation with the authorized medical book before any medical accuracy claim.

## Reproduction

The harness and fixtures are under `frontEnd/react/test/retrieval-benchmark`. With a production build already generated, stage the files under the build's excluded navigation path and use the same origin that already has the verified E5 cache:

```powershell
cd frontEnd/react
$target = 'dist/knowledge/retrieval-benchmark'
New-Item -ItemType Directory -Path $target -Force | Out-Null
Copy-Item test/retrieval-benchmark/* -Destination $target
Copy-Item src/utils/ai/retrieval.js -Destination $target
$worker = (Get-ChildItem dist/assets -Filter 'embedding.worker-*.js' | Select-Object -First 1).Name
Set-Content -LiteralPath "$target/worker-path.js" -Value "export const workerPath = '/assets/$worker'"
npm run preview -- --host 127.0.0.1 --port 5183 --strictPort
```

Open `/knowledge/retrieval-benchmark/index.html` on the cached origin and run the benchmark. The output includes per-case ranks, top cosine scores and target scores. A clean production build excludes the harness. No model files were downloaded or changed in this investigation. The authorized `Medical_book.pdf` remains missing and clinical validation remains blocked.
