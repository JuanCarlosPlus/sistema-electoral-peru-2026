import { formatNumber } from '../utils/population';
import './InfoPanel.css';

const LEVEL_TITLES = ['Departamentos del Perú', 'Provincias', 'Distritos'];
const LEVEL_INSTRUCTIONS = [
  'Haga clic en un departamento para ver sus provincias.',
  'Haga clic en una provincia para ver sus distritos.',
  'Haga clic en un distrito para ver su población.',
];

export default function InfoPanel({ hoveredFeature, populationData, level, error }) {
  if (error) {
    return (
      <div className="info-panel info-panel--error">
        <h3>Datos no disponibles</h3>
        <p>{error}</p>
      </div>
    );
  }

  if (!hoveredFeature) {
    const regionCount = populationData ? Object.keys(populationData).length : 0;
    return (
      <div className="info-panel info-panel--default">
        <h3>{LEVEL_TITLES[level]}</h3>
        <p className="info-count">{regionCount} regiones</p>
        <p className="info-instruction">{LEVEL_INSTRUCTIONS[level]}</p>
        <p className="info-source">Fuente: INEI - Censo Nacional 2017</p>
      </div>
    );
  }

  const ubigeo = hoveredFeature.properties.ubigeo;
  const pop = populationData?.[ubigeo];

  if (!pop) {
    return (
      <div className="info-panel">
        <h3>{hoveredFeature.properties.name}</h3>
        <p className="info-no-data">Sin datos de población disponibles</p>
      </div>
    );
  }

  const urbanPercent = ((pop.urban / pop.population) * 100).toFixed(1);
  const ruralPercent = ((pop.rural / pop.population) * 100).toFixed(1);

  return (
    <div className="info-panel">
      <h3>{pop.name}</h3>
      <div className="info-stat">
        <span className="info-label">Población total</span>
        <span className="info-value">{formatNumber(pop.population)}</span>
      </div>
      <div className="info-stat">
        <span className="info-label">Urbana</span>
        <span className="info-value">{formatNumber(pop.urban)} ({urbanPercent}%)</span>
      </div>
      <div className="info-stat">
        <span className="info-label">Rural</span>
        <span className="info-value">{formatNumber(pop.rural)} ({ruralPercent}%)</span>
      </div>
      <div className="info-bar-container">
        <div className="info-bar">
          <div className="info-bar-urban" style={{ width: `${urbanPercent}%` }} />
          <div className="info-bar-rural" style={{ width: `${ruralPercent}%` }} />
        </div>
        <div className="info-bar-labels">
          <span className="info-bar-label-urban">Urbana</span>
          <span className="info-bar-label-rural">Rural</span>
        </div>
      </div>
      {pop.capital && (
        <div className="info-stat">
          <span className="info-label">Capital</span>
          <span className="info-value">{pop.capital}</span>
        </div>
      )}
    </div>
  );
}
