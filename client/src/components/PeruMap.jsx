import { useCallback } from 'react';
import { useMapNavigation } from '../hooks/useMapNavigation';
import MapView from './MapView';
import Breadcrumb from './Breadcrumb';
import InfoPanel from './InfoPanel';
import Legend from './Legend';
import './PeruMap.css';

export default function PeruMap() {
  const {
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
  } = useMapNavigation();

  const handleFeatureClick = useCallback((feature) => {
    const { ubigeo, name } = feature.properties;
    if (level === 0) {
      navigateToDepartment(ubigeo, name);
    } else if (level === 1 && selectedDepartment) {
      navigateToProvince(ubigeo, name, selectedDepartment.name);
    }
  }, [level, selectedDepartment, navigateToDepartment, navigateToProvince]);

  return (
    <div className="peru-map">
      <Breadcrumb
        level={level}
        selectedDepartment={selectedDepartment}
        selectedProvince={selectedProvince}
        onNavigate={navigateBack}
      />
      <div className="map-layout">
        <div className="map-wrapper">
          {loading && (
            <div className="map-loading">
              <div className="spinner" />
              <span>Cargando datos...</span>
            </div>
          )}
          <MapView
            geojsonData={geojsonData}
            geojsonKey={geojsonKey}
            populationData={populationData}
            level={level}
            onFeatureClick={handleFeatureClick}
            onFeatureHover={setHoveredFeature}
          />
          <Legend level={level} />
        </div>
        <InfoPanel
          hoveredFeature={hoveredFeature}
          populationData={populationData}
          level={level}
          error={error}
        />
      </div>
    </div>
  );
}
