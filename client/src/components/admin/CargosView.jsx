import { useState, useEffect } from 'react';
import { cargoAPI } from '../../utils/api';

export default function CargosView() {
  const [cargos, setCargos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState({ nombre: '', nivel: '', puedeRegistrar: true });

  const fetchCargos = async () => {
    try {
      setLoading(true);
      const { data } = await cargoAPI.list();
      setCargos(data.data);
    } catch (err) {
      setError('Error al cargar cargos');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchCargos(); }, []);

  const handleSeed = async () => {
    try {
      const { data } = await cargoAPI.seed();
      alert(data.message);
      fetchCargos();
    } catch (err) {
      setError('Error al crear cargos por defecto');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = { nombre: form.nombre, nivel: Number(form.nivel), puedeRegistrar: form.puedeRegistrar };
      if (editId) {
        await cargoAPI.update(editId, payload);
      } else {
        await cargoAPI.create(payload);
      }
      setShowForm(false);
      setEditId(null);
      setForm({ nombre: '', nivel: '', puedeRegistrar: true });
      fetchCargos();
    } catch (err) {
      setError(err.response?.data?.error || 'Error al guardar cargo');
    }
  };

  const handleEdit = (cargo) => {
    setEditId(cargo._id);
    setForm({ nombre: cargo.nombre, nivel: cargo.nivel, puedeRegistrar: cargo.puedeRegistrar });
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!confirm('¿Desactivar este cargo?')) return;
    try {
      await cargoAPI.delete(id);
      fetchCargos();
    } catch (err) {
      setError('Error al desactivar cargo');
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h2 style={styles.title}>🏛️ Cargos del Partido</h2>
        <div style={styles.actions}>
          <button style={styles.seedBtn} onClick={handleSeed}>Crear Cargos por Defecto</button>
          <button style={styles.addBtn} onClick={() => { setShowForm(true); setEditId(null); setForm({ nombre: '', nivel: '', puedeRegistrar: true }); }}>
            + Nuevo Cargo
          </button>
        </div>
      </div>

      {error && <div style={styles.error}>{error}</div>}

      {showForm && (
        <div style={styles.formCard}>
          <h3 style={styles.formTitle}>{editId ? 'Editar Cargo' : 'Nuevo Cargo'}</h3>
          <form onSubmit={handleSubmit} style={styles.form}>
            <div style={styles.field}>
              <label style={styles.label}>Nombre del Cargo</label>
              <input style={styles.input} value={form.nombre} onChange={e => setForm({ ...form, nombre: e.target.value })} required placeholder="Ej: Coordinador Regional" />
            </div>
            <div style={styles.row}>
              <div style={styles.field}>
                <label style={styles.label}>Nivel Jerárquico</label>
                <input style={styles.input} type="number" min="1" value={form.nivel} onChange={e => setForm({ ...form, nivel: e.target.value })} required placeholder="1 = más alto" />
              </div>
              <div style={{ ...styles.field, display: 'flex', alignItems: 'center', gap: '0.5rem', paddingTop: '1.5rem' }}>
                <input type="checkbox" checked={form.puedeRegistrar} onChange={e => setForm({ ...form, puedeRegistrar: e.target.checked })} />
                <label style={styles.label}>Puede registrar directivos</label>
              </div>
            </div>
            <div style={styles.formActions}>
              <button type="submit" style={styles.saveBtn}>Guardar</button>
              <button type="button" style={styles.cancelBtn} onClick={() => { setShowForm(false); setEditId(null); }}>Cancelar</button>
            </div>
          </form>
        </div>
      )}

      {loading ? (
        <p style={styles.loading}>Cargando...</p>
      ) : (
        <div style={styles.tableWrap}>
          <table style={styles.table}>
            <thead>
              <tr>
                <th style={styles.th}>Nivel</th>
                <th style={styles.th}>Nombre del Cargo</th>
                <th style={{ ...styles.th, textAlign: 'center' }}>Puede Registrar</th>
                <th style={{ ...styles.th, textAlign: 'center' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {cargos.map((c) => (
                <tr key={c._id} style={styles.tr}>
                  <td style={{ ...styles.td, textAlign: 'center', fontWeight: 600 }}>{c.nivel}</td>
                  <td style={styles.td}>{c.nombre}</td>
                  <td style={{ ...styles.td, textAlign: 'center' }}>
                    {c.puedeRegistrar ? <span style={styles.badgeYes}>Sí</span> : <span style={styles.badgeNo}>No</span>}
                  </td>
                  <td style={{ ...styles.td, textAlign: 'center' }}>
                    <button style={styles.editBtn} onClick={() => handleEdit(c)}>Editar</button>
                    <button style={styles.delBtn} onClick={() => handleDelete(c._id)}>Desactivar</button>
                  </td>
                </tr>
              ))}
              {cargos.length === 0 && (
                <tr><td colSpan={4} style={{ ...styles.td, textAlign: 'center', color: '#94a3b8' }}>No hay cargos registrados. Use "Crear Cargos por Defecto".</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

const styles = {
  container: { padding: '1.5rem' },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' },
  title: { margin: 0, fontSize: '1.4rem', color: '#1e293b' },
  actions: { display: 'flex', gap: '0.75rem' },
  seedBtn: { padding: '0.5rem 1rem', background: '#f59e0b', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 500 },
  addBtn: { padding: '0.5rem 1rem', background: '#1e40af', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 500 },
  error: { background: '#fef2f2', color: '#dc2626', padding: '0.75rem 1rem', borderRadius: '8px', marginBottom: '1rem', fontSize: '0.85rem' },
  formCard: { background: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '1.25rem', marginBottom: '1.5rem', boxShadow: '0 1px 3px rgba(0,0,0,0.06)' },
  formTitle: { margin: '0 0 1rem', fontSize: '1.05rem', color: '#334155' },
  form: { display: 'flex', flexDirection: 'column', gap: '0.75rem' },
  row: { display: 'flex', gap: '1rem', flexWrap: 'wrap' },
  field: { flex: 1 },
  label: { display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#475569', marginBottom: '0.3rem' },
  input: { width: '100%', padding: '0.5rem 0.75rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.85rem', boxSizing: 'border-box' },
  formActions: { display: 'flex', gap: '0.75rem', marginTop: '0.5rem' },
  saveBtn: { padding: '0.5rem 1.5rem', background: '#16a34a', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 500 },
  cancelBtn: { padding: '0.5rem 1.5rem', background: '#94a3b8', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 500 },
  loading: { textAlign: 'center', color: '#94a3b8', padding: '2rem' },
  tableWrap: { background: '#fff', borderRadius: '10px', border: '1px solid #e2e8f0', overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,0.06)' },
  table: { width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' },
  th: { padding: '0.65rem 0.75rem', borderBottom: '2px solid #e2e8f0', fontWeight: 600, color: '#475569', fontSize: '0.78rem', textTransform: 'uppercase', background: '#f8fafc', textAlign: 'left' },
  tr: { transition: 'background 0.1s' },
  td: { padding: '0.6rem 0.75rem', borderBottom: '1px solid #f1f5f9', color: '#334155' },
  badgeYes: { background: '#dcfce7', color: '#16a34a', padding: '0.15rem 0.5rem', borderRadius: '10px', fontSize: '0.75rem', fontWeight: 600 },
  badgeNo: { background: '#fef2f2', color: '#dc2626', padding: '0.15rem 0.5rem', borderRadius: '10px', fontSize: '0.75rem', fontWeight: 600 },
  editBtn: { padding: '0.3rem 0.6rem', background: '#2563eb', color: '#fff', border: 'none', borderRadius: '5px', cursor: 'pointer', fontSize: '0.75rem', marginRight: '0.4rem' },
  delBtn: { padding: '0.3rem 0.6rem', background: '#dc2626', color: '#fff', border: 'none', borderRadius: '5px', cursor: 'pointer', fontSize: '0.75rem' },
};
