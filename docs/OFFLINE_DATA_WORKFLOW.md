# Offline checks and WHO updates

From CareAnywhere2 with the prepared files present, disconnect internet and run the following locally.

```powershell
node --permission --allow-fs-read=. --allow-fs-write=data/metadata tools/data/validate_datasets.mjs
node tools/data/query.mjs WHOSIS_000001 2023
node --test tools/data/data.test.mjs
```

The verifier blocks fetch and socket connections, recomputes SHA-256 and lengths, checks manifests, reports, raw WHO pages against normalized data, PDF statuses and local SQLite structures where present. A pending manifest verifies inventory only. Compare against a trusted separate copy of manifests for protection against simultaneous alteration. Test fixtures use new OS temporary folders, outside the source tree. Tests expect a real WHO snapshot.

For a fresh empty data folder initialize Merck and MIMIC inventories using inspect_merck.mjs and process_mimic.mjs before the first WHO sync. With internet access run:

```powershell
./tools/data/sync_who.ps1 -Country BGD
```

The script discovers the current catalog and countries, collects the configured series over HTTPS with pagination, then normalizes and verifies. It does not send local files or patient information. The target list in collect.mjs is explicit. Check the catalog for newly introduced indicators periodically. A failed download leaves an incomplete raw directory for inspection and the previous active snapshot intact. Retry with a new sync. An empty result does not mean zero. If all queries are empty no new snapshot is published.

To update another country, use an available country code such as IND. Older files remain on disk. To query a prior snapshot supply the year followed by its ID:

```powershell
node tools/data/query.mjs MDG_0000000020 2020 2026-12-12T20-47-07.266Z
```

Outputs are JSON lines. Remove the year for all years in the current snapshot. No application runtime, cloud service, vector store or network connection is needed for these reads. Neither WHO nor MIMIC is an app knowledge book.
