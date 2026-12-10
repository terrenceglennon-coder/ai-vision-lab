# Vestra Studio · detect, track and batch-scan 191 everyday objects in the browser

**English** | [简体中文](README.zh-CN.md)

[![Live demo](https://img.shields.io/badge/demo-open%20in%20browser-2F6BFF?style=flat-square)](https://borealisalastor-byte.github.io/ai-vision-lab/)
[![Classes](https://img.shields.io/badge/everyday%20classes-191-12B76A?style=flat-square)](#class-list)
[![Modes](https://img.shields.io/badge/modes-image%20%C2%B7%20live%20%C2%B7%20batch-8B5CF6?style=flat-square)](#three-modes)
[![Runtime](https://img.shields.io/badge/runtime-ONNX%20%2B%20WebAssembly-005CED?style=flat-square)](https://onnxruntime.ai/)
[![License](https://img.shields.io/badge/license-AGPL--3.0-blue?style=flat-square)](LICENSE)

One local model stack, three ways to use it: label a photo, track objects through a camera with
persistent ids, or scan a folder of images and export one CSV. Detection, tracking and export all run
in the browser — no frame ever leaves the device.

**Live demo:** https://borealisalastor-byte.github.io/ai-vision-lab/

> This repository started life as a Fashion-MNIST clothing classifier. Those modules are still in
> `src/` for reference; the project now leads with 191-class detection, multi-object tracking and the
> Studio front-end in `docs/`.

---

## What changed in v3

| Before (v2) | Now (v3 Studio) |
| --- | --- |
| One image at a time | **Image · Live camera · Batch** modes in one page |
| Static boxes | **Persistent track ids**, motion trails and Kalman prediction in live mode |
| Two models loaded on demand in the page | Detection runs in a **Web Worker**, so the live view keeps painting at 60 fps |
| "ms per image" | **Latency breakdown** (preprocess / inference / decode), class histogram, confidence distribution |
| No way to take results out | **JSON / CSV export** for a single image and for a whole batch |
| Python scripts only ran detection | **SORT tracker**, video tracking script, benchmark script and unit tests |
| 32-thread default sessions | Intra-op threads capped, so two ONNX sessions no longer fight each other |

## Three modes

**Image** — drop a photo or pick a sample. Boxes, labels and per-class counts appear on the canvas;
the analytics panel shows where the time went. `Export JSON` / `Export CSV` write the detections out.

**Live camera** — start your webcam, or use the bundled demo clip if no camera is available. Frames are
read into a canvas on the device, sent to a worker, and analysed while the page keeps rendering at
display refresh rate. Each object gets an id (`#12 Person 0.91`), a fading trail, and keeps that id
through short detection gaps. The HUD reports display fps, detection rate and input resolution
separately, because they are not the same number.

**Batch** — drop several photos, press `Scan all`, and every image is queued, scanned and summarised:
total objects, distinct classes, wall time, per-image latency. One CSV covers the whole set.

## Try it locally

```bash
pip install -r requirements.txt          # detection stack (the old classifier: requirements-legacy.txt)
python scripts/doctor.py                 # checks packages, model hashes and config
python scripts/fetch_model.py            # only if doctor reports a missing/corrupt model

python scripts/detect.py samples/bus.jpg # single image -> outputs/detection/
python tests/test_tracker.py             # 10 tracker tests, no model needed
python scripts/make_demo_clip.py         # builds samples/demo_pan.mp4 (synthetic pan)
python scripts/track_video.py            # tracked.mp4 + tracking.json + contact sheet
python scripts/benchmark.py              # latency.csv/json + latency_breakdown.png
python scripts/scan_folder.py samples/   # batch CSVs (per object, per image, per class)
python scripts/desk_audit.py samples/    # clean-desk audit -> outputs/audit/<stamp>/report.html
```

Browser Studio:

```bash
python -m http.server 8000 -d docs
# open http://localhost:8000
```

The page is **English by default**; the **中文** button at the bottom switches every string, including
object names and the live-mode labels. Eight sample scenes are bundled, plus drag-and-drop upload, a
confidence slider and the upload history (`IndexedDB`, last 24 images, reopen / delete / clear).

## Clean-desk audit

Photograph empty workstations, point the audit at the folder, and get a triage list:

```bash
python scripts/desk_audit.py "D:/Audit/floor-3"
```

Each photo is marked **FAIL** (a high-severity item: phone, tablet, camera, USB stick, notebook,
sticky notes, pen), **REVIEW** (personal belongings, printed paper, food and drink, or a person in
the shot) or **PASS**. Output: `report.html` (FAIL first, annotated photos, reasons),
`audit_summary.csv` and `audit_findings.csv` (Excel-friendly UTF-8). The same rules run in the
browser: **Batch → Clean-desk audit → Scan all → Audit CSV**.

The rules live in [`docs/assets/clean_desk_policy.json`](docs/assets/clean_desk_policy.json): edit
classes, severities and reasons to match your site. Two safeguards keep counts honest: when the
model gives one object two names (a notebook boxed as "Book" and "Notebook") only one finding is
kept, the most severe; and overlapping person boxes are counted once.

> This is triage for a human walk-through, not audit evidence. The detector is zero-shot: it
> misses small or covered items and mislabels look-alikes. Confirm every FAIL in person, and
> retake photos that show people (the report flags them).

Per-class confidence floors live in [`docs/assets/thresholds.json`](docs/assets/thresholds.json)
and apply everywhere (CLI, Image, Live and Batch modes): effective threshold =
max(slider, class floor).

## Working with Claude Code

The repo is set up for [Claude Code](https://claude.com/claude-code): `CLAUDE.md` gives it the
map, rules and known limits; `.claude/settings.json` pre-approves the project's own scripts and
tests; `.claude/commands/` adds slash commands:

| Command | What it does |
| --- | --- |
| `/desk-audit <folder>` | Runs the audit and summarises FAIL/REVIEW/PASS with the worst desks |
| `/scan-folder <folder>` | Batch scan to CSV and a top-classes summary |
| `/detect <image>` | Detects, then looks at the annotated image and flags doubtful boxes |
| `/track-video [mp4]` | Tracking run with a summary of the longest-lived tracks |
| `/bench` | Latency benchmark compared with the table below |
| `/studio` | Serves the browser Studio on localhost:8000 |
| `/check` | Doctor + Python tests + JS parity tests + syntax checks |
| `/tune-thresholds [run]` | Reviews a run for false positives and proposes threshold changes |

## Tracking

![Tracking contact sheet](outputs/tracking/tracking_strip.jpg)

The Python tracker is a compact SORT variant in [`src/detection/tracker.py`](src/detection/tracker.py):

1. **Constant-velocity Kalman filter** over `(cx, cy, w, h)` predicts the next box for every track.
2. **Hungarian assignment** (`scipy.optimize.linear_sum_assignment`) matches predictions to detections.
3. **Class-aware gating**: a `Cup` detection never inherits a `Bowl` track, which removes the most
   common id switch in open-vocabulary detection.
4. **Lifecycle**: tentative → confirmed after `min_hits` associations, retired after `max_age` missed
   frames, so a one-frame false positive never becomes a stable id.

Running it on the synthetic pan clip (120 frames, 24 fps, both detectors):

```text
demo_pan.mp4  120 frames @ 24 fps  stride 1
  unique tracks 17  mean lifetime 55.8 frames  detect 586.3 ms/frame
  #1   Person     frames 112  span   2-113 score 0.49
  #6   Bus        frames 110  span  10-119 score 0.93
  #9   Person     frames 108  span  13-119 score 0.57
```

`tracking.json` records every track with its class, frame span, hit count and score, and
`tracking_strip.jpg` is the four-frame contact sheet above.

The browser uses a lighter version of the same idea in [`docs/vcore.js`](docs/vcore.js): class-aware
IoU matching with velocity prediction, plus a per-id display smoother so boxes glide between
detections instead of jumping at 1–3 Hz.

## Measured performance

`scripts/benchmark.py` separates the three costs that a single "ms per image" number hides:

| Configuration | Preprocess | Inference | Decode + NMS | Total | Throughput |
| --- | --- | --- | --- | --- | --- |
| COCO 80 · 320 px | 107 ms | 118 ms | 15 ms | **239 ms** | 4.2 fps |
| COCO 80 · 480 px | 72 ms | 222 ms | 13 ms | **307 ms** | 3.3 fps |
| COCO 80 · 640 px | 93 ms | 349 ms | 16 ms | **458 ms** | 2.2 fps |
| 191 classes · 480 px | 68 ms | 851 ms | 24 ms | **943 ms** | 1.1 fps |
| Hybrid end-to-end (480 + 640) | — | — | — | **1420 ms** | 0.7 fps |

![Latency breakdown](outputs/bench/latency_breakdown.png)

These numbers come from the Windows laptop this repository was developed on **while a background
service was holding about half a core** — the same script measured 3–4× faster on the same machine
when idle (COCO 320 at 34 ms, hybrid at ~0.6 s). Absolute latency is therefore machine- and
load-dependent; the reproducible part is the shape of the breakdown, and the script prints the
environment it ran on into `latency.json`.

In the browser (WebAssembly, single thread) the live view holds **57 fps of drawing** while detection
runs at **~1.2 Hz at 480 px** (≈0.75 s per analysed frame), which is why boxes are interpolated between
detections rather than snapped to each result.

## How it works

![Pipeline](docs/assets/detection_pipeline.png)

1. **Letterbox** — aspect ratio preserved, padded and normalized in a canvas; no server round trip.
2. **Two detectors** — a `YOLO11n` COCO model (11 MB) handles people and common objects; the
   `YOLO-World v2-S` open-vocabulary model (51 MB) covers the 191-class list. Person boxes from the
   COCO model are merged with the world-model output.
3. **Decode + class-aware NMS** — the raw `(1, C, A)` tensor becomes boxes, scores and classes;
   overlaps are suppressed per class, so a mug and a bowl can coexist.
4. **Track** (live mode) — Kalman prediction, Hungarian matching, id lifecycle, motion trail.

The page has three execution paths, all on the same weights: image mode runs on the main thread,
live mode in a worker, batch mode sequentially over a queue with a progress state per image.

## Detection examples

![Bus scene](outputs/detection/bus_en.jpg)

![Desk scene](outputs/detection/desk_en.jpg)

![Workspace](outputs/detection/workspace_en.jpg)

![Fusion comparison](outputs/detection/fusion_comparison.png)

All three are produced by the hybrid detector at confidence 0.25. The chart compares the same scenes
with the world model alone (grey) and with the COCO-fused pipeline (blue): person boxes on the group
photo go from 0 to 18, and every scene gains objects. The group photo itself is not published for
privacy reasons; only its counts are shown.

## Class list

191 classes in total: the 190 requested items (kitchen & dining, appliances, furniture, bedroom,
bathroom, clothing, footwear, bags, electronics, office, cleaning, tools, garden, transport, food,
leisure) plus `Person` so photos with people produce a person box.

| Group | Examples | Count |
| --- | --- | --- |
| Kitchen & dining | plate, bowl, mug, cutting board, pan | 20 |
| Appliances & tools | refrigerator, blender, kettle, can opener | 10 |
| Living room & furniture | sofa, bookshelf, curtain, lamp | 10 |
| Bedroom & sleep | mattress, pillow, duvet, nightstand | 10 |
| Bathroom & care | toothbrush, shampoo, razor, hair dryer | 20 |
| Clothing | t-shirt, sweater, jeans, dress | 10 |
| Footwear & accessories | sneakers, boots, belt, gloves | 10 |
| Bags & carry | wallet, keys, backpack, sunglasses | 10 |
| Electronics | smartphone, monitor, headphones, charger | 10 |
| Home gadgets | router, speaker, camera, flashlight | 10 |
| Office & study | pen, highlighter, stapler, envelope | 20 |
| Cleaning & laundry | mop, vacuum, detergent, trash can | 10 |
| Tools & hardware | hammer, wrench, tape measure, lightbulb | 10 |
| Outdoor & garden | shovel, lawn mower, grill, flowerpot | 10 |
| Transport & travel | car, bicycle, helmet, passport | 10 |
| Food & drink | bread, rice, egg, milk, water bottle | 10 |
| Leisure | book, board game, guitar, yoga mat | 10 |
| Extra | person | 1 |

## Project structure

```text
ai-vision-lab/
├── src/detection/
│   ├── preprocess.py        # letterbox + tensor
│   ├── postprocess.py       # decode + class-aware NMS
│   ├── detector.py          # ONNX session wrapper (thread budget capped)
│   ├── hybrid.py            # COCO + world-model fusion
│   ├── tracker.py           # Kalman + Hungarian multi-object tracker
│   ├── video.py             # H.264 writer via ffmpeg (OpenCV fallback)
│   ├── labels.py            # 191 names + Chinese labels + colours
│   └── coco_map.py          # COCO -> Vestra class mapping
├── scripts/
│   ├── fetch_model.py       # release download + SHA-256
│   ├── detect.py            # single-image CLI
│   ├── make_demo_clip.py    # synthetic pan clip for tracking
│   ├── track_video.py       # detection + tracking -> mp4, JSON, strip
│   └── benchmark.py         # latency breakdown + throughput figure
├── src/detection/policy.py  # per-class thresholds + clean-desk audit (mirrored in docs/vcore.js)
├── scripts/scan_folder.py   # batch scan -> CSVs
├── scripts/desk_audit.py    # clean-desk audit -> report.html + CSVs
├── scripts/doctor.py        # environment + model hash check
├── tests/                   # tracker, policy and JS parity tests (no model needed)
├── CLAUDE.md, .claude/      # Claude Code instructions, permissions, slash commands
├── docs/                    # Studio (GitHub Pages)
│   ├── index.html, style.css
│   ├── app.js               # image / live / batch UI, i18n, analytics, export
│   ├── vcore.js             # decode, NMS, tracker (shared with worker)
│   ├── worker.js            # ONNX Runtime Web inference off the main thread
│   └── assets/              # models, labels, samples, demo clip
├── outputs/
│   ├── detection/           # annotated photos
│   ├── tracking/            # tracked.mp4, tracking.json, contact sheet
│   ├── bench/               # latency.csv/json + figure
│   └── figures/             # legacy classifier figures (kept)
└── samples/                 # 10 photos, demo clip, credits
```

## Model & credits

- Detectors: **YOLO-World v2-S** (open vocabulary, 191 baked text prompts) and **YOLO11n** (COCO),
  exported by Ultralytics. Weights are **AGPL-3.0**, so this repository is AGPL-3.0 — see
  [LICENSE](LICENSE) and [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
- Both ONNX files are downloaded from this repository's release `v2.0.0` and verified against pinned
  SHA-256 hashes.
- Sample photos: `bus.jpg` / `zidane.jpg` from Ultralytics demo assets; the other eight are Unsplash
  photos, credited in [`samples/credits.json`](samples/credits.json).
- `samples/demo_pan.mp4` is synthetic: a sliding window over those two photos, built by
  `scripts/make_demo_clip.py`.

## Limitations

- **Zero-shot, not fine-tuned.** Open-vocabulary detection is weaker than a supervised detector on
  similar classes (`Cup`/`Mug`/`Glass`, `Sofa`/`Armchair`) and on tiny objects.
- **One model at a time in the tab.** The page keeps the 11 MB COCO model resident and loads the
  51 MB model only when you ask for 191 classes, because a low-memory tab cannot hold both.
- **Single-threaded WebAssembly.** No `SharedArrayBuffer` on GitHub Pages, so the browser path is
  several times slower than the Python path.
- **Tracking is IoU + motion only.** Fast crossings of two objects of the *same* class can swap ids;
  there is no appearance model or re-identification.
- **No segmentation or per-class thresholds.** Live mode uses one global confidence threshold.

## Roadmap

- Fine-tune the open-vocabulary detector on a small curated set (kitchen, desk, wardrobe).
- Distil the 191-class model into a lighter student for sub-second browser inference.
- Add per-class thresholds and a "hide low-confidence" toggle.
- Add an appearance embedding to the tracker for same-class crossings and longer occlusions.
- Export a TFLite build for offline mobile use.