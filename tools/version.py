"""Stamp every script and stylesheet address with a version, before publishing.

Browsers may keep old copies of these files for hours. Without this, a returning
visitor can get a new script alongside an old one and see a broken page. Run it
after changing any .js or .css file; it does nothing if none have changed.

    python3 tools/version.py           # update
    python3 tools/version.py --check   # only say whether it needs running
"""
import hashlib
import pathlib
import re
import sys

root = pathlib.Path(__file__).resolve().parent.parent
code = sorted([*root.glob('*.js'), *root.glob('brand/*.js'), root / 'style.css'])
pages = [root / 'index.html', root / '404.html', root / 'brand/index.html']

STAMP = re.compile(r'\?v=[0-9a-f]+')
ADDRESS = re.compile(r'''((?:from |src=|href=)(['"])[^'":?]*\.(?:js|css))(?:\?v=[0-9a-f]+)?(?=\2)''')

digest = hashlib.sha256()
for path in code:
    digest.update(STAMP.sub('', path.read_text()).encode())
version = digest.hexdigest()[:8]

changed = []
for path in code + pages:
    old = path.read_text()
    new = ADDRESS.sub(rf'\g<1>?v={version}', old)
    if new != old:
        changed.append(path)
        if '--check' not in sys.argv:
            path.write_text(new)

print(version, 'up to date' if not changed else f'{len(changed)} files')
sys.exit(1 if changed and '--check' in sys.argv else 0)
