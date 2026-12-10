---
description: Detect and label objects in one or more images, then show what was found
argument-hint: <image or folder> [--conf 0.3] [--no-zh]
allowed-tools: Bash(python scripts/detect.py:*), Bash(python3 scripts/detect.py:*), Read
---

Run `python scripts/detect.py $ARGUMENTS --no-zh` (`python3` on macOS/Linux; drop `--no-zh`
if the user asked for Chinese labels). If no image was given, use `samples/bus.jpg`.

Then Read the annotated image(s) the script printed (`outputs/detection/*_detected.jpg`) and
look at them yourself. Report what was detected, and point out anything that looks wrong:
missed objects, a box with the wrong label, two labels on one object. Suggest a
`docs/assets/thresholds.json` change only when a false positive repeats.
