const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const MONGO_URI = 'mongodb://localhost:27017/elecciones2026';
const CSV_DIR = '/tmp/mongo-data';

function parseCSVLine(line) {
  const result = [];
  let current = '';
  let inQuotes = false;
  let i = 0;
  while (i < line.length) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (i + 1 < line.length && line[i + 1] === '"') { current += '"'; i += 2; }
        else { inQuotes = false; i++; }
      } else { current += ch; i++; }
    } else {
      if (ch === '"') { inQuotes = true; i++; }
      else if (ch === ',') { result.push(current.trim()); current = ''; i++; }
      else { current += ch; i++; }
    }
  }
  result.push(current.trim());
  return result;
}

function parseCSV(content) {
  const lines = content.split('\n').filter(l => l.trim());
  if (lines.length === 0) return [];
  const headers = parseCSVLine(lines[0]);
  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    const values = parseCSVLine(lines[i]);
    if (values.length === 0) continue;
    const obj = {};
    headers.forEach((h, idx) => { obj[h] = values[idx] !== undefined ? values[idx] : ''; });
    rows.push(obj);
  }
  return rows;
}

async function main() {
  console.log('Starting import...');
  const conn = await mongoose.connect(MONGO_URI);
  const db = conn.connection.db;

  // 1. Usuarios
  const usuariosCSV = fs.readFileSync(path.join(CSV_DIR, 'usuarios.csv'), 'utf-8');
  const usuariosRows = parseCSV(usuariosCSV);
  console.log('Usuarios rows:', usuariosRows.length);
  try { await db.collection('usuarios').drop(); } catch(e) {}
  const adminHash = await bcrypt.hash('Test2026!', 12);
  const gestionHash = await bcrypt.hash('Test2026!', 12);
  const userDocs = usuariosRows.map(row => {
    let roles = [];
    if (row.roles) {
      roles = row.roles.replace(/[\[\]]/g, '').trim().split(',').map(r => r.replace(/"/g, '').trim()).filter(Boolean);
    }
    return {
      username: row.username || '',
      password: (row.username === 'administrador' || row.username === 'gestion') ? adminHash : (row.password || ''),
      roles,
      jurisdiccion: row.jurisdiccion || '',
      jurisdiccionDistrito: row.jurisdiccionDistrito || '',
      nombre: row.username || '',
      active: true,
    };
  });
  if (userDocs.length > 0) {
    await db.collection('usuarios').insertMany(userDocs);
    console.log('Inserted', userDocs.length, 'usuarios');
  }
  await db.collection('usuarios').createIndex({ username: 1 }, { unique: true, sparse: true });

  // 2. Personeros
  const persCSV = fs.readFileSync(path.join(CSV_DIR, 'personeros.csv'), 'utf-8');
  const persRows = parseCSV(persCSV);
  console.log('Personeros rows:', persRows.length);
  try { await db.collection('personeros').drop(); } catch(e) {}
  const persDocs = persRows.map(row => ({
    dni: row.dni || '', nombres: row.nombres || '', apellidoPaterno: row.apellidoPaterno || '',
    apellidoMaterno: row.apellidoMaterno || '', telefono: row.telefono || '', correo: row.correo || '',
    descripcionExperiencia: row.descripcionExperiencia || '', experienciaPrevia: row.experienciaPrevia || '',
    afiliado: row.afiliado || '', grupoVotacion: row.grupoVotacion || '',
    nivel1: row.nivel1 || '', nivel2: row.nivel2 || '', nivel3: row.nivel3 || '',
    referente: row.referente || '', tipoUbicacion: row.tipoUbicacion || 'Nacional',
    _class: row._class || '',
    assignmentStatus: 'pendiente', tipoPersonero: 'personero_mesa',
    assignedLocalId: null, assignedMesas: [], source: 'import', active: true,
  }));
  for (let i = 0; i < persDocs.length; i += 500) {
    await db.collection('personeros').insertMany(persDocs.slice(i, i + 500));
  }
  console.log('Inserted', persDocs.length, 'personeros');
  await db.collection('personeros').createIndex({ dni: 1 }, { unique: true });
  await db.collection('personeros').createIndex({ grupoVotacion: 1 });
  await db.collection('personeros').createIndex({ nivel1: 1, nivel2: 1, nivel3: 1 });

  // 3. Mesas
  const mesasCSV = fs.readFileSync(path.join(CSV_DIR, 'mesas.csv'), 'utf-8');
  const mesasRows = parseCSV(mesasCSV);
  console.log('Mesas rows:', mesasRows.length);
  try { await db.collection('mesas').drop(); } catch(e) {}
  const mesaDocs = mesasRows.map(row => ({
    DEPARTAMETO: row.DEPARTAMETO || '', PROVINCIA: row.PROVINCIA || '', DISTRITO: row.DISTRITO || '',
    UBIGEO: row.UBIGEO || '', MESA: row.MESA || '',
    'ID LOCAL': row['ID LOCAL'] || '', 'NOMBRE LOCAL': row['NOMBRE LOCAL'] || '',
    DIRECCION: row.DIRECCION || '', ELECTORES: row.ELECTORES || '0',
    tipoUbicacion: row.tipoUbicacion || 'Nacional',
    status: 0, personeroId: null, assignedAt: null, confirmedAt: null,
  }));
  for (let i = 0; i < mesaDocs.length; i += 5000) {
    await db.collection('mesas').insertMany(mesaDocs.slice(i, i + 5000));
    console.log('  Mesas:', Math.min(i + 5000, mesaDocs.length), '/', mesaDocs.length);
  }
  console.log('Inserted', mesaDocs.length, 'mesas');
  await db.collection('mesas').createIndex({ MESA: 1 }, { unique: true });
  await db.collection('mesas').createIndex({ UBIGEO: 1, status: 1 });
  await db.collection('mesas').createIndex({ DEPARTAMETO: 1, status: 1 });
  await db.collection('mesas').createIndex({ UBIGEO: 1, 'ID LOCAL': 1 });

  // 4. Ubicaciones
  const ubiCSV = fs.readFileSync(path.join(CSV_DIR, 'ubicaciones.csv'), 'utf-8');
  const ubiRows = parseCSV(ubiCSV);
  console.log('Ubicaciones rows:', ubiRows.length);
  try { await db.collection('ubicaciones').drop(); } catch(e) {}
  const ubiDocs = ubiRows.map(row => ({
    nivel1: row.nivel1 || '', nivel2: row.nivel2 || '', nivel3: row.nivel3 || '',
    tipoUbicacion: row.tipoUbicacion || '', _class: row._class || '',
  }));
  for (let i = 0; i < ubiDocs.length; i += 1000) {
    await db.collection('ubicaciones').insertMany(ubiDocs.slice(i, i + 1000));
  }
  console.log('Inserted', ubiDocs.length, 'ubicaciones');
  await db.collection('ubicaciones').createIndex({ nivel1: 1, nivel2: 1, nivel3: 1 });

  // 5. Regenerar locales
  console.log('Regenerating locales...');
  try { await db.collection('locales').drop(); } catch(e) {}
  const locales = await db.collection('mesas').aggregate([
    { $group: {
      _id: { UBIGEO: '$UBIGEO', ID_LOCAL: '$ID LOCAL' },
      nombreLocal: { $first: '$NOMBRE LOCAL' }, direccion: { $first: '$DIRECCION' },
      departamento: { $first: '$DEPARTAMETO' }, provincia: { $first: '$PROVINCIA' },
      distrito: { $first: '$DISTRITO' },
      totalMesas: { $sum: 1 },
      totalElectores: { $sum: { $convert: { input: '$ELECTORES', to: 'int', onError: 0, onNull: 0 } } },
      mesas: { $push: '$MESA' },
    }},
    { $project: {
      _id: 0, ubigeo: '$_id.UBIGEO', idLocal: '$_id.ID_LOCAL',
      nombreLocal: 1, direccion: 1, departamento: 1, provincia: 1, distrito: 1,
      totalMesas: 1, totalElectores: 1,
      mesasVacias: '$totalMesas', mesasAsignadas: { $literal: 0 }, mesasConfirmadas: { $literal: 0 },
      mesas: 1,
    }},
  ]).toArray();
  if (locales.length > 0) {
    for (let i = 0; i < locales.length; i += 1000) {
      await db.collection('locales').insertMany(locales.slice(i, i + 1000));
    }
    console.log('Generated', locales.length, 'locales');
  }
  await db.collection('locales').createIndex({ ubigeo: 1, idLocal: 1 }, { unique: true });
  await db.collection('locales').createIndex({ departamento: 1 });

  // Summary
  console.log('\n=== Summary ===');
  const cols = await db.listCollections().toArray();
  for (const c of cols) {
    const cnt = await db.collection(c.name).countDocuments();
    console.log(c.name + ': ' + cnt);
  }

  await mongoose.disconnect();
  console.log('Done!');
}

main().catch(e => { console.error(e); process.exit(1); });
