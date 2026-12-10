# SPDX-License-Identifier: AGPL-3.0-or-later
"""Run object detection on images and save annotated results.

    python scripts/detect.py samples/bus.jpg
    python scripts/detect.py samples/ --no-zh --conf 0.3
"""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))

from detection.draw import draw_detections  # noqa: E402
from detection.files import default_models, find_images, open_image  # noqa: E402
from detection.hybrid import HybridDetector  # noqa: E402
from detection.labels import label_for  # noqa: E402
from detection.policy import DEFAULT_THRESHOLDS, apply_thresholds, load_thresholds  # noqa: E402

# Kept for backwards compatibility with code that imported it from here.
__all__ = ["draw_detections"]


def main() -> None:
    world_default, coco_default = default_models(ROOT)
    parser = argparse.ArgumentParser(description="Detect objects in one or more images or folders")
    parser.add_argument("images", nargs="+", type=Path, help="image files and/or folders")
    parser.add_argument("--model", type=Path, default=world_default)
    parser.add_argument("--coco", type=Path, default=coco_default)
    parser.add_argument("--out", type=Path, default=ROOT / "outputs" / "detection")
    parser.add_argument("--conf", type=float, default=0.25)
    parser.add_argument("--iou", type=float, default=0.45)
    parser.add_argument("--thresholds", type=Path, default=DEFAULT_THRESHOLDS,
                        help="per-class thresholds JSON (pass '' to disable)")
    parser.add_argument("--no-zh", action="store_true", help="show English labels only")
    args = parser.parse_args()

    paths = find_images(args.images)
    if not paths:
        sys.exit("No images found. Pass .jpg/.png files or a folder that contains them.")

    if args.coco.exists():
        detector = HybridDetector(args.model, args.coco)
    else:
        from detection import Detector
        detector = Detector(args.model)
    detector.warmup()
    per_class = load_thresholds(args.thresholds if str(args.thresholds) else None)
    args.out.mkdir(parents=True, exist_ok=True)

    for path in paths:
        image = open_image(path)
        detections, elapsed = detector.detect(image, args.conf, args.iou)
        detections = apply_thresholds(detections, args.conf, per_class)
        annotated = draw_detections(image, detections, bilingual=not args.no_zh)
        target = args.out / f"{path.stem}_detected.jpg"
        annotated.save(target, quality=92)

        print(f"\n{path.name}  {image.width}x{image.height}  {elapsed:.1f} ms  {len(detections)} objects")
        for detection in detections[:15]:
            print(
                f"  {label_for(detection.class_id, not args.no_zh):<24} "
                f"{detection.score:.2f}  {[round(v) for v in detection.box]}"
            )
        print(f"  -> {target}")


if __name__ == "__main__":
    main()
