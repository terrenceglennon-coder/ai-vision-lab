# SPDX-License-Identifier: AGPL-3.0-or-later
"""Draw detections on PIL images (shared by every CLI script)."""

from __future__ import annotations

from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

from .labels import color_for, label_for

FONT_CANDIDATES = [
    "C:/Windows/Fonts/msyh.ttc",
    "C:/Windows/Fonts/msyhbd.ttc",
    "C:/Windows/Fonts/simhei.ttf",
    "C:/Windows/Fonts/arial.ttf",
    "/System/Library/Fonts/PingFang.ttc",
    "/System/Library/Fonts/Supplemental/Arial.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
]

SEVERITY_COLOURS = {"high": "#dc2626", "medium": "#f59e0b", "low": "#2563eb"}


def load_font(size: int = 16) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    for candidate in FONT_CANDIDATES:
        if Path(candidate).exists():
            return ImageFont.truetype(candidate, size)
    return ImageFont.load_default()


def _box(draw: ImageDraw.ImageDraw, box, text: str, color: str, font, width: int = 3) -> None:
    x1, y1, x2, y2 = box
    draw.rectangle([x1, y1, x2, y2], outline=color, width=width)
    left, top, right, bottom = draw.textbbox((0, 0), text, font=font)
    text_w, text_h = right - left, bottom - top
    label_y = max(0, y1 - text_h - 8)
    draw.rounded_rectangle([x1, label_y, x1 + text_w + 12, label_y + text_h + 8], radius=6, fill=color)
    draw.text((x1 + 6, label_y + 4), text, fill="white", font=font)


def _font_for(image: Image.Image):
    # Scale the label with the photo so 4000 px phone shots stay readable.
    return load_font(max(16, round(max(image.size) / 60)))


def draw_detections(image: Image.Image, detections, bilingual: bool = True) -> Image.Image:
    canvas = image.convert("RGB").copy()
    draw = ImageDraw.Draw(canvas)
    font = _font_for(canvas)
    width = max(3, round(max(canvas.size) / 400))
    for det in detections:
        _box(draw, det.box, f"{label_for(det.class_id, bilingual)} {det.score:.2f}",
             color_for(det.class_id), font, width)
    return canvas


def draw_findings(image: Image.Image, result) -> Image.Image:
    """Audit view: only rule violations, coloured by severity, plus a status banner."""
    canvas = image.convert("RGB").copy()
    draw = ImageDraw.Draw(canvas)
    font = _font_for(canvas)
    width = max(3, round(max(canvas.size) / 300))
    for finding in result.findings:
        sev = finding.rule.severity
        _box(draw, finding.detection.box, f"{finding.rule.name} · {sev} {finding.detection.score:.2f}",
             SEVERITY_COLOURS[sev], font, width)

    banner = {"PASS": "#16a34a", "REVIEW": "#f59e0b", "FAIL": "#dc2626"}[result.status]
    text = result.status if not result.findings else f"{result.status} · {len(result.findings)} item(s)"
    left, top, right, bottom = draw.textbbox((0, 0), text, font=font)
    pad = 10
    draw.rectangle([0, 0, right - left + pad * 2, bottom - top + pad * 2], fill=banner)
    draw.text((pad, pad), text, fill="white", font=font)
    return canvas
