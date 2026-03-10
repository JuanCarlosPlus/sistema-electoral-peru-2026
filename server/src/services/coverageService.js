import Mesa from '../models/Mesa.js';

export async function getNationalSummary() {
  const [result] = await Mesa.aggregate([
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

export async function getDepartmentCoverage() {
  return Mesa.aggregate([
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
