import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { coverageAPI } from '../../utils/api';
import { formatNumber, formatPercent, getCoverageColor, getCoverageBgColor } from '../../utils/coverage';
import ProgressBar from './ProgressBar';

export default function DepartmentDetail() {
  const { code } = useParams();
  const navigate = useNavigate();
  const [provinces, setProvinces] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    coverageAPI.department(code)
      .then(res => setProvinces(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [code]);

  const deptName = provinces[0]?.departamento || 'Departamento';
  const totals = provinces.reduce(
    (acc, p) => ({
      mesas: acc.mesas + p.totalMesas,
      electores: acc.electores + p.totalElectores,
      vacias: acc.vacias + p.mesasVacias,
      asignadas: acc.asignadas + p.mesasAsignadas,
      confirmadas: acc.confirmadas + p.mesasConfirmadas,
      personeros: acc.personeros + (p.totalPersoneros || 0),
    }),
    { mesas: 0, electores: 0, vacias: 0, asignadas: 0, confirmadas: 0, personeros: 0 }
  );
  const totalCoverage = totals.mesas > 0
    ? Math.min((totals.personeros / totals.mesas) * 100, 100)
    : 0;

  if (loading) return <div style={{ textAlign: 'center', padding: '3rem', color: '#64748b' }}>Cargando...</div>;

  return (
    <div>
      {/* Breadcrumb */}
      <div style={styles.breadcrumb}>
        <button onClick={() => navigate('/dashboard')} style={styles.crumbLink}>Nacional</button>
        <span style={styles.crumbSep}>›</span>
        <span style={styles.crumbCurrent}>{deptName}</span>
      </div>

      {/* Summary */}
      <div style={styles.summary}>
        <div>
          <h2 style={styles.title}>{deptName}</h2>
          <div style={styles.statsRow}>
            <span>{formatNumber(totals.mesas)} mesas</span>
            <span>👥 {formatNumber(totals.personeros)} personeros</span>
            <span>{formatNumber(totals.electores)} electores</span>
            <span>{provinces.length} provincias</span>
          </div>
        </div>
        <div style={{ ...styles.coverageBadge, background: getCoverageBgColor(totalCoverage), color: getCoverageColor(totalCoverage) }}>
          {formatPercent(totalCoverage)}
        </div>
      </div>

      {/* Province cards */}
      <div style={styles.grid}>
        {provinces.map(prov => (
          <button
            key={prov._id}
            onClick={() => navigate(`/dashboard/provincia/${prov._id}`)}
            style={{
              ...styles.card,
              borderLeft: `4px solid ${getCoverageColor(prov.coveragePercent)}`,
            }}
          >
            <div style={styles.cardHeader}>
              <span style={styles.cardName}>{prov.provincia}</span>
              <span style={{
                ...styles.badge,
                background: getCoverageBgColor(prov.coveragePercent),
                color: getCoverageColor(prov.coveragePercent),
              }}>
                {formatPercent(prov.coveragePercent)}
              </span>
            </div>
            <ProgressBar percent={prov.coveragePercent || 0} height={6} showLabel={false} />
            <div style={styles.cardStats}>
              <span>🗳️ {formatNumber(prov.totalMesas)}</span>
              <span>👥 {prov.totalPersoneros || 0}</span>
              <span>⚪ {Math.max(prov.totalMesas - (prov.totalPersoneros || 0), 0)} faltan</span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

const styles = {
  breadcrumb: { display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem', fontSize: '0.9rem' },
  crumbLink: { background: 'none', border: 'none', color: '#2563eb', cursor: 'pointer', fontSize: '0.9rem', padding: 0 },
  crumbSep: { color: '#94a3b8' },
  crumbCurrent: { color: '#1e293b', fontWeight: 600 },
  summary: {
    background: '#fff', borderRadius: '12px', padding: '1.25rem',
    marginBottom: '1.5rem', boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
    border: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
  },
  title: { margin: 0, fontSize: '1.25rem', color: '#1e293b' },
  statsRow: { display: 'flex', gap: '1.5rem', fontSize: '0.85rem', color: '#64748b', marginTop: '0.5rem' },
  coverageBadge: { padding: '0.5rem 1rem', borderRadius: '12px', fontWeight: 700, fontSize: '1.2rem' },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '0.75rem' },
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
