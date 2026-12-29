"""Build the private mobile download from a fixed allowlist, never from user data."""
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

root=Path(__file__).resolve().parents[1]/'mobile'
files=['S7X-Mobile.html','mobile-launch.command','phone.py','qrencoder.py','QR-LICENSE','README.md']
with ZipFile(root/'S7X-Mobile-Mac.zip','w') as z:
    for name in files:
        info=ZipInfo('S7X-Mobile/'+name, (2026,12,29,0,0,0))
        info.create_system=3
        info.external_attr=(0o100755 if name.endswith('.command') else 0o100644)<<16
        z.writestr(info,(root/name).read_bytes(),compress_type=ZIP_DEFLATED)
