"""Verify all internal links, fragments, assets and store destinations."""
import json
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


paths = [Path(name + '.html') for name in ['index', 'privacy', 'terms']]
home = paths[0].read_text()
for item in json.loads(Path('catalog.json').read_text()):
    path = Path('apps') / (item['slug'] + '.html')
    assert f'href="{path}"' in home
    assert f'details?id={item["id"]}"' in path.read_text()
    paths.append(path)
for path in paths:
    Links().feed(path.read_text())
print(f"Checked {len(paths)} pages")
