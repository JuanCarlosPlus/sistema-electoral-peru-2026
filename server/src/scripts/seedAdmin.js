import mongoose from 'mongoose';
import { config } from '../config/env.js';
import User from '../models/User.js';

async function run() {
  console.log('Conectando a MongoDB...');
  await mongoose.connect(config.mongoUri);

  const existing = await User.findOne({ email: 'admin@sistema.pe' });
  if (existing) {
    console.log('Admin ya existe, omitiendo...');
    await mongoose.disconnect();
    return;
  }

  const admin = await User.create({
    email: 'admin@sistema.pe',
    password: 'admin2026',
    nombre: 'Administrador',
    role: 'admin',
  });

  console.log(`✅ Admin creado: ${admin.email} (password: admin2026)`);
  console.log('⚠️  Cambia la contraseña en producción!');

  await mongoose.disconnect();
}

run().catch(err => {
  console.error('Error:', err);
  process.exit(1);
});
