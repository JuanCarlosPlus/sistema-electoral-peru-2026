import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { coverageAPI } from '../../utils/api';
import { formatNumber, formatPercent, getCoverageColor, getCoverageBgColor } from '../../utils/coverage';
import { useAuth } from '../../context/AuthContext';
import MetricCard from './MetricCard';
import ProgressBar from './ProgressBar';

export default function NationalSummary() {
  const { user } = useAuth();
  const isSupervisor = user?.role === 'supervisor';
  const [national, setNational] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    async function load() {
      try {
        const [natRes, deptRes] = await Promise.all([
          coverageAPI.national(),
          coverageAPI.departments(),
        ]);
        setNational(natRes.data);
        setDepartments(deptRes.data);
      } catch (err) {
        console.error('Error loading coverage:', err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) {
    return <div style={{ textAlign: 'center', padding: '3rem', color: '#64748b' }}>Cargando datos nacionales...</div>;
  }

  if (!national) {
    return <div style={{ textAlign: 'center', padding: '3rem', color: '#ef4444' }}>Error al cargar datos</div>;
  }

  return (
    <div>
      {/* National Metrics */}
      <div style={styles.metricsGrid}>
        <MetricCard
          label="Total Mesas"
          value={formatNumber(national.totalMesas)}
          icon="🗳️"
          color="#3b82f6"
        />
        <MetricCard
          label="Electores"
          value={formatNumber(national.totalElectores)}
          icon="👤"
          color="#8b5cf6"
        />
        <MetricCard
          label="Personeros"
          value={formatNumber(national.totalPersoneros || 0)}
          icon="👥"
          color="#10b981"
        />
        <MetricCard
          label="Cobertura"
          value={formatPercent(national.coveragePercent)}
          icon="📊"
          color={getCoverageColor(national.coveragePercent)}
          subtitle={`${formatNumber(national.covered)} de ${formatNumber(national.totalMesas)}`}
        />
        <MetricCard
          label="Faltan"
          value={formatNumber(Math.max(national.totalMesas - (national.totalPersoneros || 0), 0))}
          icon="⚠️"
          color="#ef4444"
          subtitle="mesas sin personero"
        />
      </div>

      {/* Progress bar */}
      <div style={styles.progressSection}>
        <h3 style={styles.sectionTitle}>{isSupervisor ? `Cobertura ${user.departmentName}` : 'Cobertura Nacional'}</h3>
        <ProgressBar percent={national.coveragePercent || 0} height={16} />
        <div style={styles.progressLegend}>
          <span>👥 Personeros: {formatNumber(national.totalPersoneros || 0)}</span>
          <span>🗳️ Mesas: {formatNumber(national.totalMesas)}</span>
          <span>⚪ Sin cubrir: {formatNumber(Math.max(national.totalMesas - (national.totalPersoneros || 0), 0))}</span>
        </div>
      </div>

      {/* Department Cards */}
      {!isSupervisor && <h3 style={styles.sectionTitle}>Departamentos ({departments.length})</h3>}
      <div style={styles.deptGrid}>
        {departments.map(dept => (
          <button
            key={dept._id}
            onClick={() => navigate(`/dashboard/departamento/${dept._id}`)}
            style={{
              ...styles.deptCard,
              borderLeft: `4px solid ${getCoverageColor(dept.coveragePercent)}`,
            }}
          >
            <div style={styles.deptHeader}>
              <span style={styles.deptName}>{dept.departamento}</span>
              <span style={{
                ...styles.deptBadge,
                background: getCoverageBgColor(dept.coveragePercent),
                color: getCoverageColor(dept.coveragePercent),
              }}>
                {formatPercent(dept.coveragePercent)}
              </span>
            </div>
            <ProgressBar percent={dept.coveragePercent || 0} height={6} showLabel={false} />
            <div style={styles.deptStats}>
              <span>{formatNumber(dept.totalMesas)} mesas</span>
              <span>👥 {formatNumber(dept.totalPersoneros || 0)}</span>
              <span>{formatNumber(dept.totalElectores)} electores</span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

const styles = {
  metricsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
    gap: '1rem',
    marginBottom: '1.5rem',
  },
  progressSection: {
    background: '#fff',
    borderRadius: '12px',
    padding: '1.25rem',
    marginBottom: '1.5rem',
    boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
    border: '1px solid #e2e8f0',
  },
  progressLegend: {
    display: 'flex',
    gap: '1.5rem',
    marginTop: '0.75rem',
    fontSize: '0.8rem',
    color: '#64748b',
    flexWrap: 'wrap',
  },
  sectionTitle: {
    fontSize: '1.05rem',
    fontWeight: 600,
    color: '#1e293b',
    marginBottom: '1rem',
  },
  deptGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
    gap: '0.75rem',
  },
  deptCard: {
    background: '#fff',
    borderRadius: '8px',
    padding: '1rem 1rem 1rem 1.25rem',
    border: '1px solid #e2e8f0',
    cursor: 'pointer',
    textAlign: 'left',
    transition: 'box-shadow 0.2s, transform 0.2s',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
  },
  deptHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  deptName: {
    fontWeight: 600,
    fontSize: '0.9rem',
    color: '#1e293b',
  },
  deptBadge: {
    padding: '0.2rem 0.5rem',
    borderRadius: '12px',
    fontSize: '0.75rem',
    fontWeight: 600,
  },
  deptStats: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '0.75rem',
    color: '#94a3b8',
  },
};
