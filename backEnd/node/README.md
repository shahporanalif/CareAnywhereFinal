# Local WHO search

The Vite plugin starts the Node search service on localhost. It reads the pinned guide list from `frontEnd/react/src/utils/whoGuides.json`. Keep the skin and eye guides first because quick references use their positions. Add corresponding English and Bengali labels in `libraryCopy.js` when extending the list.

From the repository root with frontend and backend dependencies and triBne model assets installed, run the following to restore missing PDFs and prepare the offline index.

```powershell
node tools/data/check_guides.mjs --fetch-missing
node backEnd/node/prepare.mjs
node backEnd/node/test-guides.mjs
```

Omit `--fetch-missing` to verify local PDFs without network access. The downloader verifies SHA-256, size and extracted page counts before saving. A changed file fails validation and is never automatically replaced. A guide manifest change creates a new cache in `data/local-search`. Rebuild the React preview and restart its process after changing the manifest. The running backend keeps its loaded records in memory.

The offline test checks exact page provenance for retrieved sentences independently of Qwen. Run `node backEnd/node/test-live.mjs --require-qwen` with the preview on port 5173 for model selection checks. Qwen can abstain. English source sentences remain in English.

## Additional sources

- [WHO and ICRC, Basic Emergency Care, 2018](https://www.who.int/publications/i/item/9789241513081)
- [WHO PEN, 2020](https://www.who.int/publications/i/item/9789240009226)
- [WHO mhGAP guideline, 2023](https://www.who.int/publications/i/item/9789240084278)

These editions carry [CC BY-NC-SA 3.0 IGO](https://creativecommons.org/licenses/by-nc-sa/3.0/igo/). Preserve publisher credits and check third-party material separately. Search uses extracted text with PDF page numbers. Tables, algorithms and figures may lose context. This is an educational search tool and has not been clinically validated for Bangladesh.

## Optional local books

The backend reads the WHO cache plus two independently keyed collections in frontEnd/react/src/utils/library.js. The user-provided Medical_book.pdf is The Gale Encyclopedia of Medicine, second edition, volume 1 (A–B). The 637-page volume is a personal historical reference. PDF pages 15–637 contain the entries. The first 14 pages are front matter. Keep this file and its extracted vectors private. The file has no public download route. Like the rest of the local index, the cache is unencrypted on disk. If removing the personal collection, also remove its local cache copy and restart the server.

The normal query path searches all available collections except for exact quick references. To restrict a question to the personal book, type “Medical_book.pdf: What is bursitis?” in chat. The older book has a ranking penalty and an age warning. It is unsuitable as a source of current clinical instructions. Page numbers refer to PDF viewer pages.

The open collection includes selected chapters from these works. Only the selected page ranges shown in Health library are embedded.

- [Steiner et al., Aids to management of headache disorders in primary care, 2019](https://doi.org/10.1186/s10194-018-0899-2), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- [OpenStax, Medical-Surgical Nursing, Rice University, 2024](https://openstax.org/details/books/medical-surgical-nursing), [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/).
- [OpenStax, Fundamentals of Nursing, Rice University, 2024](https://openstax.org/details/books/fundamentals-nursing), [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/).

The extraction normalizes whitespace and splits text into overlapping snippets. The books cover selected topics in general care, neurology, digestive disorders, headache and primary care. They are not a comprehensive general medicine manual. The headache consensus is European and the nursing books include US-specific practice.

Run from the repository root. Only the first command uses the network if any public files are missing. The private PDF must already be in data/sources/private_guides/Medical_book.pdf for the personal checks.

```powershell
node tools/data/check_guides.mjs --open --fetch-missing
node tools/data/check_guides.mjs --open --personal
node backEnd/node/prepare.mjs
node backEnd/node/test-library.mjs
```
