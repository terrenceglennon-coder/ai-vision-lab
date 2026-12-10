# SPDX-License-Identifier: AGPL-3.0-or-later
"""Unit tests for per-class thresholds and the clean-desk audit (no model needed).

Run with:  python tests/test_policy.py
     or:  python -m pytest tests -q
"""

from __future__ import annotations

import json
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))

from detection.labels import NAMES  # noqa: E402
from detection.policy import (  # noqa: E402
    DEFAULT_POLICY, DEFAULT_THRESHOLDS, apply_thresholds, audit, dedupe_overlaps,
    load_policy, load_thresholds,
)
from detection.postprocess import Detection  # noqa: E402

ID = {name: i for i, name in enumerate(NAMES)}


def d(name: str, score: float = 0.9, box=(0, 0, 100, 100)) -> Detection:
    return Detection(tuple(float(v) for v in box), score, ID[name])


# --------------------------------------------------------------------------- #
def test_shipped_config_files_are_valid():
    # Every class in the shipped JSON must exist; load_* raises on typos.
    assert load_thresholds(DEFAULT_THRESHOLDS)
    policy = load_policy(DEFAULT_POLICY)
    assert len(policy.rules) >= 20
    assert policy.rules[ID["Smartphone"]].severity == "high"


def test_browser_and_python_share_class_names():
    classes = json.loads((ROOT / "docs" / "assets" / "classes.json").read_text(encoding="utf-8"))
    assert classes == NAMES, "docs/assets/classes.json and src/detection/labels.py disagree"


def test_per_class_threshold_is_a_floor_not_a_ceiling():
    per_class = {ID["Mug"]: 0.35}
    kept = apply_thresholds([d("Mug", 0.30), d("Mug", 0.40), d("Pen", 0.26)], 0.25, per_class)
    assert [(NAMES[k.class_id], k.score) for k in kept] == [("Mug", 0.40), ("Pen", 0.26)]
    # A global value above the per-class floor still wins.
    assert apply_thresholds([d("Mug", 0.40)], 0.5, per_class) == []


def test_unknown_class_in_thresholds_raises():
    with tempfile.TemporaryDirectory() as tmp:
        path = Path(tmp) / "t.json"
        path.write_text(json.dumps({"per_class": {"Spaceship": 0.5}}), encoding="utf-8")
        try:
            load_thresholds(path)
        except ValueError as error:
            assert "Spaceship" in str(error)
        else:
            raise AssertionError("expected ValueError")


def test_clean_desk_passes():
    policy = load_policy()
    result = audit([d("Monitor"), d("Keyboard"), d("Computer mouse"), d("Headphones")], policy)
    assert result.status == "PASS" and not result.findings


def test_phone_fails():
    result = audit([d("Smartphone", 0.8), d("Keyboard")], load_policy())
    assert result.status == "FAIL"
    assert result.worst == "high"
    assert result.summary() == "Smartphone x1 (high)"


def test_mug_only_needs_review():
    result = audit([d("Mug", 0.8)], load_policy())
    assert result.status == "REVIEW" and result.worst == "low"


def test_person_in_photo_needs_review_and_is_counted_once():
    policy = load_policy()
    result = audit([d("Person", 0.9, (0, 0, 100, 200)), d("Person", 0.6, (5, 5, 102, 198))], policy)
    assert result.status == "REVIEW" and result.people == 1


def test_low_confidence_items_are_ignored():
    assert audit([d("Smartphone", 0.1)], load_policy()).status == "PASS"


def test_same_object_two_labels_counts_once_and_most_severe_wins():
    # A notebook the model also called a 'Book': same box, different names.
    dets = [d("Book", 0.9, (10, 10, 200, 150)), d("Notebook", 0.5, (12, 12, 198, 152))]
    result = audit(dets, load_policy())
    assert len(result.findings) == 1
    assert result.findings[0].rule.name == "Notebook"
    assert result.status == "FAIL"


def test_separate_objects_are_not_merged():
    dets = [d("Smartphone", 0.8, (0, 0, 50, 90)), d("Smartphone", 0.7, (300, 0, 350, 90))]
    assert len(dedupe_overlaps(dets)) == 2
    assert audit(dets, load_policy()).summary() == "Smartphone x2 (high)"


def main() -> int:
    tests = [(name, obj) for name, obj in sorted(globals().items())
             if name.startswith("test_") and callable(obj)]
    failed = 0
    for name, fn in tests:
        try:
            fn()
            print(f"PASS  {name}")
        except AssertionError as error:
            failed += 1
            print(f"FAIL  {name}: {error}")
    print(f"\n{len(tests) - failed}/{len(tests)} passed")
    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())
