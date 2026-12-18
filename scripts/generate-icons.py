#!/usr/bin/env python3
"""Generate Ruko Saathi icons deterministically with only the Python stdlib.

Keeping icon generation in source means the GitHub repository is complete
without binary blobs: clone, run this script, load the folder unpacked.
Same code -> same PNG bytes on any machine.
"""
import math
import os
import struct
import zlib

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SIZES = (16, 32, 48, 128)
SUPERSAMPLE = 512

# 5x7 bitmap font for STOP
FONT = {
    "S": ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
    "T": ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
    "O": ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
    "P": ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
}
WORD = "STOP"


def inside_rounded_rect(x, y, size, radius):
    if x < radius and y < radius:
        return (x - radius) ** 2 + (y - radius) ** 2 <= radius**2
    if x > size - radius and y < radius:
        return (x - (size - radius)) ** 2 + (y - radius) ** 2 <= radius**2
    if x < radius and y > size - radius:
        return (x - radius) ** 2 + (y - (size - radius)) ** 2 <= radius**2
    if x > size - radius and y > size - radius:
        return (x - (size - radius)) ** 2 + (y - (size - radius)) ** 2 <= radius**2
    return True


def inside_octagon(x, y, center, radius):
    dx, dy = abs(x - center), abs(y - center)
    limit = radius * math.cos(math.radians(22.5))
    return dx <= limit and dy <= limit and dx + dy <= radius * (math.cos(math.radians(22.5)) + math.sin(math.radians(22.5)))


def text_pixel(x, y, size):
    # Word box centred, spanning 62% of the icon width.
    box_w = size * 0.62
    cell = box_w / (len(WORD) * 6 - 1)
    box_h = cell * 7
    x0 = (size - box_w) / 2
    y0 = (size - box_h) / 2
    if not (x0 <= x < x0 + box_w and y0 <= y < y0 + box_h):
        return False
    col = int((x - x0) / cell)
    row = int((y - y0) / cell)
    letter_index, letter_col = divmod(col, 6)
    if letter_col == 5 or letter_index >= len(WORD):
        return False
    return FONT[WORD[letter_index]][row][letter_col] == "1"


def render(size):
    scale = SUPERSAMPLE / size
    rows = []
    for py in range(size):
        row = bytearray()
        for px in range(size):
            # 2x2 supersampling for smooth edges, still fully deterministic.
            r = g = b = a = 0
            for sy in (0.25, 0.75):
                for sx in (0.25, 0.75):
                    x = (px + sx) * scale
                    y = (py + sy) * scale
                    cr = cg = cb = ca = 0
                    if inside_rounded_rect(x, y, SUPERSAMPLE, SUPERSAMPLE * 0.205):
                        cr, cg, cb, ca = 17, 17, 17, 255
                        center = SUPERSAMPLE / 2
                        if inside_octagon(x, y, center, SUPERSAMPLE * 0.355):
                            cr, cg, cb = 255, 255, 255
                        if inside_octagon(x, y, center, SUPERSAMPLE * 0.335):
                            cr, cg, cb = 215, 25, 32
                        if text_pixel(x, y, SUPERSAMPLE):
                            cr, cg, cb = 255, 255, 255
                    r += cr; g += cg; b += cb; a += ca
            row += bytes((r // 4, g // 4, b // 4, a // 4))
        rows.append(bytes(row))
    return rows


def png_bytes(size):
    rows = render(size)
    raw = b"".join(b"\x00" + row for row in rows)

    def chunk(tag, data):
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)

    ihdr = struct.pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0)
    return (
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", ihdr)
        + chunk(b"IDAT", zlib.compress(raw, 9))
        + chunk(b"IEND", b"")
    )


def main():
    out_dir = os.path.join(ROOT, "icons")
    os.makedirs(out_dir, exist_ok=True)
    for size in SIZES:
        path = os.path.join(out_dir, f"icon{size}.png")
        with open(path, "wb") as fh:
            fh.write(png_bytes(size))
        print(path)


if __name__ == "__main__":
    main()
