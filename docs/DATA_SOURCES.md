# CareAnywhere local source inventory

The new workspace is data/sources, outside frontEnd/react and every public asset directory. Only tools/data uses it. The existing README, architecture, offline instructions, PDF.js extraction, indexKnowledge, model cache, retrieval and Dexie storage paths were inspected. The app imports one active authorized book per embedding profile, extracts page text, uses local E5 workers, IndexedDB chunks and vectors, cosine retrieval and cached Qwen. No data tool writes to those stores or creates embeddings.

| Source | Snapshot | Intended use |
|---|---|---|
| [Merck Professional](https://www.merckmanuals.com/professional) | No supplied PDFs | Manual import after permission and inspection |
| [MIMIC-IV](https://physionet.org/content/mimiciv/3.1/) | No supplied CSVs | Standalone restricted research only |
| [WHO GHO](https://www.who.int/data/gho/info/gho-odata-api) | 2026-12-12 UTC, 2026-12-13 Dhaka | Local aggregate queries |

WHO source snapshot 2026-12-12T20-47-07.266Z has 3099 indicator entries and 234 country dimension entries. All returned years and strata for the selected BGD series were retained.

| Indicator | Years (bounds only) | Rows |
|---|---|---:|
| MALARIA_EST_INCIDENCE, MALARIA_EST_DEATHS | 2000–2025 | 26 each |
| MDG_0000000020 TB | 2000–2025 | 26 |
| MDG_0000000007 under-five mortality | 1950–2024 | 398 |
| MDG_0000000026 maternal mortality | 1985–2023 | 39 |
| NCDMORT3070 four-cause probability | 2000–2023 | 72 |
| NCD_DIABETES_PREVALENCE_AGESTD | 1990–2022 | 198 |
| SA_0000001425 and SA_0000001444 ischaemic heart disease DALYs and death rates | 2004 | 3 each |
| WHOSIS_000001 life expectancy | 2000–2023 | 72 |

SDGMALARIA and WHS2_161 returned empty arrays for BGD. No indicator name matched dengue. The ischaemic heart series and four-cause mortality series cannot stand in for overall cardiovascular mortality. No estimates were filled. No duplicate dimension keys or missing numeric values in 863 rows. Diabetes units remain null in 198 rows because the API records and indicator titles did not specify the unit. Other units come from explicit labels. Keep dimensions separate and avoid summing strata. Totals include both aggregate and disaggregated observations.

WHO verified files total 2,105,362 bytes excluding the manifest. Raw responses and their page provenance use 999,250 bytes, catalog 564,847, normalized observations 538,759 and report 2,506. Merck and MIMIC have zero source bytes. Their empty inventory reports use 115 and 3 bytes respectively. See each manifest.json and reports folder. Metadata snapshots are under data/metadata with the current ID in data/metadata/manifest.json.
