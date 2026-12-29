"""Build a public index of private, content-addressed downloads."""
from pathlib import Path
from hashlib import sha256
import json

CHUNK = 40_000_000


def manifest():
    result = {}
    for path in sorted(Path('.private').glob('*/*')):
        if path.suffix not in {'.zip','.glb'}:
            continue
        pieces = []
        with path.open('rb') as source:
            while True:
                part = source.read(CHUNK)
                if not part:
                    break
                pieces.append(sha256(part).hexdigest())
        result[path.relative_to('.private').as_posix()] = pieces
    Path('assets/downloads.json').write_text(json.dumps(result,indent=2)+'\n')
