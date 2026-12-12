# Offline dataset preparation

No downloads. Check the exact release license, consent, de-identification, permitted use and space before acquisition. Keep private files outside the repository and web root. From frontEnd/react use Node 24 and the locked sharp decoder.

```powershell
node scripts/vision-data.js manifest.json D:\private\photos D:\private\split.json
```

Prepare one UTF-8 JSON manifest per release, taxonomy and modality. Convert spreadsheets to rows first. Top-level fields are dataset, modality, taxonomy (versioned string), allowed (array of class names) and rows. Each row needs a relative path, unique id, label or array of labels, patient_id when available and optional lesion_id. The following normalized source aliases are supported.

| Dataset key | Modality | ID / target mapping |
| --- | --- | --- |
| HAM10000 | dermoscopy | image_id / dx, preserve lesion_id |
| ISIC | dermoscopy | isic_id / diagnosis, filter to verified dermoscopy |
| DermNet | skin | id / label, rights-cleared clinical photos only |
| Fitzpatrick17k | skin | md5hash / label, retain reliable tone metadata separately |
| ODIR | fundus | filename / labels, split left and right files with shared patient_id and eye-specific annotation only |
| RFMiD | fundus | ID / labels, translate indicator columns to explicit label arrays |
| REFUGE | fundus | filename / glaucoma, segmentation masks require separate evaluation |
| EyePACS | fundus | image / level, map laterality to shared patient_id |

Source catalogs supplied for [HAM10000](https://www.kaggle.com/datasets/kmader/skin-cancer-mnist-ham10000), [ISIC](https://www.isic-archive.com/), [DermNet](https://www.dermnet.com/), [Fitzpatrick17k](https://github.com/mattgroh/fitzpatrick17k), [ODIR](https://odir2019.grand-challenge.org/) and [REFUGE](https://refuge.grand-challenge.org/). Confirm access and exact fields independently. These adapters accept curated metadata and do not parse every original distribution.

The script rejects mixed declared modalities, missing group IDs in grouped cohorts, invalid or unlisted labels and repeated IDs. It checks paths and decodes JPEG, PNG or WebP up to 64 MiB and 40 MP, applies orientation, white background and sRGB and hashes decoded pixels. It reports discarded indices, counts and deterministic 70/15/15 train/validation/test assignment by patient, otherwise lesion, otherwise digest. Original files remain unchanged. Only the split manifest is written. Use its index to join private metadata.

Review exclusions, contradictory duplicates, missing patients, related images, cross-release overlap and near duplicates manually before training. Image-level assignment cannot establish patient separation. Never resplit a sealed challenge test set. Never pool distinct taxonomies. No dataset has been cleared here.
