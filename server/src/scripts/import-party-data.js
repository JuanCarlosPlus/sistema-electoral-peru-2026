/**
 * Script para importar datos del partido desde CSVs a MongoDB local.
 * Lee los 4 CSVs exportados de la BD real del partido y los importa
 * a nuestro MongoDB manteniendo los mismos nombres de campos.
 *
 * Uso: node src/scripts/import-party-data.js
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '..', '..', '.env') });

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/elecciones2026';
const CSV_DIR = 'C:\\Users\\Acer2025\\Tema polìtico\\mongo';

// ── Simple CSV parser (handles double-quoted fields) ──
function parseCSV(content) {
  const lines = content.split('\n').filter(l => l.trim());
  if (lines.length === 0) return [];

  const headers = parseCSVLine(lines[0]);
  const rows = [];

  for (let i = 1; i < lines.length; i++) {
    const values = parseCSVLine(lines[i]);
    if (values.length === 0) continue;
    const obj = {};
    headers.forEach((h, idx) => {
      obj[h] = values[idx] !== undefined ? values[idx] : '';
    });
    rows.push(obj);
  }
  return rows;
}

function parseCSVLine(line) {
  const result = [];
  let current = '';
  let inQuotes = false;
  let i = 0;

  while (i < line.length) {
    const ch = line[i];

    if (inQuotes) {
      if (ch === '"') {
        if (i + 1 < line.length && line[i + 1] === '"') {
          current += '"';
          i += 2;
        } else {
          inQuotes = false;
          i++;
        }
      } else {
        current += ch;
        i++;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
        i++;
      } else if (ch === ',') {
        result.push(current.trim());
        current = '';
        i++;
      } else {
        current += ch;
        i++;
      }
    }
  }
  result.push(current.trim());
  return result;
}

// ── Import functions ──

async function importUsuarios(db) {
  const csvPath = path.join(CSV_DIR, 'usuarios.csv');
  const content = fs.readFileSync(csvPath, 'utf-8');
  const rows = parseCSV(content);

  console.log(`📄 Leídos ${rows.length} usuarios del CSV`);

  const collection = db.collection('usuarios');

  // Drop existing
  try { await collection.drop(); } catch (e) { /* no existe */ }

  const docs = rows.map(row => {
    // Parse roles: '[ "ROLE_ADMIN" ]' → ['ROLE_ADMIN']
    let roles = [];
    if (row.roles) {
      const cleaned = row.roles.replace(/[\[\]]/g, '').trim();
      roles = cleaned.split(',').map(r => r.replace(/"/g, '').trim()).filter(Boolean);
    }

    return {
      username: row.username || '',
      password: row.password || '',
      roles,
      jurisdiccion: row.jurisdiccion || '',
      jurisdiccionDistrito: row.jurisdiccionDistrito || '',
      // Campos nuestros adicionales:
      nombre: row.username || '',
      active: true,
    };
  });

  if (docs.length > 0) {
    await collection.insertMany(docs);
    console.log(`  ✅ Insertados ${docs.length} usuarios`);
  }

  // Crear índice único en username
  await collection.createIndex({ username: 1 }, { unique: true, sparse: true });
}

async function importPersoneros(db) {
  const csvPath = path.join(CSV_DIR, 'personeros.csv');
  const content = fs.readFileSync(csvPath, 'utf-8');
  const rows = parseCSV(content);

  console.log(`📄 Leídos ${rows.length} personeros del CSV`);

  const collection = db.collection('personeros');

  // Drop existing
  try { await collection.drop(); } catch (e) { /* no existe */ }

  const docs = rows.map(row => ({
    dni: row.dni || '',
    nombres: row.nombres || '',
    apellidoPaterno: row.apellidoPaterno || '',
    apellidoMaterno: row.apellidoMaterno || '',
    telefono: row.telefono || '',
    correo: row.correo || '',
    descripcionExperiencia: row.descripcionExperiencia || '',
    experienciaPrevia: row.experienciaPrevia || '',
    afiliado: row.afiliado || '',
    grupoVotacion: row.grupoVotacion || '',
    nivel1: row.nivel1 || '',
    nivel2: row.nivel2 || '',
    nivel3: row.nivel3 || '',
    referente: row.referente || '',
    tipoUbicacion: row.tipoUbicacion || 'Nacional',
    _class: row._class || '',
    // Campos nuestros:
    assignmentStatus: 'pendiente',
    tipoPersonero: 'personero_mesa',
    assignedLocalId: null,
    assignedMesas: [],
    source: 'import',
    active: true,
  }));

  if (docs.length > 0) {
    // Insert in batches of 500
    const batchSize = 500;
    for (let i = 0; i < docs.length; i += batchSize) {
      const batch = docs.slice(i, i + batchSize);
      await collection.insertMany(batch);
      process.stdout.write(`  Insertados ${Math.min(i + batchSize, docs.length)}/${docs.length}\r`);
    }
    console.log(`\n  ✅ Insertados ${docs.length} personeros`);
  }

  await collection.createIndex({ dni: 1 }, { unique: true });
  await collection.createIndex({ grupoVotacion: 1 });
  await collection.createIndex({ nivel1: 1, nivel2: 1, nivel3: 1 });
  await collection.createIndex({ assignmentStatus: 1 });
  await collection.createIndex({ tipoPersonero: 1, nivel1: 1 });
}

async function importMesas(db) {
  const csvPath = path.join(CSV_DIR, 'mesas.csv');
  const content = fs.readFileSync(csvPath, 'utf-8');
  const rows = parseCSV(content);

  console.log(`📄 Leídos ${rows.length} mesas del CSV`);

  const collection = db.collection('mesas');

  // Drop existing
  try { await collection.drop(); } catch (e) { /* no existe */ }

  const docs = rows.map(row => ({
    DEPARTAMETO: row.DEPARTAMETO || '',
    PROVINCIA: row.PROVINCIA || '',
    DISTRITO: row.DISTRITO || '',
    UBIGEO: row.UBIGEO || '',
    MESA: row.MESA || '',
    'ID LOCAL': row['ID LOCAL'] || '',
    'NOMBRE LOCAL': row['NOMBRE LOCAL'] || '',
    DIRECCION: row.DIRECCION || '',
    ELECTORES: row.ELECTORES || '0',
    tipoUbicacion: row.tipoUbicacion || 'Nacional',
    // Campos nuestros:
    status: 0,
    personeroId: null,
    assignedAt: null,
    confirmedAt: null,
  }));

  if (docs.length > 0) {
    const batchSize = 5000;
    for (let i = 0; i < docs.length; i += batchSize) {
      const batch = docs.slice(i, i + batchSize);
      await collection.insertMany(batch);
      process.stdout.write(`  Insertados ${Math.min(i + batchSize, docs.length)}/${docs.length}\r`);
    }
    console.log(`\n  ✅ Insertados ${docs.length} mesas`);
  }

  await collection.createIndex({ MESA: 1 }, { unique: true });
  await collection.createIndex({ UBIGEO: 1, status: 1 });
  await collection.createIndex({ DEPARTAMETO: 1, status: 1 });
  await collection.createIndex({ UBIGEO: 1, 'ID LOCAL': 1 });
}

async function importUbicaciones(db) {
  const csvPath = path.join(CSV_DIR, 'ubicaciones.csv');
  const content = fs.readFileSync(csvPath, 'utf-8');
  const rows = parseCSV(content);

  console.log(`📄 Leídos ${rows.length} ubicaciones del CSV`);

  const collection = db.collection('ubicaciones');

  // Drop existing
  try { await collection.drop(); } catch (e) { /* no existe */ }

  const docs = rows.map(row => ({
    nivel1: row.nivel1 || '',
    nivel2: row.nivel2 || '',
    nivel3: row.nivel3 || '',
    tipoUbicacion: row.tipoUbicacion || '',
    _class: row._class || '',
  }));

  if (docs.length > 0) {
    const batchSize = 1000;
    for (let i = 0; i < docs.length; i += batchSize) {
      const batch = docs.slice(i, i + batchSize);
      await collection.insertMany(batch);
    }
    console.log(`  ✅ Insertados ${docs.length} ubicaciones`);
  }

  await collection.createIndex({ nivel1: 1, nivel2: 1, nivel3: 1 });
}

// ── Regenerar colección locales a partir de mesas ──
async function regenerateLocales(db) {
  console.log('\n🔄 Regenerando colección locales desde mesas...');

  const localesCollection = db.collection('locales');
  try { await localesCollection.drop(); } catch (e) { /* no existe */ }

  const mesasCollection = db.collection('mesas');

  const locales = await mesasCollection.aggregate([
    {
      $group: {
        _id: { UBIGEO: '$UBIGEO', ID_LOCAL: '$ID LOCAL' },
        nombreLocal: { $first: '$NOMBRE LOCAL' },
        direccion: { $first: '$DIRECCION' },
        departamento: { $first: '$DEPARTAMETO' },
        provincia: { $first: '$PROVINCIA' },
        distrito: { $first: '$DISTRITO' },
        totalMesas: { $sum: 1 },
        totalElectores: { $sum: { $convert: { input: '$ELECTORES', to: 'int', onError: 0, onNull: 0 } } },
        mesas: { $push: '$MESA' },
      },
    },
    {
      $project: {
        _id: 0,
        ubigeo: '$_id.UBIGEO',
        idLocal: '$_id.ID_LOCAL',
        nombreLocal: 1,
        direccion: 1,
        departamento: 1,
        provincia: 1,
        distrito: 1,
        totalMesas: 1,
        totalElectores: 1,
        mesasVacias: '$totalMesas',
        mesasAsignadas: { $literal: 0 },
        mesasConfirmadas: { $literal: 0 },
        mesas: 1,
      },
    },
  ]).toArray();

  if (locales.length > 0) {
    const batchSize = 1000;
    for (let i = 0; i < locales.length; i += batchSize) {
      const batch = locales.slice(i, i + batchSize);
      await localesCollection.insertMany(batch);
    }
    console.log(`  ✅ Generados ${locales.length} locales de votación`);
  }

  await localesCollection.createIndex({ ubigeo: 1, idLocal: 1 }, { unique: true });
  await localesCollection.createIndex({ departamento: 1 });
  await localesCollection.createIndex({ ubigeo: 1 });
}

// ── Main ──
async function main() {
  console.log('🚀 Importación de datos del partido');
  console.log(`   MongoDB: ${MONGO_URI}`);
  console.log(`   CSVs:    ${CSV_DIR}\n`);

  const conn = await mongoose.connect(MONGO_URI);
  const db = conn.connection.db;

  try {
    await importUsuarios(db);
    await importPersoneros(db);
    await importMesas(db);
    await importUbicaciones(db);
    await regenerateLocales(db);

    console.log('\n✅ Importación completada exitosamente!');
    console.log('\nResumen de colecciones:');
    const collections = await db.listCollections().toArray();
    for (const col of collections) {
      const count = await db.collection(col.name).countDocuments();
      console.log(`  📁 ${col.name}: ${count.toLocaleString()} documentos`);
    }
  } catch (error) {
    console.error('\n❌ Error:', error.message);
    throw error;
  } finally {
    await mongoose.disconnect();
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
