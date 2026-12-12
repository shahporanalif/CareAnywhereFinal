# Local execution

From frontEnd/react run npm ci, npm test, npm run lint, npm run build and npm run preview. Visit the local URL while running. Production keeps image inference disabled. For controlled research only, set $env:VITE_ENABLE_EXPERIMENTAL_SKIN='true' in PowerShell before building, opt in locally, install the verified FP32 graph in Offline resources and prepare E5 plus an approved indexed PDF. See [setup](OFFLINE_SETUP.md). Clear the variable and rebuild before distribution.

Only one short-lived vision worker runs within the existing serialized inference lifecycle. With a reported device memory bucket at or below 2 GB, vision fails before worker creation. This is a precaution, not a live RAM reading. Unknown memory can still fail. Adapter absence, adapter rejection or GPU run failure selects single-thread WASM. The fallback passes a boolean instead of a driver error. No image upload or new external fetch path. Removing the model clears its versioned cache. No INT8 graph has passed parity, calibration and subgroup evaluation. Never substitute a quantized artifact under the FP32 digest.

Before field release reload with networking disabled, exercise actual devices, check storage eviction, memory pressure, interruption and recovery. Recheck user opt-in and local deletion. The PWA build alone cannot verify those scenarios.
