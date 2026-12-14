# CareAnywhere access features

## Using the local build

Run Start-CareAnywhere.cmd from the repository root after building the frontend. If an older installed version is open, finish your draft, use Apply app update and reopen the app. Voice and geolocation require a secure browser context. A phone's localhost is the phone itself. A PC preview bound to localhost does not make the PC backend reachable from a phone.

- Choose Bengali or English in chat, prepare voice once per browser (about 43 MB from this installation), then speak for up to 20 seconds. Check the draft before sending. Silence and background noise can produce incorrect transcripts. No recording is added to chat or sent to a cloud transcription API. Browser cache eviction requires preparation again. This is multilingual Whisper Tiny and has not been evaluated on regional accents.
- Open Nearby care or Health library → Nearby care. Search by district or facility, or explicitly request location. The directory computes straight-line distances locally. Positions for polygons are approximate vertex averages. Map links open OpenStreetMap with the selected facility ID. Directory coverage and service availability are unverified. Nearby does not imply emergency capability.
- Review with a clinician prepares a user-editable copy of up to eight recent messages, without image attachments or device coordinates. Remove identifying text yourself. Show the screen to a clinician or export an encrypted .care file. The reviewer can open that file in the same app using a separately shared passphrase, edit the notes and return an encrypted file. This is a manual handoff. It does not authenticate clinician identities, dispatch an ambulance, or send a request to a provider.
- The optional PC queue stores AES-GCM ciphertext in browser IndexedDB. The app retries at startup, on reconnect and every 30 seconds while open on localhost. It expects a matching SHA-256 receipt from the loopback Node service. Server files are in data/private-review. A saved receipt is not a clinical acknowledgement. The passphrase is not saved. There is no recovery service. Chat deletion removes local queue records but cannot recall exported or already forwarded copies, including a send already in flight. The ordinary chat database is still unencrypted. No remote medical endpoint is configured.
- Offline without Node, the app has emergency rules and selected cited reference lookups. Full triBne and Qwen search still requires the local Node process and model files. The bundled image router supports experimental skin analysis where enabled. An eye upload opens the warning-sign checklist. The retinal comparison is research only. Do not use a photo to rule out urgent illness.

## Source preparation

No new runtime packages are required. Speech uses the project's pinned Transformers.js and ONNX Runtime dependencies. The seven files listed in frontEnd/react/src/utils/whisper.json come from https://huggingface.co/onnx-community/whisper-tiny/tree/ff4177021cc41f7db950912b73ea4fdf7d01d8e7 . Preserve relative paths under frontEnd/react/public/aiModels/whisper. Build and worker verify file hashes. Model files are excluded from version control.

Selected excerpts come from the sources and licenses listed in backEnd/node/README.md. Run node tools/data/pocket.mjs after preparing the library and review every exported excerpt before rebuilding. The private volume is excluded. MeSH links are limited to six manually associated NLM descriptors. They do not certify clinical correctness.

For Merck, use the category folders accepted by tools/data/merck.mjs. Only for an authorized edition, supply its adjacent filename.pdf.json with permission set to authorized, a matching sha256 and title. Run node tools/data/register_merck.mjs, node backEnd/node/prepare.mjs, rebuild the React app and restart the server. The importer excludes duplicates and partial extractions. No Merck material was available for a live integration test. An authorization marker records the operator's assertion and does not confer rights.

Directory data © OpenStreetMap contributors, ODbL 1.0, via https://data.humdata.org/dataset/hotosm_bgd_health_facilities . Extract health_facilities.geojson and README.txt from the Bangladesh HOT GeoJSON archive to data/sources/osm and run node tools/data/facilities.mjs. The derived directory frontEnd/react/src/utils/bdFacilities.json is available under the same license. See https://www.openstreetmap.org/copyright . The 2026-12-02 snapshot includes 6,771 named entries after filtering.

## Research and evaluation

Nearby care accepts a local JSON array of weekly area aggregates. Each item needs name, source and condition strings, numeric lat, lon and radiusKm (0–100 km, excluding zero), weekEnding as YYYY-MM-DD, and weeks as 8–520 consecutive nonnegative integer totals, oldest first. Use verified aggregate counts only. No patient rows. The four-week rolling mean is a baseline next-week estimate. The app computes historical one-step mean absolute error and compares consecutive four-week means. It hides estimates older than 14 days. Matching geographic circles are approximate. There is no automatic public feed, validated outbreak classifier or push alert. Never interpret a trend as a confirmed outbreak.

HMD accepts authorized Deaths_1x1 text with Year, Age, Female, Male and Total columns. Display uses complete single-age years through 110+ only. It is a local count summary without population adjustment. No HMD data is bundled. MIMIC-IV Demo and WHO GHO remain aggregate research/statistical views. No diagnostic model was trained from patient charts.

Local access measures count tracked replies still in browser history, browser-reported offline replies, urgent alerts and cited replies. They cannot establish population reach or medical benefit. For a real access study establish a baseline, recruit with consent, then compare successful care requests across connectivity groups, completed clinician reviews, time to review and false negatives against clinician-adjudicated cases. Do not report access expansion from local test counts.

## Verification

From the repository root run node --test backEnd/node/*.test.mjs. In frontEnd/react run npm.cmd run lint, npm.cmd test, npm.cmd run build and node scripts/voice-offline.js. The Chrome smoke test uses a separate temporary profile, a silent waveform and a local-only server that blocks further model requests after setup. It checks the directory and cached model execution. It does not measure word error rate or real hardware microphone quality.

## Embedded facility map

Leaflet 1.9.4 renders the local directory and district outlines without location permission. Use the sidebar Nearby care link, choose a category or enter a district, and press Map on a result. Numbered markers group nearby entries. Distances and facility positions are approximate. The optional Online streets checkbox loads only the current viewport from https://tile.openstreetmap.org and reveals the requested map area to that provider. The app does not bulk download street tiles. Turn it off to keep the map local.

Boundaries from Bangladesh Bureau of Statistics and OCHA ROAP via [geoBoundaries gbOpen Bangladesh ADM2](https://www.geoboundaries.org/api/current/gbOpen/BGD/ADM2/), CC BY 3.0 IGO. Simplified geometry, coordinates rounded to five decimal places and names retained. To update, save the simplifiedGeometryGeoJSON file as data/sources/osm/district.geojson and run node tools/data/districts.mjs before rebuilding. Facility locations © OpenStreetMap contributors under ODbL.
