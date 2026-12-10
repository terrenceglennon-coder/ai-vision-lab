---
description: Measure detection latency on this machine (preprocess / inference / decode)
argument-hint: [--repeats 15]
allowed-tools: Bash(python scripts/benchmark.py:*), Bash(python3 scripts/benchmark.py:*), Read
---

Run `python scripts/benchmark.py $ARGUMENTS` (`python3` on macOS/Linux). Then Read
`outputs/bench/latency.json` and report a small table: configuration, total ms, fps.
Compare with the README's "Measured performance" table and say whether this machine is faster
or slower. Note that background load changes absolute numbers a lot; the breakdown shape is
the reproducible part. Do not overwrite the README table unless the user asks.
