"""Subset IBM Plex Sans KR and IBM Plex Mono to the characters the site uses.

The site loads nothing from other servers, so the fonts live in site/assets/fonts/.
A full Korean font is about 1 MB per weight; cut to the page's own characters it is a few dozen KB.
Rerun this whenever Korean text changes:

    python3 -m venv .venv && .venv/bin/pip install fonttools brotli
    .venv/bin/python scripts/subset-fonts.py <dir with IBMPlexSansKR-*.woff2 and IBMPlexMono-*.woff2>

Sources: the npm packages @ibm/plex-sans-kr and @ibm/plex-mono (SIL Open Font License 1.1).
"""

import pathlib
import sys

from fontTools import subset

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "site" / "assets" / "fonts"
TEXT_SOURCES = [*(ROOT / "site").rglob("*.html"), ROOT / "scripts" / "post.mjs"]

# Latin is kept whole so English posts never fall back; Korean is cut to what the pages contain.
LATIN = "U+0020-007E,U+00A0-00FF,U+2010-2027,U+2030-203A,U+20AC,U+2122,U+2190-2193,U+2212"

FONTS = {
    "IBMPlexSansKR-Regular.woff2": "plex-sans-kr-400.woff2",
    "IBMPlexSansKR-SemiBold.woff2": "plex-sans-kr-600.woff2",
    "IBMPlexMono-Regular.woff2": "plex-mono-400.woff2",
}


def site_text() -> str:
    return "".join(path.read_text(encoding="utf-8") for path in TEXT_SOURCES)


def subset_font(source: pathlib.Path, target: pathlib.Path, text: str) -> None:
    options = subset.Options()
    options.flavor = "woff2"
    options.layout_features = ["*"]
    options.name_IDs = ["*"]
    options.notdef_outline = True
    font = subset.load_font(str(source), options)
    subsetter = subset.Subsetter(options)
    unicodes = subset.parse_unicodes(LATIN)
    subsetter.populate(unicodes=unicodes, text=text)
    subsetter.subset(font)
    subset.save_font(font, str(target), options)


def main() -> int:
    if len(sys.argv) != 2:
        print(__doc__)
        return 1
    source_dir = pathlib.Path(sys.argv[1])
    OUT.mkdir(parents=True, exist_ok=True)
    text = site_text()
    for source_name, target_name in FONTS.items():
        source = next(source_dir.rglob(source_name), None)
        if source is None:
            print(f"missing {source_name} under {source_dir}")
            return 1
        target = OUT / target_name
        subset_font(source, target, text)
        print(f"{target.relative_to(ROOT)}  {target.stat().st_size // 1024} KB")
    return 0


if __name__ == "__main__":
    sys.exit(main())
