# -*- coding: utf-8 -*-
import paramiko, sys, io
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')

client = paramiko.SSHClient()
client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
client.connect('192.64.87.241', username='root', password='ECry4TlR71mqo', timeout=15)

def run(cmd, timeout=30):
    print(f'>>> {cmd[:150]}')
    stdin, stdout, stderr = client.exec_command(cmd, timeout=timeout)
    out = stdout.read().decode('utf-8', errors='replace').strip()
    err = stderr.read().decode('utf-8', errors='replace').strip()
    if out: print(out)
    if err: print(f'ERR: {err[-300:]}')
    print()
    return out

# Check auth controller fully
run("cat /var/www/peru-electoral-v2/server/src/controllers/authController.js")

# Check auth route
run("cat /var/www/peru-electoral-v2/server/src/routes/auth.js")

# Check PM2 logs
run("pm2 logs peru-electoral-v2 --lines 10 --nostream 2>&1")

client.close()
print('Done!')
