# SPDX-License-Identifier: AGPL-3.0-or-later
"""Batch-scan a folder of photos and write CSVs (the Python twin of the Studio's Batch mode).

    python scripts/scan_folder.py samples/
    python scripts/scan_folder.py "D:/Photos/floor-3" --recursive --annotate

Writes to outputs/scan/<timestamp>/ (git-ignored):
    detections.csv    one row per detected object
    per_image.csv     one row per photo: size, object count, latency, top classes
    class_counts.csv  totals per class across the whole folder
    images/           annotated copies (only with --annotate)
"""

from __future__ import annotations

import argparse
import csv
import sys
import time
from collections import Counter
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))

from detection.draw import draw_detections  # noqa: E402
from detection.files import default_models, find_images, open_image  # noqa: E402
from detection.hybrid import HybridDetector  # noqa: E402
from detection.labels import NAMES  # noqa: E402
from detection.policy import DEFAULT_THRESHOLDS, apply_thresholds, load_thresholds  # noqa: E402

# utf-8-sig so Excel opens accents and Chinese labels correctly.
CSV_ENCODING = "utf-8-sig"


def main() -> int:
    world_default, coco_default = default_models(ROOT)
    parser = argparse.ArgumentParser(description="Scan a folder of photos and export CSVs")
    parser.add_argument("inputs", nargs="+", type=Path, help="folders and/or image files")
    parser.add_argument("--recursive", "-r", action="store_true", help="include sub-folders")
    parser.add_argument("--out", type=Path, help="output folder (default outputs/scan/<timestamp>)")
    parser.add_argument("--conf", type=float, default=0.25)
    parser.add_argument("--iou", type=float, default=0.45)
    parser.add_argument("--thresholds", type=Path, default=DEFAULT_THRESHOLDS)
    parser.add_argument("--annotate", action="store_true", help="also save annotated images")
    parser.add_argument("--model", type=Path, default=world_default)
    parser.add_argument("--coco", type=Path, default=coco_default)
    args = parser.parse_args()

    paths = find_images(args.inputs, recursive=args.recursive)
    if not paths:
        print("No images found. Supported: .jpg .jpeg .png .webp .bmp .tif", file=sys.stderr)
        return 2

    out = args.out or ROOT / "outputs" / "scan" / datetime.now().strftime("%Y%m%d-%H%M%S")
    out.mkdir(parents=True, exist_ok=True)
    if args.annotate:
        (out / "images").mkdir(exist_ok=True)

    print(f"Loading models… ({len(paths)} image(s) queued)")
    detector = HybridDetector(args.model, args.coco)
    detector.warmup()
    per_class = load_thresholds(args.thresholds)

    totals: Counter[str] = Counter()
    failed: list[str] = []
    started = time.perf_counter()

    with open(out / "detections.csv", "w", newline="", encoding=CSV_ENCODING) as det_file, \
         open(out / "per_image.csv", "w", newline="", encoding=CSV_ENCODING) as img_file:
        det_writer = csv.writer(det_file)
        img_writer = csv.writer(img_file)
        det_writer.writerow(["image", "class", "class_id", "score", "x1", "y1", "x2", "y2"])
        img_writer.writerow(["image", "width", "height", "objects", "latency_ms", "top_classes"])

        for index, path in enumerate(paths, 1):
            rel = path.name if len(args.inputs) == 1 and not args.recursive else str(path)
            try:
                image = open_image(path)
            except Exception as error:  # noqa: BLE001 - report and keep scanning
                failed.append(rel)
                print(f"[{index}/{len(paths)}] {rel}: could not open ({error})")
                continue

            dets, ms = detector.detect(image, args.conf, args.iou)
            dets = apply_thresholds(dets, args.conf, per_class)
            counts = Counter(NAMES[d.class_id] for d in dets)
            totals.update(counts)

            for d in dets:
                det_writer.writerow([rel, NAMES[d.class_id], d.class_id, f"{d.score:.4f}",
                                     *(round(v) for v in d.box)])
            top = "; ".join(f"{name} x{n}" for name, n in counts.most_common(5))
            img_writer.writerow([rel, image.width, image.height, len(dets), round(ms, 1), top])

            if args.annotate:
                draw_detections(image, dets, bilingual=False).save(
                    out / "images" / f"{path.stem}_detected.jpg", quality=88)
            print(f"[{index}/{len(paths)}] {rel}: {len(dets)} objects, {ms:.0f} ms  {top}")

    with open(out / "class_counts.csv", "w", newline="", encoding=CSV_ENCODING) as handle:
        writer = csv.writer(handle)
        writer.writerow(["class", "count"])
        for name, n in totals.most_common():
            writer.writerow([name, n])

    wall = time.perf_counter() - started
    print(f"\n{len(paths) - len(failed)} image(s), {sum(totals.values())} objects, "
          f"{len(totals)} classes, {wall:.1f} s")
    if failed:
        print(f"Could not open: {', '.join(failed)}")
    print(f"-> {out}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
