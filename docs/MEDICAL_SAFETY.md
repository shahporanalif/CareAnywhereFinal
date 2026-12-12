# Medical safety

The current app uses the existing text workflow. Its deterministic urgent-symptom rule covers breathing difficulty and sudden lip, tongue or throat swelling, based on [NHS guidance](https://www.nhs.uk/conditions/anaphylaxis/). Its limited phrase coverage cannot screen all urgent presentations.

For a future approved image pipeline:

- Label any suggestions as uncertain and for education. Raw classification scores rank model output classes and must not be shown as clinical probabilities, confirmation, or reassurance.
- Treat blur, poor light, color casts, camera differences, skin tone, body site, underrepresented diagnoses and training/test overlap as separate sources of error. The original `Unknown Normal` label does not establish that an image is suitable or that no disease is present.
- Use quality and relevance checks with an abstention path. Ask about the duration, location, changes and reported symptoms when appropriate. A classifier's top score cannot rule out an urgent condition.
- Preserve existing citation validation and treatment-output safeguards. Request clinician evaluation where warranted. Avoid personalized prescriptions, dosing, treatment decisions or advice based solely on a photo.
- Keep patient images and associated symptoms on-device. For research tests, use rights-cleared images and appropriate consent. Keep medical reference images separate, attributable and tied to their source page. There are no authorized reference images for this phase.

Before use on real patient photos, review data rights, clinical fitness, camera and skin-tone performance, false negatives, and rejection of unrelated inputs. A browser parity test determines whether an exported graph behaves like its source checkpoint.

## Observed limitation of the approved checkpoint

The underlying model ranked both CDC tinea test photos under `Infestations Bites`. Numerical parity preserved those mistakes. In the app, image predictions are explicitly uncertain, unknown or narrowly separated outputs abstain, and any accepted labels are only optional retrieval hints. The image classifier is unsuitable for medical triage or real care decisions without appropriate clinical review and validation. [CDC PHIL 24379](https://wwwn.cdc.gov/phil/Details.aspx?pid=24379) · [CDC PHIL 4811](https://wwwn.cdc.gov/phil/Details.aspx?pid=4811)

## Dermatologist review checklist

- Approve the knowledge source, edition, licensing, currency, scope, and whether its exact passages support the intended use.
- Audit retrieval at the page and passage level with pre-specified English and Bangla cases, including terminology gaps, uncertain symptoms, and irrelevant inputs.
- Review exact quoted evidence, abstention, known treatment-filter gaps, emergency phrase coverage, and advice to seek care.
- Evaluate the frozen image model with separate patient cohorts and clear reference labels. Report performance by skin tone, disease, body location, device, capture conditions and atypical or mixed presentations.
- Check false reassurance, serious-condition misses, false alarms, high scores on unrelated inputs, and appropriate abstention. Do not infer accuracy from model scores or technical parity.
- Review symptom priority and clinical uncertainty with native English/Bangla reviewers. Record acceptance criteria and who approved them before external deployment.
