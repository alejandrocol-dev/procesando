# Servidor local sin caché: igual que `python -m http.server`, pero manda
# Cache-Control: no-cache en todo, así el navegador revalida cada archivo y
# un simple F5 alcanza para ver los cambios (los módulos ES no quedan viejos).
# Uso: python servir.py [puerto]   (por defecto 8000)
import sys
from http.server import SimpleHTTPRequestHandler, test


class SinCache(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache')
        super().end_headers()


if __name__ == '__main__':
    test(HandlerClass=SinCache, port=int(sys.argv[1]) if len(sys.argv) > 1 else 8000)
