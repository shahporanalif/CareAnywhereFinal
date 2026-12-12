# Privacy and security

## Current boundaries

- The browser profile holds chat text, sanitized attachment blobs, model caches, and a local PDF index. The app exposes local conversation export and deletion, model removal and medical-index removal. Exports are readable files. Copies already exported are outside IndexedDB deletion.
- There is no authenticated user identity. IndexedDB partitions one browser workspace and provides no app-managed encryption at rest. A user sharing that browser profile may access the stored data.
- The production build copies only allowlisted shell assets. Arbitrary files in `public/knowledge` and conversion weights are not published by the build. Ensure hosts and CI use the production build output and never serve the repository root.
- Medical inference uses cached assets. Qwen rejects all network fetches in its inference worker. E5 and vision workers allow only exact same-origin runtime assets. Initial model setup uses the allowlisted public release origins for model files. Sensitive content is kept out of diagnostic logs.
- Chat output and book excerpts use plain text. Markdown rendering skips raw HTML and discards embedded images and navigable links. Production HTML applies a static CSP with an explicit connection allowlist, no objects and no form submissions. Deploy equivalent HTTP headers on HTML and workers, including `frame-ancestors 'none'`, which a meta policy cannot enforce. No permissive external inference origin is configured.
- The dependency audit identified moderate build-chain advisories involving Workbox, glob and minimatch. Keep the Vite PWA builder in development dependencies and run builds with trusted paths and fixtures only. The advisories still matter for CI. No forced framework downgrade or incompatible override was made. [Glob advisory](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4) · [Minimatch advisory](https://github.com/advisories/GHSA-g3hv-75wg-m249)

## Encryption design for review

Use versioned authenticated encryption with a per-workspace random data key. Use AES-GCM with a unique nonce per encrypted record and authenticated metadata containing schema version, workspace identity, record ID and type. Wrap the data key with a key derived from a user secret or established by an authenticated device enrollment flow. A non-exportable key reduces accidental export, but app JavaScript with access to it can still decrypt while unlocked. Never store the data key in plaintext beside the records. Rotate and rewrap keys atomically with a migration checkpoint.

Define passphrase or enterprise recovery policy, portable encrypted backup, lock and expiry, failed-attempt behavior, deletion, and recovery testing before rollout. Avoid promising a recovery route for user-only secrets unless it has been designed and authorized. Use synthetic fixtures for threat model and migration testing. [Web Crypto derivation](https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/deriveKey)
