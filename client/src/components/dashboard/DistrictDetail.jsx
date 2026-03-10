import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { coverageAPI } from '../../utils/api';
import { formatNumber, formatPercent, getCoverageColor, getCoverageBgColor, MESA_STATUS } from '../../utils/coverage';
import ProgressBar from './ProgressBar';

export default function DistrictDetail() {
  const { ubigeo } = useParams();
  const navigate = useNavigate();
  const [locales, setLocales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedLocal, setSelectedLocal] = useState(null);
  const [mesas, setMesas] = useState([]);
  const [mesasLoading, setMesasLoading] = useState(false);

  useEffect(() => {
    coverageAPI.district(ubigeo)
      .then(res => setLocales(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [ubigeo]);

  const deptCode = ubigeo.substring(0, 2);
  const provCode = ubigeo.substring(0, 4);

  const loadMesas = async (local) => {
    setSelectedLocal(local);
    setMesasLoading(true);
    try {
      const res = await coverageAPI.local(ubigeo, local.idLocal || local._id);
      setMesas(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setMesasLoading(false);
    }
  };

  if (loading) return <div style={{ textAlign: 'center', padding: '3rem', color: '#64748b' }}>Cargando...</div>;

  return (
    <div>
      <div style={styles.breadcrumb}>
        <button onClick={() => navigate('/dashboard')} style={styles.crumbLink}>Nacional</button>
        <span style={styles.crumbSep}>›</span>
        <button onClick={() => navigate(`/dashboard/departamento/${deptCode}`)} style={styles.crumbLink}>Dept.</button>
        <span style={styles.crumbSep}>›</span>
        <button onClick={() => navigate(`/dashboard/provincia/${provCode}`)} style={styles.crumbLink}>Prov.</button>
        <span style={styles.crumbSep}>›</span>
        <span style={styles.crumbCurrent}>Distrito {ubigeo}</span>
      </div>

      <h2 style={styles.title}>Locales de Votación ({locales.length})</h2>

      <div style={styles.grid}>
        {locales.map(local => {
          const coverage = local.totalMesas > 0
            ? ((local.mesasAsignadas + local.mesasConfirmadas) / local.totalMesas) * 100
            : 0;

          return (
            <button
              key={local._id || local.idLocal}
              onClick={() => loadMesas(local)}
              style={{
                ...styles.card,
                borderLeft: `4px solid ${getCoverageColor(coverage)}`,
                ...(selectedLocal?._id === local._id ? styles.cardSelected : {}),
              }}
            >
              <div style={styles.cardName}>{local.nombreLocal}</div>
              <div style={styles.cardAddress}>{local.direccion}</div>
              <ProgressBar percent={coverage} height={6} />
              <div style={styles.cardStats}>
                <span>🗳️ {local.totalMesas} mesas</span>
                <span>👤 {formatNumber(local.totalElectores)}</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Mesa detail panel */}
      {selectedLocal && (
        <div style={styles.mesaPanel}>
          <h3 style={styles.mesaPanelTitle}>
            {selectedLocal.nombreLocal} — Mesas ({mesas.length})
          </h3>

          {mesasLoading ? (
            <div style={{ color: '#64748b', padding: '1rem' }}>Cargando mesas...</div>
          ) : (
            <div style={styles.mesaGrid}>
              {mesas.map(mesa => {
                const statusInfo = MESA_STATUS[mesa.status] || MESA_STATUS[0];
                return (
                  <div
                    key={mesa.mesa || mesa._id}
                    style={{ ...styles.mesaCard, borderTop: `3px solid ${statusInfo.color}` }}
                  >
                    <div style={styles.mesaHeader}>
                      <span style={styles.mesaNumber}>Mesa {mesa.mesa}</span>
                      <span style={{
                        ...styles.mesaStatus,
                        background: statusInfo.bg,
                        color: statusInfo.color,
                      }}>
                        {statusInfo.label}
                      </span>
                    </div>
                    <div style={styles.mesaElectores}>{mesa.electores} electores</div>
                    {mesa.personeroId && (
                      <div style={styles.personeroInfo}>
                        👤 {mesa.personeroId.nombres} {mesa.personeroId.apellidoPaterno}
                        {mesa.personeroId.telefono && <span> • 📱 {mesa.personeroId.telefono}</span>}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const styles = {
  breadcrumb: { display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem', fontSize: '0.9rem', flexWrap: 'wrap' },
  crumbLink: { background: 'none', border: 'none', color: '#2563eb', cursor: 'pointer', fontSize: '0.9rem', padding: 0 },
  crumbSep: { color: '#94a3b8' },
  crumbCurrent: { color: '#1e293b', fontWeight: 600 },
  title: { margin: '0 0 1.25rem', fontSize: '1.15rem', color: '#1e293b' },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '0.75rem' },
  card: {
    background: '#fff', borderRadius: '8px', padding: '1rem 1rem 1rem 1.25rem',
    border: '1px solid #e2e8f0', cursor: 'pointer', textAlign: 'left',
    display: 'flex', flexDirection: 'column', gap: '0.4rem',
  },
  cardSelected: { boxShadow: '0 0 0 2px #3b82f6', borderColor: '#3b82f6' },
  cardName: { fontWeight: 600, fontSize: '0.9rem', color: '#1e293b' },
  cardAddress: { fontSize: '0.75rem', color: '#94a3b8' },
  cardStats: { display: 'flex', gap: '1rem', fontSize: '0.75rem', color: '#64748b', marginTop: '0.25rem' },
  mesaPanel: {
    marginTop: '2rem', background: '#fff', borderRadius: '12px', padding: '1.5rem',
    border: '1px solid #e2e8f0', boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
  },
  mesaPanelTitle: { margin: '0 0 1rem', fontSize: '1.05rem', color: '#1e293b' },
  mesaGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '0.5rem' },
  mesaCard: {
    background: '#f8fafc', borderRadius: '8px', padding: '0.75rem',
    border: '1px solid #e2e8f0',
  },
  mesaHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' },
  mesaNumber: { fontWeight: 600, fontSize: '0.85rem', color: '#1e293b' },
  mesaStatus: { padding: '0.15rem 0.5rem', borderRadius: '10px', fontSize: '0.7rem', fontWeight: 600 },
  mesaElectores: { fontSize: '0.75rem', color: '#64748b' },
  personeroInfo: { fontSize: '0.72rem', color: '#3b82f6', marginTop: '0.25rem' },
};
