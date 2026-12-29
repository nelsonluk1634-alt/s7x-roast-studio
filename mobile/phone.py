"""Optional user-started Mac launcher. Serve only the bundled page, never a directory."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from ipaddress import ip_address, ip_network
import subprocess
import secrets
import sys

PRIVATE = [ip_network(s) for s in ('10.0.0.0/8','172.16.0.0/12','192.168.0.0/16')]

def interfaces():
    for name in subprocess.check_output(['/sbin/ifconfig','-l'],text=True).split():
        if not name.startswith('en'):
            continue
        raw = subprocess.run(['/usr/sbin/ipconfig','getifaddr',name],capture_output=True,text=True)
        candidates = raw.stdout.split() if raw.returncode == 0 else []
        if not candidates:
            # macOS can restrict access to the ipconfig service.
            info = subprocess.run(['/sbin/ifconfig', name],capture_output=True,text=True)
            candidates = [parts[1] for parts in map(str.split, info.stdout.splitlines())
                          if len(parts) > 1 and parts[0] == 'inet']
        for candidate in candidates:
            try:
                ip = ip_address(candidate)
            except ValueError:
                continue
            if any(ip in net for net in PRIVATE):
                yield str(ip)

def show_code(url):
    from qrencoder import QRCode, QRErrorCorrectLevel
    qr=QRCode(3, QRErrorCorrectLevel.M)
    qr.addData(url)
    qr.make()
    n=qr.getModuleCount()
    for y in range(-4,n+4):
        row=[]
        for x in range(-4,n+4):
            black=0<=y<n and 0<=x<n and qr.modules[y][x]
            row.append(('\033[40m' if black else '\033[107m')+'  ')
        print(''.join(row)+'\033[0m')

def page_handler(html, route, host):
    class Page(BaseHTTPRequestHandler):
        def log_message(self,*args):
            pass

        def do_GET(self):
            if (self.path != route or self.headers.get('Host') != host or
                    not any(ip_address(self.client_address[0]) in net for net in PRIVATE)):
                self.send_error(404)
                return
            self.send_response(200)
            self.send_header('Content-Type','text/html; charset=utf-8')
            self.send_header('Content-Length',str(len(html)))
            self.send_header('Referrer-Policy','no-referrer')
            self.send_header('Cache-Control','no-store')
            self.send_header('X-Content-Type-Options','nosniff')
            self.send_header('X-Frame-Options','DENY')
            self.end_headers()
            self.wfile.write(html)
    return Page

def main():
    html = Path(__file__).with_name("S7X-Mobile.html").read_bytes()
    choices=list(dict.fromkeys(interfaces()))
    if not choices:
        sys.exit('没有检测到局域网地址。请先把 Mac 和手机连到同一 Wi-Fi。')
    print('S7X  /  烘焙节奏模拟器移动版  2.5.1')
    address=choices[0]
    if len(choices)>1:
        for i,ip in enumerate(choices,1):
            print(i,ip)
        pick=input('请选择与手机同一网络的地址编号，回车默认 1  ') or '1'
        if not pick.isdigit() or not 1<=int(pick)<=len(choices):
            sys.exit('地址编号无效，请重新打开。')
        address=choices[int(pick)-1]
    port=8757
    host=f'{address}:{port}'
    route='/'+secrets.token_urlsafe(9)
    url='http://'+host+route
    try:
        server=ThreadingHTTPServer((address,port),page_handler(html,route,host))
    except OSError as e:
        sys.exit('无法启动，请检查本地网络权限，或先关闭之前的窗口。\n'+str(e))
    with server:
        print('在可信的同一 Wi-Fi 下，用手机相机扫码或在浏览器输入\n'+url)
        print('仅提供模拟器页面，曲线保存在手机浏览器。按 Control + C 停止。')
        try:
            show_code(url)
            server.serve_forever()
        except KeyboardInterrupt:
            print('\n已停止。')
if __name__=='__main__':
    main()
