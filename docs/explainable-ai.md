# Explanation and segmentation

gradCam averages gradients per channel, weights aligned activations, rectifies and scales by the positive peak. Missing, invalid or flat maps must not be displayed. VisionOverlay draws a separate canvas above the source URL with a localized caption. Pass aligned=true only after reversing crop, orientation and resizing. kind=map describes model attention, never clinical evidence. kind=mask is reserved for actual masks.

The deployed ONNX exports logits only. Grad-CAM needs a differentiable target and spatial activations. A ViT implementation must remove class tokens and establish the correct spatial grid. Neither gradients, Grad-CAM++ nor Integrated Gradients are available from this deployment. No synthetic overlays are shown.

segment accepts a separately validated skin-segmentation adapter returning an aligned binary mask. U-Net or a mobile encoder could be evaluated after valid annotations and usage rights exist. Require held-out overlap and boundary checks, device cost and specialist review. No segmentation weights installed.
