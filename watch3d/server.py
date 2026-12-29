"""One local session per firmware. X-Profile selects it independently per tab."""
import mimetypes
import os
import re
import select
import subprocess
import threading
import time
import tty
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path('/lab/public')
APPS = {'Running','Cycling','Alarm','Stopwatch','Hiking','Timer','HRMonitor','Treadmill','Workout'}
DEFAULT = (80, 8420, 68, 18)
os.environ.update(SDL_VIDEODRIVER='dummy', SDL_RENDER_DRIVER='software',
                  SDL_AUDIODRIVER='dummy', UNA_SIM_HOUSING='none', TZ='Europe/Rome')
time.tzset()


def stop(proc):
    if proc and proc.poll() is None:
        proc.terminate()
        try:
            proc.wait(1)
        except subprocess.TimeoutExpired:
            proc.kill()
            proc.wait()


class Session:
    def __init__(self, name):
        self.dir = Path('/tmp') / name
        self.dir.mkdir(exist_ok=True)
        self.name = name
        self.lock = threading.RLock()
        self.process = None
        self.active = ''
        self.values = DEFAULT

    def write(self, name, text):
        temp = self.dir / (name+'.new')
        temp.write_text(text)
        temp.replace(self.dir/name)

    def start(self):
        if self.process is None:
            self.boot()

    def frame(self, stamp):
        self.start()
        if self.process.poll() is not None:
            return 503, b''
        path = self.dir/'system.frame'
        if not path.exists() or stamp == str(path.stat().st_mtime_ns):
            return 204, b''
        with path.open('rb') as f:
            return 200, str(os.fstat(f.fileno()).st_mtime_ns).encode()+b'\n'+f.read()

    def handle(self, val):
        if val == 'reset':
            self.boot()
            return
        self.start()
        if val.startswith('data '):
            values = tuple(map(int,val.split()[1:]))
            last = (0,359) if self.name == 'zephyr' else (-50,70)
            bounds = [(0,100),(0,30000),(0,240),last]
            if len(values)!=4 or not all(a<=v<=b for v,(a,b) in zip(values,bounds)):
                raise ValueError()
            self.data(values)
            self.values = values
        elif val == 'quit' and self.active:
            stop(self.app)
        elif 1 <= len(val) <= 3 and all(c in '12345678!@#$%^&*' for c in val):
            self.keys(val)
        else:
            raise ValueError()


class Una(Session):
    def __init__(self, name):
        super().__init__(name)
        self.app = None
        self.pipes = {}
        for role in ('system','app'):
            path = self.dir/(role+'.keys')
            path.unlink(missing_ok=True)
            os.mkfifo(path)
            self.pipes[role] = os.open(path, os.O_RDWR | os.O_NONBLOCK)

    def launch(self, role, cmd):
        try:
            os.read(self.pipes[role],4096)
        except BlockingIOError:
            pass
        env = dict(os.environ, UNA_KEYS=str(self.dir/(role+'.keys')),
                   UNA_OUT=str(self.dir/(role+'.frame')))
        return subprocess.Popen(['stdbuf','-oL',*cmd], cwd=self.dir, env=env)

    def boot(self):
        stop(self.app)
        stop(self.process)
        self.app, self.active, self.values = None, '', DEFAULT
        for f in ('start','done','values','system.frame','app.frame'):
            (self.dir/f).unlink(missing_ok=True)
        self.process = self.launch('system',['/out/stock' if self.name=='stock' else '/out/una'])

    def data(self, values):
        self.write('values',' '.join(map(str,values)))

    def keys(self, keys):
        if self.app:
            keys = keys.translate(str.maketrans('5678%^&*','qwerasdf'))
        os.write(self.pipes['app' if self.app else 'system'],keys.encode())

    def tick(self):
        request = self.dir/'start'
        if request.exists():
            name = request.read_text()
            request.unlink()
            stop(self.app)
            self.app, self.active = None, ''
            if name in APPS and Path('/out/apps',name).is_file():
                self.app = self.launch('app',['/out/apps/'+name,'--fs-root',str(self.dir/('fs-'+name)),
                                                '--out',str(self.dir/('log-'+name))])
                self.active = name
            else:
                self.write('done','1')
        if self.app and self.app.poll() is not None:
            self.app, self.active = None, ''
            self.write('done','1')


