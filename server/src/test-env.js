import { resolve } from 'path';
import { existsSync } from 'fs';

console.log('import.meta.dirname:', import.meta.dirname);
const envPath = resolve(import.meta.dirname, '..', '..', '.env');
console.log('envPath (2 levels up):', envPath);
console.log('exists:', existsSync(envPath));

const envPath3 = resolve(import.meta.dirname, '..', '..', '..', '.env');
console.log('envPath (3 levels up):', envPath3);
console.log('exists:', existsSync(envPath3));

process.exit(0);
