"""Extract a freshly built NSIS installer with 7-Zip and verify each application file."""
from pathlib import Path
from hashlib import file_digest
from tempfile import TemporaryDirectory
from subprocess import run
from os import environ

def digest(path):
    with path.open("rb") as stream:
        return file_digest(stream, "sha256").digest()

built = Path("out/AGORA-win32-x64")
setup = Path("out/AGORA-2.4.0-Windows-x64-Setup.exe")
with TemporaryDirectory() as temp:
    run([environ.get("SEVENZIP", "7zz"), "x", "-o"+temp, "-y", str(setup)], check=True)
    files = [p for p in built.rglob("*") if p.is_file()]
    assert built / "AGORA.exe" in files
    assert built / "resources/app.asar" in files
    for p in files:
        assert digest(p) == digest(Path(temp) / p.relative_to(built)), p
    print(f"All {len(files)} installed application files match.")
