"""Check exact preprocessing, shape and FP32 parity using non-clinical fixtures."""

import argparse
import json
import subprocess

import numpy as np
import torch
from PIL import Image
from transformers import ViTImageProcessor

from convertSkinModel import EXPORT, GRAPH, SOURCE, WORK, digest, original_model

ATOL = 0.00015
RTOL = 0.00005


def fixtures(paths):
    rng = np.random.default_rng(42)
    test_dir = WORK / "fixtures"
    test_dir.mkdir(parents=True, exist_ok=True)
    y, x = np.indices((257, 321))
    gradient = np.stack((x % 256, y % 256, (x + y) % 256), axis=2)
    stripes = np.stack(((x // 12 % 2) * 255, (y % 16) * 16, (x ^ y) % 256), axis=2)
    for name, pixels in (("gradient.png", gradient), ("stripes.jpg", stripes),
                         ("seeded-noise.webp", rng.integers(0, 256, (249, 281, 3)))):
        file = test_dir / name
        Image.fromarray(pixels.astype(np.uint8)).save(file)
        paths.append(file)
    return paths


def main():
    from pathlib import Path

    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("images", nargs="*", type=Path, help="Additional rights-cleared, non-sensitive images")
    args = parser.parse_args()
    torch.set_num_threads(4)
    manifest = json.loads((EXPORT / "manifest.json").read_text(encoding="utf-8"))
    for name, record in manifest["files"].items():
        if digest(EXPORT / name) != record["sha256"]:
            raise ValueError(f"Manifest checksum mismatch: {name}")
    model = original_model()
    if [model.config.id2label[i] for i in range(22)] != manifest["labels"]:
        raise ValueError("Label mapping differs")
    processor = ViTImageProcessor.from_pretrained(SOURCE, local_files_only=True)
    data = []
    originals = []
    paths = fixtures(args.images)
    for index, file in enumerate(paths):
        with Image.open(file) as image:
            inputs = processor(images=image.convert("RGB"), return_tensors="pt")["pixel_values"]
        with torch.inference_mode():
            originals.append(model(inputs).logits.numpy()[0])
        destination = WORK / "fixtures" / f"input-{index}.bin"
        inputs.numpy().astype("<f4").tofile(destination)
        data.append(str(destination))
    output = subprocess.run(
        ["node", str(Path(__file__).with_name("verifyOnnxWasm.mjs")), str(GRAPH), *data],
        capture_output=True, text=True,
    )
    if output.returncode:
        raise RuntimeError(output.stderr)
    measured = json.loads(output.stdout)
    results = []
    for file, native, result in zip(paths, originals, measured["results"], strict=True):
        exported = np.asarray(result["logits"], dtype=np.float32)
        assert exported.shape == (22,) and result["repeatable"]
        np.testing.assert_allclose(native, exported, rtol=RTOL, atol=ATOL)
        native_top = np.argsort(-native)[:5]
        np.testing.assert_array_equal(native_top, np.argsort(-exported)[:5])
        results.append({
            "image": file.name, "maxAbsLogitDelta": float(np.max(np.abs(native - exported))),
            "top5": native_top.tolist(), "inferenceMs": round(result["inferenceMs"], 2),
        })
    report = {
        "atol": ATOL, "rtol": RTOL, "wasmVersion": measured["version"],
        "initMs": round(measured["initMs"], 2), "cases": results,
    }
    (EXPORT / "parity.json").write_text(json.dumps(report, indent=4) + "\n", encoding="utf-8")
    print(json.dumps(report, indent=4))


if __name__ == "__main__":
    main()


