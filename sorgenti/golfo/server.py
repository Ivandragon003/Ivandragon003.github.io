import http.server,base64,os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
class H(http.server.SimpleHTTPRequestHandler):
    def do_POST(s):
        n=os.path.basename(s.path); b=s.rfile.read(int(s.headers['Content-Length'])); open('out/'+n,'wb').write(b); s.send_response(200); s.end_headers()
    def end_headers(s): s.send_header('Cache-Control','no-store'); super().end_headers()
    def log_message(s,*a): pass
http.server.ThreadingHTTPServer(('127.0.0.1',4612),H).serve_forever()
