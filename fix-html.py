# -*- coding: utf-8 -*-
import paramiko
import sys
import io
import time
import os

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')

HOST = '192.64.87.241'
USER = 'root'
PASS = 'ECry4TlR71mqo'
BASE = os.path.join('C:\\Users\\Acer2025\\Tema pol\u00ectico\\peru-mapa')

client = paramiko.SSHClient()
client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
client.connect(HOST, username=USER, password=PASS, timeout=15)
sftp = client.open_sftp()

files = [
    (os.path.join(BASE, 'client', 'dist', 'index.html'), '/var/www/peru-electoral-v2/client/dist/index.html'),
    (os.path.join(BASE, 'client', 'index.html'), '/var/www/peru-electoral-v2/client/index.html'),
]

for local, remote in files:
    if os.path.exists(local):
        sftp.put(local, remote)
        print(f'Uploaded {os.path.basename(local)} -> {remote}')
    else:
        print(f'NOT FOUND: {local}')

sftp.close()

time.sleep(1)

def run(cmd):
    stdin, stdout, stderr = client.exec_command(cmd, timeout=30)
    out = stdout.read().decode('utf-8', errors='replace').strip()
    print(f'>>> {cmd}')
    if out: print(out)
    print()

run('ls -la /var/www/peru-electoral-v2/client/dist/index.html')
run('curl -s -o /dev/null -w "HTTP %{http_code}" http://127.0.0.1/')
run('curl -s -o /dev/null -w "HTTP %{http_code}" http://127.0.0.1/login')
run('curl -s http://127.0.0.1/api/health')

client.close()
print('DONE!')
