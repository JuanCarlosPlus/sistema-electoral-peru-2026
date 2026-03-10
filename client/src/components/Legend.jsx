import { getColorScale } from '../utils/colors';
import './Legend.css';

export default function Legend({ level }) {
  const scale = getColorScale(level);

  return (
    <div className="legend">
      <h4>Población (Censo 2017)</h4>
      {scale.map((item, i) => (
        <div key={i} className="legend-item">
          <span className="legend-color" style={{ backgroundColor: item.color }} />
          <span className="legend-label">{item.label}</span>
        </div>
      ))}
    </div>
  );
}
