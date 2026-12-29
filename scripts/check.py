"""Verify all internal links, fragments, assets and store destinations."""
import json
import re
from zipfile import ZipFile
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit


downloads = json.loads(Path('assets/downloads.json').read_text())
for key, parts in downloads.items():
    assert re.fullmatch(r'(models|templates|connect)/[a-z0-9-]+\.(zip|glb)',key) and parts, key
    assert all(re.fullmatch('[a-f0-9]{64}',part) for part in parts)
for p in Path('assets').rglob('*'):
    assert p.suffix.lower() not in {'.glb','.zip'}, f'Private asset in public directory: {p}'
config=json.loads(Path('assets/supabase.json').read_text())
assert set(config)=={'url','publishableKey'}
if config['url'] or config['publishableKey']:
    assert re.fullmatch(r'https://[a-z0-9]+\.supabase\.co',config['url'])
    assert config['publishableKey'].startswith('sb_publishable_'), 'Only a public Supabase publishable key belongs here.'
studies=json.loads(Path('assets/mechanics.json').read_text())
assert studies and len({s['id'] for s in studies})==len(studies)
for study in studies:
    assert study['diagram']+':on=>' in Path('assets/mechanics.js').read_text()
for items in [studies]+[json.loads(Path('assets',k,'catalog.json').read_text()) for k in ('models','templates')]:
    for item in items:
        for field in ('video','play'):
            if field in item:
                value=item[field]
                assert value.startswith('https://') or (value.startswith('assets/uploads/') and Path(value).is_file()),value


class Links(HTMLParser):
    def handle_starttag(self, tag, attrs):
        for key, value in attrs:
            if key=='data-asset':
                assert value in downloads, value
            if key not in ('href', 'src'):
                continue
            url = urlsplit(value)
            if url.scheme:
                assert url.scheme in ('https', 'mailto'), value
                continue
            target = path.parent / url.path if url.path else path
            assert target.is_file(), (path, target)
            if url.fragment:
                assert f'id="{url.fragment}"' in target.read_text(), (path, value)


paths = [Path(name + '.html') for name in ['index', 'privacy', 'terms', 'studio', 'models', 'trends', 'mechanics', 'ideas', 'templates', 'connect', 'login']]

for item in json.loads(Path('catalog.json').read_text()):
    path = Path('apps') / (item['slug'] + '.html')
    assert f'details?id={item["id"]}"' in path.read_text()
    paths.append(path)
for path in paths:
    Links().feed(path.read_text())
print(f"Checked {len(paths)} pages")

private = Path('.private/models').exists()
models = Path('.private/models')
ids = set()
for item in json.loads(Path('assets/models/catalog.json').read_text()):
    key = item['id']
    assert key not in ids and item['triangles'] > 0, key
    ids.add(key)
    assert f'models/{key}.glb' in downloads
    assert not item.get('zip') or f'models/{key}.zip' in downloads
    assert (Path('assets/models')/f'{key}.webp').read_bytes()[8:12] == b'WEBP', key
    if not private:
        continue
    assert (models/f'{key}.glb').read_bytes()[:4] == b'glTF', key
    if item.get('zip'):
        with ZipFile(models/f'{key}.zip') as package:
            assert package.testzip() is None, key
            assert package.read(key+'.glb') == (models/f'{key}.glb').read_bytes()
if private:
    with ZipFile(models/'woodland-animals.zip') as pack:
        for key in ('fox','deer','bear','rabbit','raccoon','boar'):
            with ZipFile(models/f'{key}.zip') as single:
                for suffix in ('.blend','.glb'):
                    assert pack.read(key+suffix) == single.read(key+suffix)
assert 'scene' in ids
print(f'Checked {len(ids)} models')

templates = json.loads(Path('assets/templates/catalog.json').read_text())
for item in templates:
    assert {'id', 'name', 'engine', 'description'} <= set(item), item
    if not private:
        continue
    with ZipFile(Path('.private/templates') / f"{item['id']}.zip") as package:
        assert package.testzip() is None, item['id']
assert len({item['id'] for item in templates}) == len(templates)
print(f'Checked {len(templates)} templates')

if not private:
    print('Checked public manifest only. Private downloads excluded from this checkout.')
    raise SystemExit
for name, expected in {
    'mcp':['server.mjs','package.json','package-lock.json','models/library.json','test.mjs'],
    'unreal':['BigBugAssets/BigBugAssets.uplugin','BigBugAssets/Content/Python/init_unreal.py','BigBugAssets/Content/Python/bigbug_assets_editor.py'],
    'blender':['bigbug_assets/__init__.py'],
    'godot':['addons/bigbug/plugin.cfg','addons/bigbug/plugin.gd'],
    'unity':['package.json','Editor/BigBugAssets.cs','Editor/BigBug.Editor.asmdef']
}.items():
    with ZipFile(f'.private/connect/bigbug-{name}.zip') as package:
        assert not package.testzip()
        assert set(expected) <= set(package.namelist())
        if name == 'mcp':
            for key in ids:
                assert package.read(f'models/{key}.glb') == (models/f'{key}.glb').read_bytes()
print('Checked 5 connector downloads')
