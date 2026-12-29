"""Verify all internal links, fragments, assets and store destinations."""
import json
from zipfile import ZipFile
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit


class Links(HTMLParser):
    def handle_starttag(self, tag, attrs):
        for key, value in attrs:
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


paths = [Path(name + '.html') for name in ['index', 'privacy', 'terms', 'studio', 'models', 'trends', 'mechanics', 'ideas']]
home = paths[3].read_text()
for item in json.loads(Path('catalog.json').read_text()):
    path = Path('apps') / (item['slug'] + '.html')
    assert f'href="{path}"' in home
    assert f'details?id={item["id"]}"' in path.read_text()
    paths.append(path)
for path in paths:
    Links().feed(path.read_text())
print(f"Checked {len(paths)} pages")

models = Path('assets/models')
ids = set()
for item in json.loads((models/'catalog.json').read_text()):
    key = item['id']
    assert key not in ids and item['triangles'] > 0, key
    ids.add(key)
    assert (models/f'{key}.glb').read_bytes()[:4] == b'glTF', key
    assert (models/f'{key}.webp').read_bytes()[8:12] == b'WEBP', key
    if item.get('zip'):
        with ZipFile(models/f'{key}.zip') as package:
            assert package.testzip() is None, key
            assert package.read(key+'.glb') == (models/f'{key}.glb').read_bytes()
assert 'scene' in ids
print(f'Checked {len(ids)} models')
