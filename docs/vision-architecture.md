# Offline vision architecture

```text
Composer ─ symptom form + live experimental flag check ─ urgent → immediate alert, stop
  │ gallery / camera / drop
  ▼
header → oriented bitmap → white canvas → quality check → sanitized preview
  ├─ external eye → external port unavailable, block submission
  ├─ fundus → fundus port unavailable, block submission
  └─ skin → user confirmation + QA build gates + knowledge readiness
           → serialized local job → worker quality → pinned ViT → abstain or ranked hints
           → E5 plain & optional hinted search → existing page-cited excerpts
```

The live check works without a model or book. Level 3/4 blocks ordinary submission. The response boundary rechecks text before vision and retrieval. Lower priority prompts do not establish safety. Chat text including submitted optional history persists locally. A photo remains transient unless the user checks save. Delete a saved photo by deleting its chat. Exported copies remain separately. Do not use real patient data on a shared profile. There is no authenticated clinician review, encrypted history or automatic medical-source approval.

See [audit](computer-vision-audit.md), [eye contracts](eye-models.md), [skin](skin-models.md), [quality](image-quality-assessment.md), [explanations](explainable-ai.md), [urgency](clinical-urgency-engine.md), [offline](offline-vision-inference.md), [datasets](dataset-preparation.md) and [evaluation](vision-model-evaluation.md).
