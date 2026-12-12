# Offline RAG architecture

Text or confirmed experimental image plus text enters a serialized local worker flow. The app checks urgent-symptom phrases before inference. Optional image predictions are described to retrieval and Qwen as unverified. Original user text is searched independently and ranked first. Hints supply supplemental retrieval candidates. The vision worker is disposed before embedding and the E5 worker before Qwen.

E5 uses query/passage prefixes, normalized mean pooling and 384-dimensional vectors in IndexedDB. The index stages pages transactionally and uses document hash, embedding revision and chunk settings for duplicate detection. The prior index stays active until replacement completes. The application retains up to three text-query passages and up to four distinct total sources. Only sources with independent text retrieval and complete, provenance-bearing, conservatively screened excerpts are eligible for Qwen selection.

## Source contract

Prompt 04 asked the model to produce free-form prose and bracketed citation IDs. Recorded responses entered fallback because the final validator found no usable citation; raw generated text was not retained, so its exact formatting is unknown. Prompt 05 constrains Qwen's streamed output to the current allowed ID set or NONE. The full output is verified before presenting anything from it. The model cannot emit application-visible medical prose, titles, page numbers, or links. The app renders the exact eligible excerpt and resolves its physical page from the indexed metadata. Unsafe directive language, prompt injections, missing provenance and invalid IDs are rejected. Retrieval-only mode preserves attributed excerpts when no eligible selection returns.

This is **extractive Qwen-assisted RAG**, not free-form clinical synthesis. The source language is preserved. English or Bangla UI guidance surrounds the source quote. Retrieval similarity and model selection do not certify clinical relevance. The app abstains when the similarity floor is not reached or the model selects NONE. Review and evaluate cross-lingual retrieval on the authorized book; example Bangla requests may require source terminology.

The release rejects marked synthetic QA data and requires an explicitly configured QA build for those fixtures. Test answers carry a synthetic-source banner. Earlier unmarked medical documents still require the owner's rights and accuracy review before import.
