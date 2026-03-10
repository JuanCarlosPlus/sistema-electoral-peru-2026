import { useState, useCallback, useMemo } from 'react';
import { nameToSlug } from '../utils/population';

import departmentsGeo from '../data/geojson/departments.json';
import departmentsPop from '../data/population/departments.json';

const geoProvinceModules = import.meta.glob('../data/geojson/provinces/*.json');
const geoDistrictModules = import.meta.glob('../data/geojson/districts/**/*.json');
const popProvinceModules = import.meta.glob('../data/population/provinces/*.json');
const popDistrictModules = import.meta.glob('../data/population/districts/**/*.json');

async function loadModule(modules, key) {
  const match = Object.entries(modules).find(([path]) => path.endsWith(key));
  if (!match) return null;
  const mod = await match[1]();
  return mod.default;
}

export function useMapNavigation() {
  const [level, setLevel] = useState(0);
  const [selectedDepartment, setSelectedDepartment] = useState(null);
  const [selectedProvince, setSelectedProvince] = useState(null);
  const [provincesGeo, setProvincesGeo] = useState(null);
  const [provincesPop, setProvincesPop] = useState(null);
  const [districtsGeo, setDistrictsGeo] = useState(null);
  const [districtsPop, setDistrictsPop] = useState(null);
  const [hoveredFeature, setHoveredFeature] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [geojsonKey, setGeojsonKey] = useState(0);

  const navigateToDepartment = useCallback(async (ubigeo, name) => {
    setError(null);
    setLoading(true);
    const slug = nameToSlug(name);
    try {
      const [geo, pop] = await Promise.all([
        loadModule(geoProvinceModules, `/${slug}.json`),
        loadModule(popProvinceModules, `/${slug}.json`),
      ]);
      if (!geo || !pop) throw new Error('No data');
      setProvincesGeo(geo);
      setProvincesPop(pop);
      setSelectedDepartment({ ubigeo, name });
      setSelectedProvince(null);
      setLevel(1);
      setGeojsonKey(prev => prev + 1);
    } catch {
      setError(`Datos de provincias no disponibles para ${name}. Intente con Arequipa, Lima o Cusco.`);
    } finally {
      setLoading(false);
    }
  }, []);

  const navigateToProvince = useCallback(async (ubigeo, name, deptName) => {
    setError(null);
    setLoading(true);
    const deptSlug = nameToSlug(deptName);
    const provSlug = nameToSlug(name);
    try {
      const [geo, pop] = await Promise.all([
        loadModule(geoDistrictModules, `/${deptSlug}/${provSlug}.json`),
        loadModule(popDistrictModules, `/${deptSlug}/${provSlug}.json`),
      ]);
      if (!geo) throw new Error('No geo data');
      setDistrictsGeo(geo);
      setDistrictsPop(pop || {});
      setSelectedProvince({ ubigeo, name });
      setLevel(2);
      setGeojsonKey(prev => prev + 1);
    } catch {
      setError(`Datos distritales no disponibles para ${name}.`);
    } finally {
      setLoading(false);
    }
  }, []);

  const navigateBack = useCallback((targetLevel) => {
    setError(null);
    if (targetLevel === 0) {
      setSelectedDepartment(null);
      setSelectedProvince(null);
      setLevel(0);
    } else if (targetLevel === 1) {
      setSelectedProvince(null);
      setLevel(1);
    }
    setGeojsonKey(prev => prev + 1);
  }, []);

  const geojsonData = useMemo(() => {
    if (level === 0) return departmentsGeo;
    if (level === 1) return provincesGeo;
    if (level === 2) return districtsGeo;
    return null;
  }, [level, provincesGeo, districtsGeo]);

  const populationData = useMemo(() => {
    if (level === 0) return departmentsPop;
    if (level === 1) return provincesPop;
    if (level === 2) return districtsPop;
    return null;
  }, [level, provincesPop, districtsPop]);

  return {
    level,
    selectedDepartment,
    selectedProvince,
    geojsonData,
    populationData,
    geojsonKey,
    hoveredFeature,
    setHoveredFeature,
    navigateToDepartment,
    navigateToProvince,
    navigateBack,
    error,
    loading,
  };
}
