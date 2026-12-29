"""Content mutations run in a temporary copy. Only validated builds reach the site."""
import filecmp
import hashlib
import json
from pathlib import Path
import re
import shutil
import stat
import subprocess
import sys
from tempfile import TemporaryDirectory
from urllib.parse import urlsplit
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[2]
CATALOGS = dict(templates='assets/templates/catalog.json', models='assets/models/catalog.json',
                mechanics='assets/mechanics.json')
PACK = set('fox bear rabbit deer boar raccoon'.split())
PINNED = dict(models=PACK | {'scene'}, mechanics={'504230','400','322500','1794680'}, templates=set())
FIELDS = 'game action before after lesson diagram title goal rule constraint start first second'.split()
PLATFORMS = ['Android','iOS','WebGL','Windows','macOS','Linux','PlayStation','Xbox','Nintendo Switch']
DIAGRAMS = dict(zip('2198150 1291340 287980 1455840 736260 590380 2379780 646570 400 322500 1794680 504230'.split(),
                    ['Bridge','Houses','Network','Tiles','Control swap','Attack','Modifiers','Cards','Portals','Time','Radius','Dash']))
MIB = 1024**2


def require(test, message):
    if not test:
        raise ValueError(message)


def state():
    content = {k:json.loads((ROOT/v).read_text()) for k,v in CATALOGS.items()}
    version = hashlib.sha256(json.dumps(content).encode()).hexdigest()
    return dict(content=content, version=version, platforms=PLATFORMS, diagrams=DIAGRAMS,
                pinned={k:sorted(v) for k,v in PINNED.items()}, pack=sorted(PACK))


def command(args, directory):
    result = subprocess.run(args, cwd=directory, capture_output=True, text=True, timeout=180)
    require(result.returncode == 0, (result.stderr or result.stdout)[-700:])
    return result.stdout


def archive(path, target=None):
    with ZipFile(path) as package:
        entries = [i for i in package.infolist() if not i.is_dir()]
        require(entries and len(entries) <= 50000 and sum(i.file_size for i in entries) <= 2*1024*MIB,
                'Use a non-empty ZIP with at most 2 GiB expanded and 50,000 files.')
        seen = set()
        for item in entries:
            parts = item.filename.split('/')
            require(not stat.S_ISLNK(item.external_attr >> 16) and not item.flag_bits & 1 and
                    not any(p in ('', '.', '..', '.git') or '\\' in p or ':' in p for p in parts)
                    and item.filename.casefold() not in seen, 'Unsafe, duplicate or encrypted ZIP entry.')
            seen.add(item.filename.casefold())
        if target is None:
            require(package.testzip() is None, 'Corrupt ZIP file.')
            return
        entries = [i for i in entries if not i.filename.startswith('__MACOSX/') and not i.filename.endswith('.DS_Store')]
        indexes = [i.filename for i in entries if Path(i.filename).name == 'index.html']
        require(len(indexes)==1, 'The browser build needs one index.html at the root or in a single folder.')
        prefix = indexes[0][:-len('index.html')]
        require(sum(i.file_size for i in entries) <= 900*MIB, 'Web build exceeds the Pages storage budget.')
        for item in entries:
            require(item.filename.startswith(prefix), 'ZIP only the browser build folder.')
            name = item.filename[len(prefix):]
            require(not any(p.startswith('.') for p in name.split('/')), 'Remove hidden files from the Web build.')
            require(item.file_size <= 100*MIB, 'Each browser build file must fit within 100 MiB.')
            require(not name.lower().endswith(('.zip','.glb')), 'Remove raw GLB or ZIP downloads from the public browser build.')
            require(not name.endswith(('.br','.gz')), 'Rebuild with Unity Decompression Fallback enabled or compression disabled.')
            dest = target/name
            dest.parent.mkdir(parents=True, exist_ok=True)
            with package.open(item) as source, dest.open('xb') as output:
                shutil.copyfileobj(source,output)


