# SPDX-License-Identifier: AGPL-3.0-or-later
"""Check that this machine can run Vestra: Python, packages, model files, optional tools.

    python scripts/doctor.py

Exit code 0 = ready, 1 = something required is missing (the output says how to fix it).
"""

from __future__ import annotations

import hashlib
import importlib
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

PACKAGES = [  # (import name, pip name)
    ("numpy", "numpy"), ("onnxruntime", "onnxruntime"), ("cv2", "opencv-python-headless"),
    ("PIL", "pillow"), ("scipy", "scipy"), ("requests", "requests"), ("matplotlib", "matplotlib"),
]
MODELS = {  # name -> (size, sha256), pinned in scripts/fetch_model.py
    "omni191.onnx": (50_827_428, "baede541bb2d2856156abb9c1ad0eb2988acd2432c051e86760909c70a256ab8"),
    "coco.onnx": (10_930_182, "634279b40c07c6391472c51ad45b81ebc48706a9a1fe72dd3396322acd0c053b"),
}

ok_mark, bad_mark, warn_mark = "OK  ", "FAIL", "WARN"


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with open(path, "rb") as handle:
        for chunk in iter(lambda: handle.read(1 << 20), b""):
            digest.update(chunk)
    return digest.hexdigest()


def main() -> int:
    problems = 0
    print(f"Vestra doctor · {ROOT}\n")

    if sys.version_info >= (3, 10):
        print(f"{ok_mark} Python {sys.version.split()[0]}")
    else:
        problems += 1
        print(f"{bad_mark} Python {sys.version.split()[0]}: need 3.10 or newer")

    missing = []
    for module, pip_name in PACKAGES:
        try:
            mod = importlib.import_module(module)
            print(f"{ok_mark} {pip_name} {getattr(mod, '__version__', '')}")
        except ImportError:
            missing.append(pip_name)
            print(f"{bad_mark} {pip_name} not installed")
    if missing:
        problems += 1
        print("     fix: python -m pip install -r requirements.txt")

    for name, (size, digest) in MODELS.items():
        for folder in ("models", "docs/assets"):
            path = ROOT / folder / name
            if not path.exists():
                problems += 1
                print(f"{bad_mark} {folder}/{name} missing   fix: python scripts/fetch_model.py")
            elif path.stat().st_size != size or sha256(path) != digest:
                problems += 1
                print(f"{bad_mark} {folder}/{name} is corrupt or a Git LFS pointer   fix: python scripts/fetch_model.py")
            else:
                print(f"{ok_mark} {folder}/{name}")

    for config in ("thresholds.json", "clean_desk_policy.json"):
        try:
            sys.path.insert(0, str(ROOT / "src"))
            from detection.policy import load_policy, load_thresholds  # noqa: WPS433
            (load_thresholds if config.startswith("thresholds") else load_policy)(ROOT / "docs" / "assets" / config)
            print(f"{ok_mark} docs/assets/{config}")
        except Exception as error:  # noqa: BLE001
            problems += 1
            print(f"{bad_mark} docs/assets/{config}: {error}")

    print(f"{ok_mark if shutil.which('ffmpeg') else warn_mark} ffmpeg "
          f"{'found' if shutil.which('ffmpeg') else 'not found (track_video falls back to OpenCV; fine)'}")
    print(f"{ok_mark if shutil.which('node') else warn_mark} node "
          f"{'found' if shutil.which('node') else 'not found (only needed for tests/test_vcore_audit.js)'}")

    print("\nReady." if not problems else f"\n{problems} problem(s) to fix.")
    return 1 if problems else 0


if __name__ == "__main__":
    raise SystemExit(main())
