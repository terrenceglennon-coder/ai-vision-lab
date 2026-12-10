# SPDX-License-Identifier: AGPL-3.0-or-later
"""Image discovery and loading helpers for the CLI scripts."""

from __future__ import annotations

from pathlib import Path

from PIL import Image, ImageOps

IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".bmp", ".tif", ".tiff"}


def find_images(inputs: list[Path], recursive: bool = False) -> list[Path]:
    """Expand files and folders into a sorted, de-duplicated list of image paths."""
    found: list[Path] = []
    for item in inputs:
        if item.is_dir():
            pattern = "**/*" if recursive else "*"
            found.extend(p for p in item.glob(pattern) if p.suffix.lower() in IMAGE_EXTENSIONS)
        elif item.suffix.lower() in IMAGE_EXTENSIONS and item.exists():
            found.append(item)
    seen: set[Path] = set()
    unique = []
    for path in sorted(found):
        key = path.resolve()
        if key not in seen:
            seen.add(key)
            unique.append(path)
    return unique


def open_image(path: Path) -> Image.Image:
    """Open an image upright: phones store rotation in EXIF instead of the pixels."""
    image = Image.open(path)
    image = ImageOps.exif_transpose(image)
    return image.convert("RGB")


def default_models(root: Path) -> tuple[Path, Path]:
    """Return (world_model, coco_model), preferring models/ and falling back to docs/assets/."""
    world = root / "models" / "omni191.onnx"
    coco = root / "models" / "coco.onnx"
    if not world.exists():
        world = root / "docs" / "assets" / "omni191.onnx"
    if not coco.exists():
        coco = root / "docs" / "assets" / "coco.onnx"
    return world, coco
