#!/usr/bin/env python3
"""Servidor HTTPS temporário para testar a assistente na rede local."""
import http.server
from ponte import catalogo_http
import io
import ipaddress
import os
from pathlib import Path
import plistlib
import re
import shutil
import ssl
import subprocess
import tempfile
from urllib.parse import parse_qs, urlsplit

PROJECT = Path(__file__).resolve().parent
PORT = int(os.environ.get("ERVA_DOCE_HTTPS_PORT", "8443"))
OPENSSL = shutil.which('openssl')
if not OPENSSL:
    raise SystemExit('OpenSSL não encontrado.')


def command(*args):
    return subprocess.check_output(args, text=True).strip()


def local_address():
    for interface in ('en0', 'en1'):
        try:
            output = command('ifconfig', interface)
            match = re.search(r'\binet (\d+\.\d+\.\d+\.\d+)\b', output)
            if match and 'status: active' in output:
                return str(ipaddress.IPv4Address(match[1]))
        except (OSError, subprocess.CalledProcessError):
            pass
    raise SystemExit('Conecte o Mac à rede Wi-Fi antes de iniciar.')


ip = local_address()
host = command('scutil', '--get', 'LocalHostName') + '.local'
public_cert = PROJECT / 'Certificado_Erva_Doce_Teste.cer'
# Diretório privado fora da raiz HTTP. A chave da CA só existe durante a emissão.
private_dir = Path(tempfile.gettempdir()) / f'erva-doce-tls-{os.getuid()}'
private_dir.mkdir(mode=0o700, exist_ok=True)
if private_dir.is_symlink() or private_dir.stat().st_uid != os.getuid():
    raise SystemExit('Diretório de certificados inseguro.')
