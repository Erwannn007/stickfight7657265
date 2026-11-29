#!/usr/bin/env python3
"""Génère les icônes PNG de la PWA (sans dépendance externe).

Usage : python3 tools/make_icons.py
"""
import math
import struct
import zlib
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "icons"

BG_TOP = (21, 26, 38)
BG_BOTTOM = (40, 48, 68)
GROUND = (16, 19, 27)
RED = (255, 59, 78)
BLUE = (59, 139, 255)

# Figures dans un repère 0..1 : (segments, (tête x, y, rayon))
RED_FIG = (
    [((0.30, 0.42), (0.27, 0.62)),                                # buste
     ((0.30, 0.42), (0.42, 0.44)), ((0.42, 0.44), (0.52, 0.43)),  # bras avant (coup de poing)
     ((0.30, 0.42), (0.24, 0.50)), ((0.24, 0.50), (0.28, 0.40)),  # bras arrière (garde)
     ((0.27, 0.62), (0.35, 0.70)), ((0.35, 0.70), (0.34, 0.80)),  # jambe avant
     ((0.27, 0.62), (0.20, 0.71)), ((0.20, 0.71), (0.15, 0.80))], # jambe arrière
    (0.32, 0.34, 0.055),
)
BLUE_FIG = (
    [((0.66, 0.43), (0.71, 0.62)),
     ((0.66, 0.43), (0.58, 0.36)), ((0.58, 0.36), (0.55, 0.28)),
     ((0.66, 0.43), (0.74, 0.36)), ((0.74, 0.36), (0.80, 0.30)),
     ((0.71, 0.62), (0.64, 0.70)), ((0.64, 0.70), (0.66, 0.80)),
     ((0.71, 0.62), (0.79, 0.70)), ((0.79, 0.70), (0.85, 0.80))],
    (0.62, 0.36, 0.055),
)


def seg_dist(px, py, a, b):
    dx, dy = b[0] - a[0], b[1] - a[1]
    l2 = dx * dx + dy * dy
    t = max(0.0, min(1.0, ((px - a[0]) * dx + (py - a[1]) * dy) / l2)) if l2 else 0.0
    return math.hypot(px - (a[0] + dx * t), py - (a[1] + dy * t))


def coverage(d, half_width, aa):
    return max(0.0, min(1.0, (half_width - d) / aa + 0.5))


def blend(base, color, a):
    return tuple(round(b + (c - b) * a) for b, c in zip(base, color))


def render(size):
    aa = 1.0 / size
    lw = 0.022
    rows = []
    for j in range(size):
        y = (j + 0.5) / size
        row = bytearray([0])
        for i in range(size):
            x = (i + 0.5) / size
            if y > 0.80:
                px = GROUND
            else:
                t = y / 0.80
                px = tuple(round(a + (b - a) * t) for a, b in zip(BG_TOP, BG_BOTTOM))
            px = blend(px, (58, 69, 96), coverage(abs(y - 0.80), 0.004, aa))
            for segs, (hx, hy, hr), color in ((*RED_FIG, RED), (*BLUE_FIG, BLUE)):
                d = min(seg_dist(x, y, a, b) for a, b in segs)
                d = min(d, max(0.0, math.hypot(x - hx, y - hy) - hr + lw))
                px = blend(px, color, coverage(d, lw, aa))
            row += bytes(px)
        rows.append(bytes(row))
    return b"".join(rows)


def write_png(path, size):
    def chunk(tag, data):
        c = tag + data
        return struct.pack(">I", len(data)) + c + struct.pack(">I", zlib.crc32(c) & 0xFFFFFFFF)

    raw = render(size)
    png = b"\x89PNG\r\n\x1a\n"
    png += chunk(b"IHDR", struct.pack(">IIBBBBB", size, size, 8, 2, 0, 0, 0))
    png += chunk(b"IDAT", zlib.compress(raw, 9))
    png += chunk(b"IEND", b"")
    path.write_bytes(png)
    print(f"✓ {path.name}")


if __name__ == "__main__":
    OUT.mkdir(exist_ok=True)
    write_png(OUT / "icon-192.png", 192)
    write_png(OUT / "icon-512.png", 512)
    write_png(OUT / "apple-touch-icon.png", 180)
