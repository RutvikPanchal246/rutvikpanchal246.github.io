"""Build reproducible, source-only connector packages and the verified asset manifest."""
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
from hashlib import sha256
import json

assets = Path('assets/models')
out = Path('assets/connect')
tags = {
    'pine': 'tree evergreen forest woodland',
    'tent': 'shelter canvas camp outdoor',
    'scene': 'camping campsite diorama island forest',
    'mushrooms': 'toadstool fungi forest',
    'lantern': 'lamp light outdoor',
    'chest': 'loot box treasure fantasy',
    'fire': 'flame logs outdoor camp'
}


def archive(name, entries):
    with ZipFile(out / (name + '.zip'), 'w') as package:
        for destination, source in entries:
            package.writestr(ZipInfo(destination), source.read_bytes(), compress_type=ZIP_DEFLATED)


def build():
    out.mkdir(exist_ok=True)
    models = json.loads((assets / 'catalog.json').read_text())
    files = []
    for item in models:
        key = item['id']
        path = assets / (key + '.glb')
        data = path.read_bytes()
        item.update(bytes=len(data), sha256=sha256(data).hexdigest())
        item.setdefault('tags', ('low poly ' + tags[key]).split() if key in tags else [])
        files.append(('models/'+path.name, path))
    manifest = assets / 'library.json'
    manifest.write_text(json.dumps(models, indent=2, ensure_ascii=False)+'\n')
    server = Path('connectors/server')
    for name in ('package.json', 'package-lock.json', 'server.mjs', 'README.md', 'test.mjs'):
        files.append((name, server/name))
    files.extend([('models/optimizer.mjs',Path('assets/optimizer.mjs')),('models/library.json', manifest), ('models/LICENSE.txt', assets/'LICENSE.txt')])
    archive('bigbug-mcp', files)
    for engine in ('unity', 'godot', 'unreal', 'blender'):
        root = Path('connectors') / engine
        entries = [(p.relative_to(root).as_posix(), p) for p in sorted(root.rglob('*'))
                   if p.is_file() and p.suffix in {'.json','.asmdef','.cs','.cfg','.gd','.meta','.py','.uplugin'}]
        archive('bigbug-'+engine, entries)


if __name__ == '__main__':
    build()
