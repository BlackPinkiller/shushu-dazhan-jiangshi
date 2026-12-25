# 开发时用的小服务器：python tools/serve.py [端口]
import http.server, os, sys
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
class H(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript'}
    def end_headers(self): self.send_header('Cache-Control', 'no-store'); super().end_headers()
    def do_POST(self): # 开发页把画面存下来：POST /shot/名字.png → tools/.shots/
        n = os.path.basename(self.path); os.makedirs('tools/.shots', exist_ok=True); open('tools/.shots/' + n, 'wb').write(self.rfile.read(int(self.headers['Content-Length']))); self.send_response(200); self.end_headers()
    def log_message(self, *a): pass
http.server.ThreadingHTTPServer.request_queue_size = 64      # 一次要几十个文件，默认只排得下 5 个
http.server.ThreadingHTTPServer(('127.0.0.1', int(sys.argv[1]) if len(sys.argv) > 1 else 8985), H).serve_forever()
