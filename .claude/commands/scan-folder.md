---
description: Detect objects in every photo of a folder and export CSVs (counts per class, per image)
argument-hint: <folder> [--recursive] [--annotate] [--conf 0.3]
allowed-tools: Bash(python scripts/scan_folder.py:*), Bash(python3 scripts/scan_folder.py:*), Read, Glob
---

Batch-scan: $ARGUMENTS

1. If no folder was given, ask for it. Mention the image count and a rough time (~0.5–1 s per photo).
2. Run `python scripts/scan_folder.py $ARGUMENTS` (`python3` on macOS/Linux).
3. Read `class_counts.csv` and `per_image.csv` from the printed output folder and summarise:
   total photos and objects, the top 10 classes with counts, and the photos with the most objects.
4. Point to `detections.csv` (one row per object) for Excel, and to `images/` if `--annotate` was used.

Counts are estimates from a zero-shot model: say so if the user is using them for an inventory.