class Zephyr(Session):
    # Hardware positions L1,L2,R1,R2 map to SW1,SW3,SW2,SW4.
    codes = (2,4,3,5)
    port = None

    def boot(self):
        stop(self.process)
        if self.port is not None:
            os.close(self.port)
            self.port = None
        self.values = (0,0,0,0)
        (self.dir/'system.frame').unlink(missing_ok=True)
        (self.dir/'user').mkdir(exist_ok=True)
        log = self.dir/'sim.log'
        with log.open('wb') as out:
            self.process = subprocess.Popen(
                ['stdbuf','-oL','/out/zephyr','-flash=flash.bin','-volume='+str(self.dir/'user')+':/USER'],
                cwd=self.dir, stdin=subprocess.DEVNULL, stdout=out, stderr=subprocess.STDOUT)
        for _ in range(150):
            match = re.search(rb'connected to pseudotty: (/dev/pts/\d+)',log.read_bytes())
            if match or self.process.poll() is not None:
                break
            time.sleep(.025)
        if not match:
            print(log.read_text(errors='replace')[-1000:],flush=True)
            stop(self.process)
            raise OSError('Zephyr console unavailable')
        self.port = os.open(match[1], os.O_RDWR|os.O_NOCTTY|os.O_NONBLOCK)
        tty.setraw(self.port)
        time.sleep(.35)
        self.command('clock set %d %d' % (time.time(),time.localtime().tm_gmtoff//60))
        self.data((80,8420,68,90))
        self.values = (80,8420,68,90)

    def tick(self):
        if self.port is not None and self.process.poll() is None:
            while select.select([self.port],[],[],0)[0]:
                if not os.read(self.port,65536):
                    break

    def command(self, text):
        # Only internal templates with bounded integer parameters reach the PTY.
        if self.port is None:
            raise OSError('Zephyr not ready')
        os.write(self.port,(text+'\n').encode())
        time.sleep(.025)

    def data(self, values):
        for i, template in enumerate(('sim battery %d 0','sim steps %d','sim hr %d','sim compass %d')):
            if values[i]!=self.values[i]:
                self.command(template % (values[i]-self.values[i] if i==1 else values[i]))

    def keys(self, keys):
        for key in keys:
            if key in '1234':
                code = self.codes[int(key)-1]
                self.command('input report 1 %d 1' % code)
                time.sleep(.055)
                self.command('input report 1 %d 0' % code)
            elif key in '5678%^&*':
                pos = '5678%^&*'.index(key)
                self.command('input report 1 %d %d' % (self.codes[pos%4],int(pos<4)))
            else:
                raise ValueError()


sessions = {'custom':Una('custom'), 'stock':Una('stock'), 'zephyr':Zephyr('zephyr')}


def supervisor():
    while True:
        time.sleep(.035)
        for session in sessions.values():
            if session.process is not None and session.lock.acquire(blocking=False):
                try:
                    session.tick()
                except OSError as exc:
                    print(session.name,exc,flush=True)
                finally:
                    session.lock.release()


class Web(BaseHTTPRequestHandler):
    def log_message(self,*a):
        pass

    def reply(self, data=b'', kind='text/plain', code=200, session=None):
        self.send_response(code)
        self.send_header('Content-Type',kind)
        self.send_header('Content-Length',str(len(data)))
        self.send_header('Cache-Control','no-store')
        self.send_header('X-Content-Type-Options','nosniff')
        if session:
            self.send_header('X-Profile',session.name)
            self.send_header('X-App',session.active)
            self.send_header('X-Values',' '.join(map(str,session.values)))
        self.end_headers()
        if data:
            self.wfile.write(data)

    def do_GET(self):
        path = urlsplit(self.path).path
        if path=='/frame':
            session = sessions.get(self.headers.get('X-Profile','custom'))
            if not session:
                return self.reply(code=400)
            try:
                with session.lock:
                    code,data = session.frame(self.headers.get('X-Frame'))
            except OSError:
                return self.reply(code=503)
            return self.reply(data,'application/octet-stream',code,session)
        if path=='/three.js':
            p=Path('/lab/node_modules/three/build/three.module.js')
        elif path=='/three.core.js':
            p=Path('/lab/node_modules/three/build/three.core.js')
        else:
            p=(ROOT/(path.lstrip('/') or 'index.html')).resolve()
            if ROOT not in p.parents:
                return self.reply(code=404)
        if not p.is_file():
            return self.reply(code=404)
        self.reply(p.read_bytes(),mimetypes.guess_type(str(p))[0] or 'application/octet-stream')

    def do_POST(self):
        if self.headers.get('X-UNA')!='41' or self.path!='/input':
            return self.reply(code=403)
        if self.headers.get('Origin') not in (None,'http://'+self.headers.get('Host','')):
            return self.reply(code=403)
        session = sessions.get(self.headers.get('X-Profile','custom'))
        try:
            length = int(self.headers.get('Content-Length','0'))
            if not session or not 0<length<150:
                return self.reply(code=400)
            val = self.rfile.read(length).decode('ascii')
            with session.lock:
                session.handle(val)
        except ValueError:
            return self.reply(code=400)
        except OSError:
            return self.reply(code=503)
        self.reply(code=204)


threading.Thread(target=supervisor,daemon=True).start()
ThreadingHTTPServer(('',8041),Web).serve_forever()
