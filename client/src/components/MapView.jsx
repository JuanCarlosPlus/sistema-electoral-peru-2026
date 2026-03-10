import { MapContainer, TileLayer, GeoJSON, useMap } from 'react-leaflet';
import { useEffect, useCallback, useRef } from 'react';
import { getColor } from '../utils/colors';
import { formatNumber } from '../utils/population';

const PERU_CENTER = [-9.19, -75.015];
const PERU_ZOOM = 5;

function FitBounds({ geojsonData, geojsonKey }) {
  const map = useMap();
  const layerRef = useRef(null);

  useEffect(() => {
    if (!geojsonData) return;
    // Small delay to let GeoJSON render
    const timer = setTimeout(() => {
      map.eachLayer((layer) => {
        if (layer.getBounds && layer.toGeoJSON) {
          try {
            const bounds = layer.getBounds();
            if (bounds.isValid()) {
              map.fitBounds(bounds, { padding: [20, 20], maxZoom: 13 });
            }
          } catch {}
        }
      });
    }, 100);
    return () => clearTimeout(timer);
  }, [geojsonData, geojsonKey, map]);

  return null;
}

export default function MapView({
  geojsonData, geojsonKey, populationData, level,
  onFeatureClick, onFeatureHover
}) {
  const style = useCallback((feature) => {
    const ubigeo = feature.properties.ubigeo;
    const pop = populationData?.[ubigeo]?.population || 0;
    return {
      fillColor: getColor(pop, level),
      weight: 2,
      opacity: 1,
      color: '#fff',
      dashArray: '3',
      fillOpacity: 0.7,
    };
  }, [populationData, level]);

  const highlightStyle = {
    weight: 3,
    color: '#333',
    dashArray: '',
    fillOpacity: 0.85,
  };

  const onEachFeature = useCallback((feature, layer) => {
    const ubigeo = feature.properties.ubigeo;
    const name = feature.properties.name;
    const pop = populationData?.[ubigeo];

    // Tooltip
    const tooltipContent = pop
      ? `<strong>${name}</strong><br/>Población: ${formatNumber(pop.population)}`
      : `<strong>${name}</strong>`;
    layer.bindTooltip(tooltipContent, { sticky: true, direction: 'top' });

    layer.on({
      mouseover: (e) => {
        e.target.setStyle(highlightStyle);
        e.target.bringToFront();
        onFeatureHover(feature);
      },
      mouseout: (e) => {
        e.target.setStyle(style(feature));
        onFeatureHover(null);
      },
      click: () => {
        if (level < 2) {
          onFeatureClick(feature);
        } else {
          // District level: show popup
          if (pop) {
            const urbanPct = ((pop.urban / pop.population) * 100).toFixed(1);
            const ruralPct = ((pop.rural / pop.population) * 100).toFixed(1);
            layer.bindPopup(`
              <div style="font-family: sans-serif; min-width: 180px;">
                <h3 style="margin: 0 0 8px; font-size: 15px; color: #2c3e50;">${name}</h3>
                <table style="width: 100%; font-size: 13px; border-collapse: collapse;">
                  <tr><td style="padding: 2px 0;">Población total</td><td style="text-align: right; font-weight: bold;">${formatNumber(pop.population)}</td></tr>
                  <tr><td style="padding: 2px 0;">Urbana</td><td style="text-align: right;">${formatNumber(pop.urban)} (${urbanPct}%)</td></tr>
                  <tr><td style="padding: 2px 0;">Rural</td><td style="text-align: right;">${formatNumber(pop.rural)} (${ruralPct}%)</td></tr>
                </table>
                <div style="margin-top: 8px; height: 8px; border-radius: 4px; overflow: hidden; display: flex;">
                  <div style="width: ${urbanPct}%; background: #3498db;"></div>
                  <div style="width: ${ruralPct}%; background: #27ae60;"></div>
                </div>
                <div style="display: flex; justify-content: space-between; font-size: 11px; color: #666; margin-top: 2px;">
                  <span>Urbana</span><span>Rural</span>
                </div>
              </div>
            `).openPopup();
          }
        }
      }
    });
  }, [level, populationData, onFeatureClick, onFeatureHover, style]);

  return (
    <MapContainer
      center={PERU_CENTER}
      zoom={PERU_ZOOM}
      className="map-container"
      zoomControl={true}
      scrollWheelZoom={true}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {geojsonData && (
        <GeoJSON
          key={geojsonKey}
          data={geojsonData}
          style={style}
          onEachFeature={onEachFeature}
        />
      )}
      <FitBounds geojsonData={geojsonData} geojsonKey={geojsonKey} />
    </MapContainer>
  );
}
