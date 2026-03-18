import { useState, useEffect } from 'react';
import { invitacionAPI, parametroAPI, personeroAPI } from '../../utils/api';

export default function InvitacionesView() {
  const [invitaciones, setInvitaciones] = useState([]);
  const [stats, setStats] = useState(null);
  const [smsTexto, setSmsTexto] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [form, setForm] = useState({ dni: '', telefono: '', nombres: '', apellidos: '', invitadoPor: '' });
  const [smsPreview, setSmsPreview] = useState('');

  const fetchData = async () => {
    try {
      setLoading(true);
      const [invRes, statsRes, paramRes] = await Promise.all([
        invitacionAPI.list(),
        invitacionAPI.stats(),
        parametroAPI.get('SMS_INVITACION').catch(() => null),
      ]);
      setInvitaciones(invRes.data.data);
      setStats(statsRes.data.data);
      if (paramRes?.data?.data?.valor) {
        setSmsTexto(paramRes.data.data.valor);
      }
    } catch (err) {
      setError('Error al cargar datos');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  // Update preview when form changes
  useEffect(() => {
    if (smsTexto) {
      const nombre = [form.nombres, form.apellidos].filter(Boolean).join(' ') || 'Estimado(a)';
      setSmsPreview(
        smsTexto
          .replace(/\{nombre\}/g, nombre)
          .replace(/\{dni\}/g, form.dni || '--------')
          .replace(/\{telefono\}/g, form.telefono || '---------')
      );
    }
  }, [form, smsTexto]);

  const handleLookupDni = async () => {
    if (form.dni.length !== 8) return;
    try {
      const { data } = await personeroAPI.lookupDni(form.dni);
      const info = data.data;
      if (info) {
        setForm(f => ({
          ...f,
          nombres: info.nombres || '',
          apellidos: [info.apellidoPaterno || info.apellido_paterno || '', info.apellidoMaterno || info.apellido_materno || ''].filter(Boolean).join(' '),
        }));
      }
    } catch {
      // manual input
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      if (!form.dni || !form.telefono) {
        return setError('DNI y teléfono son requeridos');
      }
      await invitacionAPI.create(form);
      setSuccess('Invitación registrada exitosamente');
      setForm({ dni: '', telefono: '', nombres: '', apellidos: '', invitadoPor: form.invitadoPor });
      fetchData();
    } catch (err) {
      setError(err.response?.data?.error || 'Error al crear invitación');
    }
  };

  const estadoColor = {
    pendiente: { bg: '#fef3c7', color: '#d97706' },
    enviado: { bg: '#dbeafe', color: '#2563eb' },
    registrado: { bg: '#dcfce7', color: '#16a34a' },
    error: { bg: '#fef2f2', color: '#dc2626' },
  };

  return (
    <div style={styles.container}>
      <h2 style={styles.title}>✉️ Invitaciones</h2>

      {/* Stats */}
      {stats && (
        <div style={styles.statsRow}>
          <div style={styles.statCard}>
            <div style={styles.statNum}>{stats.total}</div>
            <div style={styles.statLabel}>Total</div>
          </div>
          <div style={styles.statCard}>
            <div style={{ ...styles.statNum, color: '#d97706' }}>{stats.pendientes}</div>
            <div style={styles.statLabel}>Pendientes</div>
          </div>
          <div style={styles.statCard}>
            <div style={{ ...styles.statNum, color: '#2563eb' }}>{stats.enviadas}</div>
            <div style={styles.statLabel}>Enviadas</div>
          </div>
          <div style={styles.statCard}>
            <div style={{ ...styles.statNum, color: '#16a34a' }}>{stats.registradas}</div>
            <div style={styles.statLabel}>Registradas</div>
          </div>
          <div style={styles.statCard}>
            <div style={{ ...styles.statNum, color: '#7c3aed' }}>{stats.hoy}</div>
            <div style={styles.statLabel}>Hoy</div>
          </div>
        </div>
      )}

      {error && <div style={styles.error}>{error}</div>}
      {success && <div style={styles.success}>{success}</div>}

      {/* Form */}
      <div style={styles.formCard}>
        <h3 style={styles.formTitle}>Nueva Invitación</h3>
        <form onSubmit={handleSubmit} style={styles.form}>
          <div style={styles.row}>
            <div style={styles.field}>
              <label style={styles.label}>DNI del Invitado</label>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <input style={{ ...styles.input, flex: 1 }} value={form.dni} onChange={e => setForm({ ...form, dni: e.target.value })} maxLength={8} required placeholder="12345678" />
                <button type="button" style={styles.lookupBtn} onClick={handleLookupDni} disabled={form.dni.length !== 8}>Buscar</button>
              </div>
            </div>
            <div style={styles.field}>
              <label style={styles.label}>Teléfono</label>
              <input style={styles.input} value={form.telefono} onChange={e => setForm({ ...form, telefono: e.target.value })} required placeholder="999888777" />
            </div>
          </div>
          <div style={styles.row}>
            <div style={styles.field}>
              <label style={styles.label}>Nombres</label>
              <input style={styles.input} value={form.nombres} onChange={e => setForm({ ...form, nombres: e.target.value })} />
            </div>
            <div style={styles.field}>
              <label style={styles.label}>Apellidos</label>
              <input style={styles.input} value={form.apellidos} onChange={e => setForm({ ...form, apellidos: e.target.value })} />
            </div>
          </div>
          <div style={styles.field}>
            <label style={styles.label}>Invitado por (DNI del directivo)</label>
            <input style={styles.input} value={form.invitadoPor} onChange={e => setForm({ ...form, invitadoPor: e.target.value })} required placeholder="DNI del directivo que invita" />
          </div>

          {/* SMS Preview */}
          {smsPreview && (
            <div style={styles.smsPreview}>
              <label style={styles.label}>📱 Preview del SMS:</label>
              <div style={styles.smsText}>{smsPreview}</div>
            </div>
          )}

          <button type="submit" style={styles.saveBtn}>Enviar Invitación</button>
        </form>
      </div>

      {/* Table */}
      <div style={styles.tableWrap}>
        <div style={styles.tableHeader}>
          <span style={{ fontWeight: 600, color: '#334155' }}>Historial de Invitaciones</span>
          <span style={styles.count}>{invitaciones.length} registros</span>
        </div>
        <table style={styles.table}>
          <thead>
            <tr>
              <th style={styles.th}>Fecha</th>
              <th style={styles.th}>DNI</th>
              <th style={styles.th}>Nombre</th>
              <th style={styles.th}>Tel\u00e9fono</th>
              <th style={styles.th}>Usuario</th>
              <th style={styles.th}>Password</th>
              <th style={styles.th}>Invitado por</th>
              <th style={{ ...styles.th, textAlign: 'center' }}>Estado</th>
            </tr>
          </thead>
          <tbody>
            {invitaciones.map((inv) => (
              <tr key={inv._id} style={styles.tr}>
                <td style={styles.td}>{new Date(inv.createdAt).toLocaleDateString('es-PE')}</td>
                <td style={{ ...styles.td, fontFamily: 'monospace' }}>{inv.dni}</td>
                <td style={styles.td}>{[inv.nombres, inv.apellidos].filter(Boolean).join(' ') || '—'}</td>
                <td style={styles.td}>{inv.telefono}</td>
                <td style={{ ...styles.td, fontFamily: 'monospace', color: '#1e40af' }}>{inv.usuario || '\u2014'}</td>
                <td style={{ ...styles.td, fontFamily: 'monospace', color: '#7c3aed' }}>{inv.password || '\u2014'}</td>
                <td style={{ ...styles.td, fontFamily: 'monospace' }}>{inv.invitadoPor}</td>
                <td style={{ ...styles.td, textAlign: 'center' }}>
                  <span style={{
                    padding: '0.15rem 0.5rem',
                    borderRadius: '10px',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    background: estadoColor[inv.estado]?.bg || '#f1f5f9',
                    color: estadoColor[inv.estado]?.color || '#64748b',
                  }}>
                    {inv.estado}
                  </span>
                </td>
              </tr>
            ))}
            {invitaciones.length === 0 && (
              <tr><td colSpan={8} style={{ ...styles.td, textAlign: 'center', color: '#94a3b8' }}>No hay invitaciones registradas</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const styles = {
  container: { padding: '1.5rem' },
  title: { margin: '0 0 1.5rem', fontSize: '1.4rem', color: '#1e293b' },
  statsRow: { display: 'flex', gap: '0.75rem', marginBottom: '1.5rem', flexWrap: 'wrap' },
  statCard: { background: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '0.75rem 1.25rem', minWidth: '100px', textAlign: 'center', boxShadow: '0 1px 3px rgba(0,0,0,0.06)' },
  statNum: { fontSize: '1.5rem', fontWeight: 700, color: '#1e293b' },
  statLabel: { fontSize: '0.75rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.03em' },
  error: { background: '#fef2f2', color: '#dc2626', padding: '0.75rem 1rem', borderRadius: '8px', marginBottom: '1rem', fontSize: '0.85rem' },
  success: { background: '#f0fdf4', color: '#16a34a', padding: '0.75rem 1rem', borderRadius: '8px', marginBottom: '1rem', fontSize: '0.85rem' },
  formCard: { background: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '1.25rem', marginBottom: '1.5rem', boxShadow: '0 1px 3px rgba(0,0,0,0.06)' },
  formTitle: { margin: '0 0 1rem', fontSize: '1.05rem', color: '#334155' },
  form: { display: 'flex', flexDirection: 'column', gap: '0.75rem' },
  row: { display: 'flex', gap: '0.75rem', flexWrap: 'wrap' },
  field: { flex: 1, minWidth: '200px' },
  label: { display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#475569', marginBottom: '0.3rem' },
  input: { width: '100%', padding: '0.5rem 0.75rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.85rem', boxSizing: 'border-box' },
  lookupBtn: { padding: '0.5rem 0.75rem', background: '#f59e0b', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 500, whiteSpace: 'nowrap' },
  smsPreview: { background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '8px', padding: '0.75rem' },
  smsText: { fontSize: '0.85rem', color: '#166534', lineHeight: 1.5, marginTop: '0.3rem' },
  saveBtn: { padding: '0.55rem 1.5rem', background: '#16a34a', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 600, fontSize: '0.9rem', alignSelf: 'flex-start' },
  count: { fontSize: '0.78rem', color: '#94a3b8' },
  tableWrap: { background: '#fff', borderRadius: '10px', border: '1px solid #e2e8f0', overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,0.06)' },
  tableHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.75rem 1rem', borderBottom: '1px solid #e2e8f0' },
  table: { width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' },
  th: { padding: '0.6rem 0.75rem', borderBottom: '2px solid #e2e8f0', fontWeight: 600, color: '#475569', fontSize: '0.78rem', textTransform: 'uppercase', background: '#f8fafc', textAlign: 'left', whiteSpace: 'nowrap' },
  tr: { transition: 'background 0.1s' },
  td: { padding: '0.55rem 0.75rem', borderBottom: '1px solid #f1f5f9', color: '#334155', whiteSpace: 'nowrap' },
};
