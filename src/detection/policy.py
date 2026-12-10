# SPDX-License-Identifier: AGPL-3.0-or-later
"""Per-class thresholds and the clean-desk audit policy.

Both files live in ``docs/assets/`` so the browser Studio and the Python
scripts read exactly the same rules.
"""

from __future__ import annotations

import json
from dataclasses import dataclass, field
from pathlib import Path
from typing import Iterable

import numpy as np

from .labels import NAMES
from .postprocess import Detection, _iou

ASSETS = Path(__file__).resolve().parents[2] / "docs" / "assets"
DEFAULT_THRESHOLDS = ASSETS / "thresholds.json"
DEFAULT_POLICY = ASSETS / "clean_desk_policy.json"

SEVERITY_RANK = {"low": 1, "medium": 2, "high": 3}
PERSON_ID = NAMES.index("Person")


# --------------------------------------------------------------------------- #
# Thresholds
# --------------------------------------------------------------------------- #
def load_thresholds(path: str | Path | None = DEFAULT_THRESHOLDS) -> dict[int, float]:
    """Return {class_id: minimum confidence}. Unknown class names raise."""
    if path is None or not Path(path).exists():
        return {}
    data = json.loads(Path(path).read_text(encoding="utf-8"))
    out: dict[int, float] = {}
    for name, value in data.get("per_class", {}).items():
        if name not in NAMES:
            raise ValueError(f"thresholds: unknown class {name!r} in {path}")
        out[NAMES.index(name)] = float(value)
    return out


def apply_thresholds(
    detections: Iterable[Detection], global_conf: float, per_class: dict[int, float]
) -> list[Detection]:
    """Keep a detection when score >= max(global_conf, per-class minimum)."""
    return [d for d in detections if d.score >= max(global_conf, per_class.get(d.class_id, 0.0))]


# --------------------------------------------------------------------------- #
# Clean-desk audit
# --------------------------------------------------------------------------- #
@dataclass
class Rule:
    class_id: int
    name: str
    severity: str
    reason: str


@dataclass
class Policy:
    name: str
    min_confidence: float
    flag_people: bool
    rules: dict[int, Rule]
    dedupe_iou: float = 0.7


@dataclass
class Finding:
    rule: Rule
    detection: Detection


@dataclass
class AuditResult:
    status: str  # PASS | REVIEW | FAIL
    findings: list[Finding] = field(default_factory=list)
    people: int = 0

    @property
    def worst(self) -> str:
        if not self.findings:
            return ""
        return max((f.rule.severity for f in self.findings), key=SEVERITY_RANK.__getitem__)

    def summary(self) -> str:
        """Short human line, e.g. 'Smartphone x1 (high); Mug x2 (low)'."""
        counts: dict[str, tuple[int, str]] = {}
        for finding in self.findings:
            n, sev = counts.get(finding.rule.name, (0, finding.rule.severity))
            counts[finding.rule.name] = (n + 1, sev)
        ordered = sorted(counts.items(), key=lambda kv: (-SEVERITY_RANK[kv[1][1]], kv[0]))
        parts = [f"{name} x{n} ({sev})" for name, (n, sev) in ordered]
        if self.people:
            parts.append(f"person in photo x{self.people}")
        return "; ".join(parts)


def load_policy(path: str | Path = DEFAULT_POLICY) -> Policy:
    data = json.loads(Path(path).read_text(encoding="utf-8"))
    rules: dict[int, Rule] = {}
    for raw in data.get("rules", []):
        name = raw["class"]
        if name not in NAMES:
            raise ValueError(f"policy: unknown class {name!r} in {path}")
        severity = raw.get("severity", "medium")
        if severity not in SEVERITY_RANK:
            raise ValueError(f"policy: severity for {name!r} must be low/medium/high, got {severity!r}")
        class_id = NAMES.index(name)
        rules[class_id] = Rule(class_id, name, severity, raw.get("reason", ""))
    return Policy(
        name=data.get("name", Path(path).stem),
        min_confidence=float(data.get("min_confidence", 0.3)),
        flag_people=bool(data.get("flag_people", True)),
        rules=rules,
        dedupe_iou=float(data.get("dedupe_iou", 0.7)),
    )


def dedupe_overlaps(
    detections: Iterable[Detection], iou_threshold: float = 0.7, priority=None
) -> list[Detection]:
    """Cross-class suppression: one physical object, one label.

    The open-vocabulary model often gives the same object two names (a notebook boxed as both
    'Smartphone' and 'Wallet', a cup as 'Cup' and 'Mug'). Class-aware NMS keeps both on purpose;
    for an audit that double-counts, so keep one box per near-identical group. ``priority``
    (higher wins) decides which label survives; by default the highest score.
    """
    key = priority or (lambda d: d.score)
    ordered = sorted(detections, key=key, reverse=True)
    kept: list[Detection] = []
    for det in ordered:
        box = np.asarray(det.box, dtype="float32")
        if kept and np.any(_iou(box, np.asarray([k.box for k in kept], dtype="float32")) >= iou_threshold):
            continue
        kept.append(det)
    return kept


def audit(detections: Iterable[Detection], policy: Policy) -> AuditResult:
    """Classify one desk photo as PASS / REVIEW / FAIL."""
    findings: list[Finding] = []
    people = 0
    detections = [d for d in detections if d.score >= policy.min_confidence]
    # People are counted separately so a person box never hides an object on the desk.
    # Count overlapping person boxes once (mirrors docs/vcore.js).
    persons = dedupe_overlaps([d for d in detections if d.class_id == PERSON_ID], 0.5)
    objects = dedupe_overlaps(
        [d for d in detections if d.class_id != PERSON_ID and d.class_id in policy.rules],
        policy.dedupe_iou,
        # Audit is conservative: the most severe label wins, then the higher score.
        priority=lambda d: (SEVERITY_RANK[policy.rules[d.class_id].severity], d.score),
    )
    for det in persons + objects:
        if det.score < policy.min_confidence:
            continue
        if det.class_id == PERSON_ID:
            people += 1
            continue
        rule = policy.rules.get(det.class_id)
        if rule is not None:
            findings.append(Finding(rule, det))

    if any(f.rule.severity == "high" for f in findings):
        status = "FAIL"
    elif findings or (people and policy.flag_people):
        status = "REVIEW"
    else:
        status = "PASS"
    findings.sort(key=lambda f: (-SEVERITY_RANK[f.rule.severity], -f.detection.score))
    return AuditResult(status, findings, people if policy.flag_people else 0)
