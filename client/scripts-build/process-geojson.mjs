import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'fs';
import { join } from 'path';

const OUT = join(import.meta.dirname, '..', 'src', 'data', 'geojson');

function nameToSlug(name) {
  return name.toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '');
}

// 1. Process departments
console.log('Processing departments...');
const deptRaw = JSON.parse(readFileSync(join(import.meta.dirname, 'peru_dept.geojson'), 'utf8'));
const departments = {
  type: 'FeatureCollection',
  features: deptRaw.features.map(f => ({
    type: 'Feature',
    properties: {
      ubigeo: f.properties.FIRST_IDDP,
      name: f.properties.NOMBDEP.charAt(0) + f.properties.NOMBDEP.slice(1).toLowerCase(),
    },
    geometry: f.geometry,
  }))
};

// Fix names with special cases
const nameFixMap = {
  'Madre de dios': 'Madre de Dios',
  'San martin': 'San Martín',
  'La libertad': 'La Libertad',
};
departments.features.forEach(f => {
  if (nameFixMap[f.properties.name]) {
    f.properties.name = nameFixMap[f.properties.name];
  }
});

writeFileSync(join(OUT, 'departments.json'), JSON.stringify(departments));
console.log(`  Written ${departments.features.length} departments`);

// 2. Process provinces - split by department
console.log('Processing provinces...');
const provRaw = JSON.parse(readFileSync(join(import.meta.dirname, 'peru_prov.geojson'), 'utf8'));
const provByDept = {};

provRaw.features.forEach(f => {
  const deptCode = f.properties.FIRST_IDPR.substring(0, 2);
  if (!provByDept[deptCode]) provByDept[deptCode] = [];

  let provName = f.properties.NOMBPROV || '';
  // Title case
  provName = provName.split(' ').map(w => w.charAt(0) + w.slice(1).toLowerCase()).join(' ');

  provByDept[deptCode].push({
    type: 'Feature',
    properties: {
      ubigeo: f.properties.FIRST_IDPR,
      name: provName,
      departmentUbigeo: deptCode,
    },
    geometry: f.geometry,
  });
});

// Write all province files (one per department)
const provDir = join(OUT, 'provinces');
mkdirSync(provDir, { recursive: true });

for (const [deptCode, features] of Object.entries(provByDept)) {
  const deptFeature = departments.features.find(f => f.properties.ubigeo === deptCode);
  if (!deptFeature) continue;
  const slug = nameToSlug(deptFeature.properties.name);
  const fc = { type: 'FeatureCollection', features };
  writeFileSync(join(provDir, `${slug}.json`), JSON.stringify(fc));
  console.log(`  ${deptFeature.properties.name}: ${features.length} provinces`);
}

// 3. Process districts - split by department and province
console.log('Processing districts...');
const distRaw = JSON.parse(readFileSync(join(import.meta.dirname, 'peru_dist.geojson'), 'utf8'));
const distByProv = {};

distRaw.features.forEach(f => {
  const distCode = f.properties.IDDIST;
  const provCode = distCode.substring(0, 4);
  const deptCode = distCode.substring(0, 2);

  if (!distByProv[provCode]) distByProv[provCode] = { deptCode, features: [] };

  let distName = f.properties.NOMBDIST || '';
  distName = distName.split(' ').map(w => w.charAt(0) + w.slice(1).toLowerCase()).join(' ');

  distByProv[provCode].features.push({
    type: 'Feature',
    properties: {
      ubigeo: distCode,
      name: distName,
      provinceUbigeo: provCode,
      departmentUbigeo: deptCode,
    },
    geometry: f.geometry,
  });
});

// Write ALL district files (one per province per department)
for (const [provCode, { deptCode, features }] of Object.entries(distByProv)) {
  const deptFeature = departments.features.find(f => f.properties.ubigeo === deptCode);
  if (!deptFeature) continue;
  const deptSlug = nameToSlug(deptFeature.properties.name);

  // Find province name
  const provFeatures = provByDept[deptCode] || [];
  const provFeature = provFeatures.find(f => f.properties.ubigeo === provCode);
  if (!provFeature) continue;
  const provSlug = nameToSlug(provFeature.properties.name);

  const distDir = join(OUT, 'districts', deptSlug);
  mkdirSync(distDir, { recursive: true });

  const fc = { type: 'FeatureCollection', features };
  writeFileSync(join(distDir, `${provSlug}.json`), JSON.stringify(fc));
}

// Count totals
const totalDistFiles = Object.keys(distByProv).length;
console.log(`  Written ${totalDistFiles} district files across all departments`);
console.log('Done!');
