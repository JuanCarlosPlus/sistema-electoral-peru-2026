import { useState, useEffect, useMemo } from 'react';
import { MapContainer, TileLayer, GeoJSON, useMap } from 'react-leaflet';
import { useNavigate } from 'react-router-dom';
import { coverageAPI } from '../../utils/api';
import { getCoverageMapColor, formatPercent, formatNumber } from '../../utils/coverage';
import { geoToOnpe } from '../../utils/ubigeoMapping';
import { useAuth } from '../../context/AuthContext';

// Auto-load all department GeoJSON
const geoModules = import.meta.glob('../../data/geojson/departments.json', { eager: true });
const departmentsGeo = Object.values(geoModules)[0]?.default || Object.values(geoModules)[0];

function FitBounds({ bounds }) {
  const map = useMap();
  useEffect(() => {
    if (bounds) map.fitBounds(bounds, { padding: [20, 20] });
  }, [bounds, map]);
  return null;
}

export default function CoverageMapView() {
  const [coverage, setCoverage] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { user } = useAuth();
  const isSupervisor = user?.role === 'supervisor';
  const supervisorDeptCode = user?.departmentCode;

  useEffect(() => {
    coverageAPI.departments()
      .then(res => setCoverage(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  // Build coverage lookup: ubigeoPrefix → data
  const coverageMap = useMemo(() => {
    const map = {};
    coverage.forEach(d => { map[d._id] = d; });
    return map;
  }, [coverage]);

  const style = (feature) => {
    const geoCode = feature.properties.ubigeo || '';
    const onpeCode = geoToOnpe(geoCode.substring(0, 2));
    const data = coverageMap[onpeCode];
    const pct = data?.coveragePercent || 0;
    const dimmed = isSupervisor && onpeCode !== supervisorDeptCode;

    return {
      fillColor: dimmed ? '#e2e8f0' : getCoverageMapColor(pct),
      weight: 1.5,
      color: '#fff',
      fillOpacity: dimmed ? 0.4 : 0.75,
    };
  };

  const onEachFeature = (feature, layer) => {
    const geoCode = feature.properties.ubigeo || '';
    const onpeCode = geoToOnpe(geoCode.substring(0, 2));
    const name = feature.properties.name || '';
    const data = coverageMap[onpeCode];

    if (data) {
      layer.bindTooltip(
        `<strong>${name}</strong><br/>` +
        `Cobertura: ${formatPercent(data.coveragePercent)}<br/>` +
        `Mesas: ${formatNumber(data.totalMesas)}<br/>` +
        `Cubiertas: ${data.mesasAsignadas + data.mesasConfirmadas}`,
        { sticky: true }
      );
    }

    layer.on({
      mouseover: (e) => {
        e.target.setStyle({ fillOpacity: 0.9, weight: 2.5 });
      },
      mouseout: (e) => {
        e.target.setStyle({ fillOpacity: 0.75, weight: 1.5 });
      },
      click: () => {
        if (isSupervisor && onpeCode !== supervisorDeptCode) return;
        if (onpeCode) navigate(`/dashboard/departamento/${onpeCode}`);
      },
    });
  };

  if (loading) {
    return <div style={{ textAlign: 'center', padding: '3rem', color: '#64748b' }}>Cargando mapa...</div>;
  }

  return (
    <div style={styles.container}>
      <div style={styles.mapWrap}>
        <MapContainer
          center={[-9.19, -75.02]}
          zoom={5}
          style={{ height: '100%', width: '100%', borderRadius: '12px' }}
          zoomControl={true}
        >
          <TileLayer
            url="https://{s}.basemaps.cartocdn.com/light_nolabels/{z}/{x}/{y}{r}.png"
            attribution='&copy; <a href="https://carto.com/">CARTO</a>'
          />
          {departmentsGeo && (
            <GeoJSON
              data={departmentsGeo}
              style={style}
              onEachFeature={onEachFeature}
            />
          )}
          <FitBounds bounds={[[-18.35, -81.33], [0.04, -68.65]]} />
        </MapContainer>
      </div>

      {/* Legend */}
      <div style={styles.legend}>
        <h4 style={styles.legendTitle}>Cobertura</h4>
        {[
          { color: '#15803d', label: '> 90%' },
          { color: '#22c55e', label: '70-90%' },
          { color: '#f59e0b', label: '50-70%' },
          { color: '#f97316', label: '30-50%' },
          { color: '#ef4444', label: '< 30%' },
        ].map(item => (
          <div key={item.label} style={styles.legendItem}>
            <span style={{ ...styles.legendColor, background: item.color }} />
            <span style={styles.legendLabel}>{item.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

const styles = {
  container: {
    position: 'relative',
    height: 'calc(100vh - 130px)',
  },
  mapWrap: {
    height: '100%',
    borderRadius: '12px',
    overflow: 'hidden',
    border: '1px solid #e2e8f0',
    boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
  },
  legend: {
    position: 'absolute',
    bottom: '1.5rem',
    right: '1.5rem',
    background: 'rgba(255,255,255,0.95)',
    borderRadius: '10px',
    padding: '0.75rem 1rem',
    boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
    zIndex: 1000,
  },
  legendTitle: { margin: '0 0 0.5rem', fontSize: '0.85rem', fontWeight: 600, color: '#1e293b' },
  legendItem: { display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' },
  legendColor: { width: '16px', height: '12px', borderRadius: '2px', display: 'inline-block' },
  legendLabel: { fontSize: '0.75rem', color: '#475569' },
};
