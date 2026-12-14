# Data preparation

Run PowerShell from the CareAnywhere2 repository root. Tested on Windows with Node 24.19.0, its built-in node:sqlite, curl and the existing PDF.js 6.5.438 installation. No package changes. Keep one processing job per source at a time. Outputs use new timestamped names and each run refreshes the tool-owned manifest pointer. Store backups locally under the applicable permissions.

## Merck

1. Obtain a searchable PDF you have explicit permission to process. Place a copy in data/sources/merck under cardiology, neurology, dermatology, ophthalmology, infectious_diseases, respiratory_diseases, gastroenterology or endocrinology.
2. Run `node tools/data/inspect_merck.mjs` and inspect the manifest. Pending files are hashed only.
3. After confirming permission, add a neighboring file named exactly like the PDF plus .json, e.g. guide.pdf.json. Use the real title, source, SHA-256 and optional chapter/section page references. The following is a template only.

```json
{"permission":"authorized","sha256":"replace-with-lowercase-hash","title":"replace","source":"replace","sections":[]}
```

4. Run the same command again. The original remains untouched. Review document bookmarks, page headings, partial text, duplicates and any issues. Page numbers are physical one-based PDF page indices. No OCR. App constraints include 80 MiB, 2500 pages and searchable text on at least 20% of pages. Only complete searchable files get ready status. The script does not import anything. When separately approved, select a ready file through the existing Offline resources PDF picker. Changing books can replace the current active index.

## MIMIC-IV

Use the credentialed [PhysioNet download page](https://physionet.org/content/mimiciv/3.1/) after meeting access requirements. Use the official download interface yourself. Place one authorized release in data/sources/mimic_iv/original preserving hosp and icu folders, documentation, version, checksums and dictionaries. Do not include credentials. Keep one copy of each table, either CSV or CSV.gz. Keep originals unchanged and validate the provider's checksums before processing.

```powershell
node tools/data/process_mimic.mjs --authorized --features
node tools/data/validate_datasets.mjs
```

Omit --features for subsets only. Without any input, run without flags to create an empty inventory. The authorization flag is your local attestation. Check reports before research. CSV parsing supports UTF-8, escaped quotes, multiline values and gzip. Headers, row lengths, missing counts, selected date/number fields and exact parsed-row SHA-256 duplicates are inspected. Invalid and duplicate rows are excluded. Unrecognized tables receive generic checks only. Absent required columns prevent that table's export. Diagnostics are aggregate and may overlap. A passed integrity check does not override reported data quality issues.

Offline SQLite files under processed retain selected columns as text with empty cells stored as NULL. See schemas in mimic.mjs for patients, admissions, diagnoses_icd, labevents, prescriptions and chartevents. Only listed vital item IDs are exported from chartevents. Verify mappings against the supplied d_items dictionary. Free-text doses are preserved. Allow substantial local disk for the largest CSVs, the deduplication index and SQLite temporary files. This has only been tested with small temporary fixtures. Keep the OS temp directory on approved protected storage.

Optional research_features files contain admission mortality flags, elapsed stay days, days to next observed admission and a narrow diagnosis-code screen (ICD-10 A40/A41 and ICD-9 038 prefixes). These are exploratory inputs. They do not establish sepsis, distinguish planned readmission, account for censoring or constitute validated model labels. Missing dates yield null intervals. Review overlapping encounters and release-specific coding before analysis. No training, app export or external calls.
