import {
  getNationalSummary,
  getDepartmentCoverage,
  getProvinceCoverage,
  getDistrictCoverage,
  getLocalCoverage,
  getMesasByLocal,
} from '../services/coverageService.js';

// GET /api/v1/coverage/national
export async function national(req, res, next) {
  try {
    const data = await getNationalSummary();
    res.json(data);
  } catch (error) {
    next(error);
  }
}

// GET /api/v1/coverage/departments
export async function departments(req, res, next) {
  try {
    const data = await getDepartmentCoverage();
    res.json(data);
  } catch (error) {
    next(error);
  }
}

// GET /api/v1/coverage/department/:code
export async function department(req, res, next) {
  try {
    const data = await getProvinceCoverage(req.params.code);
    res.json(data);
  } catch (error) {
    next(error);
  }
}

// GET /api/v1/coverage/province/:code
export async function province(req, res, next) {
  try {
    const data = await getDistrictCoverage(req.params.code);
    res.json(data);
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
