# Vestra Studio — notes for Claude Code

On-device object detection (191 everyday classes), multi-object tracking and a clean-desk
audit. Two front ends share one set of models and config:

- **Python CLIs** in `scripts/` (ONNX Runtime, CPU) — the accurate path.
- **Browser Studio** in `docs/` (ONNX Runtime Web, WebAssembly, GitHub Pages) — the demo path.

Nothing is uploaded anywhere: photos stay on the machine in both paths.

## Setup and checks

```bash
python -m pip install -r requirements-dev.txt   # use python3 on macOS/Linux
python scripts/doctor.py                         # packages, model hashes, config files
python -m pytest tests -q                        # Python tests, no model needed (<1 s)
node tests/test_vcore_audit.js                   # browser audit logic parity (<1 s)
```

Run `doctor.py` first whenever something fails to import or a model "won't load".
After any change to `src/detection/policy.py`, `docs/vcore.js` or the JSON in `docs/assets/`,
run **both** test commands: they guard the Python/JS parity.

## Commands you will use

| Task | Command | Output |
| --- | --- | --- |
| Detect on images or a folder | `python scripts/detect.py <files or folder>` | `outputs/detection/*_detected.jpg` |
| Batch scan to CSV | `python scripts/scan_folder.py <folder> [--recursive] [--annotate]` | `outputs/scan/<stamp>/` |
| Clean-desk audit | `python scripts/desk_audit.py <folder> [--policy file.json]` | `outputs/audit/<stamp>/report.html` |
| Track objects in a video | `python scripts/track_video.py --video <mp4>` | `outputs/tracking/` |
| Latency benchmark | `python scripts/benchmark.py` | `outputs/bench/` |
| Run the Studio locally | `python -m http.server 8000 -d docs` → http://localhost:8000 | — |

Slash commands in `.claude/commands/` wrap these: `/desk-audit`, `/scan-folder`, `/detect`,
`/track-video`, `/bench`, `/studio`, `/check`, `/tune-thresholds`.

Model runs take roughly 0.2–1 s per photo on a laptop CPU. A folder of 200 photos is a few
minutes: tell the user before starting a large run rather than letting it look stuck.

## Map

```text
src/detection/      the real code (detector, hybrid fusion, NMS, tracker, policy, drawing)
  policy.py         per-class thresholds + clean-desk audit  <-> mirrored in docs/vcore.js
  hybrid.py         YOLO-World (191 classes) + YOLO11n COCO fusion for people/phones
  files.py          find_images(), open_image() (applies EXIF rotation), default_models()
  draw.py           draw_detections(), draw_findings()
scripts/            CLIs (each adds src/ to sys.path; run from any folder)
docs/               browser Studio: app.js (UI), vcore.js (math/tracker/audit), worker.js
docs/assets/        models + classes.json + thresholds.json + clean_desk_policy.json
tests/              test_tracker.py, test_policy.py, test_vcore_audit.js
src/*.py, run_*.py  LEGACY Fashion-MNIST classifier — ignore unless asked
```

## Rules for changes

- **Single source of truth for config.** `docs/assets/thresholds.json` and
  `docs/assets/clean_desk_policy.json` are read by both Python and the browser. Never copy
  their values into code. Class names must match `docs/assets/classes.json` exactly
  (case-sensitive, e.g. `Sticky notes`, `Computer mouse`); the loaders raise on typos.
- **Keep Python and JS in step.** `policy.py` ↔ `vcore.js` (`applyThresholds`,
  `dedupeOverlaps`, `auditDesk`) and `postprocess.py` ↔ `vcore.js` (`decode`). Change one,
  change the other, extend both test files.
- **Browser constraints.** Plain ES5-style JS, no build step, no npm packages at runtime.
  ONNX Runtime Web is pinned to 1.23.0 from the CDN in `index.html`, `app.js` and `worker.js`
  — bump all three together. GitHub Pages has no `SharedArrayBuffer`, so WASM is single-threaded.
- **Every UI string goes through `t()`** with both `en` and `zh` entries in the `I18N`
  table in `app.js`; markup uses `data-i18n`.
- **Never commit user photos or results.** `outputs/scan/` and `outputs/audit/` are
  git-ignored for that reason. Don't add files from them, and don't add new sample photos
  without a licence entry in `samples/credits.json`.
- **Don't read `.onnx` files** (50 MB binaries); use `scripts/doctor.py` to check them.
- **Licence.** AGPL-3.0 (Ultralytics weights). Keep the SPDX header on new source files.
  Offering a modified version as a network service obliges publishing its source.

## Known limits (don't "fix" by tuning blindly)

- Zero-shot model: confuses look-alikes (Cup/Mug/Glass, notebook vs wallet/phone) and misses
  small or covered items. Raise a class's floor in `thresholds.json` for false positives;
  there is no fix for misses short of fine-tuning.
- The browser runs the 191-class model alone in Image/Live mode; Batch audit adds the COCO
  model for people and phones (`cocoAssist` in `app.js`). The Python audit always fuses both
  and is the one to trust for real audits.
- The audit is triage for a human walk-through, not evidence. Keep that wording in any
  report or UI text you generate.
