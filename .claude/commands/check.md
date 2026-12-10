---
description: Health check — environment, models, config files and all tests
allowed-tools: Bash(python scripts/doctor.py:*), Bash(python3 scripts/doctor.py:*), Bash(python -m pytest:*), Bash(python3 -m pytest:*), Bash(node tests/test_vcore_audit.js), Bash(node --check:*)
---

Run, in order, and stop at the first hard failure:

1. `python scripts/doctor.py` (`python3` on macOS/Linux)
2. `python -m pytest tests -q`
3. `node tests/test_vcore_audit.js` (skip with a note if node is not installed)
4. `node --check docs/app.js && node --check docs/vcore.js && node --check docs/worker.js`

Reply with one line per step (pass/fail). For any failure, show the failing test or check and
propose the fix; don't apply code changes until the user agrees.
