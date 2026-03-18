import express from 'express';
import cors from 'cors';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { config } from './config/env.js';
import { connectDB } from './config/db.js';

// Route imports
import authRoutes from './routes/auth.js';
import personeroRoutes from './routes/personeros.js';
import mesaRoutes from './routes/mesas.js';
import localRoutes from './routes/locales.js';
import coverageRoutes from './routes/coverage.js';
import assignmentRoutes from './routes/assignments.js';
import directivoRoutes from './routes/directivos.js';
import cargoRoutes from './routes/cargos.js';
import invitacionRoutes from './routes/invitaciones.js';
import parametroRoutes from './routes/parametros.js';

// Middleware
import { errorHandler } from './middleware/errorHandler.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const app = express();

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// CORS
app.use(
  cors({
    origin: config.nodeEnv === 'production'
      ? true
      : ['http://localhost:5173', 'http://localhost:3000'],
    credentials: true,
  })
);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API Routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/personeros', personeroRoutes);
app.use('/api/v1/mesas', mesaRoutes);
app.use('/api/v1/locales', localRoutes);
app.use('/api/v1/coverage', coverageRoutes);
app.use('/api/v1/assignments', assignmentRoutes);
app.use('/api/v1/directivos', directivoRoutes);
app.use('/api/v1/cargos', cargoRoutes);
app.use('/api/v1/invitaciones', invitacionRoutes);
app.use('/api/v1/parametros', parametroRoutes);

// Serve static files in production
if (config.nodeEnv === 'production') {
  const clientDist = resolve(__dirname, '..', '..', 'client', 'dist');
  app.use(express.static(clientDist));

  // SPA fallback - all non-API routes serve index.html
  app.get('*', (req, res) => {
    if (!req.path.startsWith('/api')) {
      res.sendFile(resolve(clientDist, 'index.html'));
    }
  });
}

// 404 handler
app.use('/api/*', (req, res) => {
  res.status(404).json({ error: `Route ${req.originalUrl} not found` });
});

// Global error handler
app.use(errorHandler);

// Start server
const PORT = config.port || 5000;

async function start() {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT} in ${config.nodeEnv} mode`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

export default app;
