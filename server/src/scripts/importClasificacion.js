import { resolve } from 'path';
import XLSX from 'xlsx';
import mongoose from 'mongoose';
import { config } from '../config/env.js';
import Clasificacion from '../models/Clasificacion.js';

const FILE = resolve(import.meta.dirname, '..', '..', '..', '..', '..', 'Downloads', 'CLASIFICACION -MACROREGIONES-ZONAS-PSN-JNE.xls');

async function run() {
  console.log('Conectando a MongoDB...');
  await mongoose.connect(config.mongoUri);

  console.log(`Leyendo ${FILE}...`);
  const workbook = XLSX.readFile(FILE);

  // Find the sheet with UBIGEO data (usually "Hoja1" with 2894 rows)
  let targetSheet = null;
  let targetName = '';
  for (const name of workbook.SheetNames) {
    const sheet = workbook.Sheets[name];
    const rows = XLSX.utils.sheet_to_json(sheet, { defval: '' });
    if (rows.length > 2000) {
      targetSheet = sheet;
      targetName = name;
      break;
    }
  }

  if (!targetSheet) {
    console.error('No se encontró la hoja con datos de clasificación');
    process.exit(1);
  }

  console.log(`Usando hoja: "${targetName}"`);
  const rows = XLSX.utils.sheet_to_json(targetSheet, { defval: '' });
  console.log(`Filas: ${rows.length}`);

  // Detect columns
  const firstRow = rows[0];
  const colMap = {};
  for (const key of Object.keys(firstRow)) {
    const upper = key.toUpperCase().trim();
    if (upper === 'UBIGEO') colMap.ubigeo = key;
    else if (upper === 'DEPARTAMENTO') colMap.departamento = key;
    else if (upper === 'PROVINCIA') colMap.provincia = key;
    else if (upper === 'DISTRITO') colMap.distrito = key;
    else if (upper.includes('MACRO')) colMap.macroRegion = key;
    else if (upper === 'ZONA') colMap.zona = key;
    else if (upper === 'ELECTORES') colMap.electores = key;
    else if (upper === 'MESAS') colMap.mesas = key;
  }

  console.log('Columnas:', colMap);

  await Clasificacion.deleteMany({});

  const docs = rows
    .filter(r => String(r[colMap.ubigeo] || '').trim().length >= 4)
    .map(r => ({
      ubigeo: String(r[colMap.ubigeo] || '').trim().padStart(6, '0'),
      departamento: String(r[colMap.departamento] || '').trim(),
      provincia: String(r[colMap.provincia] || '').trim(),
      distrito: String(r[colMap.distrito] || '').trim(),
      macroRegion: String(r[colMap.macroRegion] || '').trim(),
      zona: String(r[colMap.zona] || '').trim(),
      electores: parseInt(r[colMap.electores]) || 0,
      mesas: parseInt(r[colMap.mesas]) || 0,
    }));

  await Clasificacion.insertMany(docs, { ordered: false }).catch(err => {
    console.warn(`Duplicados ignorados: ${err.writeErrors?.length || 0}`);
  });

  const count = await Clasificacion.countDocuments();
  console.log(`✅ Clasificación importada: ${count} registros`);

  await mongoose.disconnect();
}

run().catch(err => {
  console.error('Error:', err);
  process.exit(1);
});
