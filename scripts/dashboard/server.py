"""Loopback-only editor and a separate, read-only public site preview."""
from functools import partial
from http.server import BaseHTTPRequestHandler, SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Lock, Thread
from tempfile import TemporaryDirectory
from urllib.parse import urlsplit
import json
import os
import subprocess
import traceback
from zipfile import BadZipFile
from catalog import ROOT, MIB, require, save, state, command

ADMIN = int(os.getenv('DASHBOARD_PORT','8110'))
PUBLIC = int(os.getenv('PREVIEW_PORT','8109'))
ORIGIN = f'http://127.0.0.1:{ADMIN}'
PREVIEW = f'http://127.0.0.1:{PUBLIC}'
lock = Lock()


class Preview(SimpleHTTPRequestHandler):
    def send_head(self):
        p = Path(self.translate_path(self.path)).resolve()
        if p == ROOT:
            self.path = '/index.html'
        elif not p.is_relative_to(ROOT) or not p.is_file() or not (
                p.relative_to(ROOT).parts[0] in ('apps','assets') or (p.parent==ROOT and p.suffix=='.html')):
            self.send_error(404)
            return
        return super().send_head()

    def log_message(self,*args):
        pass


class Dashboard(BaseHTTPRequestHandler):
    def reply(self,payload,status=200,kind='application/json'):
        body = payload if isinstance(payload,bytes) else json.dumps(payload).encode()
        self.send_response(status)
        self.send_header('Content-Type',kind)
        self.send_header('Content-Length',str(len(body)))
        self.send_header('Cache-Control','no-store')
        self.send_header('X-Content-Type-Options','nosniff')
        self.send_header('Content-Security-Policy',f"default-src 'self'; img-src 'self' blob: {PREVIEW}; frame-ancestors 'none'; form-action 'none'; base-uri 'none'")
        self.end_headers()
        self.wfile.write(body)

    def catalog(self):
        return dict(**state(),preview=PREVIEW,storage=bool(os.getenv('SUPABASE_SECRET_KEY') and os.getenv('SUPABASE_URL')))

    def do_GET(self):
        if 'http://'+self.headers.get('Host','') != ORIGIN:
            return self.send_error(403)
        path = urlsplit(self.path).path
        if path=='/catalog':
            with lock:
                return self.reply(self.catalog())
        files = {'/':('index.html','text/html; charset=utf-8'),'/editor.js':('editor.js','text/javascript'),
                 '/editor.css':('editor.css','text/css')}
        if path not in files:
            return self.send_error(404)
        name,mime = files[path]
        self.reply(Path(__file__).with_name(name).read_bytes(),kind=mime)

    def do_POST(self):
        if ('http://'+self.headers.get('Host','') != ORIGIN or self.headers.get('Origin')!=ORIGIN or
                self.headers.get('Content-Type')!='application/octet-stream'):
            return self.send_error(403)
        try:
            if self.path=='/sync':
                with lock:
                    return self.reply(dict(message=command(['node','scripts/sync-private.mjs'],ROOT)))
            require(self.path=='/save','Unknown action.')
            self.connection.settimeout(90)
            remaining=int(self.headers.get('Content-Length','0'))
            require(0<remaining<=650*MIB,'Upload at most 650 MiB per save.')
            # A JSON line followed by length-delimited files. Never use client paths.
            line=self.rfile.readline(min(remaining,65536))
            require(line.endswith(b'\n'),'Invalid form.')
            data=json.loads(line)
            remaining-=len(line)
            with TemporaryDirectory() as tmp:
                uploads={}
                for field,size in data['files'].items():
                    limit={'cover':5,'video':100,'web':300,'source':300,'glb':64}.get(field,0)
                    require(isinstance(size,int) and 0<size<=min(remaining,limit*MIB),f'Check {field} size, maximum {limit} MiB.')
                    uploads[field]=Path(tmp)/field
                    remaining-=size
                    with uploads[field].open('wb') as f:
                        while size:
                            chunk=self.rfile.read(min(MIB,size))
                            require(chunk,'Incomplete upload.')
                            f.write(chunk)
                            size-=len(chunk)
                require(remaining==0,'Invalid file lengths.')
                with lock:
                    save(data,uploads)
                    return self.reply(self.catalog())
        except (ValueError,BadZipFile,subprocess.TimeoutExpired) as exc:
            self.reply(dict(error=str(exc)),400)
        except Exception:
            traceback.print_exc()
            self.reply(dict(error='Save failed. Check the dashboard terminal for details.'),500)


if __name__=='__main__':
    admin=ThreadingHTTPServer(('127.0.0.1',ADMIN),Dashboard)
    preview=ThreadingHTTPServer(('127.0.0.1',PUBLIC),partial(Preview,directory=str(ROOT)))
    Thread(target=preview.serve_forever,daemon=True).start()
    print(f'Editor {ORIGIN}   Public preview {PREVIEW}',flush=True)
    admin.serve_forever()
