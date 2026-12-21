"""Run from repo root with Python 3, dev|qa and live.json."""
import hashlib, json, os, shutil, subprocess, sys, tempfile, uuid
from http.server import HTTPServer, BaseHTTPRequestHandler
from pathlib import Path
from urllib.parse import urlsplit

if len(sys.argv)!=3 or sys.argv[1] not in ('dev','qa'):
    print('Usage: python3 native.py dev|qa PATH_TO_LIVE_JSON')
    sys.exit(0)
if not __debug__:
    sys.exit('Run without -O')
root = Path('.local/ARCH-PLC-004/r2',sys.argv[1]).resolve()
manifest = Path(sys.argv[2]).resolve()
manifest.relative_to(root)
live = json.loads(manifest.read_text())
assert len(live['samples'])==4 and {s['kind'] for s in live['samples']}=={'original','pressure','compact','precision'}
assert urlsplit(live['baseUrl']).hostname == '127.0.0.1'
scratch = (root/'c3sma').resolve()
scratch.relative_to(root)
scratch.relative_to(Path('.local/ARCH-PLC-004/r2').resolve())
scratch.mkdir(parents=True, exist_ok=True)
work = Path(tempfile.mkdtemp(dir=scratch))
src = Path('automation-world/semantic-mapping-agent/src-tauri')
app = work/'src-tauri'
app.mkdir()
for name in ('src','icons','capabilities'):
    shutil.copytree(src/name, app/name)
for name in ('Cargo.toml','Cargo.lock','build.rs'):
    shutil.copy(src/name,app/name)
cfg = json.loads((src/'tauri.conf.json').read_text())
cfg['identifier']='org.aiis.c3.sma'+uuid.uuid4().hex
cfg['build']={'frontendDist':'../dist'}
cfg['app']['windows'][0].update(visible=False,incognito=True)
(app/'tauri.conf.json').write_text(json.dumps(cfg))
(work/'dist').mkdir()
(work/'empty.env').touch()
fixtures = []
for item in live['samples']:
    sample=(Path(item['dir'])/'sample.json').resolve()
    sample.relative_to(root)
    raw = sample.read_bytes()
    assert hashlib.sha256(raw).hexdigest()==item['sha256']
    data=json.loads(raw)
    pts=data['points']
    assert len(pts)=={'original':778,'pressure':778,'compact':1024,'precision':6}[item['kind']]
    indices=list(range(len(pts))) if len(pts)<10 else sorted({0,len(pts)//2,512,len(pts)-1})
    fixtures.append(dict(key=item['kind'],id=item['historyId'],sample=data['sampleId'],revision=data['configRevision'],
                         count=len(pts),indices=indices,points=[pts[i] for i in indices]))
class Capture(BaseHTTPRequestHandler):
    def do_POST(self):
        self.server.result=json.loads(self.rfile.read(int(self.headers['Content-Length'])))
        self.send_response(200)
        self.send_header('Access-Control-Allow-Origin','*')
        self.end_headers()
server=HTTPServer(('127.0.0.1',0),Capture)
server.timeout=45
server.result=None
js=Path(__file__).with_name('native.js').read_text()
(work/'dist/index.html').write_text('<!doctype html><script>const fixtures='+json.dumps(fixtures).replace('<',r'\u003c')+', base='+json.dumps(live['baseUrl'])+', port='+str(server.server_port)+';\n'+js+'</script>')
env=dict(os.environ,CARGO_TARGET_DIR=str(scratch/'target'),TMPDIR=str(work),SMA_ENV_FILE=str(work/'empty.env'),SMA_PROFILE_DIR=str(work/'profile'))
subprocess.run(['cargo','build','--locked','--offline'],cwd=app,env=env,check=True)
proc=subprocess.Popen([scratch/'target/debug/aiis-semantic-mapping-agent'],cwd=work,env=env)
try:
    server.handle_request()
finally:
    if proc.poll() is None:
        proc.terminate()
    proc.wait(timeout=10)
    server.server_close()
print(json.dumps(server.result,indent=2))
assert server.result and server.result.get('passed')

assert len(server.result['results'])==4
for item,result in zip(live['samples'],server.result['results']):
    sample=json.loads((Path(item['dir'])/'sample.json').read_bytes(),parse_float=str,parse_int=str)
    assert item['kind']==result['kind']
    for record in result['records']:
        expected=sample['points'][record['index']]
        point=record['point']
        assert point['observedAt']==expected['observedAt'] and point['observedAt'].endswith('+08:00')
        if point['acquisition']['numberText'] is not None:
            assert point['acquisition']['numberText']==expected['value']
