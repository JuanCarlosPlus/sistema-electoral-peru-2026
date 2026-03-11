import dotenv from 'dotenv';
import { resolve } from 'path';

dotenv.config({ path: resolve(import.meta.dirname, '..', '..', '..', '.env') });

export const config = {
  mongoUri: process.env.MONGO_URI || 'mongodb://localhost:27017/elecciones2026',
  jwtSecret: process.env.JWT_SECRET || 'default-secret',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  port: parseInt(process.env.PORT || '5000'),
  nodeEnv: process.env.NODE_ENV || 'development',
  factilizaToken: process.env.FACTILIZA_TOKEN || '',
};
