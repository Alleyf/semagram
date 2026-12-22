#!/usr/bin/env python3
"""Verify Semagram native editable OOXML PPTX integrity (zero raster bitmaps)."""
import sys
import zipfile
import xml.etree.ElementTree as ET
from pathlib import Path

NS = {
    "p": "http://schemas.openxmlformats.org/presentationml/2006/main",
    "a": "http://schemas.openxmlformats.org/drawingml/2006/main",
}

def main():
    if len(sys.argv) < 2:
        print("Usage: python3 scripts/verify_pptx.py <file.pptx>")
        sys.exit(2)
    path = Path(sys.argv[1])
    if not path.exists():
        print(f"FAIL: file not found: {path}")
        sys.exit(1)

    with zipfile.ZipFile(path, "r") as zf:
        names = zf.namelist()
        required = [
            "[Content_Types].xml",
            "_rels/.rels",
            "ppt/presentation.xml",
            "ppt/_rels/presentation.xml.rels",
            "ppt/slides/slide1.xml",
        ]
        missing = [r for r in required if r not in names]
        if missing:
            print(f"FAIL: missing OOXML parts: {missing}")
            sys.exit(1)

        # Ensure every XML part parses cleanly
        for n in names:
            if n.endswith(".xml") or n.endswith(".rels"):
                ET.fromstring(zf.read(n))

        media = [n for n in names if n.startswith("ppt/media/")]
        slide = ET.fromstring(zf.read("ppt/slides/slide1.xml"))
        sp_count = len(slide.findall(".//p:sp", NS))
        cxn_count = len(slide.findall(".//p:cxnSp", NS))
        arrow_count = len(slide.findall(".//a:tailEnd[@type='triangle']", NS))
        dash_count = len(slide.findall(".//a:prstDash", NS))
        cust_count = len(slide.findall(".//a:custGeom", NS))
        text_count = len(slide.findall(".//a:t", NS))

        if media:
            print(f"FAIL: unexpected raster media embedded: {media}")
            sys.exit(1)
        if sp_count + cxn_count == 0:
            print("FAIL: slide contains zero native shapes/connectors")
            sys.exit(1)

        print(
            f"PASS: {path.name} ({path.stat().st_size} bytes) | "
            f"sp={sp_count} cxn={cxn_count} arrows={arrow_count} "
            f"dashed={dash_count} customGeom={cust_count} texts={text_count} media=0"
        )

if __name__ == "__main__":
    main()
