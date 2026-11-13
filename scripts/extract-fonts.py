"""Extract the OFL woff2 files we need from the fontsource tarballs into public/fonts."""
import tarfile
import shutil
from pathlib import Path

TMP = Path.home() / "AppData" / "Local" / "Temp" / "fontprobe"
OUT = Path(__file__).resolve().parent.parent / "public" / "fonts"
OUT.mkdir(parents=True, exist_ok=True)

WANTED = {
    "inter": ["files/inter-latin-400-normal.woff2", "files/inter-latin-500-normal.woff2",
              "files/inter-latin-600-normal.woff2", "files/inter-latin-700-normal.woff2"],
    "space-grotesk": ["files/space-grotesk-latin-500-normal.woff2",
                      "files/space-grotesk-latin-600-normal.woff2",
                      "files/space-grotesk-latin-700-normal.woff2"],
}

for pkg, files in WANTED.items():
    tgz = next(TMP.glob(f"fontsource-{pkg.replace('-', '')}*.tgz"), None) or next(
        TMP.glob(f"fontsource-{pkg}*.tgz"), None)
    if tgz is None:
        print(f"MISSING tarball for {pkg}")
        continue
    with tarfile.open(tgz) as tar:
        names = set(tar.getnames())
        for rel in files:
            member = f"package/{rel}"
            if member not in names:
                print(f"  missing {member}")
                continue
            with tar.extractfile(member) as src:
                dest = OUT / Path(rel).name
                with open(dest, "wb") as f:
                    shutil.copyfileobj(src, f)
                print(f"  {dest.name}: {dest.stat().st_size} bytes")

print("done")
