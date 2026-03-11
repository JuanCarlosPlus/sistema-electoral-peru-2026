import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { coverageAPI } from '../../utils/api';
import { formatNumber, formatPercent, getCoverageColor, getCoverageBgColor } from '../../utils/coverage';
import ProgressBar from './ProgressBar';

export default function ProvinceDetail() {
  const { code } = useParams();
  const navigate = useNavigate();
  const [districts, setDistricts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    coverageAPI.province(code)
      .then(res => setDistricts(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [code]);

  const deptCode = code.substring(0, 2);
  const provName = districts[0]?.provincia || 'Provincia';
  const deptName = districts[0]?.departamento || '';

  if (loading) return <div style={{ textAlign: 'center', padding: '3rem', color: '#64748b' }}>Cargando...</div>;

  return (
    <div>
      <div style={styles.breadcrumb}>
        <button onClick={() => navigate('/dashboard')} style={styles.crumbLink}>Nacional</button>
        <span style={styles.crumbSep}>›</span>
        <button onClick={() => navigate(`/dashboard/departamento/${deptCode}`)} style={styles.crumbLink}>{deptName}</button>
        <span style={styles.crumbSep}>›</span>
        <span style={styles.crumbCurrent}>{provName}</span>
      </div>

      <h2 style={styles.title}>{provName} — Distritos ({districts.length})</h2>

      <div style={styles.grid}>
        {districts.map(dist => (
          <button
            key={dist._id}
            onClick={() => navigate(`/dashboard/distrito/${dist.ubigeo || dist._id}`)}
            style={{
              ...styles.card,
              borderLeft: `4px solid ${getCoverageColor(dist.coveragePercent)}`,
            }}
          >
            <div style={styles.cardHeader}>
              <span style={styles.cardName}>{dist.distrito}</span>
              <span style={{
                ...styles.badge,
                background: getCoverageBgColor(dist.coveragePercent),
                color: getCoverageColor(dist.coveragePercent),
              }}>
                {formatPercent(dist.coveragePercent)}
              </span>
            </div>
            <ProgressBar percent={dist.coveragePercent || 0} height={6} showLabel={false} />
            <div style={styles.cardStats}>
              <span>🗳️ {formatNumber(dist.totalMesas)}</span>
              <span>👥 {dist.totalPersoneros || 0}</span>
              <span>⚪ {Math.max(dist.totalMesas - (dist.totalPersoneros || 0), 0)} faltan</span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

const styles = {
  breadcrumb: { display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem', fontSize: '0.9rem', flexWrap: 'wrap' },
  crumbLink: { background: 'none', border: 'none', color: '#2563eb', cursor: 'pointer', fontSize: '0.9rem', padding: 0 },
  crumbSep: { color: '#94a3b8' },
  crumbCurrent: { color: '#1e293b', fontWeight: 600 },
  title: { margin: '0 0 1.25rem', fontSize: '1.15rem', color: '#1e293b' },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '0.75rem' },
  card: {
    background: '#fff', borderRadius: '8px', padding: '1rem 1rem 1rem 1.25rem',
    border: '1px solid #e2e8f0', cursor: 'pointer', textAlign: 'left',
    display: 'flex', flexDirection: 'column', gap: '0.5rem',
  },
  cardHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  cardName: { fontWeight: 600, fontSize: '0.9rem', color: '#1e293b' },
  badge: { padding: '0.2rem 0.5rem', borderRadius: '12px', fontSize: '0.75rem', fontWeight: 600 },
  cardStats: { display: 'flex', gap: '1rem', fontSize: '0.75rem', color: '#94a3b8' },
};
