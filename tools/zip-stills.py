"""Check the published stills or pack them reproducibly when `zip` is unavailable."""

import json
import pathlib
import sys
import zipfile


if sys.argv[1:] == ["--check"]:
    root = pathlib.Path(__file__).resolve().parent.parent
    names = sorted(p["slug"] + ".png" for p in json.loads((root / "pieces.json").read_text()))
    with zipfile.ZipFile(root / "stills.zip") as archive:
        if sorted(archive.namelist()) != names:
            sys.exit("stills.zip entries differ from pieces.json")
        for name in names:
            if archive.read(name) != (root / "stills" / name).read_bytes():
                sys.exit(f"stills.zip does not match stills/{name}")
    sys.exit(0)


output = pathlib.Path(sys.argv[1])
with zipfile.ZipFile(output, "w") as archive:
    for name in sorted(sys.argv[2:]):
        source = pathlib.Path(name)
        info = zipfile.ZipInfo(name, date_time=(2000, 1, 1, 0, 0, 0))
        info.create_system = 3
        info.external_attr = 0o100644 << 16
        info.compress_type = zipfile.ZIP_DEFLATED
        archive.writestr(info, source.read_bytes(), compress_type=zipfile.ZIP_DEFLATED)
