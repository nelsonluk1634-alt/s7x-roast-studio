import contextlib, io, sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[2]/"mobile"))
from phone import page_handler,show_code
host='192.168.100.201:8757'
path='/ABCDEF123456'
html=Path("../mobile/S7X-Mobile.html").read_bytes()
handler=page_handler(html,path,host)
class Mock:
    def __init__(self,p,h):
        self.data=f'GET {p} HTTP/1.1\r\nHost: {h}\r\n\r\n'.encode()
        self.out=b''
    def makefile(self,*args):
        return io.BytesIO(self.data)
    def sendall(self,buf):
        self.out+=buf
def get(p,h=host,ip='192.168.100.156'):
    m=Mock(p,h)
    handler(m,(ip,9999),None)
    return m.out
status,body=get(path).split(b'\r\n\r\n',1)
assert b'200 OK' in status and body==html
for resp in [get('/'),get('/phone.py'),get('/../'),get(path,'other'),get(path,ip='203.0.113.13')]:
    assert b'404' in resp and html not in resp
qr=io.StringIO()
with contextlib.redirect_stdout(qr):
    show_code('http://'+host+path)
rows=qr.getvalue().splitlines()
assert len(rows)==37 and all(row.count('  ')==37 for row in rows)
assert rows[4].count('\033[40m')>=14 and not rows[0].count('\033[40m')
print("PASS: offline QR, private page response, directory and incorrect link rejection (simulated HTTP)")
