import { resolve } from 'path';
import XLSX from 'xlsx';
import mongoose from 'mongoose';
import { config } from '../config/env.js';
import Personero from '../models/Personero.js';

const FILE = resolve(import.meta.dirname, '..', '..', '..', '..', '..', 'Downloads', 'Personeros LM al 050326 a través del link de RP.xlsx');

function parseName(fullName) {
  // Format: "Apellido1 Apellido2, Nombres" or "Apellido1, Nombres"
  const str = String(fullName || '').trim();
  const commaIdx = str.indexOf(',');

  if (commaIdx === -1) {
    // No comma - try space split
    const parts = str.split(/\s+/);
    if (parts.length >= 3) {
      return {
        apellidoPaterno: parts[0],
        apellidoMaterno: parts[1],
        nombres: parts.slice(2).join(' '),
      };
    }
    return { apellidoPaterno: parts[0] || '', apellidoMaterno: parts[1] || '', nombres: parts.slice(2).join(' ') || str };
  }

  const apellidos = str.substring(0, commaIdx).trim();
  const nombres = str.substring(commaIdx + 1).trim();
  const apParts = apellidos.split(/\s+/);

  return {
    apellidoPaterno: apParts[0] || '',
    apellidoMaterno: apParts.slice(1).join(' ') || '',
    nombres: nombres,
  };
}

function normalizeBoolean(val) {
  const s = String(val || '').toLowerCase().trim();
  return s === 'sí' || s === 'si' || s === 'true' || s === '1' || s === 'yes';
}

async function run() {
  console.log('Conectando a MongoDB...');
  await mongoose.connect(config.mongoUri);

  console.log(`Leyendo ${FILE}...`);
  const workbook = XLSX.readFile(FILE);
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json(sheet, { defval: '' });

  console.log(`Filas leídas: ${rows.length}`);

  // Detect columns
  const firstRow = rows[0];
  const cols = Object.keys(firstRow);
  console.log('Columnas:', cols);

  const colMap = {};
  for (const key of cols) {
    const upper = key.toUpperCase().trim();
    if (upper === 'DNI') colMap.dni = key;
    else if (upper.includes('APELLIDOS') || upper.includes('NOMBRE')) colMap.fullName = key;
    else if (upper.includes('REGIÓN') || upper.includes('REGION')) colMap.region = key;
    else if (upper.includes('PROVINCIA')) colMap.provincia = key;
    else if (upper.includes('DISTRITO')) colMap.distrito = key;
    else if (upper.includes('GRUPO') || upper.includes('VOTACI')) colMap.grupoVotacion = key;
    else if (upper.includes('AFILIADO')) colMap.afiliado = key;
    else if (upper.includes('EXPERIENCIA')) colMap.experiencia = key;
    else if (upper.includes('CELULAR') || upper.includes('TELEFONO') || upper.includes('TELÉFONO')) colMap.telefono = key;
    else if (upper.includes('CORREO') || upper.includes('EMAIL')) colMap.correo = key;
    else if (upper.includes('REFERENTE') || upper.includes('LIDER') || upper.includes('LÍDER')) colMap.referente = key;
  }

  console.log('Columnas mapeadas:', colMap);

  // Clear existing imported personeros (keep registration ones)
  const deleted = await Personero.deleteMany({ source: 'import' });
  console.log(`Personeros importados anteriores eliminados: ${deleted.deletedCount}`);

  const personeros = [];
  let skipped = 0;

  for (const row of rows) {
    const dni = String(row[colMap.dni] || '').trim().replace(/\D/g, '');
    if (!dni || dni.length !== 8) {
      skipped++;
      continue;
    }

    const grupoVotacion = String(row[colMap.grupoVotacion] || '').trim();
    if (!grupoVotacion || grupoVotacion.length < 1 || isNaN(parseInt(grupoVotacion))) {
      skipped++;
      continue;
    }

    const { apellidoPaterno, apellidoMaterno, nombres } = parseName(row[colMap.fullName]);

    personeros.push({
      dni,
      nombres: nombres || 'Sin nombre',
      apellidoPaterno: apellidoPaterno || 'Sin apellido',
      apellidoMaterno: apellidoMaterno || '',
      telefono: String(row[colMap.telefono] || '').trim(),
      correo: String(row[colMap.correo] || '').trim().toLowerCase(),
      region: String(row[colMap.region] || '').trim(),
      provincia: String(row[colMap.provincia] || '').trim(),
      distrito: String(row[colMap.distrito] || '').trim(),
      grupoVotacion: grupoVotacion.padStart(6, '0'),
      referente: String(row[colMap.referente] || '').trim(),
      afiliado: normalizeBoolean(row[colMap.afiliado]),
      experiencia: normalizeBoolean(row[colMap.experiencia]),
      source: 'import',
      assignmentStatus: 'pendiente',
    });
  }

  console.log(`Personeros válidos: ${personeros.length}, Omitidos: ${skipped}`);

  if (personeros.length > 0) {
    const result = await Personero.insertMany(personeros, { ordered: false }).catch(err => {
      const inserted = personeros.length - (err.writeErrors?.length || 0);
      console.log(`  Insertados: ${inserted}, Duplicados: ${err.writeErrors?.length || 0}`);
      return { length: inserted };
    });
    console.log(`✅ Personeros insertados: ${result.length || result}`);
  }

  const count = await Personero.countDocuments();
  console.log(`Total personeros en BD: ${count}`);

  await mongoose.disconnect();
}

run().catch(err => {
  console.error('Error:', err);
  process.exit(1);
});
