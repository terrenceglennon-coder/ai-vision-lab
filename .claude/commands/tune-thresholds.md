---
description: Review a scan or audit for false positives and propose per-class threshold changes
argument-hint: <outputs/scan/... or outputs/audit/... folder>
allowed-tools: Read, Glob, Edit, Bash(python -m pytest:*), Bash(python3 -m pytest:*), Bash(node tests/test_vcore_audit.js)
---

Folder to review: $ARGUMENTS (if empty, use the newest folder under `outputs/audit/`, else `outputs/scan/`).

1. Read the CSVs and open a sample of the annotated images (`images/`), at most ~12, favouring
   classes that appear often with scores between 0.25 and 0.45.
2. For each class that is wrong more often than right in what you looked at, propose a new floor
   in `docs/assets/thresholds.json` (score just above most of the wrong boxes). Show a table:
   class, examples checked, wrong, current floor, proposed floor. Be explicit that this is based
   on a small sample.
3. Ask before editing. After the user agrees, edit only `docs/assets/thresholds.json`, then run
   `python -m pytest tests -q` and `node tests/test_vcore_audit.js`.

Raising a floor hides false positives but also hides real items of that class. For an audit,
prefer leaving high-severity classes (phones, paper) permissive and say so.
