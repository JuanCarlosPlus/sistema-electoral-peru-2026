import { useState, useEffect } from 'react';
import { directivoAPI, cargoAPI, personeroAPI } from '../../utils/api';
import { useAuth } from '../../context/AuthContext';

export default function DirectivosView() {
  const { user } = useAuth();
  const [directivos, setDirectivos] = useState([]);
  const [cargos, setCargos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [filterCargo, setFilterCargo] = useState('');
  const [search, setSearch] = useState('');

  const [form, setForm] = useState({
    dni: '', nombres: '', apellidoPaterno: '', apellidoMaterno: '',
    telefono: '', correo: '', password: '', cargoId: '',
    referidoPor: '', region: '', distrito: '', ubigeo: '',
  });
  const [dniLookedUp, setDniLookedUp] = useState(false);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [dirRes, cargoRes] = await Promise.all([directivoAPI.list(), cargoAPI.list()]);
      setDirectivos(dirRes.data.data);
      setCargos(cargoRes.data.data);
    } catch (err) {
      setError('Error al cargar datos');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const handleLookupDni = async () => {
    if (form.dni.length !== 8) return;
    try {
      const { data } = await personeroAPI.lookupDni(form.dni);
      const info = data.data;
      if (info) {
        setForm(f => ({
          ...f,
          nombres: info.nombres || '',
          apellidoPaterno: info.apellidoPaterno || info.apellido_paterno || '',
          apellidoMaterno: info.apellidoMaterno || info.apellido_materno || '',
        }));
        setDniLookedUp(true);
      }
    } catch {
      // DNI lookup failed, user can type manually
    }
  };

  const openNewModal = () => {
    setForm({
      dni: '', nombres: '', apellidoPaterno: '', apellidoMaterno: '',
      telefono: '', correo: '', password: '', cargoId: cargos[0]?._id || '',
      referidoPor: user?.dni || '', region: '', distrito: '', ubigeo: '',
    });
    setDniLookedUp(false);
    setError('');
    setSuccess('');
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await directivoAPI.create(form);
      setSuccess('Directivo registrado exitosamente');
      setShowModal(false);
      fetchData();
    } catch (err) {
      setError(err.response?.data?.error || 'Error al registrar directivo');
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('¿Desactivar este directivo?')) return;
    try {
      await directivoAPI.delete(id);
      fetchData();
    } catch {
      setError('Error al desactivar directivo');
    }
  };

  const filtered = directivos.filter(d => {
    const matchCargo = !filterCargo || d.cargoId?._id === filterCargo;
    const text = search.toLowerCase();
    const matchSearch = !text || d.dni.includes(text) ||
      `${d.nombres} ${d.apellidoPaterno}`.toLowerCase().includes(text);
    return matchCargo && matchSearch;
  });

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h2 style={styles.title}>👔 Directivos del Partido</h2>
        <button style={styles.addBtn} onClick={openNewModal}>+ Nuevo Directivo</button>
      </div>

      {error && <div style={styles.error}>{error}</div>}
      {success && <div style={styles.success}>{success}</div>}

      <div style={styles.toolbar}>
        <input style={styles.search} placeholder="Buscar por DNI o nombre..." value={search} onChange={e => setSearch(e.target.value)} />
        <select style={styles.select} value={filterCargo} onChange={e => setFilterCargo(e.target.value)}>
          <option value="">Todos los cargos</option>
          {cargos.map(c => <option key={c._id} value={c._id}>{c.nombre}</option>)}
        </select>
        <span style={styles.count}>{filtered.length} directivos</span>
      </div>

      {loading ? (
        <p style={styles.loading}>Cargando...</p>
      ) : (
        <div style={styles.tableWrap}>
          <table style={styles.table}>
            <thead>
              <tr>
                <th style={styles.th}>DNI</th>
                <th style={styles.th}>Nombre</th>
                <th style={styles.th}>Cargo</th>
                <th style={styles.th}>Referido por</th>
                <th style={styles.th}>Región</th>
                <th style={styles.th}>Teléfono</th>
                <th style={{ ...styles.th, textAlign: 'center' }}>Estado</th>
                <th style={{ ...styles.th, textAlign: 'center' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((d) => (
                <tr key={d._id} style={styles.tr}>
                  <td style={{ ...styles.td, fontFamily: 'monospace', fontWeight: 600 }}>{d.dni}</td>
                  <td style={styles.td}>{d.nombres} {d.apellidoPaterno} {d.apellidoMaterno || ''}</td>
                  <td style={styles.td}>
                    <span style={styles.cargoBadge}>{d.cargoId?.nombre || '—'}</span>
                  </td>
                  <td style={{ ...styles.td, fontFamily: 'monospace' }}>{d.referidoPor || '—'}</td>
                  <td style={styles.td}>{d.region || '—'}</td>
                  <td style={styles.td}>{d.telefono || '—'}</td>
                  <td style={{ ...styles.td, textAlign: 'center' }}>
                    {d.activo ? <span style={styles.badgeActive}>Activo</span> : <span style={styles.badgeInactive}>Inactivo</span>}
                  </td>
                  <td style={{ ...styles.td, textAlign: 'center' }}>
                    <button style={styles.delBtn} onClick={() => handleDelete(d._id)}>Desactivar</button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={8} style={{ ...styles.td, textAlign: 'center', color: '#94a3b8' }}>No hay directivos registrados</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div style={styles.overlay} onClick={() => setShowModal(false)}>
          <div style={styles.modal} onClick={e => e.stopPropagation()}>
            <h3 style={styles.modalTitle}>Registrar Nuevo Directivo</h3>
            <form onSubmit={handleSubmit} style={styles.form}>
              <div style={styles.row}>
                <div style={styles.field}>
                  <label style={styles.label}>DNI</label>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <input style={{ ...styles.input, flex: 1 }} value={form.dni} onChange={e => setForm({ ...form, dni: e.target.value })} maxLength={8} required placeholder="12345678" />
                    <button type="button" style={styles.lookupBtn} onClick={handleLookupDni} disabled={form.dni.length !== 8}>Buscar</button>
                  </div>
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>Cargo</label>
                  <select style={styles.input} value={form.cargoId} onChange={e => setForm({ ...form, cargoId: e.target.value })} required>
                    <option value="">Seleccionar...</option>
                    {cargos.map(c => <option key={c._id} value={c._id}>{c.nombre} (Nivel {c.nivel})</option>)}
                  </select>
                </div>
              </div>

              <div style={styles.row}>
                <div style={styles.field}>
                  <label style={styles.label}>Nombres</label>
                  <input style={styles.input} value={form.nombres} onChange={e => setForm({ ...form, nombres: e.target.value })} required />
                </div>
              </div>
              <div style={styles.row}>
                <div style={styles.field}>
                  <label style={styles.label}>Apellido Paterno</label>
                  <input style={styles.input} value={form.apellidoPaterno} onChange={e => setForm({ ...form, apellidoPaterno: e.target.value })} required />
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>Apellido Materno</label>
                  <input style={styles.input} value={form.apellidoMaterno} onChange={e => setForm({ ...form, apellidoMaterno: e.target.value })} />
                </div>
              </div>
              <div style={styles.row}>
                <div style={styles.field}>
                  <label style={styles.label}>Teléfono</label>
                  <input style={styles.input} value={form.telefono} onChange={e => setForm({ ...form, telefono: e.target.value })} placeholder="999888777" />
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>Correo</label>
                  <input style={styles.input} type="email" value={form.correo} onChange={e => setForm({ ...form, correo: e.target.value })} />
                </div>
              </div>
              <div style={styles.row}>
                <div style={styles.field}>
                  <label style={styles.label}>Contraseña</label>
                  <input style={styles.input} type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} required minLength={6} placeholder="Mínimo 6 caracteres" />
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>Referido por (DNI)</label>
                  <input style={styles.input} value={form.referidoPor} onChange={e => setForm({ ...form, referidoPor: e.target.value })} placeholder="DNI del directivo que registra" />
                </div>
              </div>
              <div style={styles.row}>
                <div style={styles.field}>
                  <label style={styles.label}>Región (opcional)</label>
                  <input style={styles.input} value={form.region} onChange={e => setForm({ ...form, region: e.target.value })} placeholder="Para coordinadores regionales" />
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>Distrito (opcional)</label>
                  <input style={styles.input} value={form.distrito} onChange={e => setForm({ ...form, distrito: e.target.value })} placeholder="Para coordinadores distritales" />
                </div>
              </div>

              {error && <div style={styles.error}>{error}</div>}

              <div style={styles.formActions}>
                <button type="submit" style={styles.saveBtn}>Registrar Directivo</button>
                <button type="button" style={styles.cancelBtn} onClick={() => setShowModal(false)}>Cancelar</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

const styles = {
  container: { padding: '1.5rem' },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' },
  title: { margin: 0, fontSize: '1.4rem', color: '#1e293b' },
  addBtn: { padding: '0.5rem 1rem', background: '#1e40af', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 500 },
  toolbar: { display: 'flex', gap: '0.75rem', marginBottom: '1rem', alignItems: 'center', flexWrap: 'wrap' },
  search: { padding: '0.4rem 0.75rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.85rem', flex: '0 1 250px' },
  select: { padding: '0.4rem 0.75rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.85rem' },
  count: { fontSize: '0.78rem', color: '#94a3b8' },
  error: { background: '#fef2f2', color: '#dc2626', padding: '0.75rem 1rem', borderRadius: '8px', marginBottom: '1rem', fontSize: '0.85rem' },
  success: { background: '#f0fdf4', color: '#16a34a', padding: '0.75rem 1rem', borderRadius: '8px', marginBottom: '1rem', fontSize: '0.85rem' },
  loading: { textAlign: 'center', color: '#94a3b8', padding: '2rem' },
  tableWrap: { background: '#fff', borderRadius: '10px', border: '1px solid #e2e8f0', overflow: 'auto', boxShadow: '0 1px 3px rgba(0,0,0,0.06)' },
  table: { width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' },
  th: { padding: '0.65rem 0.75rem', borderBottom: '2px solid #e2e8f0', fontWeight: 600, color: '#475569', fontSize: '0.78rem', textTransform: 'uppercase', background: '#f8fafc', textAlign: 'left', whiteSpace: 'nowrap' },
  tr: { transition: 'background 0.1s' },
  td: { padding: '0.55rem 0.75rem', borderBottom: '1px solid #f1f5f9', color: '#334155', whiteSpace: 'nowrap' },
  cargoBadge: { background: '#ede9fe', color: '#7c3aed', padding: '0.15rem 0.5rem', borderRadius: '10px', fontSize: '0.75rem', fontWeight: 600 },
  badgeActive: { background: '#dcfce7', color: '#16a34a', padding: '0.15rem 0.5rem', borderRadius: '10px', fontSize: '0.75rem', fontWeight: 600 },
  badgeInactive: { background: '#fef2f2', color: '#dc2626', padding: '0.15rem 0.5rem', borderRadius: '10px', fontSize: '0.75rem', fontWeight: 600 },
  delBtn: { padding: '0.3rem 0.6rem', background: '#dc2626', color: '#fff', border: 'none', borderRadius: '5px', cursor: 'pointer', fontSize: '0.75rem' },
  // Modal
  overlay: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 },
  modal: { background: '#fff', borderRadius: '12px', padding: '1.5rem', width: '90%', maxWidth: '650px', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 20px 60px rgba(0,0,0,0.2)' },
  modalTitle: { margin: '0 0 1.25rem', fontSize: '1.15rem', color: '#1e293b' },
  form: { display: 'flex', flexDirection: 'column', gap: '0.75rem' },
  row: { display: 'flex', gap: '0.75rem', flexWrap: 'wrap' },
  field: { flex: 1, minWidth: '200px' },
  label: { display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#475569', marginBottom: '0.3rem' },
  input: { width: '100%', padding: '0.5rem 0.75rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.85rem', boxSizing: 'border-box' },
  lookupBtn: { padding: '0.5rem 0.75rem', background: '#f59e0b', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 500, whiteSpace: 'nowrap' },
  formActions: { display: 'flex', gap: '0.75rem', marginTop: '0.75rem' },
  saveBtn: { padding: '0.55rem 1.5rem', background: '#16a34a', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 600, fontSize: '0.9rem' },
  cancelBtn: { padding: '0.55rem 1.5rem', background: '#94a3b8', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 500 },
};
