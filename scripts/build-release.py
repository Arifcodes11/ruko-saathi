#!/usr/bin/env python3
"""Deterministic Ruko Saathi release builder.

Same source files -> same zip bytes -> same SHA-256, on any machine.
That lets anyone verify a release zip was not manipulated in transit:
rebuild from the official source and compare the checksum.
"""
import hashlib
import json
import os
import subprocess
import sys
import zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FIXED_DATE = (2026, 12, 19, 0, 0, 0)  # zip timestamps must not vary per build
EXCLUDE_DIRS = {"node_modules", ".git", "dist", "__pycache__"}


def collect_files():
    files = []
    for dirpath, dirs, names in os.walk(ROOT):
        dirs[:] = sorted(d for d in dirs if d not in EXCLUDE_DIRS)
        for name in sorted(names):
            if name.endswith(".zip") or name.endswith(".sha256.txt"):
                continue
            full = os.path.join(dirpath, name)
            arc = os.path.relpath(full, os.path.dirname(ROOT))
            files.append((full, arc))
    return sorted(files, key=lambda item: item[1])


def build(out_path):
    with zipfile.ZipFile(out_path, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for full, arc in collect_files():
            info = zipfile.ZipInfo(arc, date_time=FIXED_DATE)
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = 0o644 << 16
            with open(full, "rb") as fh:
                z.writestr(info, fh.read())
    data = open(out_path, "rb").read()
    return hashlib.sha256(data).hexdigest(), len(data)


def main():
    with open(os.path.join(ROOT, "manifest.json"), encoding="utf-8") as fh:
        version = json.load(fh)["version"]
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(
        ROOT, "dist", f"ruko-saathi-v{version}-secure.zip"
    )
    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
    # Icons are generated from source (deterministic, stdlib only), so a
    # text-only GitHub clone still builds the complete extension.
    subprocess.run([sys.executable, os.path.join(ROOT, "scripts", "generate-icons.py")],
                   check=True, capture_output=True)
    digest, size = build(out)
    with open(out + ".sha256.txt", "w", encoding="utf-8") as fh:
        fh.write(f"{digest}  {os.path.basename(out)}\n")
    print(f"{out} ({size} bytes)")
    print(f"SHA256 {digest}")


if __name__ == "__main__":
    main()
