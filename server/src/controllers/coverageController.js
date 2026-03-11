import {
  getNationalSummary,
  getDepartmentCoverage,
  getProvinceCoverage,
  getDistrictCoverage,
  getLocalCoverage,
  getMesasByLocal,
  getPersoneroCountByDepartment,
  getPersonerosByDepartment,
  getPersonerosByProvince,
  getPersonerosByDistrict,
} from '../services/coverageService.js';

// Helper: recalculate coverage based on personeros living in the area
function personeroCoverage(totalPersoneros, totalMesas) {
  if (!totalMesas) return 0;
  return Math.min((totalPersoneros / totalMesas) * 100, 100);
}

// GET /api/v1/coverage/national
export async function national(req, res, next) {
  try {
    const deptCode = req.user.role === 'supervisor' ? req.user.departmentCode : null;
    const deptName = req.user.role === 'supervisor' ? req.user.departmentName : null;
    const [data, totalPersoneros] = await Promise.all([
      getNationalSummary(deptCode),
      getPersoneroCountByDepartment(deptName),
    ]);
    const covered = Math.min(totalPersoneros, data.totalMesas);
    const coveragePercent = personeroCoverage(totalPersoneros, data.totalMesas);
    res.json({ ...data, totalPersoneros, covered, coveragePercent });
  } catch (error) {
    next(error);
  }
}

// GET /api/v1/coverage/departments
export async function departments(req, res, next) {
  try {
    const deptCode = req.user.role === 'supervisor' ? req.user.departmentCode : null;
    const deptName = req.user.role === 'supervisor' ? req.user.departmentName : null;
    const [data, personeroCounts] = await Promise.all([
      getDepartmentCoverage(deptCode),
      getPersonerosByDepartment(deptName),
    ]);
    const personeroMap = {};
    personeroCounts.forEach(p => { personeroMap[p._id] = p.totalPersoneros; });
    const merged = data.map(dept => {
      const tp = personeroMap[dept.departamento] || 0;
      return {
        ...dept,
        totalPersoneros: tp,
        covered: Math.min(tp, dept.totalMesas),
        coveragePercent: personeroCoverage(tp, dept.totalMesas),
      };
    });
    res.json(merged);
  } catch (error) {
    next(error);
  }
}

// GET /api/v1/coverage/department/:code
export async function department(req, res, next) {
  try {
    const data = await getProvinceCoverage(req.params.code);
    const deptName = data[0]?.departamento || '';
    const personeroCounts = deptName ? await getPersonerosByProvince(deptName) : [];
    const personeroMap = {};
    personeroCounts.forEach(p => { personeroMap[p._id] = p.totalPersoneros; });
    const merged = data.map(prov => {
      const tp = personeroMap[prov.provincia] || 0;
      return {
        ...prov,
        totalPersoneros: tp,
        covered: Math.min(tp, prov.totalMesas),
        coveragePercent: personeroCoverage(tp, prov.totalMesas),
      };
    });
    res.json(merged);
  } catch (error) {
    next(error);
  }
}

// GET /api/v1/coverage/province/:code
export async function province(req, res, next) {
  try {
    const data = await getDistrictCoverage(req.params.code);
    const deptName = data[0]?.departamento || '';
    const provName = data[0]?.provincia || '';
    const personeroCounts = (deptName && provName) ? await getPersonerosByDistrict(provName, deptName) : [];
    const personeroMap = {};
    personeroCounts.forEach(p => { personeroMap[p._id] = p.totalPersoneros; });
    const merged = data.map(dist => {
      const tp = personeroMap[dist.distrito] || 0;
      return {
        ...dist,
        totalPersoneros: tp,
        covered: Math.min(tp, dist.totalMesas),
        coveragePercent: personeroCoverage(tp, dist.totalMesas),
      };
    });
    res.json(merged);
  } catch (error) {
    next(error);
  }
}

// GET /api/v1/coverage/district/:ubigeo
export async function district(req, res, next) {
  try {
    const data = await getLocalCoverage(req.params.ubigeo);
    res.json(data);
  } catch (error) {
    next(error);
  }
}

// GET /api/v1/coverage/local/:ubigeo/:idLocal
export async function local(req, res, next) {
  try {
    const data = await getMesasByLocal(req.params.ubigeo, req.params.idLocal);
    res.json(data);
  } catch (error) {
    next(error);
  }
}