private_dir.chmod(0o700)
os.umask(0o077)
ca = private_dir / 'ca.pem'
server_cert = private_dir / 'server.pem'
server_key = private_dir / 'server.key'
identity = private_dir / 'identity.txt'
expected = f'{ip}\n{host}\n'
valid = all(p.is_file() for p in (ca, server_cert, server_key, identity)) and identity.read_text() == expected
if valid:
    valid = subprocess.run([OPENSSL, 'x509', '-checkend', '86400', '-noout', '-in', str(server_cert)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL).returncode == 0
if not valid:
    with tempfile.TemporaryDirectory(dir=private_dir) as temporary:
        tmp = Path(temporary)
        ca_key = tmp / 'ca.key'
        csr = tmp / 'server.csr'
        ca_config = tmp / 'ca.cnf'
        ca_config.write_text('[req]\ndistinguished_name=dn\nx509_extensions=ca\nprompt=no\n[dn]\nCN=Erva Doce - Teste Local\n[ca]\nbasicConstraints=critical,CA:TRUE,pathlen:0\nkeyUsage=critical,keyCertSign,cRLSign\nsubjectKeyIdentifier=hash\n')
        ext = tmp / 'server.cnf'
        ext.write_text(f'basicConstraints=critical,CA:FALSE\nkeyUsage=critical,digitalSignature,keyEncipherment\nextendedKeyUsage=serverAuth\nsubjectAltName=IP:{ip},DNS:{host},DNS:localhost,IP:127.0.0.1\n')
        subprocess.run([OPENSSL,'req','-x509','-newkey','rsa:2048','-nodes','-sha256','-days','30','-config',str(ca_config),'-keyout',str(ca_key),'-out',str(ca)],check=True,capture_output=True)
        subprocess.run([OPENSSL,'req','-new','-newkey','rsa:2048','-nodes','-sha256','-subj',f'/CN={host}','-keyout',str(server_key),'-out',str(csr)],check=True,capture_output=True)
        subprocess.run([OPENSSL,'x509','-req','-in',str(csr),'-CA',str(ca),'-CAkey',str(ca_key),'-CAcreateserial','-CAserial',str(tmp/'serial'),'-out',str(server_cert),'-days','29','-sha256','-extfile',str(ext)],check=True,capture_output=True)
    identity.write_text(expected)
    print('Novo certificado de teste criado. Instale o certificado público no iPad.',flush=True)
# Somente o certificado público é colocado na pasta do projeto (para AirDrop).
subprocess.run([OPENSSL,'x509','-in',str(ca),'-outform','DER','-out',str(public_cert)],check=True)
public_cert.chmod(0o644)
# Manter o perfil de teste existente em sincronia quando a rede muda.
profile_path = PROJECT / 'Certificado_HTTPS_Erva_Doce.mobileconfig'
if profile_path.is_file():
    profile = plistlib.loads(profile_path.read_bytes())
    certificate = public_cert.read_bytes()
    for entry in profile.get('PayloadContent', []):
        if (entry.get('PayloadType') == 'com.apple.security.root'
                and entry.get('PayloadCertificateFileName') == public_cert.name
                and entry.get('PayloadContent') != certificate):
            entry['PayloadContent'] = certificate
            profile_path.write_bytes(plistlib.dumps(profile, sort_keys=False))
            break


class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        '.webmanifest': 'application/manifest+json',
        '.mp3': 'audio/mpeg',
        '.ico': 'image/x-icon',
        '.mobileconfig': 'application/x-apple-aspen-config',
    }
    public_paths = {
        '/Assistente_Erva_Doce.html',
        '/localizacoes.json',
        '/favicon.ico',
        '/assets/brand-logo.png',
        '/assets/retrato-1.png',
        '/assets/retrato-2.png',
        '/assets/assistente-mascot.png',
        '/plim-plim/personagem.js',
        '/plim-plim/personagem-3d.png',
        '/plim-plim/icone-3d.png',
        '/plim-plim/gestos.png',
        '/plim-plim/repouso.png',
        '/plim-plim/icone.png',
        '/plim-plim/manifest.webmanifest',
        '/plim-plim/audios/boas-vindas.mp3',
        '/plim-plim/audios/vamos-la.mp3',
        '/plim-plim/audios/menu.mp3',
        '/plim-plim/audios/busca.mp3',
        '/plim-plim/audios/resultado-unico.mp3',
        '/plim-plim/audios/resultados.mp3',
        '/plim-plim/audios/sem-resultados.mp3',
        '/plim-plim/audios/detalhe-produto.mp3',
        '/plim-plim/audios/orientacao-suplementos.mp3',
        '/favicon.png',
        '/apple-touch-icon.png',
        '/manifest.webmanifest',
        '/Atalho_Erva_Doce.mobileconfig',
        '/Certificado_HTTPS_Erva_Doce.mobileconfig',
        '/assistente-192.png',
        '/assistente-512.png',
    }

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(PROJECT), **kwargs)

    def log_request(self, code='-', size='-'):
        # Não registrar termos de busca nem parâmetros de URL.
        self.log_message("%s %s", self.command, code)

    def send_head(self):
        url = urlsplit(self.path)
        path = url.path
        if path.startswith('/api/v1/'):
            return catalogo_http(self)
        query = parse_qs(url.query, keep_blank_values=True)
        if (path in ('/', '/Assistente_Erva_Doce.html')
                and query.get('home') == ['mascote'] and 'gestao' not in query):
            # Preserva as tags que o código compartilhado consulta, sem os três PNGs humanos.
            html = (PROJECT / 'Assistente_Erva_Doce.html').read_bytes()
            compact, count = re.subn(
                rb'(<img (?:hidden )?(?:alt=""|class="mascot")) src="\./assets/(?:retrato-[12]|assistente-mascot)\.png"',
                rb'\1', html)
            if count == 3 and (PROJECT / 'plim-plim/personagem.js').is_file():
                self.send_response(200)
                self.send_header('Content-Type', 'text/html; charset=utf-8')
                self.send_header('Content-Length', str(len(compact)))
                self.end_headers()
                return io.BytesIO(compact)
        if path == '/':
            self.path = '/Assistente_Erva_Doce.html'
        elif path not in self.public_paths:
            self.send_error(404)
            return None
        if path.startswith('/plim-plim/audios/'):
            return self.send_audio(path)
        return super().send_head()

    def send_audio(self, path):
        try:
            audio = (PROJECT / path.lstrip('/')).read_bytes()
        except OSError:
            self.send_error(404)
            return None
        total = len(audio)
        first, last = 0, total - 1
        range_header = self.headers.get('Range')
        match = re.fullmatch(r'bytes=(\d{0,12})-(\d{0,12})', range_header or '')
        if match and (match[1] or match[2]):
            if match[1]:
                first = int(match[1])
                if match[2]:
                    last = min(last, int(match[2]))
            else:
                first = max(0, total - int(match[2]))
            if first > last:
                self.send_response(416)
                self.send_header('Content-Range', f'bytes */{total}')
                self.send_header('Content-Length', '0')
                self.end_headers()
                return None
            self.send_response(206)
            self.send_header('Content-Range', f'bytes {first}-{last}/{total}')
        else:
            self.send_response(200)
        self.send_header('Content-Type', 'audio/mpeg')
        self.send_header('Accept-Ranges', 'bytes')
        self.send_header('Content-Length', str(last - first + 1))
        self.end_headers()
        return io.BytesIO(audio[first:last + 1])

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()


server = http.server.ThreadingHTTPServer(('0.0.0.0', PORT), Handler)
context = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
context.minimum_version = ssl.TLSVersion.TLSv1_2
context.load_cert_chain(server_cert, server_key)
server.socket = context.wrap_socket(server.socket, server_side=True)
print(f'HTTPS: https://{ip}:{PORT}/', flush=True)
print(f'Alternativa: https://{host}:{PORT}/', flush=True)
print(f'Certificado público: {public_cert}', flush=True)
try:
    server.serve_forever()
except KeyboardInterrupt:
    pass
finally:
    server.server_close()
