# SPDX-License-Identifier: AGPL-3.0-or-later
"""Clean-desk audit: flag phones, paper, personal items and food in workstation photos.

    python scripts/desk_audit.py "D:/Audit/2026-12-10"
    python scripts/desk_audit.py photos/ --policy my_site_policy.json --all-images

Rules come from docs/assets/clean_desk_policy.json (the browser Studio uses the same file).
Each photo gets FAIL (any high-severity item), REVIEW (medium/low items, or a person in
the shot) or PASS. Treat the result as a triage list for a human walk-through, not as
audit evidence: the detector is zero-shot and will miss small or partly hidden items.

Writes to outputs/audit/<timestamp>/ (git-ignored):
    report.html          open in a browser: FAIL first, annotated photos, reasons
    audit_summary.csv    one row per photo: status, worst severity, item list
    audit_findings.csv   one row per flagged item
    images/              annotated copies of every FAIL / REVIEW photo
"""

from __future__ import annotations

import argparse
import csv
import html
import sys
import time
from collections import Counter
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))

from detection.draw import draw_findings  # noqa: E402
from detection.files import default_models, find_images, open_image  # noqa: E402
from detection.hybrid import HybridDetector  # noqa: E402
from detection.policy import (  # noqa: E402
    DEFAULT_POLICY, DEFAULT_THRESHOLDS, apply_thresholds, audit, load_policy, load_thresholds,
)

CSV_ENCODING = "utf-8-sig"
STATUS_ORDER = {"FAIL": 0, "REVIEW": 1, "PASS": 2}


def write_report(out: Path, policy_name: str, rows: list[dict], wall: float) -> Path:
    counts = Counter(row["status"] for row in rows)
    cards = []
    for row in sorted(rows, key=lambda r: (STATUS_ORDER[r["status"]], r["image"])):
        img = f'<img src="{html.escape(row["thumb"])}" alt="" loading="lazy">' if row["thumb"] else ""
        items = "".join(
            f'<li class="{f.rule.severity}"><b>{html.escape(f.rule.name)}</b> · {f.rule.severity} · '
            f'{f.detection.score:.2f}<br><span>{html.escape(f.rule.reason)}</span></li>'
            for f in row["result"].findings
        )
        if row["result"].people:
            items += f'<li class="medium"><b>Person in photo</b> ×{row["result"].people}<br>' \
                     '<span>Retake with the desk empty (privacy)</span></li>'
        cards.append(
            f'<article class="card {row["status"].lower()}">{img}<div class="meta">'
            f'<span class="badge">{row["status"]}</span><b>{html.escape(row["image"])}</b>'
            f'<ul>{items or "<li>No flagged items</li>"}</ul></div></article>'
        )

    page = f"""<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Clean-desk audit · {datetime.now():%Y-%m-%d %H:%M}</title>
<style>
body{{font:14px/1.45 system-ui,Segoe UI,sans-serif;margin:24px;color:#0f172a;background:#f6f8fc}}
h1{{margin:0 0 4px;font-size:22px}} .sub{{color:#64748b;margin:0 0 16px}}
.kpis{{display:flex;gap:10px;flex-wrap:wrap;margin-bottom:18px}}
.kpi{{background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:10px 16px;min-width:110px}}
.kpi span{{display:block;color:#64748b;font-size:12px}} .kpi strong{{font-size:22px}}
.grid{{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:14px}}
.card{{background:#fff;border:1px solid #e2e8f0;border-left:6px solid #16a34a;border-radius:12px;overflow:hidden}}
.card.fail{{border-left-color:#dc2626}} .card.review{{border-left-color:#f59e0b}}
.card img{{width:100%;display:block;max-height:260px;object-fit:contain;background:#0b1220}}
.meta{{padding:10px 12px}} .meta b{{word-break:break-all}}
.badge{{display:inline-block;font-weight:700;font-size:12px;padding:2px 8px;border-radius:999px;margin-right:8px;color:#fff;background:#16a34a}}
.fail .badge{{background:#dc2626}} .review .badge{{background:#f59e0b}}
ul{{margin:8px 0 0;padding-left:18px}} li{{margin:4px 0}} li span{{color:#64748b;font-size:12.5px}}
li.high b{{color:#dc2626}} li.medium b{{color:#b45309}} li.low b{{color:#2563eb}}
.note{{margin-top:22px;color:#64748b;font-size:12.5px}}
</style></head><body>
<h1>Clean-desk audit</h1>
<p class="sub">Policy: {html.escape(policy_name)} · {len(rows)} photo(s) · {wall:.1f} s · generated {datetime.now():%Y-%m-%d %H:%M}</p>
<div class="kpis">
<div class="kpi"><span>FAIL</span><strong style="color:#dc2626">{counts.get("FAIL", 0)}</strong></div>
<div class="kpi"><span>REVIEW</span><strong style="color:#b45309">{counts.get("REVIEW", 0)}</strong></div>
<div class="kpi"><span>PASS</span><strong style="color:#16a34a">{counts.get("PASS", 0)}</strong></div>
</div>
<div class="grid">{"".join(cards)}</div>
<p class="note">Automated triage with a zero-shot detector. It misses small or covered items and can
mislabel similar objects. Confirm every FAIL in person before acting on it.</p>
</body></html>"""
    target = out / "report.html"
    target.write_text(page, encoding="utf-8")
    return target


