"""Copiar junto de servidor_https.py. A origem é fixa e local."""
import io
from http.client import HTTPConnection, HTTPException

def catalogo_http(handler):
    if handler.path=='/api/v1/cliente.js':
        from pathlib import Path
        body=Path(__file__).with_name('cliente.js').read_bytes()
        status,mime=200,'text/javascript; charset=utf-8'
    else:
        conn=HTTPConnection('127.0.0.1',8773,timeout=15)
        try:
            conn.request('GET',handler.path)
            response=conn.getresponse()
            status=response.status
            body=response.read()
        except (OSError,HTTPException):
            status,body=503,b'{"erro":"API indisponivel"}'
        finally:
            conn.close()
        mime='application/json; charset=utf-8'
    handler.send_response(status)
    handler.send_header('Content-Type',mime)
    handler.send_header('Cache-Control','no-store')
    handler.send_header('Content-Length',str(len(body)))
    handler.end_headers()
    return io.BytesIO(body)
