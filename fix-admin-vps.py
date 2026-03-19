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

# Check existing users
run("mongosh --quiet peru_electoral --eval \"db.users.find({}, {email:1, role:1, name:1}).toArray()\"")

# Re-run seedAdmin on v2
run("cd /var/www/peru-electoral-v2/server && node src/scripts/seedAdmin.js 2>&1")

# Verify
run("mongosh --quiet peru_electoral --eval \"db.users.find({email:'admin@sistema.pe'}, {email:1, role:1}).toArray()\"")

# Test login via curl
run("curl -s -X POST http://127.0.0.1:5001/api/v1/auth/login -H 'Content-Type: application/json' -d '{\"email\":\"admin@sistema.pe\",\"password\":\"admin2026\"}'")

client.close()
print('Done!')
