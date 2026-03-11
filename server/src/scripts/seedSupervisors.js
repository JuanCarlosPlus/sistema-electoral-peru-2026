import mongoose from 'mongoose';
import User from '../models/User.js';
import { config } from '../config/env.js';

const SUPERVISORS = [
  { code: '01', name: 'AMAZONAS',       email: 'amazonas@sistema.pe',      password: 'Amaz4$26' },
  { code: '02', name: 'ANCASH',         email: 'ancash@sistema.pe',        password: 'Ancs4$26' },
  { code: '03', name: 'APURIMAC',       email: 'apurimac@sistema.pe',      password: 'Apur4$26' },
  { code: '04', name: 'AREQUIPA',       email: 'arequipa@sistema.pe',      password: 'Areq4$26' },
  { code: '05', name: 'AYACUCHO',       email: 'ayacucho@sistema.pe',      password: 'Ayac4$26' },
  { code: '06', name: 'CAJAMARCA',      email: 'cajamarca@sistema.pe',     password: 'Caja4$26' },
  { code: '07', name: 'CUSCO',          email: 'cusco@sistema.pe',         password: 'Cusc4$26' },
  { code: '08', name: 'HUANCAVELICA',   email: 'huancavelica@sistema.pe',  password: 'Hvel4$26' },
  { code: '09', name: 'HUANUCO',        email: 'huanuco@sistema.pe',       password: 'Hnuc4$26' },
  { code: '10', name: 'ICA',            email: 'ica@sistema.pe',           password: 'Icax4$26' },
  { code: '11', name: 'JUNIN',          email: 'junin@sistema.pe',         password: 'Juni4$26' },
  { code: '12', name: 'LA LIBERTAD',    email: 'lalibertad@sistema.pe',    password: 'Llib4$26' },
  { code: '13', name: 'LAMBAYEQUE',     email: 'lambayeque@sistema.pe',    password: 'Lamb4$26' },
  { code: '14', name: 'LIMA',           email: 'lima@sistema.pe',          password: 'Limx4$26' },
  { code: '15', name: 'LORETO',         email: 'loreto@sistema.pe',        password: 'Lore4$26' },
  { code: '16', name: 'MADRE DE DIOS',  email: 'madrededios@sistema.pe',   password: 'Mdds4$26' },
  { code: '17', name: 'MOQUEGUA',       email: 'moquegua@sistema.pe',      password: 'Moqu4$26' },
  { code: '18', name: 'PASCO',          email: 'pasco@sistema.pe',         password: 'Pasc4$26' },
  { code: '19', name: 'PIURA',          email: 'piura@sistema.pe',         password: 'Piur4$26' },
  { code: '20', name: 'PUNO',           email: 'puno@sistema.pe',          password: 'Puno4$26' },
  { code: '21', name: 'SAN MARTIN',     email: 'sanmartin@sistema.pe',     password: 'Smar4$26' },
  { code: '22', name: 'TACNA',          email: 'tacna@sistema.pe',         password: 'Tacn4$26' },
  { code: '23', name: 'TUMBES',         email: 'tumbes@sistema.pe',        password: 'Tumb4$26' },
  { code: '24', name: 'CALLAO',         email: 'callao@sistema.pe',        password: 'Call4$26' },
  { code: '25', name: 'UCAYALI',        email: 'ucayali@sistema.pe',       password: 'Ucay4$26' },
];

async function seed() {
  await mongoose.connect(config.mongoUri);
  console.log('Connected to MongoDB');

  for (const sup of SUPERVISORS) {
    const existing = await User.findOne({ email: sup.email });
    if (existing) {
      existing.role = 'supervisor';
      existing.departmentCode = sup.code;
      existing.departmentName = sup.name;
      existing.password = sup.password;
      await existing.save();
      console.log(`Updated: ${sup.email} (${sup.name})`);
    } else {
      await User.create({
        email: sup.email,
        password: sup.password,
        nombre: `Supervisor ${sup.name}`,
        role: 'supervisor',
        departmentCode: sup.code,
        departmentName: sup.name,
      });
      console.log(`Created: ${sup.email} (${sup.name})`);
    }
  }

  console.log(`\nDone! ${SUPERVISORS.length} supervisors seeded.`);
  await mongoose.disconnect();
}

seed().catch(err => { console.error(err); process.exit(1); });