def main() -> int:
    world_default, coco_default = default_models(ROOT)
    parser = argparse.ArgumentParser(description="Clean-desk audit over a folder of workstation photos")
    parser.add_argument("inputs", nargs="+", type=Path, help="folders and/or image files")
    parser.add_argument("--recursive", "-r", action="store_true")
    parser.add_argument("--policy", type=Path, default=DEFAULT_POLICY)
    parser.add_argument("--thresholds", type=Path, default=DEFAULT_THRESHOLDS)
    parser.add_argument("--out", type=Path, help="output folder (default outputs/audit/<timestamp>)")
    parser.add_argument("--all-images", action="store_true", help="annotate PASS photos too")
    parser.add_argument("--model", type=Path, default=world_default)
    parser.add_argument("--coco", type=Path, default=coco_default)
    args = parser.parse_args()

    paths = find_images(args.inputs, recursive=args.recursive)
    if not paths:
        print("No images found. Supported: .jpg .jpeg .png .webp .bmp .tif", file=sys.stderr)
        return 2

    policy = load_policy(args.policy)
    per_class = load_thresholds(args.thresholds)
    out = args.out or ROOT / "outputs" / "audit" / datetime.now().strftime("%Y%m%d-%H%M%S")
    (out / "images").mkdir(parents=True, exist_ok=True)

    print(f"Policy: {policy.name} ({len(policy.rules)} rules). Loading models…")
    detector = HybridDetector(args.model, args.coco)
    detector.warmup()
    # Detect at the lowest useful threshold; the policy and per-class file filter after.
    conf = min(0.25, policy.min_confidence)

    rows: list[dict] = []
    started = time.perf_counter()
    with open(out / "audit_summary.csv", "w", newline="", encoding=CSV_ENCODING) as sum_file, \
         open(out / "audit_findings.csv", "w", newline="", encoding=CSV_ENCODING) as find_file:
        sum_writer = csv.writer(sum_file)
        find_writer = csv.writer(find_file)
        sum_writer.writerow(["image", "status", "worst_severity", "items", "people_in_photo", "summary"])
        find_writer.writerow(["image", "status", "class", "severity", "reason", "score", "x1", "y1", "x2", "y2"])

        for index, path in enumerate(paths, 1):
            name = str(path) if args.recursive else path.name
            try:
                image = open_image(path)
            except Exception as error:  # noqa: BLE001
                print(f"[{index}/{len(paths)}] {name}: could not open ({error})")
                continue
            dets, _ = detector.detect(image, conf, 0.45)
            dets = apply_thresholds(dets, conf, per_class)
            result = audit(dets, policy)

            thumb = ""
            if result.status != "PASS" or args.all_images:
                thumb = f"images/{path.stem}_audit.jpg"
                annotated = draw_findings(image, result)
                annotated.thumbnail((1600, 1600))
                annotated.save(out / thumb, quality=85)

            sum_writer.writerow([name, result.status, result.worst, len(result.findings),
                                 result.people, result.summary()])
            for f in result.findings:
                find_writer.writerow([name, result.status, f.rule.name, f.rule.severity, f.rule.reason,
                                      f"{f.detection.score:.4f}", *(round(v) for v in f.detection.box)])
            rows.append({"image": name, "status": result.status, "result": result, "thumb": thumb})
            print(f"[{index}/{len(paths)}] {result.status:<6} {name}  {result.summary()}")

    report = write_report(out, policy.name, rows, time.perf_counter() - started)
    counts = Counter(r["status"] for r in rows)
    print(f"\nFAIL {counts.get('FAIL', 0)} · REVIEW {counts.get('REVIEW', 0)} · PASS {counts.get('PASS', 0)}")
    print(f"-> {report}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
