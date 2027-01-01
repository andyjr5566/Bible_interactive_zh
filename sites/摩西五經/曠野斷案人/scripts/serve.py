# python scripts/serve.py <資料夾> [埠]：檢查用的本機伺服器。
# python -m http.server 同時只收五個連線，好幾個瀏覽器一起打開會被拒絕、畫面空白，看起來像遊戲壞掉。
import functools, http.server, sys

class Server(http.server.ThreadingHTTPServer):
    request_queue_size = 256
    def handle_error(self, *args): pass  # 瀏覽器換頁時中斷下載，不是錯誤

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args): pass

Server(('127.0.0.1', int(sys.argv[2]) if len(sys.argv) > 2 else 4311),
       functools.partial(Quiet, directory=sys.argv[1])).serve_forever()
