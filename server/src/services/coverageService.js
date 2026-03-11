import Mesa from '../models/Mesa.js';
import Personero from '../models/Personero.js';

// Exclude exterior voting locations (AFRICA, AMERICA, ASIA, EUROPA, OCEANIA)
const PERU_ONLY = { $match: { ubigeo: { $not: /^9/ } } };

export async function getNationalSummary(deptCode) {
  const pipeline = [PERU_ONLY];
  if (deptCode) pipeline.push({ $match: { ubigeo: { $regex: `^${deptCode}` } } });
  const [result] = await Mesa.aggregate([
    ...pipeline,
    {
      $group: {
        _id: null,
        totalMesas: { $sum: 1 },
        totalElectores: { $sum: '$electores' },
        mesasVacias: { $sum: { $cond: [{ $eq: ['$status', 0] }, 1, 0] } },
        mesasAsignadas: { $sum: { $cond: [{ $eq: ['$status', 1] }, 1, 0] } },
        mesasConfirmadas: { $sum: { $cond: [{ $eq: ['$status', 2] }, 1, 0] } },
      },
    },
    {
      $addFields: {
        covered: { $add: ['$mesasAsignadas', '$mesasConfirmadas'] },
        coveragePercent: {
          $multiply: [
            { $divide: [{ $add: ['$mesasAsignadas', '$mesasConfirmadas'] }, '$totalMesas'] },
            100,
          ],
        },
      },
    },
  ]);
  return result || { totalMesas: 0, totalElectores: 0, mesasVacias: 0, mesasAsignadas: 0, mesasConfirmadas: 0, covered: 0, coveragePercent: 0 };
}

export async function getDepartmentCoverage(deptCode) {
  const pipeline = [PERU_ONLY];
  if (deptCode) pipeline.push({ $match: { ubigeo: { $regex: `^${deptCode}` } } });
  return Mesa.aggregate([
    ...pipeline,
    {
      $group: {
        _id: { $substr: ['$ubigeo', 0, 2] },
        departamento: { $first: '$departamento' },
        totalMesas: { $sum: 1 },
        totalElectores: { $sum: '$electores' },
        mesasVacias: { $sum: { $cond: [{ $eq: ['$status', 0] }, 1, 0] } },
        mesasAsignadas: { $sum: { $cond: [{ $eq: ['$status', 1] }, 1, 0] } },
        mesasConfirmadas: { $sum: { $cond: [{ $eq: ['$status', 2] }, 1, 0] } },
      },
    },
    {
      $addFields: {
        ubigeoPrefix: '$_id',
        covered: { $add: ['$mesasAsignadas', '$mesasConfirmadas'] },
        coveragePercent: {
          $multiply: [
            { $divide: [{ $add: ['$mesasAsignadas', '$mesasConfirmadas'] }, '$totalMesas'] },
            100,
          ],
        },
      },
    },
    { $sort: { departamento: 1 } },
  ]);
}

export async function getProvinceCoverage(deptCode) {
  return Mesa.aggregate([
    { $match: { ubigeo: { $regex: `^${deptCode}` } } },
    {
      $group: {
        _id: { $substr: ['$ubigeo', 0, 4] },
        provincia: { $first: '$provincia' },
        departamento: { $first: '$departamento' },
        totalMesas: { $sum: 1 },
        totalElectores: { $sum: '$electores' },
        mesasVacias: { $sum: { $cond: [{ $eq: ['$status', 0] }, 1, 0] } },
        mesasAsignadas: { $sum: { $cond: [{ $eq: ['$status', 1] }, 1, 0] } },
        mesasConfirmadas: { $sum: { $cond: [{ $eq: ['$status', 2] }, 1, 0] } },
      },
    },
    {
      $addFields: {
        ubigeoPrefix: '$_id',
        coveragePercent: {
          $multiply: [
            { $divide: [{ $add: ['$mesasAsignadas', '$mesasConfirmadas'] }, '$totalMesas'] },
            100,
          ],
        },
      },
    },
    { $sort: { provincia: 1 } },
  ]);
}

