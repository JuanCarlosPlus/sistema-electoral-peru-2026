/**
 * Import party CSV data into the OLD schema format.
 * Transforms party field names to our original schema:
 *   - usuarios → users (email, password, nombre, role, region)
 *   - personeros (nivel1→region, nivel2→provincia, nivel3→distrito, afiliado→Boolean, experiencia→Boolean)
 *   - mesas (DEPARTAMETO→departamento, MESA→mesa, etc, ELECTORES→Number)
 *
 * Run on VPS: cd /var/www/peru-electoral/server && NODE_PATH=./node_modules node /tmp/import-old-schema.js
 */
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/peru_electoral';
const CSV_DIR = '/tmp/mongo-data';

// ── CSV Parser ──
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
  console.log('=== Import party data into OLD schema ===');
  console.log('MongoDB:', MONGO_URI);
  console.log('CSV dir:', CSV_DIR, '\n');

  const conn = await mongoose.connect(MONGO_URI);
  const db = conn.connection.db;

  // ── 1. USERS (from usuarios.csv) ──
  // Old schema: email, password, nombre, role, region, active
  // Party has: username, password(bcrypt), roles[], jurisdiccion
  console.log('--- Importing Users ---');
  const usuariosCSV = fs.readFileSync(path.join(CSV_DIR, 'usuarios.csv'), 'utf-8');
  const usuariosRows = parseCSV(usuariosCSV);
  console.log('CSV rows:', usuariosRows.length);

  try { await db.collection('users').drop(); } catch(e) {}

  const adminHash = await bcrypt.hash('admin123', 12);

  const roleMap = {
    'ROLE_ADMIN': 'admin',
    'ROLE_GESTION': 'coordinator',
    'ROLE_COORDINADOR': 'coordinator',
  };

  const userDocs = usuariosRows.map(row => {
    let roles = [];
    if (row.roles) {
      roles = row.roles.replace(/[\[\]]/g, '').trim().split(',').map(r => r.replace(/"/g, '').trim()).filter(Boolean);
    }
    const primaryRole = roles[0] || '';
    const mappedRole = roleMap[primaryRole] || 'viewer';

    // Extract region from jurisdiccion: "departamento_lima" → "LIMA"
    let region = '';
    if (row.jurisdiccion) {
      region = row.jurisdiccion.replace(/^departamento_/i, '').toUpperCase();
    }

    return {
      email: (row.username || 'user') + '@sistema.pe',
      password: adminHash, // All users get admin123 for testing
      nombre: row.username || '',
      role: mappedRole,
      region: region,
      active: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  });

  if (userDocs.length > 0) {
    await db.collection('users').insertMany(userDocs);
    console.log('Inserted', userDocs.length, 'users');
    userDocs.forEach(u => console.log('  -', u.email, '(' + u.role + ')'));
  }
  await db.collection('users').createIndex({ email: 1 }, { unique: true });

  // ── 2. PERSONEROS (from personeros.csv) ──
  // Old schema: dni, nombres, apellidoPaterno, apellidoMaterno, telefono, correo,
  //             region, provincia, distrito, ubigeo, grupoVotacion, referente,
  //             afiliado(Boolean), experiencia(Boolean), assignmentStatus, source, active
  console.log('\n--- Importing Personeros ---');
  const persCSV = fs.readFileSync(path.join(CSV_DIR, 'personeros.csv'), 'utf-8');
  const persRows = parseCSV(persCSV);
  console.log('CSV rows:', persRows.length);

  try { await db.collection('personeros').drop(); } catch(e) {}

  const persDocs = persRows.map(row => ({
    dni: row.dni || '',
    nombres: row.nombres || '',
    apellidoPaterno: row.apellidoPaterno || '',
    apellidoMaterno: row.apellidoMaterno || '',
    telefono: row.telefono || '',
    correo: (row.correo || '').toLowerCase(),
    region: row.nivel1 || '',          // nivel1 → region
    provincia: row.nivel2 || '',       // nivel2 → provincia
    distrito: row.nivel3 || '',        // nivel3 → distrito
    ubigeo: '',                        // Party doesn't have ubigeo in personeros
    grupoVotacion: row.grupoVotacion || '',
    referente: row.referente || '',
    afiliado: row.afiliado === 'true' || row.afiliado === 'SI' || row.afiliado === 'si' || row.afiliado === '1',
    experiencia: row.experienciaPrevia === 'true' || row.experienciaPrevia === 'SI' || row.experienciaPrevia === 'si' || row.experienciaPrevia === '1',
    assignmentStatus: 'pendiente',
    assignedLocalId: null,
    assignedMesas: [],
    source: 'import',
    active: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  }));

  for (let i = 0; i < persDocs.length; i += 500) {
    await db.collection('personeros').insertMany(persDocs.slice(i, i + 500));
  }
  console.log('Inserted', persDocs.length, 'personeros');
  await db.collection('personeros').createIndex({ dni: 1 }, { unique: true });
  await db.collection('personeros').createIndex({ grupoVotacion: 1 });
  await db.collection('personeros').createIndex({ region: 1, provincia: 1, distrito: 1 });
  await db.collection('personeros').createIndex({ assignmentStatus: 1 });

  // ── 3. MESAS (from mesas.csv) ──
  // Old schema: ubigeo, departamento, provincia, distrito, idLocal, nombreLocal,
  //             direccion, mesa, electores(Number), status, personeroId
  console.log('\n--- Importing Mesas ---');
  const mesasCSV = fs.readFileSync(path.join(CSV_DIR, 'mesas.csv'), 'utf-8');
  const mesasRows = parseCSV(mesasCSV);
  console.log('CSV rows:', mesasRows.length);

  try { await db.collection('mesas').drop(); } catch(e) {}

  const mesaDocs = mesasRows.map(row => ({
    ubigeo: row.UBIGEO || '',
    departamento: row.DEPARTAMETO || '',     // Fix the typo from party DB
    provincia: row.PROVINCIA || '',
    distrito: row.DISTRITO || '',
    idLocal: row['ID LOCAL'] || '',
    nombreLocal: row['NOMBRE LOCAL'] || '',
    direccion: row.DIRECCION || '',
    mesa: row.MESA || '',
    electores: parseInt(row.ELECTORES) || 0,  // Convert string to number
    status: 0,
    personeroId: null,
    assignedAt: null,
    confirmedAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  }));

  for (let i = 0; i < mesaDocs.length; i += 5000) {
    await db.collection('mesas').insertMany(mesaDocs.slice(i, i + 5000));
    console.log('  Mesas:', Math.min(i + 5000, mesaDocs.length), '/', mesaDocs.length);
  }
  console.log('Inserted', mesaDocs.length, 'mesas');
  await db.collection('mesas').createIndex({ mesa: 1 }, { unique: true });
  await db.collection('mesas').createIndex({ ubigeo: 1, status: 1 });
  await db.collection('mesas').createIndex({ departamento: 1, status: 1 });
  await db.collection('mesas').createIndex({ ubigeo: 1, idLocal: 1 });
  await db.collection('mesas').createIndex({ ubigeo: 1, idLocal: 1, mesa: 1 }, { unique: true });

  // ── 4. LOCALES (regenerate from mesas) ──
  console.log('\n--- Regenerating Locales ---');
  try { await db.collection('locales').drop(); } catch(e) {}

  const locales = await db.collection('mesas').aggregate([
    {
      $group: {
        _id: { ubigeo: '$ubigeo', idLocal: '$idLocal' },
        nombreLocal: { $first: '$nombreLocal' },
        direccion: { $first: '$direccion' },
        departamento: { $first: '$departamento' },
        provincia: { $first: '$provincia' },
        distrito: { $first: '$distrito' },
        totalMesas: { $sum: 1 },
        totalElectores: { $sum: '$electores' },
        mesas: { $push: '$mesa' },
      },
    },
    {
      $project: {
        _id: 0,
        ubigeo: '$_id.ubigeo',
        idLocal: '$_id.idLocal',
        nombreLocal: 1, direccion: 1, departamento: 1, provincia: 1, distrito: 1,
        totalMesas: 1, totalElectores: 1,
        mesasVacias: '$totalMesas',
        mesasAsignadas: { $literal: 0 },
        mesasConfirmadas: { $literal: 0 },
        mesas: 1,
      },
    },
  ]).toArray();

  if (locales.length > 0) {
    for (let i = 0; i < locales.length; i += 1000) {
      await db.collection('locales').insertMany(locales.slice(i, i + 1000));
    }
    console.log('Generated', locales.length, 'locales');
  }
  await db.collection('locales').createIndex({ ubigeo: 1, idLocal: 1 }, { unique: true });
  await db.collection('locales').createIndex({ departamento: 1 });
  await db.collection('locales').createIndex({ ubigeo: 1 });

  // ── Summary ──
  console.log('\n=== SUMMARY ===');
  const cols = await db.listCollections().toArray();
  for (const c of cols) {
    const cnt = await db.collection(c.name).countDocuments();
    console.log('  ' + c.name + ': ' + cnt);
  }

  console.log('\nAdmin login: administrador@sistema.pe / admin123');
  console.log('Gestion login: gestion@sistema.pe / admin123');

  await mongoose.disconnect();
  console.log('\nDone!');
}

main().catch(e => { console.error(e); process.exit(1); });
