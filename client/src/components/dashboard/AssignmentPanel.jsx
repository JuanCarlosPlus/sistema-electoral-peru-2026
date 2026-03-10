import { useState } from 'react';
import { assignmentAPI, personeroAPI } from '../../utils/api';
import { formatNumber } from '../../utils/coverage';

export default function AssignmentPanel() {
  const [autoAssignLoading, setAutoAssignLoading] = useState(false);
  const [autoAssignResult, setAutoAssignResult] = useState(null);
  const [logs, setLogs] = useState([]);
  const [logsLoading, setLogsLoading] = useState(false);
  const [personeroStats, setPersoneroStats] = useState(null);

  // Manual assign state
  const [manualDni, setManualDni] = useState('');
  const [manualMesa, setManualMesa] = useState('');
  const [manualMsg, setManualMsg] = useState('');

  const handleAutoAssign = async () => {
    if (!confirm('¿Ejecutar auto-asignación para todos los personeros pendientes?')) return;
    setAutoAssignLoading(true);
    try {
      const res = await assignmentAPI.autoAssign();
      setAutoAssignResult(res.data.stats);
      loadPersoneroStats();
    } catch (err) {
      alert('Error: ' + (err.response?.data?.error || err.message));
    } finally {
      setAutoAssignLoading(false);
    }
  };

  const handleManualAssign = async (e) => {
    e.preventDefault();
    setManualMsg('');
    try {
      // First find personero by DNI
      const pRes = await personeroAPI.getByDni(manualDni);
      const personeroId = pRes.data._id;
      await assignmentAPI.assign(personeroId, manualMesa.padStart(6, '0'));
      setManualMsg('✅ Asignación exitosa');
      setManualDni('');
      setManualMesa('');
    } catch (err) {
      setManualMsg('❌ ' + (err.response?.data?.error || err.message));
    }
  };

  const loadLogs = async () => {
    setLogsLoading(true);
    try {
      const res = await assignmentAPI.log({ limit: 50 });
      setLogs(res.data.logs);
    } catch (err) {
      console.error(err);
    } finally {
      setLogsLoading(false);
    }
  };

  const loadPersoneroStats = async () => {
    try {
      const res = await personeroAPI.stats();
      setPersoneroStats(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  // Load stats on first render
  useState(() => { loadPersoneroStats(); });

  return (
    <div>
      {/* Stats summary */}
      {personeroStats && (
        <div style={styles.statsRow}>
          <div style={styles.statCard}>
            <span style={styles.statValue}>{formatNumber(personeroStats.total)}</span>
            <span style={styles.statLabel}>Total Personeros</span>
          </div>
          <div style={styles.statCard}>
            <span style={{ ...styles.statValue, color: '#9ca3af' }}>{formatNumber(personeroStats.pendiente)}</span>
            <span style={styles.statLabel}>Pendientes</span>
          </div>
          <div style={styles.statCard}>
            <span style={{ ...styles.statValue, color: '#3b82f6' }}>{formatNumber(personeroStats.asignado)}</span>
            <span style={styles.statLabel}>Asignados</span>
          </div>
          <div style={styles.statCard}>
            <span style={{ ...styles.statValue, color: '#f59e0b' }}>{formatNumber(personeroStats.reserva)}</span>
            <span style={styles.statLabel}>Reserva</span>
          </div>
          <div style={styles.statCard}>
            <span style={{ ...styles.statValue, color: '#22c55e' }}>{formatNumber(personeroStats.confirmado)}</span>
            <span style={styles.statLabel}>Confirmados</span>
          </div>
        </div>
      )}

      <div style={styles.grid}>
        {/* Auto-assign */}
        <div style={styles.panel}>
          <h3 style={styles.panelTitle}>⚡ Auto-Asignación</h3>
          <p style={styles.panelDesc}>
            Asigna automáticamente personeros pendientes a mesas vacías en su local de votación.
          </p>
          <button
            onClick={handleAutoAssign}
            disabled={autoAssignLoading}
            style={{ ...styles.btn, opacity: autoAssignLoading ? 0.6 : 1 }}
          >
            {autoAssignLoading ? '⏳ Procesando...' : '🚀 Ejecutar Auto-Asignación'}
          </button>

          {autoAssignResult && (
            <div style={styles.result}>
              <div>✅ Asignados: <strong>{autoAssignResult.assigned}</strong></div>
              <div>🔄 Reserva: <strong>{autoAssignResult.reserve}</strong></div>
              <div>❓ No encontrados: <strong>{autoAssignResult.notFound}</strong></div>
              {autoAssignResult.errors?.length > 0 && (
                <div style={{ color: '#dc2626' }}>Errores: {autoAssignResult.errors.length}</div>
              )}
            </div>
          )}
        </div>

        {/* Manual assign */}
        <div style={styles.panel}>
          <h3 style={styles.panelTitle}>✋ Asignación Manual</h3>
          <form onSubmit={handleManualAssign} style={styles.manualForm}>
            <div style={styles.field}>
              <label style={styles.label}>DNI del Personero</label>
              <input
                type="text"
                maxLength={8}
                value={manualDni}
                onChange={e => setManualDni(e.target.value.replace(/\D/g, ''))}
                style={styles.input}
                placeholder="12345678"
                required
              />
            </div>
            <div style={styles.field}>
              <label style={styles.label}>Nro. de Mesa</label>
              <input
                type="text"
                maxLength={6}
                value={manualMesa}
                onChange={e => setManualMesa(e.target.value.replace(/\D/g, ''))}
                style={styles.input}
                placeholder="000123"
                required
              />
            </div>
            <button type="submit" style={styles.btnSecondary}>Asignar</button>
            {manualMsg && <div style={styles.manualMsg}>{manualMsg}</div>}
          </form>
        </div>
      </div>

      {/* Assignment Log */}
      <div style={styles.logPanel}>
        <div style={styles.logHeader}>
          <h3 style={styles.panelTitle}>📋 Historial de Asignaciones</h3>
          <button onClick={loadLogs} disabled={logsLoading} style={styles.btnSmall}>
            {logsLoading ? 'Cargando...' : 'Cargar historial'}
          </button>
        </div>
        {logs.length > 0 && (
          <table style={styles.table}>
            <thead>
              <tr>
                <th style={styles.th}>Fecha</th>
                <th style={styles.th}>Acción</th>
                <th style={styles.th}>Personero</th>
                <th style={styles.th}>Mesa</th>
                <th style={styles.th}>Realizado por</th>
              </tr>
            </thead>
            <tbody>
              {logs.map(log => (
                <tr key={log._id}>
                  <td style={styles.td}>{new Date(log.createdAt).toLocaleString('es-PE')}</td>
                  <td style={styles.td}>
                    <span style={{
                      ...styles.actionBadge,
                      background: log.action === 'assign' ? '#dbeafe' : log.action === 'confirm' ? '#dcfce7' : '#fee2e2',
                      color: log.action === 'assign' ? '#2563eb' : log.action === 'confirm' ? '#16a34a' : '#dc2626',
                    }}>
                      {log.action}
                    </span>
                  </td>
                  <td style={styles.td}>
                    {log.personeroId ? `${log.personeroId.dni} - ${log.personeroId.nombres}` : '-'}
                  </td>
                  <td style={styles.td}>{log.mesa || '-'}</td>
                  <td style={styles.td}>{log.performedBy?.name || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

const styles = {
  statsRow: { display: 'flex', gap: '0.75rem', marginBottom: '1.5rem', flexWrap: 'wrap' },
  statCard: {
    flex: 1, minWidth: '120px', background: '#fff', borderRadius: '10px', padding: '1rem',
    textAlign: 'center', border: '1px solid #e2e8f0',
  },
  statValue: { display: 'block', fontSize: '1.5rem', fontWeight: 700, color: '#1e293b' },
  statLabel: { fontSize: '0.75rem', color: '#94a3b8' },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1rem', marginBottom: '1.5rem' },
  panel: {
    background: '#fff', borderRadius: '12px', padding: '1.5rem',
    border: '1px solid #e2e8f0', boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
  },
  panelTitle: { margin: '0 0 0.75rem', fontSize: '1rem', fontWeight: 600, color: '#1e293b' },
  panelDesc: { fontSize: '0.85rem', color: '#64748b', marginBottom: '1rem' },
  btn: {
    width: '100%', padding: '0.75rem', background: '#c62828', color: '#fff',
    border: 'none', borderRadius: '8px', fontSize: '0.95rem', fontWeight: 600, cursor: 'pointer',
  },
  btnSecondary: {
    padding: '0.65rem 1.5rem', background: '#2563eb', color: '#fff',
    border: 'none', borderRadius: '8px', fontSize: '0.9rem', fontWeight: 600, cursor: 'pointer',
  },
  btnSmall: {
    padding: '0.4rem 1rem', background: '#f1f5f9', color: '#475569',
    border: '1px solid #e2e8f0', borderRadius: '6px', fontSize: '0.8rem', cursor: 'pointer',
  },
  result: {
    marginTop: '1rem', padding: '1rem', background: '#f0fdf4',
    borderRadius: '8px', fontSize: '0.85rem', display: 'flex', flexDirection: 'column', gap: '0.25rem',
  },
  manualForm: { display: 'flex', flexDirection: 'column', gap: '0.75rem' },
  field: { display: 'flex', flexDirection: 'column', gap: '0.3rem' },
  label: { fontSize: '0.8rem', fontWeight: 600, color: '#334155' },
  input: { padding: '0.6rem 0.8rem', border: '1.5px solid #e2e8f0', borderRadius: '8px', fontSize: '0.9rem' },
  manualMsg: { fontSize: '0.85rem', padding: '0.5rem' },
  logPanel: {
    background: '#fff', borderRadius: '12px', padding: '1.5rem',
    border: '1px solid #e2e8f0', boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
  },
  logHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' },
  table: { width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' },
  th: { textAlign: 'left', padding: '0.5rem', borderBottom: '2px solid #e2e8f0', color: '#64748b', fontWeight: 600 },
  td: { padding: '0.5rem', borderBottom: '1px solid #f1f5f9', color: '#334155' },
  actionBadge: { padding: '0.15rem 0.5rem', borderRadius: '10px', fontSize: '0.72rem', fontWeight: 600 },
};
