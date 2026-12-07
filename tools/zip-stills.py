"""Deterministic fallback for the stills archive when `zip` is unavailable."""

import pathlib
import sys
import zipfile


output = pathlib.Path(sys.argv[1])
with zipfile.ZipFile(output, "w") as archive:
    for name in sorted(sys.argv[2:]):
        source = pathlib.Path(name)
        info = zipfile.ZipInfo(name, date_time=(2000, 1, 1, 0, 0, 0))
        info.create_system = 3
        info.external_attr = 0o100644 << 16
        info.compress_type = zipfile.ZIP_DEFLATED
        archive.writestr(info, source.read_bytes(), compress_type=zipfile.ZIP_DEFLATED)
