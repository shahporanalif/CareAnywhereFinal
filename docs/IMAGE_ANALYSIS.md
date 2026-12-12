# Prompt 04 image analysis

Prompt 04 uses the approved FP32 ONNX export of the original LaurianeMD checkpoint. The model is installed from a local file through Offline resources. The existing text-only workflow remains available. See the [model comparison and conversion plan](MODEL_RESOURCES.md).

## Local analysis workflow

1. Extend the existing attachment control. Accept still JPEG, PNG and WebP. Check byte length, file signatures and image dimensions before allocating decode buffers. Decode locally and reject invalid or unsupported images. Let the user remove or replace the image. Apply conservative quality checks for blur, lighting and resolution. Re-encode persisted analysis inputs to remove embedded metadata where practical.
2. Reuse the existing model manager and scoped cache. Use a dedicated worker, integrity-checked files and a pinned label map. Check WebGPU and the actual graph's operator support, with a separately verified WASM fallback. Use the artifact-specific resize, normalization, channel layout and score handling. Release decoded images, tensors and the model session before E5 or Qwen runs. Abort via the worker lifecycle.
3. For an accepted image, pass several candidate labels as uncertain retrieval hints and combine them with symptoms the user provides. Preserve the symptom query as its own retrieval signal. Never reduce the search to the top prediction. For image-only submissions, ask for useful symptom context when evidence is insufficient. Keep the existing text-only route, verified book citations, and retrieval-only fallback.
4. Keep reference images from an explicitly authorized local source. Store the source ID, caption and physical PDF page number. Show them adjacent to the verified citation when available. A reference image is an illustration from the source. The app has no authorized reference image set for this phase.

## Technical testing and clinical release gates

Local verification uses rights-cleared photographs and synthetic documents. The owner-approved medical book and authorized reference image collection are still unavailable. Verify the pinned asset hashes, native/ONNX/browser output comparisons, real offline WebGPU and WASM execution, label mapping, image-only and combined queries, cancellation, verified citations, offline reload, local persistence and resource release. Repeat with representative skin tones, camera types and constrained devices. Treat passing technical tests as compatibility evidence only.

In the composer, JPEG, PNG and still WebP attachments are locally decoded and
re-encoded before storage to remove EXIF metadata. Confirm that the image is a
photo of the affected skin to enable inference. Geometry, contrast and
sharpness checks are intentionally conservative. They cannot establish that
a photo depicts skin or that the checkpoint knows the condition. Earlier
unmodified attachments remain readable.

The image worker uses the existing Cache Storage flow, runtime-local assets
and the pinned 22-label map. WASM is the fallback if WebGPU initialization or
execution fails. The image worker is terminated before E5 retrieval starts,
and the E5 worker is terminated before Qwen starts. The UI displays ranks
without model probability percentages. Medical review and representative
device tests are required before public clinical use.

## Browser model verification

The exact 343.4 MB export was installed from disk after SHA-256 verification.
The same deployed worker completed both WASM and WebGPU execution on a CDC
fixture. Both mapped the first three outputs to Infestations Bites, Bullous
and Tinea. WASM initialized in 879 ms and ran in 1,561 ms. WebGPU initialized
in 1,323 ms and ran in 979 ms. These are single-run observations, not a
device performance guarantee.

An invalid JPEG was rejected, a smooth fixture failed the sharpness check,
and the non-skin project icon triggered model abstention. These examples do
not validate open-set detection. An image-only clinical fixture ran through
real E5 retrieval against a labeled synthetic PDF. The generated response's
references did not pass validation, so the app saved the cited excerpts
instead. The final production build reloaded from cache with the preview
server stopped and processed the vision stage of a combined image and text
submission in about 2.0 seconds before starting retrieval. The completed response used WebGPU (1,009 ms setup and 504 ms execution), then saved the image, three label suggestions and cited synthetic PDF excerpts after Qwen output failed the citation check. Reload restored the saved image and cited source. An offline text-only question also exercised the insufficient-evidence route. After the vision operation closed, the E5 diagnostic generated bilingual embeddings in 1,305 ms. The subsequent Qwen diagnostic returned the expected arithmetic result with 2,746 ms initialization and 2,775 ms request time for two tokens. The previous two-token retest was 2,898 ms and 2,954 ms. One paired observation cannot establish a performance effect, and GPU peak memory was not captured.



Prompt 05 requires an explicit research build and a separate user opt-in before this flow can start. The ordinary build preserves photo attachments but does not classify them. With the test gate enabled, the model could still misclassify the public CDC fixture, which is why labels remain experimental and cannot override the independently retrieved text question.
