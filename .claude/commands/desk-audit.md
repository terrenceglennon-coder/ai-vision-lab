---
description: Clean-desk audit over a folder of workstation photos (PASS / REVIEW / FAIL report)
argument-hint: <photo folder> [--policy file.json] [--recursive]
allowed-tools: Bash(python scripts/desk_audit.py:*), Bash(python3 scripts/desk_audit.py:*), Bash(python scripts/doctor.py:*), Bash(python3 scripts/doctor.py:*), Read, Glob
---

Run a clean-desk audit on: $ARGUMENTS

1. If no folder was given, ask for it. Count the images in it first (Glob for jpg/jpeg/png/webp).
   If there are more than 100, say roughly how long it will take (~1 s per photo) before starting.
2. Run `python scripts/desk_audit.py $ARGUMENTS` (use `python3` if `python` is not found).
   If it fails on an import or model error, run `python scripts/doctor.py` and report its fix line.
3. Read `audit_summary.csv` from the output folder the script printed and reply with:
   - the FAIL / REVIEW / PASS counts,
   - a short table of the FAIL photos: file, items found,
   - the most common violation across all photos,
   - the path to `report.html` so the user can open it.
4. End with one line: this is automated triage from a zero-shot model; every FAIL must be
   confirmed in person, and photos showing people should be retaken with the desk empty.

Do not copy or move the user's photos, and never `git add` anything under `outputs/audit/`.