def change(site, data, uploads, rows):
    kind, key, action = data['kind'],data['id'],data['action']
    require(re.fullmatch('[a-z][a-z0-9-]{0,63}',key) or
            (kind=='mechanics' and re.fullmatch('[0-9]{1,16}',key)), 'Use a short lowercase ID starting with a letter.')
    require(kind!='models' or key!='woodland-animals', 'That ID is reserved for the woodland animal pack.')
    old = next((row for row in rows if row['id']==key),None)
    require(action in ('create','edit','remove') and (old is None)==(action=='create'), 'ID already exists or item changed.')
    media = site/'assets/uploads'/kind/key
    base = site/'.private'/kind/key
    base.parent.mkdir(parents=True,exist_ok=True)
    if action=='remove':
        require(key not in PINNED[kind], 'This item is referenced by the homepage, animal pack or template previews.')
        require(kind!='mechanics' or len(rows)>1, 'Keep at least one mechanic.')
        rows.remove(old)
        if kind=='models':
            (site/'assets/models'/f'{key}.webp').unlink(missing_ok=True)
        if media.exists():
            shutil.rmtree(media)
        if kind!='mechanics':
            for ext in (['.zip'] if kind=='templates' else ['.zip','.glb']):
                base.with_suffix(ext).unlink(missing_ok=True)
        return

    fields = data['fields']
    row = dict(old or {},id=key)
    def field(name, limit=2000, required=True):
        value = fields.get(name,'').strip()
        require((value or not required) and len(value)<=limit, f'Check {name} (maximum {limit} characters).')
        return value

    def asset(name, dest, required=False):
        if name in uploads:
            dest.parent.mkdir(parents=True,exist_ok=True)
            shutil.copyfile(uploads[name], dest)
        require(not required or dest.is_file(), f'Choose a {name} file.')
        return dest.relative_to(site).as_posix()

    def image(name,dest):
        with uploads[name].open('rb') as stream:
            header = stream.read(12)
        require(header[:4]==b'RIFF' and header[8:]==b'WEBP','Use a valid image.')
        return asset(name,dest)

    row['name'] = field('name',150)
    if kind=='templates':
        row['engine'] = 'Unity '+field('unity',60)
        row['platforms'] = [p for p in PLATFORMS if p in fields.get('platforms',[])]
        require(row['platforms'], 'Choose supported platforms.')
        row['description'] = field('description')
        asset('source',base.with_suffix('.zip'),True)
        if 'source' in uploads:
            archive(uploads['source'])
        if 'cover' in uploads:
            row['icon'] = image('cover',media/'cover.webp')
    elif kind=='models':
        row.update(category=field('category',100),description=field('description',required=False),
                   tags=[tag.strip() for tag in field('tags',500,False).split(',') if tag.strip()])
        require(key not in PACK or (not {'glb','source'} & uploads.keys() and not fields.get('clearSource')), 'Animal pack files must be regenerated together.')
        glb = base.with_suffix('.glb')
        asset('glb',glb,True)
        if 'glb' in uploads:
            row.pop('animations',None)
            row.update(json.loads(command(['node','scripts/inspect-model.mjs','--inspect',str(glb)],ROOT)))
        if 'cover' in uploads:
            image('cover',(site/'assets/models'/f'{key}.webp'))
        require((site/'assets/models'/f'{key}.webp').exists(), 'Choose a preview image.')
        bundle = base.with_suffix('.zip')
        if fields.get('clearSource'):
            bundle.unlink(missing_ok=True)
        if 'source' in uploads:
            archive(uploads['source'])
            asset('source',bundle)
        row['zip'] = bundle.is_file()
        if row['zip']:
            with ZipFile(bundle) as package:
                require(glb.name in package.namelist() and package.getinfo(glb.name).file_size==glb.stat().st_size
                        and package.read(glb.name)==glb.read_bytes(), f'Replace or remove the source ZIP. Include the matching {glb.name} at its root.')
    else:
        row.update({k:field(k) for k in FIELDS})
        row['steam'] = field('steam',16,False)
        require(not row['steam'] or row['steam'].isdigit(),'Use a numeric Steam app ID.')
        require(row['diagram'] in DIAGRAMS,'Choose a diagram.')

    if fields.get('clearVideo') or 'video' in uploads:
        row.pop('video',None)
        for ext in ('.mp4','.webm'):
            (media/('preview'+ext)).unlink(missing_ok=True)
    if 'video' in uploads:
        with uploads['video'].open('rb') as stream:
            header = stream.read(12)
        ext = '.mp4' if header[4:8]==b'ftyp' else '.webm'
        require(ext=='.mp4' or header.startswith(bytes.fromhex('1a45dfa3')), 'Choose MP4 or WebM video.')
        row['video'] = asset('video',media/('preview'+ext))
    url = field('url',2048,False)
    require(not (url and 'web' in uploads), 'Choose either a hosted link or a WebGL ZIP.')
    game = media/'game'
    if 'web' in uploads or url or fields.get('clearPlay') or row.get('play','').startswith('https://'):
        row.pop('play',None)
        if game.exists():
            shutil.rmtree(game)
    if 'web' in uploads:
        require(fields.get('trusted'), 'Only upload trusted browser builds.')
        archive(uploads['web'],game)
        row['play'] = (game/'index.html').relative_to(site).as_posix()
    elif url:
        require(url.startswith('https://') and urlsplit(url).hostname,'Use an HTTPS game URL.')
        row['play'] = url

    if old:
        rows[rows.index(old)] = row
    else:
        rows.append(row)
    if fields.get('firstItem'):
        rows.insert(0,rows.pop(rows.index(row)))


