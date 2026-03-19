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

# Check User model - how password is stored and compared
run("head -50 /var/www/peru-electoral-v2/server/src/models/User.js")

# Check the raw admin user with password hash
run("mongosh --quiet peru_electoral --eval \"db.users.findOne({email:'admin@sistema.pe'})\"")

# Direct password test
run("""cd /var/www/peru-electoral-v2/server && node -e "
import mongoose from 'mongoose';
import { config } from './src/config/env.js';
import User from './src/models/User.js';
await mongoose.connect(config.mongoUri);
const user = await User.findOne({ email: 'admin@sistema.pe' }).select('+password');
console.log('Found user:', !!user);
console.log('Has password:', !!user?.password);
console.log('Password hash starts with:', user?.password?.substring(0, 10));
if (user) {
  const match = await user.comparePassword('admin2026');
  console.log('Password matches:', match);
}
await mongoose.disconnect();
" 2>&1""")

client.close()
print('Done!')
