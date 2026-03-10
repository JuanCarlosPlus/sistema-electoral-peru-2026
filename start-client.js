const path = require('path');

// Resolve client directory from project root
const clientDir = path.resolve(process.cwd(), 'client');

// Change working directory to client BEFORE loading vite
process.chdir(clientDir);

// Inject --port arg so vite picks it up
process.argv = [process.argv[0], process.argv[1], '--port', '5173'];

// Require the CLIENT's vite using absolute path
require(path.join(clientDir, 'node_modules', 'vite', 'bin', 'vite.js'));
