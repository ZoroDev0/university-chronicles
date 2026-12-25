"""Fetch the parts of the official NASA Space Apps 2024 seismic data pack that the notebook uses.

The full pack is a 2.3 GB zip. This script reads the zip's index over HTTP range requests and downloads
only the files the notebook needs, so a slow connection still works. Run from the project folder:

    python scripts/get_data.py            # what the notebook needs
    python scripts/get_data.py --list     # print what is in the pack
    python scripts/get_data.py --all      # everything (2.3 GB)

Source: https://wufs.wustl.edu/SpaceApps/data/space_apps_2024_seismic_detection.zip
(NASA Space Apps Challenge 2024, "Seismic Detection Across the Solar System").
"""
import os
import struct
import sys
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor

URL = "https://wufs.wustl.edu/SpaceApps/data/space_apps_2024_seismic_detection.zip"
UA = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"}
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DEST = os.path.join(HERE, "data")

# What the notebook reads (paths inside the pack)
NEEDED = (
    "data/lunar/training/catalogs/apollo12_catalog_GradeA_final.csv",
    "data/lunar/training/data/S12_GradeA/",      # MiniSEED traces of the Apollo 12 catalogue
    "data/lunar/test/data/S15_GradeA/",          # test traces (CSV); all 10 by default
    "data/mars/training/",                        # InSight traces and catalogue
)
TEST_LIMIT = int(os.environ.get("ORIONX_TEST_FILES", "10"))  # how many S15 test CSVs to fetch (each ~40 MB)


def get(start, end):
    """One HTTP range request, retried on flaky networks."""
    err = None
    for attempt in range(10):
        try:
            req = urllib.request.Request(URL, headers={**UA, "Range": f"bytes={start}-{end}"})
            data = urllib.request.urlopen(req, timeout=180).read()
            if len(data) == end - start + 1:
                return data
            err = IOError(f"short read {len(data)} of {end - start + 1}")
        except Exception as e:
            err = e
        time.sleep(2 + attempt * 3)
    raise err


class Member:
    def __init__(self, name, method, csize, usize, offset):
        self.filename, self.compress_type, self.compress_size, self.file_size, self.header_offset = name, method, csize, usize, offset


def index():
    """Read the zip's central directory with two small requests."""
    req = urllib.request.Request(URL, method="HEAD", headers=UA)
    size = int(urllib.request.urlopen(req, timeout=60).headers["Content-Length"])
    tail = get(size - 66000, size - 1)
    i = tail.rfind(b"PK\x05\x06")
    _, _, _, count, cd_size, cd_off, _ = struct.unpack("<HHHHIIH", tail[i + 4:i + 22])
    cd = get(cd_off, cd_off + cd_size - 1)
    out, p = [], 0
    for _ in range(count):
        (method, csize, usize, n, m, k, off) = (struct.unpack("<H", cd[p + 10:p + 12])[0], *struct.unpack("<II", cd[p + 20:p + 28]),
                                                 *struct.unpack("<HHH", cd[p + 28:p + 34]), struct.unpack("<I", cd[p + 42:p + 46])[0])
        name = cd[p + 46:p + 46 + n].decode("utf-8", "replace")
        if not name.endswith("/"):
            out.append(Member(name, method, csize, usize, off))
        p += 46 + n + m + k
    return out


def fetch(info):
    """Download one member using its own range request, then inflate it locally."""
    out = os.path.join(DEST, info.filename)
    if os.path.exists(out) and os.path.getsize(out) == info.file_size:
        return 0
    os.makedirs(os.path.dirname(out), exist_ok=True)
    # local header is 30 bytes + name + extra; read the header first to find the data offset
    hdr = get(info.header_offset, info.header_offset + 29)
    n, m = int.from_bytes(hdr[26:28], "little"), int.from_bytes(hdr[28:30], "little")
    start = info.header_offset + 30 + n + m
    raw = b""
    chunk = 8 * 1024 * 1024
    for s in range(start, start + info.compress_size, chunk):
        raw += get(s, min(s + chunk, start + info.compress_size) - 1)
    if info.compress_type == 8:
        import zlib
        data = zlib.decompress(raw, -15)
    else:
        data = raw
    with open(out + ".part", "wb") as f:
        f.write(data)
    os.replace(out + ".part", out)
    return info.file_size


def main():
    infos = index()
    if "--list" in sys.argv:
        for i in infos:
            print(f"{i.file_size / 1e6:9.1f} MB  {i.filename}")
        print(f"{len(infos)} files, {sum(i.file_size for i in infos) / 1e9:.2f} GB")
        return
    if "--all" in sys.argv:
        want = infos
    else:
        want, tests = [], 0
        for i in infos:
            if not any(p in i.filename for p in NEEDED):
                continue
            if "S15_GradeA" in i.filename:
                if not i.filename.endswith(".csv") or tests >= TEST_LIMIT:
                    continue
                tests += 1
            if "S12_GradeA" in i.filename and not i.filename.endswith(".mseed"):
                continue
            want.append(i)
    total = sum(i.compress_size for i in want)
    print(f"Fetching {len(want)} files ({total / 1e6:.0f} MB compressed) into {DEST}")
    with ThreadPoolExecutor(max_workers=8) as pool:
        for k, _ in enumerate(pool.map(fetch, want), 1):
            if k % 10 == 0 or k == len(want):
                print(f"  {k}/{len(want)} files", flush=True)
    print("Done.")


if __name__ == "__main__":
    main()
