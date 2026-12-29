"""Local-only UNA simulator bridge. Run inside the lab image."""
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
import os,subprocess,threading,time,mimetypes
from pathlib import Path
from urllib.parse import urlsplit

root=Path('/lab/public')
default_values='80 8420 68 18'
current_values=default_values
tmp=Path('/tmp')
os.chdir(tmp)
os.environ.update(SDL_VIDEODRIVER='dummy',SDL_RENDER_DRIVER='software',SDL_AUDIODRIVER='dummy',UNA_SIM_HOUSING='none',TZ='Europe/Rome')
time.tzset()
lock=threading.Lock()
app=None
active=''
kernel=None
pipes={}
for name in ['system','app']:
    Path(name+'.keys').unlink(missing_ok=True)
    os.mkfifo(name+'.keys')
    pipes[name]=os.open(name+'.keys',os.O_RDWR|os.O_NONBLOCK)

def writefile(name,text):
    Path(name+'.new').write_text(text)
    os.replace(name+'.new',name)

def launch(name,cmd):
    try: os.read(pipes[name],4096)
    except BlockingIOError: pass
    return subprocess.Popen(['stdbuf','-oL',*cmd],env=dict(os.environ,UNA_KEYS='/tmp/'+name+'.keys',UNA_OUT='/tmp/'+name+'.frame'))

def stop(p):
    if p and p.poll() is None:
        p.terminate()
        try:p.wait(1)
        except subprocess.TimeoutExpired:p.kill();p.wait()

def boot():
    global kernel,app,active,current_values
    stop(app); stop(kernel)
    app=None; active=''; current_values=default_values
    for f in ('start','done','values','system.frame','app.frame'):Path(f).unlink(missing_ok=True)
    kernel=launch('system',['/out/una'])

def supervisor():
    global app,active
    while True:
        time.sleep(.035)
        with lock:
            if Path('start').exists():
                name=Path('start').read_text()
                Path('start').unlink()
                stop(app)
                app=None
                if name in ('Running','Cycling','Alarm','Stopwatch','Hiking','Timer','HRMonitor','Treadmill','Workout') and Path('/out/apps',name).is_file():
                    active=name
                    app=launch('app',['/out/apps/'+name,'--fs-root','/tmp/fs-'+name,'--out','/tmp/log-'+name])
                else:
                    active=''
                    writefile('done','1')
            if app and app.poll() is not None:
                app=None; active=''
                writefile('done','1')

class Web(BaseHTTPRequestHandler):
    def log_message(self,*a): pass
    def reply(self,data=b'',kind='text/plain',code=200):
        self.send_response(code)
        self.send_header('Content-Type',kind)
        self.send_header('Content-Length',str(len(data)))
        self.send_header('Cache-Control','no-store')
        self.send_header('X-Content-Type-Options','nosniff')
        self.send_header('X-App',active)
        self.send_header('X-Values',current_values)
        self.end_headers()
        if data:self.wfile.write(data)
    def do_GET(self):
        path=urlsplit(self.path).path
        if path=='/frame':
            p=tmp/'system.frame'
            with lock:
                if kernel.poll() is not None:return self.reply(code=503)
                if not p.exists() or self.headers.get('X-Frame')==str(p.stat().st_mtime_ns):return self.reply(code=204)
                with p.open('rb') as f:
                    data=str(os.fstat(f.fileno()).st_mtime_ns).encode()+b'\n'+f.read()
            return self.reply(data,'application/octet-stream')
        if path=='/three.js': p=Path('/lab/node_modules/three/build/three.module.js')
        elif path=='/three.core.js': p=Path('/lab/node_modules/three/build/three.core.js')
        else:
            p=(root/(path.lstrip('/') or 'index.html')).resolve()
            if root not in p.parents:return self.reply(code=404)
        if not p.is_file():return self.reply(code=404)
        self.reply(p.read_bytes(),mimetypes.guess_type(str(p))[0] or 'application/octet-stream')
    def do_POST(self):
        global current_values
        if self.headers.get('X-UNA')!='41' or self.path!='/input':return self.reply(code=403)
        if self.headers.get('Origin') not in (None,'http://'+self.headers.get('Host','')):return self.reply(code=403)
        length=int(self.headers.get('Content-Length','0'))
        if not 0<length<150:return self.reply(code=400)
        try:val=self.rfile.read(length).decode('ascii')
        except UnicodeDecodeError:return self.reply(code=400)
        with lock:
            if val=='reset':boot()
            elif val=='quit' and app:stop(app)
            elif val.startswith('data '):
                try:
                    values=list(map(int,val.split()[1:]))
                    if len(values)!=4 or not all(a<=v<=b for v,(a,b) in zip(values,[(0,100),(0,30000),(0,240),(-50,70)])):
                        return self.reply(code=400)
                except ValueError:return self.reply(code=400)
                current_values=' '.join(map(str,values))
                writefile('values',current_values)
            elif len(val)<=3 and all(c in '12345678!@#$%^&*' for c in val):
                if app:
                    val=val.translate(str.maketrans('5678%^&*','qwerasdf'))
                os.write(pipes['app' if app else 'system'],val.encode())
            else:return self.reply(code=400)
        self.reply(code=204)

boot()
threading.Thread(target=supervisor,daemon=True).start()
ThreadingHTTPServer(('',8041),Web).serve_forever()
