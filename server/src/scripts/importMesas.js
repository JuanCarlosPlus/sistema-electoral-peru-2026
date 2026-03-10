import { resolve } from 'path';
import XLSX from 'xlsx';
import mongoose from 'mongoose';
import { config } from '../config/env.js';
import Mesa from '../models/Mesa.js';
import Local from '../models/Local.js';

const FILE = resolve(import.meta.dirname, '..', '..', '..', '..', '..', 'Downloads', 'LocalesMesasElectoresEG2026.xlsx');

async function run() {
  console.log('Conectando a MongoDB...');
  await mongoose.connect(config.mongoUri);

  console.log(`Leyendo ${FILE}...`);
  const workbook = XLSX.readFile(FILE);
  const sheet = workbook.Sheets[workbook.SheetNames[0]];

  // Parse as arrays to find header row
  const allRows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
  console.log(`Total filas raw: ${allRows.length}`);

  // Find header row containing UBIGEO
  let headerIdx = -1;
  for (let i = 0; i < Math.min(20, allRows.length); i++) {
    const row = allRows[i];
    const vals = row.map(v => String(v).toUpperCase().trim());
    if (vals.includes('UBIGEO')) {
      headerIdx = i;
      console.log(`Header encontrado en fila ${i}:`, row);
      break;
    }
  }

  if (headerIdx === -1) {
    throw new Error('No se encontró fila de headers con UBIGEO');
  }

  // Build column mapping from header row
  const headers = allRows[headerIdx].map(h => String(h).toUpperCase().trim());
  const colIdx = {};
  headers.forEach((h, i) => {
    if (h.includes('UBIGEO')) colIdx.ubigeo = i;
    else if (h.includes('DEPARTAM')) colIdx.departamento = i;
    else if (h === 'PROVINCIA') colIdx.provincia = i;
    else if (h === 'DISTRITO') colIdx.distrito = i;
    else if (h.includes('ID') && h.includes('LOCAL')) colIdx.idLocal = i;
    else if (h.includes('NOMBRE') && h.includes('LOCAL')) colIdx.nombreLocal = i;
    else if (h.includes('DIRECCION') || h.includes('DIRECCIÓN')) colIdx.direccion = i;
    else if (h === 'MESA') colIdx.mesa = i;
    else if (h.includes('ELECTORES')) colIdx.electores = i;
  });

  console.log('Columnas mapeadas:', colIdx);

  // Extract data rows (skip header row + any empty rows)
  const dataRows = allRows.slice(headerIdx + 1).filter(row => {
    const ub = String(row[colIdx.ubigeo] || '').trim();
    const mesa = String(row[colIdx.mesa] || '').trim();
    return ub.length >= 4 && mesa.length >= 1 && !isNaN(parseInt(mesa));
  });

  console.log(`Filas válidas: ${dataRows.length}`);

  // Drop existing collections
  await Mesa.deleteMany({});
  await Local.deleteMany({});
  console.log('Colecciones limpiadas');

  // Insert mesas in batches
  const BATCH_SIZE = 5000;
  let inserted = 0;
  const localMap = new Map();

  for (let i = 0; i < dataRows.length; i += BATCH_SIZE) {
    const batch = dataRows.slice(i, i + BATCH_SIZE).map(r => {
      const ubigeo = String(r[colIdx.ubigeo] || '').trim().padStart(6, '0');
      const idLocal = String(r[colIdx.idLocal] || '').trim().padStart(4, '0');
      const mesa = String(r[colIdx.mesa] || '').trim().padStart(6, '0');
      const electores = parseInt(r[colIdx.electores]) || 0;
      const departamento = String(r[colIdx.departamento] || '').trim();
      const provincia = String(r[colIdx.provincia] || '').trim();
      const distrito = String(r[colIdx.distrito] || '').trim();
      const nombreLocal = String(r[colIdx.nombreLocal] || '').trim();
      const direccion = String(r[colIdx.direccion] || '').trim();

      // Track locales
      const localKey = `${ubigeo}-${idLocal}`;
      if (!localMap.has(localKey)) {
        localMap.set(localKey, {
          ubigeo, idLocal, nombreLocal, direccion,
          departamento, provincia, distrito,
          totalMesas: 0, totalElectores: 0, mesasVacias: 0, mesas: [],
        });
      }
      const local = localMap.get(localKey);
      local.totalMesas++;
      local.totalElectores += electores;
      local.mesasVacias++;
      local.mesas.push(mesa);

      return {
        ubigeo, departamento, provincia, distrito,
        idLocal, nombreLocal, direccion, mesa, electores,
        status: 0,
      };
    });

    await Mesa.insertMany(batch, { ordered: false }).catch(err => {
      console.warn(`\nBatch ${i}: ${err.writeErrors?.length || 0} duplicados ignorados`);
    });
    inserted += batch.length;
    process.stdout.write(`\r  Mesas insertadas: ${inserted}/${dataRows.length}`);
  }
  console.log();

  // Insert locales
  const locales = Array.from(localMap.values());
  console.log(`Insertando ${locales.length} locales...`);
  for (let i = 0; i < locales.length; i += BATCH_SIZE) {
    const batch = locales.slice(i, i + BATCH_SIZE);
    await Local.insertMany(batch, { ordered: false }).catch(() => {});
  }

  const mesaCount = await Mesa.countDocuments();
  const localCount = await Local.countDocuments();
  console.log(`✅ Importación completada: ${mesaCount} mesas, ${localCount} locales`);

  await mongoose.disconnect();
}

run().catch(err => {
  console.error('Error:', err);
  process.exit(1);
});