def save(data,uploads):
    require((ROOT/'.private/models/scene.glb').is_file(),'Restore the private library before editing this checkout.')
    current = state()
    require(current['version']==data['version'],'Catalog changed. Reload before saving.')
    kind = data['kind']
    rows = current['content'][kind]
    with TemporaryDirectory() as tmp:
        site = Path(tmp)/'site'
        site.mkdir()
        for name in ['assets','apps','scripts','connectors','.private']:
            shutil.copytree(ROOT/name,site/name,ignore=shutil.ignore_patterns('node_modules','__pycache__','.DS_Store'))
        for name in ['catalog.json','socials.json']:
            shutil.copyfile(ROOT/name,site/name)
        change(site,data,uploads,rows)
        (site/CATALOGS[kind]).write_text(json.dumps(rows,indent=2,ensure_ascii=False)+'\n')
        for script in ('build','check'):
            command([sys.executable,'-B',f'scripts/{script}.py'],site)
        def files(root):
            return {p.relative_to(root) for folder in ['assets','.private'] for p in (root/folder).rglob('*') if p.is_file() and p.name!='.DS_Store'}
        outputs = files(site) | {p.relative_to(site) for pattern in ('*.html','apps/*.html','sitemap.xml') for p in site.glob(pattern)}
        require(sum((site/p).stat().st_size for p in outputs if p.parts[0]!='.private')<999000000,'Site is too large for GitHub Pages.')

        require(state()['version']==data['version'],'Catalog changed. Reload before saving.')
        # Only remove files managed by this item. Keep unrelated local edits intact.
        key = data['id']
        managed = ROOT/'assets/uploads'/kind/key
        previous = {p.relative_to(ROOT) for p in managed.rglob('*') if p.is_file() and p.name!='.DS_Store'}
        if kind!='mechanics':
            previous.update(p.relative_to(ROOT) for p in (ROOT/'.private'/kind).glob(key+'.*') if p.suffix in ('.glb','.webp','.zip'))
        if kind=='models' and data['action']=='remove':
            previous.add(Path('assets/models')/(key+'.webp'))
        backup = Path(tmp)/'backup'
        changed = []
        try:
            for p in sorted(outputs | previous):
                dest = ROOT/p
                if dest.exists() and p in outputs and filecmp.cmp(site/p,dest,shallow=False):
                    continue
                if dest.exists():
                    (backup/p).parent.mkdir(parents=True,exist_ok=True)
                    shutil.copy2(dest,backup/p)
                changed.append(p)
                if p in outputs:
                    dest.parent.mkdir(parents=True,exist_ok=True)
                    shutil.copyfile(site/p,dest)
                else:
                    dest.unlink()
        except Exception:
            for p in reversed(changed):
                if (backup/p).exists():
                    shutil.copy2(backup/p,ROOT/p)
                else:
                    (ROOT/p).unlink(missing_ok=True)
            raise
