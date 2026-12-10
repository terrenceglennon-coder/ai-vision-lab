---
description: Track objects through a video with persistent ids (mp4 + JSON + contact sheet)
argument-hint: [video.mp4] [--stride 2] [--max-frames 300]
allowed-tools: Bash(python scripts/track_video.py:*), Bash(python3 scripts/track_video.py:*), Bash(python scripts/make_demo_clip.py:*), Bash(python3 scripts/make_demo_clip.py:*), Read
---

Arguments: $ARGUMENTS

1. If a video path was given run `python scripts/track_video.py --video <path> <other args>`;
   otherwise run it with no arguments (it uses `samples/demo_pan.mp4`; if that file is missing,
   run `python scripts/make_demo_clip.py` first).
2. Detection is ~0.5–1 s per frame on a CPU. For clips over ~300 frames suggest `--stride 2` or
   `--max-frames` and say how long the full run would take before starting it.
3. Read `outputs/tracking/tracking.json` and summarise: unique tracks, the longest-lived tracks
   (class, frames, span). Read `outputs/tracking/tracking_strip.jpg` and describe it briefly.