export async function getDistrictCoverage(provCode) {
  return Mesa.aggregate([
    { $match: { ubigeo: { $regex: `^${provCode}` } } },
    {
      $group: {
        _id: '$ubigeo',
        distrito: { $first: '$distrito' },
        provincia: { $first: '$provincia' },
        departamento: { $first: '$departamento' },
        totalMesas: { $sum: 1 },
        totalElectores: { $sum: '$electores' },
        mesasVacias: { $sum: { $cond: [{ $eq: ['$status', 0] }, 1, 0] } },
        mesasAsignadas: { $sum: { $cond: [{ $eq: ['$status', 1] }, 1, 0] } },
        mesasConfirmadas: { $sum: { $cond: [{ $eq: ['$status', 2] }, 1, 0] } },
      },
    },
    {
      $addFields: {
        ubigeo: '$_id',
        coveragePercent: {
          $multiply: [
            { $divide: [{ $add: ['$mesasAsignadas', '$mesasConfirmadas'] }, '$totalMesas'] },
            100,
          ],
        },
      },
    },
    { $sort: { distrito: 1 } },
  ]);
}

export async function getLocalCoverage(ubigeo) {
  return Mesa.aggregate([
    { $match: { ubigeo } },
    {
      $group: {
        _id: '$idLocal',
        nombreLocal: { $first: '$nombreLocal' },
        direccion: { $first: '$direccion' },
        totalMesas: { $sum: 1 },
        totalElectores: { $sum: '$electores' },
        mesasVacias: { $sum: { $cond: [{ $eq: ['$status', 0] }, 1, 0] } },
        mesasAsignadas: { $sum: { $cond: [{ $eq: ['$status', 1] }, 1, 0] } },
        mesasConfirmadas: { $sum: { $cond: [{ $eq: ['$status', 2] }, 1, 0] } },
      },
    },
    {
      $addFields: {
        idLocal: '$_id',
        coveragePercent: {
          $multiply: [
            { $divide: [{ $add: ['$mesasAsignadas', '$mesasConfirmadas'] }, '$totalMesas'] },
            100,
          ],
        },
      },
    },
    { $sort: { nombreLocal: 1 } },
  ]);
}

export async function getMesasByLocal(ubigeo, idLocal) {
  return Mesa.find({ ubigeo, idLocal })
    .populate('personeroId', 'dni nombres apellidoPaterno telefono')
    .sort('mesa')
    .lean();
}

// ── Personero count helpers (by address, regardless of assignment) ──

export async function getPersoneroCountByDepartment(deptName) {
  const match = deptName
    ? { region: { $regex: new RegExp(`^${deptName}$`, 'i') } }
    : {};
  const [result] = await Personero.aggregate([
    { $match: { active: true, ...match } },
    { $group: { _id: null, total: { $sum: 1 } } },
  ]);
  return result?.total || 0;
}

export async function getPersonerosByDepartment(deptName) {
  const pipeline = [{ $match: { active: true } }];
  if (deptName) {
    pipeline.push({ $match: { region: { $regex: new RegExp(`^${deptName}$`, 'i') } } });
  }
  return Personero.aggregate([
    ...pipeline,
    {
      $group: {
        _id: { $toUpper: '$region' },
        totalPersoneros: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
  ]);
}

export async function getPersonerosByProvince(deptName) {
  return Personero.aggregate([
    { $match: { active: true, region: { $regex: new RegExp(`^${deptName}$`, 'i') } } },
    {
      $group: {
        _id: { $toUpper: '$provincia' },
        totalPersoneros: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
  ]);
}

export async function getPersonerosByDistrict(provName, deptName) {
  return Personero.aggregate([
    {
      $match: {
        active: true,
        region: { $regex: new RegExp(`^${deptName}$`, 'i') },
        provincia: { $regex: new RegExp(`^${provName}$`, 'i') },
      },
    },
    {
      $group: {
        _id: { $toUpper: '$distrito' },
        totalPersoneros: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
  ]);
}
