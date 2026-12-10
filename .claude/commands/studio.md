---
description: Start the browser Studio locally (image, live camera, batch + clean-desk audit)
allowed-tools: Bash(python -m http.server:*), Bash(python3 -m http.server:*)
---

Start the Studio with `python -m http.server 8000 -d docs` (`python3` on macOS/Linux) **in the
background**, then tell the user to open http://localhost:8000 in their browser.

Mention briefly: Batch tab → tick "Clean-desk audit" → drop photos → Scan all → Audit CSV.
The first audit run downloads the 51 MB 191-class model into the tab. Everything runs in the
browser; no photo leaves the machine. Stop the server when the user says they are done.
