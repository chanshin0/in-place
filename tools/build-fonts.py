"""Subset and rename the two OFL fonts this site hosts itself.

Usage: python tools/build-fonts.py <folder with the original .ttf files>
Needs fonttools and brotli. The originals come from github.com/google/fonts, ofl/.

The body and hand fonts keep the 2,350 everyday Hangul syllables (KS X 1001), so words a
visitor types are drawn too. The bold one keeps only what the site's own files use.
The Open Font License reserves the names "Plex" and "Nanum", so the subsets get new ones.
"""
import pathlib
import sys

from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = pathlib.Path(__file__).resolve().parent.parent
SOURCE = pathlib.Path(sys.argv[1])

common = set()
for lead in range(0xB0, 0xC9):
    for tail in range(0xA1, 0xFF):
        common.add(bytes([lead, tail]).decode("euc-kr"))
latin = {chr(c) for c in range(0x20, 0x17F)} | set("‘’“”…–—·•→←↑↓×÷−≤≥①②③④⑤㎡₩€")
jamo = {chr(c) for c in range(0x3131, 0x3164)}

used = set()
for path in [*ROOT.glob("*.html"), *ROOT.glob("*.js"), *(ROOT / "js").glob("*.js"), *(ROOT / "bridge").glob("*.js"), *(ROOT / "walking-club").glob("*.html"), *(ROOT / "walking-club").rglob("*.js")]:
    used |= set(path.read_text(encoding="utf-8"))
used = {c for c in used if ord(c) >= 0x20}

JOBS = [
    ("ibmplexsanskr_IBMPlexSansKR-Regular.ttf", "inplace-sans-400.woff2", "Inplace Sans", common | latin | jamo | used),
    ("ibmplexsanskr_IBMPlexSansKR-SemiBold.ttf", "inplace-sans-600.woff2", "Inplace Sans", latin | used),
    ("nanumpenscript_NanumPenScript-Regular.ttf", "inplace-hand.woff2", "Inplace Hand", common | latin | jamo | used),
]
for source, target, family, chars in JOBS:
    options = subset.Options(flavor="woff2", layout_features=["kern", "liga", "tnum", "ccmp", "mark"], hinting=False, desubroutinize=True)
    font = TTFont(SOURCE / source)
    cutter = subset.Subsetter(options)
    cutter.populate(text="".join(sorted(chars)))
    cutter.subset(font)
    for record in list(font["name"].names):
        if record.nameID in (1, 3, 4, 6, 16, 18):
            font["name"].setName(family.replace(" ", "") if record.nameID == 6 else family, record.nameID, record.platformID, record.platEncID, record.langID)
    font.flavor = "woff2"
    font.save(ROOT / "fonts" / target)
    print(target, (ROOT / "fonts" / target).stat().st_size)
